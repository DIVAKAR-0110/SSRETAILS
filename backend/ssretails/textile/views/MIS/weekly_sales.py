import calendar
from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.weekly_sales import WeeklySalesFilterSerializer
from textile.views.MIS._helpers import (
    fetch_active_locations,
    fetch_active_master_rows,
    fetch_all_category_lookups,
)
from textile.views.Reports.combine_reports import (
    build_csv_response,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)


class MISWeeklySalesViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> Weekly Sales (Weekly Analysis).
    Aggregates sales by Month & Year into Week 1..Week 5 buckets across all 16 filters.
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                data = {
                    "locations": fetch_active_locations(cur),
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "suppliers": fetch_active_master_rows(cur, "SupplierMas"),
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                    "products": fetch_active_master_rows(cur, "ProductMas"),
                    "categories": fetch_all_category_lookups(cur),
                }
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _run_weekly(self, d):
        year_s, month_s = d["month_year"].split("-")
        yr, mo = int(year_s), int(month_s)
        last_day = calendar.monthrange(yr, mo)[1]
        from_str = f"{yr:04d}-{mo:02d}-01 00:00:00"
        to_str = f"{yr:04d}-{mo:02d}-{last_day:02d} 23:59:59"

        where_parts = [
            "ISNULL(tsd.Cancel, 0) = 0",
            "ISNULL(ts.Cancel, 0) = 0",
            "tsd.EntryDate >= ?",
            "tsd.EntryDate <= ?",
        ]
        params = [from_str, to_str]

        filter_map = [
            ("location_code", "tsd.LocationCode"),
            ("company_code", "COALESCE(stk.CompanyCode, tsd.CompanyCode)"),
            ("supplier_code", "stk.SupplierCode"),
            ("item_code", "COALESCE(stk.ItemCode, pm.ItemCode, 0)"),
            ("product_code", "COALESCE(stk.ProductCode, tsd.ProductCode)"),
            ("brand_code", "stk.ItemCategoryCode1"),
            ("type_code", "stk.ItemCategoryCode2"),
            ("style_code", "stk.ItemCategoryCode3"),
            ("pattern_code", "stk.ItemCategoryCode4"),
            ("color_code", "stk.ItemCategoryCode5"),
            ("hsn_code", "stk.ItemCategoryCode6"),
            ("floor_code", "stk.ItemCategoryCode7"),
            ("section_code", "stk.ItemCategoryCode8"),
            ("section_group_code", "stk.ItemCategoryCode9"),
            ("size_order_code", "stk.ItemCategoryCode10"),
        ]
        for key, expr in filter_map:
            if d.get(key):
                where_parts.append(f"{expr} = ?")
                params.append(d[key])

        week_case = (
            "CASE "
            "WHEN DAY(tsd.EntryDate) BETWEEN 1 AND 7 THEN 1 "
            "WHEN DAY(tsd.EntryDate) BETWEEN 8 AND 14 THEN 2 "
            "WHEN DAY(tsd.EntryDate) BETWEEN 15 AND 21 THEN 3 "
            "WHEN DAY(tsd.EntryDate) BETWEEN 22 AND 28 THEN 4 "
            "ELSE 5 END"
        )

        sql = f"""
            SELECT
                {week_case} AS WeekNo,
                ISNULL(pm.Name, 'UNASSIGNED') AS ProductName,
                COUNT(DISTINCT tsd.EntryID) AS Bills,
                SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0)) AS SalesQty,
                SUM(ISNULL(tsd.NetAmount + tsd.BillRoundOff, 0)) AS SalesAmount
            FROM Trans_Sales_Det tsd WITH (NOLOCK)
            INNER JOIN Trans_Sales_Mas ts WITH (NOLOCK)
                ON tsd.EntryID = ts.EntryID AND tsd.LocationCode = ts.LocationCode
            LEFT JOIN StockMas stk WITH (NOLOCK)
                ON tsd.Barcode = stk.Barcode AND tsd.LocationCode = stk.LocationCode
            LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK)
                ON pm.Code = COALESCE(stk.ProductCode, tsd.ProductCode)
            WHERE {' AND '.join(where_parts)}
            GROUP BY {week_case}, ISNULL(pm.Name, 'UNASSIGNED')
            ORDER BY WeekNo, ProductName
        """

        week_labels = {
            1: "Week 1 (01 - 07)",
            2: "Week 2 (08 - 14)",
            3: "Week 3 (15 - 21)",
            4: "Week 4 (22 - 28)",
            5: f"Week 5 (29 - {last_day:02d})",
        }
        week_agg = {
            w: {"week_no": w, "week_label": week_labels[w], "bills": 0, "sales_qty": Decimal("0"), "sales_amount": Decimal("0")}
            for w in range(1, 6)
        }
        prod_map = {}

        with get_tran_connection() as conn:
            cur = conn.cursor()
            cur.execute(sql, params)
            for r in cur.fetchall():
                wk = int(r[0] or 1)
                pname = r[1] or "UNASSIGNED"
                bills = int(r[2] or 0)
                qty = to_dec(r[3])
                amt = to_dec(r[4])

                week_agg[wk]["bills"] += bills
                week_agg[wk]["sales_qty"] += qty
                week_agg[wk]["sales_amount"] += amt

                if pname not in prod_map:
                    prod_map[pname] = {
                        "product": pname,
                        "week1": Decimal("0"),
                        "week2": Decimal("0"),
                        "week3": Decimal("0"),
                        "week4": Decimal("0"),
                        "week5": Decimal("0"),
                        "total_qty": Decimal("0"),
                        "total_amount": Decimal("0"),
                    }
                prod_map[pname][f"week{wk}"] += amt
                prod_map[pname]["total_qty"] += qty
                prod_map[pname]["total_amount"] += amt

        tot_amt = sum((v["sales_amount"] for v in week_agg.values()), Decimal("0"))
        tot_qty = sum((v["sales_qty"] for v in week_agg.values()), Decimal("0"))
        tot_bills = sum(v["bills"] for v in week_agg.values())

        weekly_rows = []
        for w in range(1, 6):
            item = week_agg[w]
            amt = item["sales_amount"]
            bills = item["bills"]
            avg_bill = (amt / bills) if bills > 0 else Decimal("0")
            pct = (amt / tot_amt * Decimal("100")) if tot_amt > 0 else Decimal("0")
            weekly_rows.append(
                {
                    "week_no": w,
                    "week_label": item["week_label"],
                    "bills": bills,
                    "sales_qty": float(round(item["sales_qty"], 2)),
                    "sales_amount": float(round(amt, 2)),
                    "avg_bill": float(round(avg_bill, 2)),
                    "pct_share": float(round(pct, 2)),
                }
            )

        detail_rows = [
            {
                "product": p["product"],
                "week1": float(round(p["week1"], 2)),
                "week2": float(round(p["week2"], 2)),
                "week3": float(round(p["week3"], 2)),
                "week4": float(round(p["week4"], 2)),
                "week5": float(round(p["week5"], 2)),
                "total_qty": float(round(p["total_qty"], 2)),
                "total_amount": float(round(p["total_amount"], 2)),
            }
            for p in sorted(prod_map.values(), key=lambda x: x["total_amount"], reverse=True)
        ]

        return {
            "month_year": d["month_year"],
            "weekly_rows": weekly_rows,
            "detail_rows": detail_rows,
            "totals": {
                "bills": tot_bills,
                "sales_qty": float(round(tot_qty, 2)),
                "sales_amount": float(round(tot_amt, 2)),
            },
        }

    @action(detail=False, methods=["post"], url_path="analyze")
    def analyze(self, request):
        ser = WeeklySalesFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_weekly(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = WeeklySalesFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            res = self._run_weekly(ser.validated_data)
            headers = ["Week", "Bills", "Sales Qty", "Sales Amount", "Avg Bill", "Share %"]
            rows = [
                [r["week_label"], r["bills"], r["sales_qty"], r["sales_amount"], r["avg_bill"], r["pct_share"]]
                for r in res["weekly_rows"]
            ]
            return build_csv_response("WeeklySalesAnalysis.csv", headers, rows)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
