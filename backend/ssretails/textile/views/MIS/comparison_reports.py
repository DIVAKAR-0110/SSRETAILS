from decimal import Decimal
from datetime import date
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.comparison_reports import ComparisonReportFilterSerializer
from textile.views.MIS._helpers import (
    fetch_active_master_rows,
    fetch_all_category_lookups,
)
from textile.views.Reports.combine_reports import (
    build_csv_response,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)

HEADING_SQL_MAP = {
    "Brand": "ISNULL(ic1.Name, '')",
    "Type": "ISNULL(ic2.Name, '')",
    "Style": "ISNULL(ic3.Name, '')",
    "Pattern": "ISNULL(ic4.Name, '')",
    "Color": "ISNULL(ic5.Name, '')",
    "Hsn Code": "ISNULL(ic6.Name, '')",
    "Floor": "ISNULL(ic7.Name, '')",
    "Section": "ISNULL(ic8.Name, '')",
    "Section Group": "ISNULL(ic9.Name, '')",
    "Size Order": "ISNULL(ic10.Name, '')",
    "Supplier": "ISNULL(sup.Name, '')",
    "Company": "ISNULL(cm.Name, '')",
    "Product": "ISNULL(pm.Name, '')",
    "Item": "ISNULL(im.Name, '')",
    "Design No": "ISNULL(stk.Designno, '')",
    "Barcode": "ISNULL(stk.Barcode, '')",
    "SupplierCity": "ISNULL(scity.Name, '')",
}

MASTER_JOINS_SQL = """
    LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = stk.CompanyCode
    LEFT JOIN GANESHSSRETAIL..SupplierMas sup WITH (NOLOCK) ON sup.Code = stk.SupplierCode
    LEFT JOIN GANESHSSRETAIL..CityMas scity WITH (NOLOCK) ON scity.Code = sup.CityCode
    LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = stk.ProductCode
    LEFT JOIN GANESHSSRETAIL..ItemMas im WITH (NOLOCK) ON im.Code = COALESCE(NULLIF(stk.ItemCode, 0), pm.ItemCode)
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas1 ic1 WITH (NOLOCK) ON ic1.Code = stk.ItemCategoryCode1
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas2 ic2 WITH (NOLOCK) ON ic2.Code = stk.ItemCategoryCode2
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas3 ic3 WITH (NOLOCK) ON ic3.Code = stk.ItemCategoryCode3
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas4 ic4 WITH (NOLOCK) ON ic4.Code = stk.ItemCategoryCode4
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas5 ic5 WITH (NOLOCK) ON ic5.Code = stk.ItemCategoryCode5
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas6 ic6 WITH (NOLOCK) ON ic6.Code = stk.ItemCategoryCode6
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas7 ic7 WITH (NOLOCK) ON ic7.Code = stk.ItemCategoryCode7
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas8 ic8 WITH (NOLOCK) ON ic8.Code = stk.ItemCategoryCode8
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas9 ic9 WITH (NOLOCK) ON ic9.Code = stk.ItemCategoryCode9
    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas10 ic10 WITH (NOLOCK) ON ic10.Code = stk.ItemCategoryCode10
"""


def append_common_filters(d, where_parts, params):
    """Apply all 17 Comparison Report attribute filters safely."""
    eq_map = [
        ("company_code", "stk.CompanyCode"),
        ("supplier_code", "stk.SupplierCode"),
        ("product_code", "stk.ProductCode"),
        ("item_code", "COALESCE(NULLIF(stk.ItemCode, 0), pm.ItemCode)"),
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
        ("supplier_city_code", "sup.CityCode"),
    ]
    for key, expr in eq_map:
        if d.get(key):
            where_parts.append(f"{expr} = ?")
            params.append(d[key])
    if d.get("design_no"):
        where_parts.append("ISNULL(stk.Designno, '') LIKE ?")
        params.append(f"%{d['design_no'].strip()}%")
    if d.get("barcode"):
        where_parts.append("ISNULL(stk.Barcode, '') LIKE ?")
        params.append(f"%{d['barcode'].strip()}%")


class MISComparisonReportViewSet(viewsets.ViewSet):
    """
    Unified ViewSet for:
      - MIS -> Purchase Vs Sales
      - MIS -> Sales Vs Purchase
      - MIS -> Sales Comparison (Periodwise Comparison)
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                data = {
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "suppliers": fetch_active_master_rows(cur, "SupplierMas"),
                    "products": fetch_active_master_rows(cur, "ProductMas"),
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                    "supplier_cities": fetch_active_master_rows(cur, "CityMas"),
                    "categories": fetch_all_category_lookups(cur),
                }
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _query_purchase(self, cur, headings, d, fd, td):
        exprs = [HEADING_SQL_MAP[h] for h in headings]
        sel_cols = ", ".join(f"{e} AS H{i}" for i, e in enumerate(exprs))
        grp_cols = ", ".join(exprs)
        where_parts = ["1 = 1"]
        params = []
        if fd and td:
            where_parts.append("ISNULL(stk.PurEntryDate, stk.InvDate) >= ? AND ISNULL(stk.PurEntryDate, stk.InvDate) <= ?")
            params.extend([f"{fd} 00:00:00", f"{td} 23:59:59"])
        append_common_filters(d, where_parts, params)

        sql = f"""
            SELECT {sel_cols},
                   SUM(ISNULL(stk.PurQty, 0)) AS PurQty,
                   SUM(ISNULL(stk.PurQty, 0) * ISNULL(stk.LandedCost, 0)) AS PurAmt,
                   SUM(ISNULL(stk.StockQty, 0)) AS StockQty
            FROM StockMas stk WITH (NOLOCK)
            {MASTER_JOINS_SQL}
            WHERE {' AND '.join(where_parts)}
            GROUP BY {grp_cols}
        """
        cur.execute(sql, params)
        n_h = len(headings)
        res = {}
        for r in cur.fetchall():
            key = tuple(str(r[i] or "") for i in range(n_h))
            res[key] = {
                "pur_qty": to_dec(r[n_h]),
                "pur_amt": to_dec(r[n_h + 1]),
                "stock_qty": to_dec(r[n_h + 2]),
            }
        return res

    def _query_sales(self, cur, headings, d, fd, td):
        exprs = [HEADING_SQL_MAP[h] for h in headings]
        sel_cols = ", ".join(f"{e} AS H{i}" for i, e in enumerate(exprs))
        grp_cols = ", ".join(exprs)
        where_parts = ["ISNULL(tsd.Cancel, 0) = 0", "ISNULL(ts.Cancel, 0) = 0"]
        params = []
        if fd and td:
            where_parts.append("tsd.EntryDate >= ? AND tsd.EntryDate <= ?")
            params.extend([f"{fd} 00:00:00", f"{td} 23:59:59"])
        append_common_filters(d, where_parts, params)

        sql = f"""
            SELECT {sel_cols},
                   SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0)) AS SalQty,
                   SUM(ISNULL(tsd.NetAmount + tsd.BillRoundOff, 0)) AS SalAmt,
                   SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0) * ISNULL(stk.LandedCost, 0)) AS CostAmt
            FROM Trans_Sales_Det tsd WITH (NOLOCK)
            INNER JOIN Trans_Sales_Mas ts WITH (NOLOCK)
                ON tsd.EntryID = ts.EntryID AND tsd.LocationCode = ts.LocationCode
            LEFT JOIN StockMas stk WITH (NOLOCK)
                ON tsd.Barcode = stk.Barcode AND tsd.LocationCode = stk.LocationCode
            {MASTER_JOINS_SQL}
            WHERE {' AND '.join(where_parts)}
            GROUP BY {grp_cols}
        """
        cur.execute(sql, params)
        n_h = len(headings)
        res = {}
        for r in cur.fetchall():
            key = tuple(str(r[i] or "") for i in range(n_h))
            res[key] = {
                "sal_qty": to_dec(r[n_h]),
                "sal_amt": to_dec(r[n_h + 1]),
                "cost_amt": to_dec(r[n_h + 2]),
            }
        return res

    def _run_report(self, d):
        mode = d.get("mode", "purchase_vs_sales")
        headings = [h for h in (d.get("headings") or []) if h in HEADING_SQL_MAP]
        if not headings:
            headings = ["Product"]

        date_ranges = d.get("date_ranges") or []
        if not date_ranges or d.get("default_date"):
            today = date.today()
            date_ranges = [{"from_date": date(today.year - 1, 4, 1), "to_date": today}]

        disp_fd = d.get("display_from_date")
        disp_td = d.get("display_to_date")

        columns = [{"key": h, "label": h, "numeric": False} for h in headings]
        rows = []

        with get_tran_connection() as conn:
            cur = conn.cursor()

            if mode == "sales_comparison":
                period_maps = []
                for idx, dr in enumerate(date_ranges):
                    fd, td = dr["from_date"], dr["to_date"]
                    p_lbl = f"P{idx + 1} ({fd.strftime('%d/%m/%y')}-{td.strftime('%d/%m/%y')})"
                    columns.append({"key": f"p{idx + 1}_qty", "label": f"{p_lbl} Qty", "numeric": True})
                    columns.append({"key": f"p{idx + 1}_amt", "label": f"{p_lbl} Amt", "numeric": True})
                    period_maps.append(self._query_sales(cur, headings, d, fd, td))

                columns.extend([
                    {"key": "total_qty", "label": "Total Qty", "numeric": True},
                    {"key": "total_amt", "label": "Total Amt", "numeric": True},
                ])
                all_keys = sorted(set().union(*(pm.keys() for pm in period_maps)))
                for key in all_keys:
                    row_obj = {h: key[i] for i, h in enumerate(headings)}
                    tq = Decimal("0")
                    ta = Decimal("0")
                    for idx, pm in enumerate(period_maps):
                        rec = pm.get(key, {})
                        q = rec.get("sal_qty", Decimal("0"))
                        a = rec.get("sal_amt", Decimal("0"))
                        row_obj[f"p{idx + 1}_qty"] = float(round(q, 2))
                        row_obj[f"p{idx + 1}_amt"] = float(round(a, 2))
                        tq += q
                        ta += a
                    row_obj["total_qty"] = float(round(tq, 2))
                    row_obj["total_amt"] = float(round(ta, 2))
                    rows.append(row_obj)
            else:
                columns.insert(0, {"key": "period", "label": "Date Range", "numeric": False})
                if mode == "purchase_vs_sales":
                    columns.extend([
                        {"key": "pur_qty", "label": "Pur Qty", "numeric": True},
                        {"key": "pur_amt", "label": "Pur Amt", "numeric": True},
                        {"key": "sal_qty", "label": "Sal Qty", "numeric": True},
                        {"key": "sal_amt", "label": "Sal Amt", "numeric": True},
                        {"key": "bal_qty", "label": "Balance Qty", "numeric": True},
                        {"key": "sold_pct", "label": "Sold %", "numeric": True},
                    ])
                else:
                    columns.extend([
                        {"key": "sal_qty", "label": "Sal Qty", "numeric": True},
                        {"key": "sal_amt", "label": "Sal Amt", "numeric": True},
                        {"key": "pur_qty", "label": "Pur Qty", "numeric": True},
                        {"key": "pur_amt", "label": "Pur Amt", "numeric": True},
                        {"key": "profit", "label": "Profit", "numeric": True},
                        {"key": "sold_pct", "label": "Sell %", "numeric": True},
                    ])

                for dr in date_ranges:
                    fd, td = dr["from_date"], dr["to_date"]
                    p_lbl = f"{fd.strftime('%d/%m/%Y')} - {td.strftime('%d/%m/%Y')}"
                    if mode == "purchase_vs_sales":
                        pur_map = self._query_purchase(cur, headings, d, fd, td)
                        sal_map = self._query_sales(cur, headings, d, disp_fd or fd, disp_td or td)
                    else:
                        sal_map = self._query_sales(cur, headings, d, fd, td)
                        pur_map = self._query_purchase(cur, headings, d, disp_fd or fd, disp_td or td)

                    all_keys = sorted(set(pur_map.keys()) | set(sal_map.keys()))
                    for key in all_keys:
                        pr = pur_map.get(key, {})
                        sr = sal_map.get(key, {})
                        pq = pr.get("pur_qty", Decimal("0"))
                        pa = pr.get("pur_amt", Decimal("0"))
                        sq = sr.get("sal_qty", Decimal("0"))
                        sa = sr.get("sal_amt", Decimal("0"))
                        bal = pr.get("stock_qty", pq - sq)
                        profit = sa - sr.get("cost_amt", Decimal("0"))
                        sold_pct = (sq / pq * Decimal("100")) if pq > 0 else Decimal("0")

                        row_obj = {"period": p_lbl}
                        for i, h in enumerate(headings):
                            row_obj[h] = key[i]
                        row_obj["pur_qty"] = float(round(pq, 2))
                        row_obj["pur_amt"] = float(round(pa, 2))
                        row_obj["sal_qty"] = float(round(sq, 2))
                        row_obj["sal_amt"] = float(round(sa, 2))
                        row_obj["bal_qty"] = float(round(bal, 2))
                        row_obj["profit"] = float(round(profit, 2))
                        row_obj["sold_pct"] = float(round(sold_pct, 2))
                        rows.append(row_obj)

        totals = {}
        for col in columns:
            if col["numeric"]:
                k = col["key"]
                totals[k] = round(sum(float(r.get(k, 0) or 0) for r in rows), 2)

        return {"columns": columns, "rows": rows, "totals": totals, "count": len(rows)}

    @action(detail=False, methods=["post"], url_path="analyze")
    def analyze(self, request):
        ser = ComparisonReportFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_report(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = ComparisonReportFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            res = self._run_report(d)
            headers = [c["label"] for c in res["columns"]]
            keys = [c["key"] for c in res["columns"]]
            row_arrays = [[r.get(k, "") for k in keys] for r in res["rows"]]
            return build_csv_response(f"{d.get('mode', 'comparison')}.csv", headers, row_arrays)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
