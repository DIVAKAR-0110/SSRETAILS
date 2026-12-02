from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.sectionwise_sales import SectionwiseSalesFilterSerializer
from textile.views.MIS._helpers import fetch_active_locations, price_range_case_sql
from textile.views.Reports.combine_reports import (
    build_csv_response,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)


class MISSectionwiseSalesViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> SectionWise Sales Analysis.
    Connects to SPITEMCATEGORYMAS8 (@MODE=3), SPLOCATIONMAS (@MODE=3),
    Trans_Sales_Det, Trans_Sales_Mas, StockMas, and ItemCategoryMas8.
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                cur.execute("EXEC SPITEMCATEGORYMAS8 @MODE=3")
                sections = [
                    {
                        "Code": r[0],
                        "Name": r[1] or "",
                        "ShortName": r[2] or "",
                        "SquareFeet": float(to_dec(r[3])),
                        "Active": bool(r[4]),
                    }
                    for r in cur.fetchall()
                    if bool(r[4])
                ]
            return Response({"locations": locations, "sections": sections})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _run_analysis(self, d):
        location_codes = d.get("location_codes") or []
        from_date = d["from_date"]
        to_date = d["to_date"]
        section_code = d.get("section_code")
        cp_range = d.get("cp_range", False)
        sp_range = d.get("sp_range", False)

        group_fields = [
            "ISNULL(lm.Name, 'UNKNOWN')",
            "ISNULL(sec.Code, 0)",
            "ISNULL(sec.Name, 'UNASSIGNED')",
            "ISNULL(sec.SquareFeet, 0)",
        ]
        select_extra = []
        if cp_range:
            cp_expr = price_range_case_sql("ISNULL(stk.LandedCost, stk.PurRate)")
            select_extra.append(f"{cp_expr} AS CPRange")
            group_fields.append(cp_expr)
        else:
            select_extra.append("'' AS CPRange")

        if sp_range:
            sp_expr = price_range_case_sql("COALESCE(stk.SaleRate, tsd.SoldRate, tsd.Rate)")
            select_extra.append(f"{sp_expr} AS SPRange")
            group_fields.append(sp_expr)
        else:
            select_extra.append("'' AS SPRange")

        sql = f"""
            SELECT
                ISNULL(lm.Name, 'UNKNOWN') AS LocationName,
                ISNULL(sec.Code, 0) AS SectionCode,
                ISNULL(sec.Name, 'UNASSIGNED') AS SectionName,
                ISNULL(sec.SquareFeet, 0) AS SquareFeet,
                {', '.join(select_extra)},
                COUNT(DISTINCT tsd.EntryID) AS BillCount,
                SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0)) AS SalesQty,
                SUM(ISNULL(tsd.NetAmount + tsd.BillRoundOff, 0)) AS SalesAmount,
                SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0) * ISNULL(stk.LandedCost, 0)) AS CostAmount
            FROM Trans_Sales_Det tsd WITH (NOLOCK)
            INNER JOIN Trans_Sales_Mas ts WITH (NOLOCK)
                ON tsd.EntryID = ts.EntryID AND tsd.LocationCode = ts.LocationCode
            LEFT JOIN StockMas stk WITH (NOLOCK)
                ON tsd.Barcode = stk.Barcode AND tsd.LocationCode = stk.LocationCode
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas8 sec WITH (NOLOCK)
                ON sec.Code = stk.ItemCategoryCode8
            LEFT JOIN GANESHSSRETAIL..LocationMas lm WITH (NOLOCK)
                ON lm.Code = tsd.LocationCode
            WHERE ISNULL(tsd.Cancel, 0) = 0 AND ISNULL(ts.Cancel, 0) = 0
              AND tsd.EntryDate >= ? AND tsd.EntryDate <= ?
        """
        params = [f"{from_date} 00:00:00", f"{to_date} 23:59:59"]

        if location_codes:
            placeholders = ", ".join("?" for _ in location_codes)
            sql += f" AND tsd.LocationCode IN ({placeholders})"
            params.extend(location_codes)

        if section_code:
            sql += " AND ISNULL(stk.ItemCategoryCode8, 0) = ?"
            params.append(section_code)

        sql += f" GROUP BY {', '.join(group_fields)} ORDER BY LocationName, SectionName"

        rows = []
        tot_qty = Decimal("0")
        tot_amt = Decimal("0")
        tot_cost = Decimal("0")
        tot_sqft = Decimal("0")

        with get_tran_connection() as conn:
            cur = conn.cursor()
            cur.execute(sql, params)
            fetched = cur.fetchall()

        total_amt_all = sum((to_dec(r[7]) for r in fetched), Decimal("0"))
        total_qty_all = sum((to_dec(r[6]) for r in fetched), Decimal("0"))

        for r in fetched:
            loc_name = r[0] or ""
            sec_code = r[1] or 0
            sec_name = r[2] or "UNASSIGNED"
            sqft = to_dec(r[3])
            cp_lbl = r[4] or ""
            sp_lbl = r[5] or ""
            bill_cnt = int(r[6] or 0)
            qty = to_dec(r[7])
            amt = to_dec(r[8])
            cost = to_dec(r[9])
            profit = amt - cost
            sqft_sales = (amt / sqft) if sqft > 0 else Decimal("0")
            amt_pct = (amt / total_amt_all * Decimal("100")) if total_amt_all > 0 else Decimal("0")
            qty_pct = (qty / total_qty_all * Decimal("100")) if total_qty_all > 0 else Decimal("0")

            tot_qty += qty
            tot_amt += amt
            tot_cost += cost
            tot_sqft += sqft

            rows.append(
                {
                    "location": loc_name,
                    "section_code": sec_code,
                    "section": sec_name,
                    "square_feet": float(round(sqft, 2)),
                    "cp_range": cp_lbl,
                    "sp_range": sp_lbl,
                    "bills": bill_cnt,
                    "sales_qty": float(round(qty, 2)),
                    "sales_amount": float(round(amt, 2)),
                    "cost_amount": float(round(cost, 2)),
                    "profit": float(round(profit, 2)),
                    "sqft_sales": float(round(sqft_sales, 2)),
                    "qty_pct": float(round(qty_pct, 2)),
                    "amt_pct": float(round(amt_pct, 2)),
                }
            )

        return {
            "rows": rows,
            "totals": {
                "sales_qty": float(round(tot_qty, 2)),
                "sales_amount": float(round(tot_amt, 2)),
                "cost_amount": float(round(tot_cost, 2)),
                "profit": float(round(tot_amt - tot_cost, 2)),
                "square_feet": float(round(tot_sqft, 2)),
            },
            "count": len(rows),
        }

    @action(detail=False, methods=["post"], url_path="analyze")
    def analyze(self, request):
        ser = SectionwiseSalesFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_analysis(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = SectionwiseSalesFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            result = self._run_analysis(d)
            headers = ["Location", "Section", "Square Feet"]
            if d.get("cp_range"):
                headers.append("CP Range")
            if d.get("sp_range"):
                headers.append("SP Range")
            headers.extend(["Bills", "Sales Qty", "Sales Amount", "SqFt Sales", "Profit", "Amt %"])

            row_arrays = []
            for r in result["rows"]:
                arr = [r["location"], r["section"], r["square_feet"]]
                if d.get("cp_range"):
                    arr.append(r["cp_range"])
                if d.get("sp_range"):
                    arr.append(r["sp_range"])
                arr.extend([r["bills"], r["sales_qty"], r["sales_amount"], r["sqft_sales"], r["profit"], r["amt_pct"]])
                row_arrays.append(arr)

            return build_csv_response("SectionwiseSalesAnalysis.csv", headers, row_arrays)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
