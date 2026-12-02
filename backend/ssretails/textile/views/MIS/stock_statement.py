from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.stock_statement import StockStatementFilterSerializer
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

HEADER_DEFS = {
    "Barcode": ("ISNULL(stk.Barcode, '')", "ISNULL(stk.Barcode, '')"),
    "Brand": ("ISNULL(ic1.Name, '')", "ISNULL(ic1.Name, '')"),
    "Type": ("ISNULL(ic2.Name, '')", "ISNULL(ic2.Name, '')"),
    "Style": ("ISNULL(ic3.Name, '')", "ISNULL(ic3.Name, '')"),
    "Pattern": ("ISNULL(ic4.Name, '')", "ISNULL(ic4.Name, '')"),
    "Color": ("ISNULL(ic5.Name, '')", "ISNULL(ic5.Name, '')"),
    "Hsn Code": ("ISNULL(ic6.Name, '')", "ISNULL(ic6.Name, '')"),
    "Floor": ("ISNULL(ic7.Name, '')", "ISNULL(ic7.Name, '')"),
    "Section": ("ISNULL(ic8.Name, '')", "ISNULL(ic8.Name, '')"),
    "Section Group": ("ISNULL(ic9.Name, '')", "ISNULL(ic9.Name, '')"),
    "Size Order": ("ISNULL(ic10.Name, '')", "ISNULL(ic10.Name, '')"),
    "InvNo": ("ISNULL(stk.Invno, '')", "ISNULL(stk.Invno, '')"),
    "Inv Date": ("CONVERT(VARCHAR(10), stk.InvDate, 103)", "CONVERT(VARCHAR(10), stk.InvDate, 103)"),
    "MRP": ("CAST(AVG(ISNULL(stk.MRP, 0)) AS DECIMAL(18,2))", None),
    "Design No": ("ISNULL(stk.Designno, '')", "ISNULL(stk.Designno, '')"),
    "Supplier": ("ISNULL(sup.Name, '')", "ISNULL(sup.Name, '')"),
    "Sp Range": (price_range_case_sql("stk.SaleRate"), price_range_case_sql("stk.SaleRate")),
    "Cp Range": (price_range_case_sql("stk.LandedCost"), price_range_case_sql("stk.LandedCost")),
    "Product Name": ("ISNULL(pm.Name, '')", "ISNULL(pm.Name, '')"),
    "ItemName": ("ISNULL(im.Name, '')", "ISNULL(im.Name, '')"),
    "Pur Date": ("CONVERT(VARCHAR(10), stk.PurEntryDate, 103)", "CONVERT(VARCHAR(10), stk.PurEntryDate, 103)"),
    "Pur Days": ("AVG(DATEDIFF(DAY, ISNULL(stk.PurEntryDate, stk.InvDate), GETDATE()))", None),
    "Agent": ("ISNULL(agt.Name, '')", "ISNULL(agt.Name, '')"),
    "Supplier City": ("ISNULL(scity.Name, '')", "ISNULL(scity.Name, '')"),
    "Sup Group": ("ISNULL(sgrp.Name, '')", "ISNULL(sgrp.Name, '')"),
    "InvAmt": ("SUM(ISNULL(stk.PurQty, 0) * ISNULL(stk.PurRate, 0))", None),
}

INWARD_COLS = {
    "Opening Qty": "SUM(ISNULL(stk.OpeningQty, 0))",
    "Purchase": "SUM(ISNULL(stk.PurQty, 0))",
    "Sales Ret": "SUM(ISNULL(stk.SalRetQty, 0))",
    "Sales Inv Ret": "SUM(ISNULL(stk.SalInvRetQty, 0))",
    "San Add": "SUM(ISNULL(stk.SanAddQty, 0))",
    "STN In": "SUM(ISNULL(stk.InwardQty, 0))",
    "Fes In": "SUM(ISNULL(stk.FestInwardQty, 0))",
}

OUTWARD_COLS = {
    "Purchase Ret": "SUM(ISNULL(stk.PurRetQty, 0))",
    "Sales": "SUM(ISNULL(stk.SalQty, 0))",
    "Sales Invoice": "SUM(ISNULL(stk.SalInvQty, 0))",
    "San Less": "SUM(ISNULL(stk.SanLessQty, 0))",
    "STN Out": "SUM(ISNULL(stk.OutWardQty, 0))",
    "Fes Out": "SUM(ISNULL(stk.FestOutWardQty, 0))",
    "Approval": "SUM(ISNULL(stk.ApprovalQty, 0))",
}

RATE_COLS = {
    "Pur.Rate": "AVG(ISNULL(stk.PurRate, 0))",
    "Net Sal.Rate": "AVG(CASE WHEN ISNULL(stk.SalesDiscountRate,0) > 0 THEN stk.SalesDiscountRate ELSE ISNULL(stk.SaleRate, 0) END)",
    "Fd.Rate": "AVG(ISNULL(stk.FixedSaleDiscountRate, 0))",
    "Pur.Value": "SUM(ISNULL(stk.StockQty, 0) * ISNULL(stk.LandedCost, 0))",
    "Sal.Value": "SUM(ISNULL(stk.StockQty, 0) * ISNULL(stk.SaleRate, 0))",
}


class MISStockStatementViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> Stock Statement (STOCK REPORT).
    Queries StockMas joined with GANESHSSRETAIL master tables.
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                data = {
                    "locations": fetch_active_locations(cur),
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "item_types": fetch_active_master_rows(cur, "ItemTypeMas"),
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                    "suppliers": fetch_active_master_rows(cur, "SupplierMas"),
                    "tax_types": fetch_active_master_rows(cur, "TaxTypeMas"),
                    "supplier_cities": fetch_active_master_rows(cur, "CityMas"),
                    "supplier_groups": fetch_active_master_rows(cur, "GroupMas"),
                    "agents": fetch_active_master_rows(cur, "AgentMas"),
                    "categories": fetch_all_category_lookups(cur),
                }
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _run_statement(self, d):
        selected_headers = [h for h in (d.get("headers") or []) if h in HEADER_DEFS]
        if not selected_headers:
            selected_headers = ["Product Name"]

        qty_opts = set(d.get("qty_options") or [])
        inward_opts = [o for o in (d.get("inward_options") or []) if o in INWARD_COLS]
        outward_opts = [o for o in (d.get("outward_options") or []) if o in OUTWARD_COLS]
        rate_opts = d.get("rate_options") or []

        where_parts = ["1 = 1"]
        params = []

        simple_filters = [
            ("location_code", "stk.LocationCode"),
            ("company_code", "stk.CompanyCode"),
            ("item_type_code", "pm.ItemTypeCode"),
            ("item_code", "COALESCE(NULLIF(stk.ItemCode, 0), pm.ItemCode)"),
            ("supplier_code", "stk.SupplierCode"),
            ("tax_type_code", "stk.SalesTax1Code"),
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
            ("supplier_group_code", "sup.GroupCode"),
            ("agent_code", "sup.AgentCode"),
        ]
        for key, expr in simple_filters:
            if d.get(key):
                where_parts.append(f"{expr} = ?")
                params.append(d[key])

        if d.get("invoice_no"):
            where_parts.append("ISNULL(stk.Invno, '') LIKE ?")
            params.append(f"%{d['invoice_no'].strip()}%")
        if d.get("design_no"):
            where_parts.append("ISNULL(stk.Designno, '') LIKE ?")
            params.append(f"%{d['design_no'].strip()}%")

        if d.get("cp_from") is not None:
            where_parts.append("ISNULL(stk.LandedCost, 0) >= ?")
            params.append(float(d["cp_from"]))
        if d.get("cp_to") is not None:
            where_parts.append("ISNULL(stk.LandedCost, 0) <= ?")
            params.append(float(d["cp_to"]))
        if d.get("sp_from") is not None:
            where_parts.append("ISNULL(stk.SaleRate, 0) >= ?")
            params.append(float(d["sp_from"]))
        if d.get("sp_to") is not None:
            where_parts.append("ISNULL(stk.SaleRate, 0) <= ?")
            params.append(float(d["sp_to"]))

        if d.get("age_days_from"):
            where_parts.append("DATEDIFF(DAY, ISNULL(stk.PurEntryDate, stk.InvDate), GETDATE()) >= ?")
            params.append(d["age_days_from"])
        if d.get("age_days_to"):
            where_parts.append("DATEDIFF(DAY, ISNULL(stk.PurEntryDate, stk.InvDate), GETDATE()) <= ?")
            params.append(d["age_days_to"])

        if d.get("c_qty_from"):
            where_parts.append("ISNULL(stk.StockQty, 0) >= ?")
            params.append(float(d["c_qty_from"]))
        if d.get("c_qty_to"):
            where_parts.append("ISNULL(stk.StockQty, 0) <= ?")
            params.append(float(d["c_qty_to"]))

        if d.get("purchase_from_enabled") and d.get("purchase_from_date"):
            where_parts.append("ISNULL(stk.PurEntryDate, stk.InvDate) >= ?")
            params.append(f"{d['purchase_from_date']} 00:00:00")
        if d.get("purchase_to_enabled") and d.get("purchase_to_date"):
            where_parts.append("ISNULL(stk.PurEntryDate, stk.InvDate) <= ?")
            params.append(f"{d['purchase_to_date']} 23:59:59")

        if "Only Negative" in qty_opts or "Only Negavite" in qty_opts:
            where_parts.append("ISNULL(stk.StockQty, 0) < 0")
        elif "Zero" in qty_opts:
            where_parts.append("ISNULL(stk.StockQty, 0) = 0")
        elif "Zero Movement Stock" in qty_opts:
            where_parts.append("ISNULL(stk.SalQty, 0) = 0 AND ISNULL(stk.StockQty, 0) > 0")
        elif "Only C.Qty" in qty_opts:
            where_parts.append("ISNULL(stk.StockQty, 0) > 0")

        select_parts = []
        group_parts = []
        cols = []

        for h in selected_headers:
            sel_expr, grp_expr = HEADER_DEFS[h]
            select_parts.append(f"{sel_expr} AS [{h}]")
            if grp_expr:
                group_parts.append(grp_expr)
            cols.append({"key": h, "label": h, "numeric": grp_expr is None})

        for opt in inward_opts:
            select_parts.append(f"{INWARD_COLS[opt]} AS [{opt}]")
            cols.append({"key": opt, "label": opt, "numeric": True})

        for opt in outward_opts:
            select_parts.append(f"{OUTWARD_COLS[opt]} AS [{opt}]")
            cols.append({"key": opt, "label": opt, "numeric": True})

        select_parts.append("SUM(ISNULL(stk.StockQty, 0)) AS [Closing Qty]")
        cols.append({"key": "Closing Qty", "label": "Closing Qty", "numeric": True})

        for r_opt in rate_opts:
            if r_opt in RATE_COLS:
                select_parts.append(f"{RATE_COLS[r_opt]} AS [{r_opt}]")
                cols.append({"key": r_opt, "label": r_opt, "numeric": True})

        include_profit = ("Profit %" in rate_opts) or d.get("profit_mark_up") or d.get("profit_mark_down")
        select_parts.append("SUM(ISNULL(stk.StockQty, 0) * ISNULL(stk.LandedCost, 0)) AS _CostVal")
        select_parts.append("SUM(ISNULL(stk.StockQty, 0) * ISNULL(stk.SaleRate, 0)) AS _SaleVal")
        if include_profit:
            cols.append({"key": "Profit %", "label": "Profit %", "numeric": True})
        if "Percentage" in qty_opts:
            cols.append({"key": "Qty %", "label": "Qty %", "numeric": True})

        group_sql = f"GROUP BY {', '.join(group_parts)}" if group_parts else ""
        order_sql = f"ORDER BY {', '.join(group_parts)}" if group_parts else ""

        sql = f"""
            SELECT TOP 1000
                {', '.join(select_parts)}
            FROM StockMas stk WITH (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = stk.ProductCode
            LEFT JOIN GANESHSSRETAIL..ItemMas im WITH (NOLOCK) ON im.Code = COALESCE(NULLIF(stk.ItemCode, 0), pm.ItemCode)
            LEFT JOIN GANESHSSRETAIL..SupplierMas sup WITH (NOLOCK) ON sup.Code = stk.SupplierCode
            LEFT JOIN GANESHSSRETAIL..CityMas scity WITH (NOLOCK) ON scity.Code = sup.CityCode
            LEFT JOIN GANESHSSRETAIL..GroupMas sgrp WITH (NOLOCK) ON sgrp.Code = sup.GroupCode
            LEFT JOIN GANESHSSRETAIL..AgentMas agt WITH (NOLOCK) ON agt.Code = sup.AgentCode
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
            WHERE {' AND '.join(where_parts)}
            {group_sql}
            {order_sql}
        """

        with get_tran_connection() as conn:
            cur = conn.cursor()
            cur.execute(sql, params)
            col_names = [desc[0] for desc in cur.description]
            raw_rows = [dict(zip(col_names, r)) for r in cur.fetchall()]

        total_closing = sum((to_dec(r.get("Closing Qty")) for r in raw_rows), Decimal("0"))
        rows_out = []
        tot_pur_val = Decimal("0")
        tot_sal_val = Decimal("0")

        for rec in raw_rows:
            obj = {}
            c_qty = to_dec(rec.get("Closing Qty"))
            cost_val = to_dec(rec.get("_CostVal"))
            sale_val = to_dec(rec.get("_SaleVal"))
            tot_pur_val += cost_val
            tot_sal_val += sale_val

            for c in cols:
                k = c["key"]
                if k == "Profit %":
                    denom = cost_val if d.get("profit_mark_up") else sale_val
                    pct = ((sale_val - cost_val) / denom * Decimal("100")) if denom != 0 else Decimal("0")
                    obj[k] = float(round(pct, 2))
                elif k == "Qty %":
                    qpct = (c_qty / total_closing * Decimal("100")) if total_closing != 0 else Decimal("0")
                    obj[k] = float(round(qpct, 2))
                elif c["numeric"]:
                    obj[k] = float(round(to_dec(rec.get(k)), 2))
                else:
                    obj[k] = str(rec.get(k) or "")
            rows_out.append(obj)

        return {
            "columns": cols,
            "rows": rows_out,
            "totals": {
                "closing_qty": float(round(total_closing, 2)),
                "pur_value": float(round(tot_pur_val, 2)),
                "sal_value": float(round(tot_sal_val, 2)),
            },
            "count": len(rows_out),
        }

    @action(detail=False, methods=["post"], url_path="generate")
    def generate(self, request):
        ser = StockStatementFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_statement(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = StockStatementFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            res = self._run_statement(d)
            headers = [c["label"] for c in res["columns"]]
            keys = [c["key"] for c in res["columns"]]
            rows = [[r.get(k, "") for k in keys] for r in res["rows"]]
            fn = (d.get("file_name") or "StockReport").strip()
            if not fn.lower().endswith(".csv"):
                fn = f"{fn}.csv"
            return build_csv_response(fn, headers, rows)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
