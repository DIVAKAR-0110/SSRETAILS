from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.ageing_liquidation import (
    SalesLiquidationFilterSerializer,
    StockAgeingFilterSerializer,
)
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

HEADER_EXPR_MAP = {
    "Barcode": ("ISNULL(stk.Barcode, '')", "ISNULL(stk.Barcode, '')"),
    "Company": ("ISNULL(cm.Name, '')", "ISNULL(cm.Name, '')"),
    "Product": ("ISNULL(pm.Name, '')", "ISNULL(pm.Name, '')"),
    "Item Name": ("ISNULL(im.Name, '')", "ISNULL(im.Name, '')"),
    "Taxtype": ("ISNULL(tt.Name, '')", "ISNULL(tt.Name, '')"),
    "Supplier": ("ISNULL(sup.Name, '')", "ISNULL(sup.Name, '')"),
    "Supplier City": ("ISNULL(scity.Name, '')", "ISNULL(scity.Name, '')"),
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
    "Cp Range": (price_range_case_sql("stk.LandedCost"), price_range_case_sql("stk.LandedCost")),
    "Sp Range": (price_range_case_sql("stk.SaleRate"), price_range_case_sql("stk.SaleRate")),
    "Pur Days": ("AVG(DATEDIFF(DAY, ISNULL(stk.PurEntryDate, stk.InvDate), GETDATE()))", None),
    "Invno": ("ISNULL(stk.Invno, '')", "ISNULL(stk.Invno, '')"),
    "Inv Date": ("CONVERT(VARCHAR(10), stk.InvDate, 103)", "CONVERT(VARCHAR(10), stk.InvDate, 103)"),
    "Pur Date": ("CONVERT(VARCHAR(10), stk.PurEntryDate, 103)", "CONVERT(VARCHAR(10), stk.PurEntryDate, 103)"),
    "Design No": ("ISNULL(stk.Designno, '')", "ISNULL(stk.Designno, '')"),
}

JOINS_SQL = """
    LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = stk.CompanyCode
    LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = stk.ProductCode
    LEFT JOIN GANESHSSRETAIL..ItemMas im WITH (NOLOCK) ON im.Code = COALESCE(NULLIF(stk.ItemCode, 0), pm.ItemCode)
    LEFT JOIN GANESHSSRETAIL..TaxTypeMas tt WITH (NOLOCK) ON tt.Code = stk.SalesTax1Code
    LEFT JOIN GANESHSSRETAIL..SupplierMas sup WITH (NOLOCK) ON sup.Code = stk.SupplierCode
    LEFT JOIN GANESHSSRETAIL..CityMas scity WITH (NOLOCK) ON scity.Code = sup.CityCode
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


def fetch_days_report_lookups():
    """Shared lookup payload for Stock Ageing and Sales Liquidation Reports."""
    with get_mas_connection() as conn:
        cur = conn.cursor()
        return {
            "locations": fetch_active_locations(cur),
            "companies": fetch_active_master_rows(cur, "CompanyMas"),
            "item_types": fetch_active_master_rows(cur, "ItemTypeMas"),
            "products": fetch_active_master_rows(cur, "ProductMas"),
            "items": fetch_active_master_rows(cur, "ItemMas"),
            "suppliers": fetch_active_master_rows(cur, "SupplierMas"),
            "tax_types": fetch_active_master_rows(cur, "TaxTypeMas"),
            "categories": fetch_all_category_lookups(cur),
        }


def build_common_where(d, headers_set):
    """Build parameterized SQL WHERE clauses for Stock Ageing / Sales Liquidation."""
    where_parts = ["1 = 1"]
    params = []

    eq_filters = [
        ("location_code", "stk.LocationCode"),
        ("company_code", "stk.CompanyCode"),
        ("item_type_code", "pm.ItemTypeCode"),
        ("product_code", "stk.ProductCode"),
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
    ]
    for key, expr in eq_filters:
        if d.get(key):
            where_parts.append(f"{expr} = ?")
            params.append(d[key])

    if d.get("c_qty_from") and float(d["c_qty_from"]) != 0:
        where_parts.append("ISNULL(stk.StockQty, 0) >= ?")
        params.append(float(d["c_qty_from"]))
    if d.get("c_qty_to") and float(d["c_qty_to"]) != 0:
        where_parts.append("ISNULL(stk.StockQty, 0) <= ?")
        params.append(float(d["c_qty_to"]))

    if "Inc Negative" not in headers_set:
        where_parts.append("ISNULL(stk.StockQty, 0) >= 0")

    return where_parts, params


class MISStockAgeingViewSet(viewsets.ViewSet):
    """ViewSet for MIS -> Stock Ageing Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            return Response(fetch_days_report_lookups())
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _run_ageing(self, d):
        raw_headers = d.get("headers") or []
        headers_set = set(raw_headers)
        sel_headers = [h for h in raw_headers if h in HEADER_EXPR_MAP]
        if not sel_headers:
            sel_headers = ["Product"]

        days = sorted({int(x) for x in (d.get("days_list") or [30, 60, 90, 180]) if int(x) > 0})
        if not days:
            days = [30, 60, 90]

        brackets = []
        prev = 0
        for b in days:
            lbl = f"{prev}-{b} Days" if prev > 0 else f"0-{b} Days"
            brackets.append((prev, b, lbl))
            prev = b + 1
        brackets.append((prev, 999999, f">{days[-1]} Days"))

        val_expr = "ISNULL(stk.SaleRate, 0)" if d.get("value_type") == "Sales Price Value" else "ISNULL(stk.LandedCost, 0)"
        age_expr = "DATEDIFF(DAY, ISNULL(stk.PurEntryDate, stk.InvDate), GETDATE())"

        where_parts, params = build_common_where(d, headers_set)
        where_parts.append("ISNULL(stk.StockQty, 0) <> 0")

        select_cols = []
        grp_cols = []
        out_cols = []
        for h in sel_headers:
            sel, grp = HEADER_EXPR_MAP[h]
            select_cols.append(f"{sel} AS [{h}]")
            if grp:
                grp_cols.append(grp)
            out_cols.append({"key": h, "label": h, "numeric": grp is None})

        show_val = d.get("show_value", False)
        for lo, hi, lbl in brackets:
            select_cols.append(
                f"SUM(CASE WHEN {age_expr} BETWEEN {lo} AND {hi} THEN ISNULL(stk.StockQty, 0) ELSE 0 END) AS [{lbl} Qty]"
            )
            out_cols.append({"key": f"{lbl} Qty", "label": f"{lbl} Qty", "numeric": True})
            if show_val:
                select_cols.append(
                    f"SUM(CASE WHEN {age_expr} BETWEEN {lo} AND {hi} THEN ISNULL(stk.StockQty, 0) * {val_expr} ELSE 0 END) AS [{lbl} Val]"
                )
                out_cols.append({"key": f"{lbl} Val", "label": f"{lbl} Val", "numeric": True})

        select_cols.append("SUM(ISNULL(stk.StockQty, 0)) AS [Total Qty]")
        out_cols.append({"key": "Total Qty", "label": "Total Qty", "numeric": True})
        if show_val:
            select_cols.append(f"SUM(ISNULL(stk.StockQty, 0) * {val_expr}) AS [Total Value]")
            out_cols.append({"key": "Total Value", "label": "Total Value", "numeric": True})

        grp_sql = f"GROUP BY {', '.join(grp_cols)}" if grp_cols else ""
        ord_sql = f"ORDER BY {', '.join(grp_cols)}" if grp_cols else ""

        sql = f"""
            SELECT TOP 1000 {', '.join(select_cols)}
            FROM StockMas stk WITH (NOLOCK)
            {JOINS_SQL}
            WHERE {' AND '.join(where_parts)}
            {grp_sql}
            {ord_sql}
        """

        rows = []
        with get_tran_connection() as conn:
            cur = conn.cursor()
            cur.execute(sql, params)
            c_names = [desc[0] for desc in cur.description]
            for raw in cur.fetchall():
                rec = dict(zip(c_names, raw))
                obj = {}
                for c in out_cols:
                    k = c["key"]
                    obj[k] = float(round(to_dec(rec.get(k)), 2)) if c["numeric"] else str(rec.get(k) or "")
                rows.append(obj)

        totals = {
            c["key"]: round(sum(float(r.get(c["key"], 0) or 0) for r in rows), 2)
            for c in out_cols
            if c["numeric"]
        }
        return {"columns": out_cols, "rows": rows, "totals": totals, "count": len(rows)}

    @action(detail=False, methods=["post"], url_path="generate")
    def generate(self, request):
        ser = StockAgeingFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_ageing(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = StockAgeingFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            res = self._run_ageing(ser.validated_data)
            headers = [c["label"] for c in res["columns"]]
            keys = [c["key"] for c in res["columns"]]
            return build_csv_response("StockAgeingReport.csv", headers, [[r.get(k, "") for k in keys] for r in res["rows"]])
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class MISSalesLiquidationViewSet(viewsets.ViewSet):
    """ViewSet for MIS -> Sales Liquidation Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            return Response(fetch_days_report_lookups())
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _run_liquidation(self, d):
        raw_headers = d.get("headers") or []
        headers_set = set(raw_headers)
        sel_headers = [h for h in raw_headers if h in HEADER_EXPR_MAP]
        if not sel_headers:
            sel_headers = ["Product"]

        days = sorted({int(x) for x in (d.get("days_list") or [30, 60, 90]) if int(x) > 0})
        if not days:
            days = [30, 60, 90]

        liq_type = d.get("liquidation_type", "Percentage")
        show_qty = liq_type in ("Qty", "Both")
        show_pct = liq_type in ("Percentage", "Both")

        where_parts, params = build_common_where(d, headers_set)
        if d.get("pur_from_date"):
            where_parts.append("ISNULL(stk.PurEntryDate, stk.InvDate) >= ?")
            params.append(f"{d['pur_from_date']} 00:00:00")
        if d.get("pur_to_date"):
            where_parts.append("ISNULL(stk.PurEntryDate, stk.InvDate) <= ?")
            params.append(f"{d['pur_to_date']} 23:59:59")
        where_parts.append("ISNULL(stk.PurQty, 0) > 0")

        select_cols = []
        grp_cols = []
        out_cols = []
        for h in sel_headers:
            sel, grp = HEADER_EXPR_MAP[h]
            select_cols.append(f"{sel} AS [{h}]")
            if grp:
                grp_cols.append(grp)
            out_cols.append({"key": h, "label": h, "numeric": grp is None})

        select_cols.extend([
            "SUM(ISNULL(stk.PurQty, 0)) AS [Pur Qty]",
            "SUM(ISNULL(stk.SalQty, 0)) AS [Sold Qty]",
            "SUM(ISNULL(stk.StockQty, 0)) AS [Balance Qty]",
        ])
        out_cols.extend([
            {"key": "Pur Qty", "label": "Pur Qty", "numeric": True},
            {"key": "Sold Qty", "label": "Sold Qty", "numeric": True},
            {"key": "Balance Qty", "label": "Balance Qty", "numeric": True},
        ])

        for day_lim in days:
            select_cols.append(
                f"SUM(CASE WHEN ISNULL(sb.FirstSaleDays, 999999) <= {day_lim} THEN ISNULL(stk.SalQty, 0) ELSE 0 END) AS [_D{day_lim}Qty]"
            )
            if show_qty:
                out_cols.append({"key": f"{day_lim}D Qty", "label": f"<= {day_lim}D Qty", "numeric": True})
            if show_pct:
                out_cols.append({"key": f"{day_lim}D %", "label": f"<= {day_lim}D %", "numeric": True})

        out_cols.append({"key": "Liq %", "label": "Liq %", "numeric": True})

        grp_sql = f"GROUP BY {', '.join(grp_cols)}" if grp_cols else ""
        ord_sql = f"ORDER BY {', '.join(grp_cols)}" if grp_cols else ""

        sql = f"""
            WITH SaleLag AS (
                SELECT tsd.Barcode, tsd.LocationCode,
                       MIN(DATEDIFF(DAY, ISNULL(s.PurEntryDate, s.InvDate), tsd.EntryDate)) AS FirstSaleDays
                FROM Trans_Sales_Det tsd WITH (NOLOCK)
                INNER JOIN StockMas s WITH (NOLOCK)
                    ON s.Barcode = tsd.Barcode AND s.LocationCode = tsd.LocationCode
                WHERE ISNULL(tsd.Cancel, 0) = 0
                GROUP BY tsd.Barcode, tsd.LocationCode
            )
            SELECT TOP 1000 {', '.join(select_cols)}
            FROM StockMas stk WITH (NOLOCK)
            LEFT JOIN SaleLag sb ON sb.Barcode = stk.Barcode AND sb.LocationCode = stk.LocationCode
            {JOINS_SQL}
            WHERE {' AND '.join(where_parts)}
            {grp_sql}
            {ord_sql}
        """

        rows = []
        with get_tran_connection() as conn:
            cur = conn.cursor()
            cur.execute(sql, params)
            c_names = [desc[0] for desc in cur.description]
            for raw in cur.fetchall():
                rec = dict(zip(c_names, raw))
                pur_q = to_dec(rec.get("Pur Qty"))
                sold_q = to_dec(rec.get("Sold Qty"))
                bal_q = to_dec(rec.get("Balance Qty"))

                obj = {}
                for h in sel_headers:
                    _, grp = HEADER_EXPR_MAP[h]
                    obj[h] = float(round(to_dec(rec.get(h)), 2)) if grp is None else str(rec.get(h) or "")
                obj["Pur Qty"] = float(round(pur_q, 2))
                obj["Sold Qty"] = float(round(sold_q, 2))
                obj["Balance Qty"] = float(round(bal_q, 2))

                for day_lim in days:
                    dq = to_dec(rec.get(f"_D{day_lim}Qty"))
                    if show_qty:
                        obj[f"{day_lim}D Qty"] = float(round(dq, 2))
                    if show_pct:
                        obj[f"{day_lim}D %"] = float(round((dq / pur_q * Decimal("100")) if pur_q > 0 else Decimal("0"), 2))
                obj["Liq %"] = float(round((sold_q / pur_q * Decimal("100")) if pur_q > 0 else Decimal("0"), 2))
                rows.append(obj)

        totals = {
            "Pur Qty": round(sum(r["Pur Qty"] for r in rows), 2),
            "Sold Qty": round(sum(r["Sold Qty"] for r in rows), 2),
            "Balance Qty": round(sum(r["Balance Qty"] for r in rows), 2),
        }
        return {"columns": out_cols, "rows": rows, "totals": totals, "count": len(rows)}

    @action(detail=False, methods=["post"], url_path="generate")
    def generate(self, request):
        ser = SalesLiquidationFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_liquidation(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = SalesLiquidationFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            res = self._run_liquidation(ser.validated_data)
            headers = [c["label"] for c in res["columns"]]
            keys = [c["key"] for c in res["columns"]]
            return build_csv_response("SalesLiquidationReport.csv", headers, [[r.get(k, "") for k in keys] for r in res["rows"]])
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
