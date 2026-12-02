import calendar
from datetime import datetime
from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.stock_comparison import StockComparisonFilterSerializer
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

SELECTION_MAP = {
    "Product": "ISNULL(pm.Name, 'UNASSIGNED')",
    "Item": "ISNULL(im.Name, 'UNASSIGNED')",
    "Supplier": "ISNULL(sup.Name, 'UNASSIGNED')",
    "Brand": "ISNULL(ic1.Name, 'UNASSIGNED')",
    "Type": "ISNULL(ic2.Name, 'UNASSIGNED')",
    "Style": "ISNULL(ic3.Name, 'UNASSIGNED')",
    "Pattern": "ISNULL(ic4.Name, 'UNASSIGNED')",
    "Color": "ISNULL(ic5.Name, 'UNASSIGNED')",
    "Hsn Code": "ISNULL(ic6.Name, 'UNASSIGNED')",
    "Floor": "ISNULL(ic7.Name, 'UNASSIGNED')",
    "Section": "ISNULL(ic8.Name, 'UNASSIGNED')",
    "Section Group": "ISNULL(ic9.Name, 'UNASSIGNED')",
    "Size Order": "ISNULL(ic10.Name, 'UNASSIGNED')",
}

JOINS_SQL = """
    LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = stk.ProductCode
    LEFT JOIN GANESHSSRETAIL..ItemMas im WITH (NOLOCK) ON im.Code = COALESCE(NULLIF(stk.ItemCode, 0), pm.ItemCode)
    LEFT JOIN GANESHSSRETAIL..SupplierMas sup WITH (NOLOCK) ON sup.Code = stk.SupplierCode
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


def _enumerate_months(from_ym, to_ym):
    sy, sm = map(int, from_ym.split("-"))
    ey, em = map(int, to_ym.split("-"))
    months = []
    cur_y, cur_m = sy, sm
    while (cur_y, cur_m) <= (ey, em) and len(months) < 24:
        lbl = datetime(cur_y, cur_m, 1).strftime("%b/%Y")
        months.append((cur_y, cur_m, lbl))
        cur_m += 1
        if cur_m > 12:
            cur_m = 1
            cur_y += 1
    return months


class MISStockComparisonViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> Stock Comparison (Stock Comparision).
    Compares monthly Purchase Qty (PQ), Sales Qty (SQ), and Closing Stock (CQ).
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                data = {
                    "locations": fetch_active_locations(cur),
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "products": fetch_active_master_rows(cur, "ProductMas"),
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                    "suppliers": fetch_active_master_rows(cur, "SupplierMas"),
                    "categories": fetch_all_category_lookups(cur),
                    "selection_options": list(SELECTION_MAP.keys()),
                }
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _run_comparison(self, d):
        months = _enumerate_months(d["from_month"], d["to_month"])
        sel_opt = d.get("selection_option", "Product")
        group_expr = SELECTION_MAP[sel_opt]

        show_pq = d.get("pq", False)
        show_sq = d.get("sq", False)
        show_cq = d.get("cq", False)
        if not (show_pq or show_sq or show_cq):
            show_pq = show_sq = show_cq = True

        sy, sm = months[0][0], months[0][1]
        ey, em = months[-1][0], months[-1][1]
        last_day = calendar.monthrange(ey, em)[1]
        from_dt = f"{sy:04d}-{sm:02d}-01 00:00:00"
        to_dt = f"{ey:04d}-{em:02d}-{last_day:02d} 23:59:59"

        base_where = ["1 = 1"]
        base_params = []
        eq_map = [
            ("location_code", "stk.LocationCode"),
            ("company_code", "stk.CompanyCode"),
            ("product_code", "stk.ProductCode"),
            ("item_code", "COALESCE(NULLIF(stk.ItemCode, 0), pm.ItemCode)"),
            ("supplier_code", "stk.SupplierCode"),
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
        for key, expr in eq_map:
            if d.get(key):
                base_where.append(f"{expr} = ?")
                base_params.append(d[key])

        pq_map = {}
        sq_map = {}
        cq_map = {}

        with get_tran_connection() as conn:
            cur = conn.cursor()

            if show_pq:
                pq_sql = f"""
                    SELECT YEAR(ISNULL(stk.PurEntryDate, stk.InvDate)) AS Yr,
                           MONTH(ISNULL(stk.PurEntryDate, stk.InvDate)) AS Mo,
                           {group_expr} AS GroupName,
                           SUM(ISNULL(stk.PurQty, 0)) AS PurQty
                    FROM StockMas stk WITH (NOLOCK)
                    {JOINS_SQL}
                    WHERE ISNULL(stk.PurEntryDate, stk.InvDate) >= ?
                      AND ISNULL(stk.PurEntryDate, stk.InvDate) <= ?
                      AND {' AND '.join(base_where)}
                    GROUP BY YEAR(ISNULL(stk.PurEntryDate, stk.InvDate)),
                             MONTH(ISNULL(stk.PurEntryDate, stk.InvDate)),
                             {group_expr}
                """
                cur.execute(pq_sql, [from_dt, to_dt] + base_params)
                for r in cur.fetchall():
                    pq_map[(int(r[0] or 0), int(r[1] or 0), str(r[2] or "UNASSIGNED"))] = to_dec(r[3])

            if show_sq:
                sq_where = [
                    "ISNULL(tsd.Cancel, 0) = 0",
                    "ISNULL(ts.Cancel, 0) = 0",
                    "tsd.EntryDate >= ?",
                    "tsd.EntryDate <= ?",
                ] + [w.replace("stk.LocationCode", "tsd.LocationCode").replace("stk.CompanyCode", "COALESCE(stk.CompanyCode, tsd.CompanyCode)").replace("stk.ProductCode", "COALESCE(stk.ProductCode, tsd.ProductCode)") for w in base_where[1:]]
                sq_sql = f"""
                    SELECT YEAR(tsd.EntryDate) AS Yr,
                           MONTH(tsd.EntryDate) AS Mo,
                           {group_expr} AS GroupName,
                           SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0)) AS SalQty
                    FROM Trans_Sales_Det tsd WITH (NOLOCK)
                    INNER JOIN Trans_Sales_Mas ts WITH (NOLOCK)
                        ON tsd.EntryID = ts.EntryID AND tsd.LocationCode = ts.LocationCode
                    LEFT JOIN StockMas stk WITH (NOLOCK)
                        ON tsd.Barcode = stk.Barcode AND tsd.LocationCode = stk.LocationCode
                    {JOINS_SQL}
                    WHERE {' AND '.join(sq_where)}
                    GROUP BY YEAR(tsd.EntryDate), MONTH(tsd.EntryDate), {group_expr}
                """
                cur.execute(sq_sql, [from_dt, to_dt] + base_params)
                for r in cur.fetchall():
                    sq_map[(int(r[0] or 0), int(r[1] or 0), str(r[2] or "UNASSIGNED"))] = to_dec(r[3])

            if show_cq:
                cq_sql = f"""
                    SELECT {group_expr} AS GroupName,
                           SUM(ISNULL(stk.StockQty, 0)) AS StockQty
                    FROM StockMas stk WITH (NOLOCK)
                    {JOINS_SQL}
                    WHERE {' AND '.join(base_where)} AND ISNULL(stk.StockQty, 0) <> 0
                    GROUP BY {group_expr}
                """
                cur.execute(cq_sql, base_params)
                for r in cur.fetchall():
                    cq_map[str(r[0] or "UNASSIGNED")] = to_dec(r[1])

        all_groups = sorted(
            {k[2] for k in pq_map.keys()} | {k[2] for k in sq_map.keys()} | set(cq_map.keys())
        )

        columns = [{"key": "group_name", "label": sel_opt, "numeric": False}]
        for yr, mo, lbl in months:
            if show_pq:
                columns.append({"key": f"{yr}_{mo}_pq", "label": f"{lbl} PQ", "numeric": True})
            if show_sq:
                columns.append({"key": f"{yr}_{mo}_sq", "label": f"{lbl} SQ", "numeric": True})
            if show_cq:
                columns.append({"key": f"{yr}_{mo}_cq", "label": f"{lbl} CQ", "numeric": True})

        rows = []
        totals = {c["key"]: Decimal("0") for c in columns if c["numeric"]}
        for g in all_groups:
            obj = {"group_name": g}
            cur_cq = cq_map.get(g, Decimal("0"))
            for yr, mo, _ in months:
                if show_pq:
                    v = pq_map.get((yr, mo, g), Decimal("0"))
                    k = f"{yr}_{mo}_pq"
                    obj[k] = float(round(v, 2))
                    totals[k] += v
                if show_sq:
                    v = sq_map.get((yr, mo, g), Decimal("0"))
                    k = f"{yr}_{mo}_sq"
                    obj[k] = float(round(v, 2))
                    totals[k] += v
                if show_cq:
                    k = f"{yr}_{mo}_cq"
                    obj[k] = float(round(cur_cq, 2))
                    totals[k] += cur_cq
            rows.append(obj)

        totals_out = {k: float(round(v, 2)) for k, v in totals.items()}
        return {"columns": columns, "rows": rows, "totals": totals_out, "count": len(rows)}

    @action(detail=False, methods=["post"], url_path="generate")
    def generate(self, request):
        ser = StockComparisonFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_comparison(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = StockComparisonFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            res = self._run_comparison(ser.validated_data)
            headers = [c["label"] for c in res["columns"]]
            keys = [c["key"] for c in res["columns"]]
            return build_csv_response("StockComparison.csv", headers, [[r.get(k, "") for k in keys] for r in res["rows"]])
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
