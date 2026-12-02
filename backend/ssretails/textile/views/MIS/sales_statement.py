from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.sales_statement import SalesStatementFilterSerializer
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

# Maps HEADER UI checkbox label -> (sql_select_expr, group_by_expr_or_none, output_key)
HEADER_COLUMN_DEFS = {
    "Barcode": ("ISNULL(base.Barcode, '')", "ISNULL(base.Barcode, '')", "Barcode"),
    "Item": ("ISNULL(im.Name, '')", "ISNULL(im.Name, '')", "Item"),
    "Product": ("ISNULL(pm.Name, '')", "ISNULL(pm.Name, '')", "Product"),
    "Brand": ("ISNULL(ic1.Name, '')", "ISNULL(ic1.Name, '')", "Brand"),
    "Type": ("ISNULL(ic2.Name, '')", "ISNULL(ic2.Name, '')", "Type"),
    "Style": ("ISNULL(ic3.Name, '')", "ISNULL(ic3.Name, '')", "Style"),
    "Pattern": ("ISNULL(ic4.Name, '')", "ISNULL(ic4.Name, '')", "Pattern"),
    "Color": ("ISNULL(ic5.Name, '')", "ISNULL(ic5.Name, '')", "Color"),
    "Hsn Code": ("ISNULL(ic6.Name, '')", "ISNULL(ic6.Name, '')", "Hsn Code"),
    "Floor": ("ISNULL(ic7.Name, '')", "ISNULL(ic7.Name, '')", "Floor"),
    "Section": ("ISNULL(ic8.Name, '')", "ISNULL(ic8.Name, '')", "Section"),
    "Section Group": ("ISNULL(ic9.Name, '')", "ISNULL(ic9.Name, '')", "Section Group"),
    "Size Order": ("ISNULL(ic10.Name, '')", "ISNULL(ic10.Name, '')", "Size Order"),
    "Cost": ("CAST(AVG(ISNULL(base.UnitCost, 0)) AS DECIMAL(18,2))", None, "Cost"),
    "MRP": ("CAST(AVG(ISNULL(base.MRP, 0)) AS DECIMAL(18,2))", None, "MRP"),
    "Supplier": ("ISNULL(sup.Name, '')", "ISNULL(sup.Name, '')", "Supplier"),
    "Design No": ("ISNULL(base.Designno, '')", "ISNULL(base.Designno, '')", "Design No"),
    "Avg Rate": (
        "CASE WHEN SUM(base.NetQty) <> 0 THEN SUM(base.NetAmount) / SUM(base.NetQty) ELSE 0 END",
        None,
        "Avg Rate",
    ),
    "Avg Cost": (
        "CASE WHEN SUM(base.NetQty) <> 0 THEN SUM(base.NetCost) / SUM(base.NetQty) ELSE 0 END",
        None,
        "Avg Cost",
    ),
    "EmpLookup": ("ISNULL(emp.ShortName, '')", "ISNULL(emp.ShortName, '')", "EmpLookup"),
    "Employee": ("ISNULL(emp.Name, '')", "ISNULL(emp.Name, '')", "Employee"),
    "Star": ("ISNULL(base.StarItemCode, '')", "ISNULL(base.StarItemCode, '')", "Star"),
    "Supplier City": ("ISNULL(scity.Name, '')", "ISNULL(scity.Name, '')", "Supplier City"),
    "CP Range": (price_range_case_sql("base.UnitCost"), price_range_case_sql("base.UnitCost"), "CP Range"),
    "SP Range": (price_range_case_sql("base.UnitRate"), price_range_case_sql("base.UnitRate"), "SP Range"),
}

VALUES_COLUMN_DEFS = {
    "Net Amount": ("SUM(base.NetAmount)", "Net Amount"),
    "Sale Qty": ("SUM(base.SaleQty)", "Sale Qty"),
    "Sale Amount": ("SUM(base.SaleAmount)", "Sale Amount"),
    "Ret Qty": ("SUM(base.RetQty)", "Ret Qty"),
    "Ret Amount": ("SUM(base.RetAmount)", "Ret Amount"),
    "Net Qty": ("SUM(base.NetQty)", "Net Qty"),
    "Sal DiscAmt": ("SUM(base.SalDiscAmt)", "Sal DiscAmt"),
    "Sal FDiscAmt": ("SUM(base.SalFDiscAmt)", "Sal FDiscAmt"),
    "Act SalAmt": ("SUM(base.ActSalAmt)", "Act SalAmt"),
}

PAYMODE_MAP = {
    "CASH": 1,
    "CARD": 2,
    "CREDIT": 3,
    "CHEQUE": 4,
    "OTHER": 5,
}


class MISSalesStatementViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> Sales Statement (SALES REPORT).
    Aggregates Sales & Sales Return lines joined with StockMas and GANESHSSRETAIL masters.
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                data = {
                    "locations": fetch_active_locations(cur),
                    "item_types": fetch_active_master_rows(cur, "ItemTypeMas"),
                    "products": fetch_active_master_rows(cur, "ProductMas"),
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "suppliers": fetch_active_master_rows(cur, "SupplierMas"),
                    "tax_types": fetch_active_master_rows(cur, "TaxTypeMas"),
                    "floors": fetch_active_master_rows(cur, "FloorMas"),
                    "employees": fetch_active_master_rows(cur, "EmployeeMas"),
                    "categories": fetch_all_category_lookups(cur),
                    "barcode_types": ["BATCH", "UNIQUE"],
                    "sales_types": ["ALL", "CASH", "CARD", "CREDIT", "CHEQUE", "OTHER"],
                }
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _build_query_and_run(self, d):
        from_str = f"{d['from_date']} 00:00:00"
        to_str = f"{d['to_date']} 23:59:59"

        selected_headers = [h for h in (d.get("headers") or []) if h in HEADER_COLUMN_DEFS]
        if not selected_headers:
            selected_headers = ["Product"]

        selected_values = [v for v in (d.get("values_headers") or []) if v in VALUES_COLUMN_DEFS]
        if not selected_values:
            selected_values = ["Net Amount", "Net Qty"]

        where_clauses = []
        where_params = []

        if d.get("location_code"):
            where_clauses.append("base.LocationCode = ?")
            where_params.append(d["location_code"])
        if d.get("item_type_code"):
            where_clauses.append("pm.ItemTypeCode = ?")
            where_params.append(d["item_type_code"])
        if d.get("product_code"):
            where_clauses.append("base.ProductCode = ?")
            where_params.append(d["product_code"])
        if d.get("item_code"):
            where_clauses.append("base.ItemCode = ?")
            where_params.append(d["item_code"])
        if d.get("company_code"):
            where_clauses.append("base.CompanyCode = ?")
            where_params.append(d["company_code"])
        if d.get("supplier_code"):
            where_clauses.append("base.SupplierCode = ?")
            where_params.append(d["supplier_code"])
        if d.get("tax_type_code"):
            where_clauses.append("base.SalesTax1Code = ?")
            where_params.append(d["tax_type_code"])

        cat_filters = [
            ("brand_code", "base.ItemCategoryCode1"),
            ("type_code", "base.ItemCategoryCode2"),
            ("style_code", "base.ItemCategoryCode3"),
            ("pattern_code", "base.ItemCategoryCode4"),
            ("color_code", "base.ItemCategoryCode5"),
            ("hsn_code", "base.ItemCategoryCode6"),
            ("floor_code", "base.ItemCategoryCode7"),
            ("section_code", "base.ItemCategoryCode8"),
            ("section_group_code", "base.ItemCategoryCode9"),
            ("size_order_code", "base.ItemCategoryCode10"),
        ]
        for key, col in cat_filters:
            if d.get(key):
                where_clauses.append(f"{col} = ?")
                where_params.append(d[key])

        if d.get("floor_mas_code"):
            where_clauses.append("emp.FloorCode = ?")
            where_params.append(d["floor_mas_code"])

        sales_type = (d.get("sales_type") or "").upper()
        if sales_type and sales_type != "ALL" and sales_type in PAYMODE_MAP:
            where_clauses.append("base.PayModeType = ?")
            where_params.append(PAYMODE_MAP[sales_type])

        if d.get("sp_from") is not None:
            where_clauses.append("base.UnitRate >= ?")
            where_params.append(float(d["sp_from"]))
        if d.get("sp_to") is not None:
            where_clauses.append("base.UnitRate <= ?")
            where_params.append(float(d["sp_to"]))

        if d.get("barcode_type"):
            where_clauses.append("UPPER(ISNULL(base.BarcodeType, '')) = UPPER(?)")
            where_params.append(d["barcode_type"])
        if d.get("barcode"):
            where_clauses.append("ISNULL(base.Barcode, '') LIKE ?")
            where_params.append(f"%{d['barcode'].strip()}%")

        if d.get("emp_from") is not None:
            where_clauses.append("base.EmpCode >= ?")
            where_params.append(d["emp_from"])
        if d.get("emp_to") is not None:
            where_clauses.append("base.EmpCode <= ?")
            where_params.append(d["emp_to"])

        if d.get("manual_bill"):
            where_clauses.append("ISNULL(base.AutoOrManual, 0) = 1")

        where_sql = ("WHERE " + " AND ".join(where_clauses)) if where_clauses else ""

        select_parts = []
        group_parts = []
        output_cols = []

        for h in selected_headers:
            sel_expr, grp_expr, col_name = HEADER_COLUMN_DEFS[h]
            select_parts.append(f"{sel_expr} AS [{col_name}]")
            if grp_expr:
                group_parts.append(grp_expr)
            output_cols.append({"key": col_name, "label": col_name, "numeric": grp_expr is None})

        for v in selected_values:
            val_expr, col_name = VALUES_COLUMN_DEFS[v]
            select_parts.append(f"{val_expr} AS [{col_name}]")
            output_cols.append({"key": col_name, "label": col_name, "numeric": True})

        include_profit = d.get("profit_mark_up") or d.get("profit_mark_down")
        if include_profit:
            select_parts.append("SUM(base.NetAmount) AS _ProfitNetAmt")
            select_parts.append("SUM(base.NetCost) AS _ProfitNetCost")
            output_cols.append({"key": "Profit %", "label": "Profit %", "numeric": True})

        group_clause = f"GROUP BY {', '.join(group_parts)}" if group_parts else ""
        order_clause = f"ORDER BY {', '.join(group_parts)}" if group_parts else ""

        sql = f"""
            WITH BaseLines AS (
                SELECT
                    tsd.LocationCode,
                    COALESCE(stk.ProductCode, tsd.ProductCode) AS ProductCode,
                    COALESCE(stk.ItemCode, pm_s.ItemCode, 0) AS ItemCode,
                    COALESCE(stk.CompanyCode, tsd.CompanyCode) AS CompanyCode,
                    ISNULL(stk.SupplierCode, 0) AS SupplierCode,
                    tsd.SalesTax1Code,
                    ISNULL(tsd.SalesMan1Code, 0) AS EmpCode,
                    ISNULL(ts.PayModeType, 1) AS PayModeType,
                    ISNULL(tsd.AutoOrManual, 0) AS AutoOrManual,
                    ISNULL(tsd.Barcode, '') AS Barcode,
                    ISNULL(tsd.BarcodeType, '') AS BarcodeType,
                    ISNULL(stk.Designno, '') AS Designno,
                    ISNULL(stk.StarItemCode, CAST(tsd.StarItem AS VARCHAR(25))) AS StarItemCode,
                    ISNULL(stk.ItemCategoryCode1, 0) AS ItemCategoryCode1,
                    ISNULL(stk.ItemCategoryCode2, 0) AS ItemCategoryCode2,
                    ISNULL(stk.ItemCategoryCode3, 0) AS ItemCategoryCode3,
                    ISNULL(stk.ItemCategoryCode4, 0) AS ItemCategoryCode4,
                    ISNULL(stk.ItemCategoryCode5, 0) AS ItemCategoryCode5,
                    ISNULL(stk.ItemCategoryCode6, 0) AS ItemCategoryCode6,
                    ISNULL(stk.ItemCategoryCode7, 0) AS ItemCategoryCode7,
                    ISNULL(stk.ItemCategoryCode8, 0) AS ItemCategoryCode8,
                    ISNULL(stk.ItemCategoryCode9, 0) AS ItemCategoryCode9,
                    ISNULL(stk.ItemCategoryCode10, 0) AS ItemCategoryCode10,
                    ISNULL(stk.LandedCost, 0) AS UnitCost,
                    ISNULL(stk.MRP, 0) AS MRP,
                    ISNULL(stk.SaleRate, ISNULL(tsd.SoldRate, tsd.Rate)) AS UnitRate,
                    ISNULL(tsd.TotalQty - tsd.LastBit, 0) AS SaleQty,
                    ISNULL(tsd.NetAmount + tsd.BillRoundOff, 0) AS SaleAmount,
                    CAST(0 AS DECIMAL(18,5)) AS RetQty,
                    CAST(0 AS DECIMAL(18,5)) AS RetAmount,
                    ISNULL(tsd.TotalQty - tsd.LastBit, 0) AS NetQty,
                    ISNULL(tsd.NetAmount + tsd.BillRoundOff, 0) AS NetAmount,
                    ISNULL(tsd.SaleDiscAmt, 0) AS SalDiscAmt,
                    ISNULL(tsd.FixedDiscAmt + tsd.FinalDiscAmt, 0) AS SalFDiscAmt,
                    ISNULL(tsd.Amount, 0) AS ActSalAmt,
                    ISNULL(tsd.TotalQty - tsd.LastBit, 0) * ISNULL(stk.LandedCost, 0) AS NetCost
                FROM Trans_Sales_Det tsd WITH (NOLOCK)
                INNER JOIN Trans_Sales_Mas ts WITH (NOLOCK)
                    ON tsd.EntryID = ts.EntryID AND tsd.LocationCode = ts.LocationCode
                LEFT JOIN StockMas stk WITH (NOLOCK)
                    ON tsd.Barcode = stk.Barcode AND tsd.LocationCode = stk.LocationCode
                LEFT JOIN GANESHSSRETAIL..ProductMas pm_s WITH (NOLOCK)
                    ON pm_s.Code = COALESCE(stk.ProductCode, tsd.ProductCode)
                WHERE ISNULL(tsd.Cancel, 0) = 0 AND ISNULL(ts.Cancel, 0) = 0
                  AND tsd.EntryDate >= ? AND tsd.EntryDate <= ?

                UNION ALL

                SELECT
                    trd.LocationCode,
                    COALESCE(stk.ProductCode, trd.ProductCode) AS ProductCode,
                    COALESCE(stk.ItemCode, pm_r.ItemCode, 0) AS ItemCode,
                    COALESCE(stk.CompanyCode, trd.CompanyCode) AS CompanyCode,
                    ISNULL(stk.SupplierCode, 0) AS SupplierCode,
                    trd.SalesTax1Code,
                    ISNULL(trd.SalesMan1Code, 0) AS EmpCode,
                    1 AS PayModeType,
                    ISNULL(trd.AutoOrManual, 0) AS AutoOrManual,
                    ISNULL(trd.Barcode, '') AS Barcode,
                    ISNULL(trd.BarcodeType, '') AS BarcodeType,
                    ISNULL(stk.Designno, '') AS Designno,
                    ISNULL(stk.StarItemCode, CAST(trd.StarItem AS VARCHAR(25))) AS StarItemCode,
                    ISNULL(stk.ItemCategoryCode1, 0) AS ItemCategoryCode1,
                    ISNULL(stk.ItemCategoryCode2, 0) AS ItemCategoryCode2,
                    ISNULL(stk.ItemCategoryCode3, 0) AS ItemCategoryCode3,
                    ISNULL(stk.ItemCategoryCode4, 0) AS ItemCategoryCode4,
                    ISNULL(stk.ItemCategoryCode5, 0) AS ItemCategoryCode5,
                    ISNULL(stk.ItemCategoryCode6, 0) AS ItemCategoryCode6,
                    ISNULL(stk.ItemCategoryCode7, 0) AS ItemCategoryCode7,
                    ISNULL(stk.ItemCategoryCode8, 0) AS ItemCategoryCode8,
                    ISNULL(stk.ItemCategoryCode9, 0) AS ItemCategoryCode9,
                    ISNULL(stk.ItemCategoryCode10, 0) AS ItemCategoryCode10,
                    ISNULL(stk.LandedCost, 0) AS UnitCost,
                    ISNULL(stk.MRP, 0) AS MRP,
                    ISNULL(stk.SaleRate, trd.Rate) AS UnitRate,
                    CAST(0 AS DECIMAL(18,5)) AS SaleQty,
                    CAST(0 AS DECIMAL(18,5)) AS SaleAmount,
                    ISNULL(trd.TotalQty - trd.LastBit, 0) AS RetQty,
                    ISNULL(trd.NetAmount + trd.BillRoundOff, 0) AS RetAmount,
                    -ISNULL(trd.TotalQty - trd.LastBit, 0) AS NetQty,
                    -ISNULL(trd.NetAmount + trd.BillRoundOff, 0) AS NetAmount,
                    -ISNULL(trd.SaleDiscAmt, 0) AS SalDiscAmt,
                    -ISNULL(trd.FixedDiscAmt + trd.FinalDiscAmt, 0) AS SalFDiscAmt,
                    -ISNULL(trd.Amount, 0) AS ActSalAmt,
                    -ISNULL(trd.TotalQty - trd.LastBit, 0) * ISNULL(stk.LandedCost, 0) AS NetCost
                FROM Trans_SalesReturn_Det trd WITH (NOLOCK)
                INNER JOIN Trans_SalesReturn_Mas trm WITH (NOLOCK)
                    ON trd.EntryID = trm.EntryID AND trd.LocationCode = trm.LocationCode
                LEFT JOIN StockMas stk WITH (NOLOCK)
                    ON trd.Barcode = stk.Barcode AND trd.LocationCode = stk.LocationCode
                LEFT JOIN GANESHSSRETAIL..ProductMas pm_r WITH (NOLOCK)
                    ON pm_r.Code = COALESCE(stk.ProductCode, trd.ProductCode)
                WHERE ISNULL(trd.Cancel, 0) = 0 AND ISNULL(trm.Cancel, 0) = 0
                  AND trd.EntryDate >= ? AND trd.EntryDate <= ?
            )
            SELECT {', '.join(select_parts)}
            FROM BaseLines base
            LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = base.ProductCode
            LEFT JOIN GANESHSSRETAIL..ItemMas im WITH (NOLOCK) ON im.Code = COALESCE(NULLIF(base.ItemCode, 0), pm.ItemCode)
            LEFT JOIN GANESHSSRETAIL..SupplierMas sup WITH (NOLOCK) ON sup.Code = base.SupplierCode
            LEFT JOIN GANESHSSRETAIL..CityMas scity WITH (NOLOCK) ON scity.Code = sup.CityCode
            LEFT JOIN GANESHSSRETAIL..EmployeeMas emp WITH (NOLOCK) ON emp.Code = base.EmpCode
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas1 ic1 WITH (NOLOCK) ON ic1.Code = base.ItemCategoryCode1
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas2 ic2 WITH (NOLOCK) ON ic2.Code = base.ItemCategoryCode2
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas3 ic3 WITH (NOLOCK) ON ic3.Code = base.ItemCategoryCode3
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas4 ic4 WITH (NOLOCK) ON ic4.Code = base.ItemCategoryCode4
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas5 ic5 WITH (NOLOCK) ON ic5.Code = base.ItemCategoryCode5
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas6 ic6 WITH (NOLOCK) ON ic6.Code = base.ItemCategoryCode6
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas7 ic7 WITH (NOLOCK) ON ic7.Code = base.ItemCategoryCode7
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas8 ic8 WITH (NOLOCK) ON ic8.Code = base.ItemCategoryCode8
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas9 ic9 WITH (NOLOCK) ON ic9.Code = base.ItemCategoryCode9
            LEFT JOIN GANESHSSRETAIL..ItemCategoryMas10 ic10 WITH (NOLOCK) ON ic10.Code = base.ItemCategoryCode10
            {where_sql}
            {group_clause}
            {order_clause}
        """

        params = [from_str, to_str, from_str, to_str] + where_params
        rows = []
        totals = {col["key"]: 0.0 for col in output_cols if col["numeric"]}

        with get_tran_connection() as conn:
            cur = conn.cursor()
            cur.execute(sql, params)
            col_names = [desc[0] for desc in cur.description]
            for raw in cur.fetchall():
                rec = dict(zip(col_names, raw))
                row_obj = {}
                for col in output_cols:
                    k = col["key"]
                    if k == "Profit %":
                        net_amt = to_dec(rec.get("_ProfitNetAmt"))
                        net_cost = to_dec(rec.get("_ProfitNetCost"))
                        denom = net_cost if d.get("profit_mark_up") else net_amt
                        pct = ((net_amt - net_cost) / denom * Decimal("100")) if denom != 0 else Decimal("0")
                        row_obj[k] = float(round(pct, 2))
                    elif col["numeric"]:
                        val = float(round(to_dec(rec.get(k)), 2))
                        row_obj[k] = val
                        if k in VALUES_COLUMN_DEFS:
                            totals[k] = round(totals.get(k, 0.0) + val, 2)
                    else:
                        row_obj[k] = str(rec.get(k) or "")
                rows.append(row_obj)

        return {"columns": output_cols, "rows": rows, "totals": totals, "count": len(rows)}

    @action(detail=False, methods=["post"], url_path="generate")
    def generate(self, request):
        ser = SalesStatementFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._build_query_and_run(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = SalesStatementFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            res = self._build_query_and_run(d)
            headers = [c["label"] for c in res["columns"]]
            keys = [c["key"] for c in res["columns"]]
            row_arrays = [[r.get(k, "") for k in keys] for r in res["rows"]]
            raw_name = (d.get("file_name") or "SalesStatement").strip()
            if not raw_name.lower().endswith(".csv"):
                raw_name = f"{raw_name}.csv"
            return build_csv_response(raw_name, headers, row_arrays)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
