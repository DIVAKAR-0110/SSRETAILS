from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.matrix_reports import MatrixReportFilterSerializer
from textile.views.MIS._helpers import (
    fetch_active_locations,
    fetch_active_master_rows,
    fetch_all_category_lookups,
    price_range_case_sql,
)
from textile.views.Reports.combine_reports import (
    build_csv_response,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)

MATRIX_HEADER_MAP = {
    "Barcode": "ISNULL(stk.Barcode, '')",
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
    "InvNo": "ISNULL(stk.Invno, '')",
    "Design No": "ISNULL(stk.Designno, '')",
    "Company": "ISNULL(cm.Name, '')",
    "Supplier": "ISNULL(sup.Name, '')",
    "Supplier City": "ISNULL(scity.Name, '')",
    "Product": "ISNULL(pm.Name, '')",
    "Item": "ISNULL(im.Name, '')",
    "CP Range": price_range_case_sql("stk.LandedCost"),
    "SP Range": price_range_case_sql("stk.SaleRate"),
    "PurEntrydate": "CONVERT(VARCHAR(10), ISNULL(stk.PurEntryDate, stk.InvDate), 103)",
}

PIVOT_OPTIONS = [
    "Size Order", "Brand", "Type", "Style", "Pattern", "Color",
    "Hsn Code", "Floor", "Section", "Section Group",
    "Company", "Supplier", "Product", "Item", "CP Range", "SP Range",
]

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


class MISMatrixReportViewSet(viewsets.ViewSet):
    """
    Unified ViewSet for:
      - MIS -> Stock Matrix Report (mode='stock')
      - MIS -> Sales Matrix Report (mode='sales')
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
                    "item_types": fetch_active_master_rows(cur, "ItemTypeMas"),
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                    "products": fetch_active_master_rows(cur, "ProductMas"),
                    "categories": fetch_all_category_lookups(cur),
                    "pivot_columns": PIVOT_OPTIONS,
                }
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _run_matrix(self, d):
        mode = d.get("mode", "stock")
        selected_headers = [h for h in (d.get("headers") or []) if h in MATRIX_HEADER_MAP]
        if not selected_headers:
            selected_headers = ["Product"]
        pivot_col = d.get("pivot_column") or "Size Order"
        if pivot_col not in MATRIX_HEADER_MAP:
            pivot_col = "Size Order"

        where_parts = ["1 = 1"]
        params = []

        if mode == "stock":
            if d.get("location_code"):
                where_parts.append("stk.LocationCode = ?")
                params.append(d["location_code"])
            if d.get("use_date_filter") and d.get("from_date") and d.get("to_date"):
                where_parts.append("ISNULL(stk.PurEntryDate, stk.InvDate) >= ? AND ISNULL(stk.PurEntryDate, stk.InvDate) <= ?")
                params.extend([f"{d['from_date']} 00:00:00", f"{d['to_date']} 23:59:59"])
            where_parts.append("ISNULL(stk.StockQty, 0) <> 0")
        else:
            where_parts.extend(["ISNULL(tsd.Cancel, 0) = 0", "ISNULL(ts.Cancel, 0) = 0"])
            if d.get("location_code"):
                where_parts.append("tsd.LocationCode = ?")
                params.append(d["location_code"])
            if d.get("from_date") and d.get("to_date"):
                where_parts.append("tsd.EntryDate >= ? AND tsd.EntryDate <= ?")
                params.extend([f"{d['from_date']} 00:00:00", f"{d['to_date']} 23:59:59"])

        eq_filters = [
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
            ("company_code", "stk.CompanyCode"),
            ("supplier_code", "stk.SupplierCode"),
            ("item_type_code", "pm.ItemTypeCode"),
            ("item_code", "COALESCE(NULLIF(stk.ItemCode, 0), pm.ItemCode)"),
            ("product_code", "stk.ProductCode"),
        ]
        for key, expr in eq_filters:
            if d.get(key):
                where_parts.append(f"{expr} = ?")
                params.append(d[key])

        if d.get("barcode"):
            where_parts.append("ISNULL(stk.Barcode, '') LIKE ?")
            params.append(f"%{d['barcode'].strip()}%")
        if d.get("design_no"):
            where_parts.append("ISNULL(stk.Designno, '') LIKE ?")
            params.append(f"%{d['design_no'].strip()}%")
        if d.get("invoice_no"):
            where_parts.append("ISNULL(stk.Invno, '') LIKE ?")
            params.append(f"%{d['invoice_no'].strip()}%")

        row_exprs = [MATRIX_HEADER_MAP[h] for h in selected_headers]
        pivot_expr = MATRIX_HEADER_MAP[pivot_col]
        sel_row_sql = ", ".join(f"{e} AS R{i}" for i, e in enumerate(row_exprs))
        grp_sql = ", ".join(row_exprs + [pivot_expr])

        if mode == "stock":
            sql = f"""
                SELECT {sel_row_sql},
                       {pivot_expr} AS PivotVal,
                       SUM(ISNULL(stk.StockQty, 0)) AS Qty,
                       SUM(ISNULL(stk.StockQty, 0) * ISNULL(stk.LandedCost, 0)) AS Amt
                FROM StockMas stk WITH (NOLOCK)
                {MASTER_JOINS_SQL}
                WHERE {' AND '.join(where_parts)}
                GROUP BY {grp_sql}
            """
        else:
            sql = f"""
                SELECT {sel_row_sql},
                       {pivot_expr} AS PivotVal,
                       SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0)) AS Qty,
                       SUM(ISNULL(tsd.NetAmount + tsd.BillRoundOff, 0)) AS Amt
                FROM Trans_Sales_Det tsd WITH (NOLOCK)
                INNER JOIN Trans_Sales_Mas ts WITH (NOLOCK)
                    ON tsd.EntryID = ts.EntryID AND tsd.LocationCode = ts.LocationCode
                LEFT JOIN StockMas stk WITH (NOLOCK)
                    ON tsd.Barcode = stk.Barcode AND tsd.LocationCode = stk.LocationCode
                {MASTER_JOINS_SQL}
                WHERE {' AND '.join(where_parts)}
                GROUP BY {grp_sql}
            """

        with get_tran_connection() as conn:
            cur = conn.cursor()
            cur.execute(sql, params)
            fetched = cur.fetchall()

        n_r = len(selected_headers)
        pivot_vals_set = set()
        matrix_map = {}

        for rec in fetched:
            row_key = tuple(str(rec[i] or "") for i in range(n_r))
            p_val = str(rec[n_r] or "N/A")
            qty = to_dec(rec[n_r + 1])
            amt = to_dec(rec[n_r + 2])
            pivot_vals_set.add(p_val)

            if row_key not in matrix_map:
                matrix_map[row_key] = {"cells": {}, "total_qty": Decimal("0"), "total_amt": Decimal("0")}
            matrix_map[row_key]["cells"][p_val] = matrix_map[row_key]["cells"].get(p_val, Decimal("0")) + qty
            matrix_map[row_key]["total_qty"] += qty
            matrix_map[row_key]["total_amt"] += amt

        pivot_values = sorted(pivot_vals_set)[:30]
        columns = [{"key": h, "label": h, "numeric": False} for h in selected_headers]
        for pv in pivot_values:
            columns.append({"key": f"pv::{pv}", "label": pv, "numeric": True})
        columns.extend([
            {"key": "total_qty", "label": "Total Qty", "numeric": True},
            {"key": "total_amt", "label": "Total Value" if mode == "stock" else "Total Amt", "numeric": True},
        ])

        col_totals = {pv: Decimal("0") for pv in pivot_values}
        grand_qty = Decimal("0")
        grand_amt = Decimal("0")
        rows_out = []

        for row_key in sorted(matrix_map.keys()):
            entry = matrix_map[row_key]
            obj = {h: row_key[i] for i, h in enumerate(selected_headers)}
            for pv in pivot_values:
                v = entry["cells"].get(pv, Decimal("0"))
                obj[f"pv::{pv}"] = float(round(v, 2))
                col_totals[pv] += v
            obj["total_qty"] = float(round(entry["total_qty"], 2))
            obj["total_amt"] = float(round(entry["total_amt"], 2))
            grand_qty += entry["total_qty"]
            grand_amt += entry["total_amt"]
            rows_out.append(obj)

        totals_out = {f"pv::{pv}": float(round(v, 2)) for pv, v in col_totals.items()}
        totals_out["total_qty"] = float(round(grand_qty, 2))
        totals_out["total_amt"] = float(round(grand_amt, 2))

        return {
            "columns": columns,
            "pivot_values": pivot_values,
            "rows": rows_out,
            "totals": totals_out,
            "count": len(rows_out),
        }

    @action(detail=False, methods=["post"], url_path="generate")
    def generate(self, request):
        ser = MatrixReportFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_matrix(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = MatrixReportFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            res = self._run_matrix(d)
            headers = [c["label"] for c in res["columns"]]
            keys = [c["key"] for c in res["columns"]]
            row_arrays = [[r.get(k, "") for k in keys] for r in res["rows"]]
            fn = "StockMatrixReport.csv" if d.get("mode") == "stock" else "SalesMatrixReport.csv"
            return build_csv_response(fn, headers, row_arrays)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
