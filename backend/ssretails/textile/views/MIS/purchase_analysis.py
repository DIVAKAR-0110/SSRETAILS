from decimal import Decimal
import math
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.purchase_analysis import PurchaseAnalysisFilterSerializer
from textile.views.MIS._helpers import (
    CATEGORY_SLOT_META,
    fetch_active_master_rows,
    fetch_all_category_lookups,
)
from textile.views.Reports.combine_reports import (
    build_csv_response,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)

COL_OPTION_TO_CAT = {label: (idx, tbl, col) for idx, _, label, tbl, col in CATEGORY_SLOT_META}


def _apply_round_multiple(val, multiple):
    if multiple and multiple > 0:
        return Decimal(math.ceil(float(val) / float(multiple))) * multiple
    return val


class MISPurchaseAnalysisViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> Purchase Analysis.
    Connects to SPTRANS_PURCHASEANALYSIS_MAS, Trans_PurchaseAnalysis_Mas/_Det/_Col_Det,
    StockMas, and Trans_Sales_Det.
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                mas_data = {
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "suppliers": fetch_active_master_rows(cur, "SupplierMas"),
                    "categories": fetch_all_category_lookups(cur),
                }
            with get_tran_connection() as tconn:
                tcur = tconn.cursor()
                tcur.execute(
                    "SELECT DISTINCT Name FROM Trans_PurchaseAnalysis_Mas WITH (NOLOCK) "
                    "WHERE ISNULL(Cancel, 0) = 0 AND ISNULL(Name, '') <> '' ORDER BY Name"
                )
                presets = [r[0] for r in tcur.fetchall()]

            mas_data["presets"] = presets
            mas_data["columns_options"] = [label for _, _, label, _, _ in CATEGORY_SLOT_META]
            return Response(mas_data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="load_preset")
    def load_preset(self, request):
        name = (request.query_params.get("name") or "").strip()
        if not name:
            return Response({"error": "Preset name required"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT TOP 1 LocationCode, Name, ItemCode, CompanyCode, SupplierCode, "
                    "ItemCategoryCode1, ItemCategoryCode2, ItemCategoryCode3, ItemCategoryCode4, ItemCategoryCode5, "
                    "ItemCategoryCode6, ItemCategoryCode7, ItemCategoryCode8, ItemCategoryCode9, ItemCategoryCode10, "
                    "SalesPeriodFrom, SalesPeriodTo, BaseStock, IncrPercent, RangeSelection, RangeFrom, RangeTo, "
                    "MultiplesOf, ColumnSelected, DisplayNegative, Remarks "
                    "FROM Trans_PurchaseAnalysis_Mas WITH (NOLOCK) WHERE Name = ? AND ISNULL(Cancel, 0) = 0",
                    [name],
                )
                r = cur.fetchone()
                if not r:
                    return Response({"error": "Preset not found"}, status=status.HTTP_404_NOT_FOUND)

                preset = {
                    "location_code": r[0],
                    "name": r[1],
                    "item_code": r[2] or None,
                    "company_code": r[3] or None,
                    "supplier_code": r[4] or None,
                    "ignore_company": (r[3] or 0) == 0,
                    "ignore_supplier": (r[4] or 0) == 0,
                    "sales_from": r[15].strftime("%Y-%m-%d") if r[15] else "2025-07-01",
                    "sales_to": r[16].strftime("%Y-%m-%d") if r[16] else "2026-12-01",
                    "base_stock": float(to_dec(r[17])),
                    "incr_percent": float(to_dec(r[18])),
                    "range_selection": bool(r[19]),
                    "range_from": float(to_dec(r[20])),
                    "range_to": float(to_dec(r[21])),
                    "multiples_of": float(to_dec(r[22])),
                    "column_selected": r[23] or "Section",
                    "display_negative": bool(r[24]),
                    "remarks": r[25] or "",
                }
                for idx in range(1, 11):
                    val = r[4 + idx] or 0
                    preset[f"cat{idx}"] = val or None
                    preset[f"ignore_cat{idx}"] = val == 0

                cur.execute(
                    "SELECT ItemCategoryCode, Ratio FROM Trans_PurchaseAnalysisCol_Det WITH (NOLOCK) WHERE Name = ?",
                    [name],
                )
                col_ratios = [{"category_code": cr[0], "ratio": float(to_dec(cr[1]))} for cr in cur.fetchall()]

            return Response({"preset": preset, "col_ratios": col_ratios})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _build_stock_where(self, d, alias="stk"):
        where_parts = ["1 = 1"]
        params = []
        if d.get("item_code"):
            where_parts.append(f"COALESCE(NULLIF({alias}.ItemCode, 0), pm.ItemCode) = ?")
            params.append(d["item_code"])
        if not d.get("ignore_company") and d.get("company_code"):
            where_parts.append(f"{alias}.CompanyCode = ?")
            params.append(d["company_code"])
        if not d.get("ignore_supplier") and d.get("supplier_code"):
            where_parts.append(f"{alias}.SupplierCode = ?")
            params.append(d["supplier_code"])
        for idx in range(1, 11):
            if not d.get(f"ignore_cat{idx}") and d.get(f"cat{idx}"):
                where_parts.append(f"{alias}.ItemCategoryCode{idx} = ?")
                params.append(d[f"cat{idx}"])
        if d.get("range_selection"):
            where_parts.append(f"ISNULL({alias}.SaleRate, 0) BETWEEN ? AND ?")
            params.extend([float(d.get("range_from") or 0), float(d.get("range_to") or 0)])
        return where_parts, params

    @action(detail=False, methods=["post"], url_path="load_priority")
    def load_priority(self, request):
        ser = PurchaseAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        col_lbl = d.get("column_selected") or "Section"
        if col_lbl not in COL_OPTION_TO_CAT:
            col_lbl = "Section"
        _, tbl_name, _ = COL_OPTION_TO_CAT[col_lbl]

        try:
            with get_mas_connection() as mconn:
                mcur = mconn.cursor()
                cat_rows = fetch_active_master_rows(mcur, tbl_name)
                default_ratio = round(100.0 / len(cat_rows), 2) if cat_rows else 0.0
                col_priorities = [
                    {"category_code": c["Code"], "name": c["Name"], "ratio": default_ratio}
                    for c in cat_rows
                ]

            where_parts, params = self._build_stock_where(d, alias="stk")
            sql = f"""
                SELECT TOP 60
                    CAST(COALESCE(stk.ProductCode, 0) AS VARCHAR(20)) + '|' +
                    CONVERT(VARCHAR(10), ISNULL(stk.CompanyCode, 0)) AS RowKey,
                    ISNULL(pm.Name, 'UNASSIGNED') AS ProductName,
                    SUM(ISNULL(stk.StockQty, 0)) AS CurrentQty
                FROM StockMas stk WITH (NOLOCK)
                LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = stk.ProductCode
                WHERE {' AND '.join(where_parts)}
                GROUP BY stk.ProductCode, stk.CompanyCode, ISNULL(pm.Name, 'UNASSIGNED')
                ORDER BY ProductName
            """
            row_priorities = []
            with get_tran_connection() as tconn:
                tcur = tconn.cursor()
                tcur.execute(sql, params)
                for r in tcur.fetchall():
                    row_priorities.append(
                        {
                            "key": r[0],
                            "label": r[1] or "UNASSIGNED",
                            "range": f"{d.get('range_from', 0)}-{d.get('range_to', 0)}" if d.get("range_selection") else "",
                            "priority": 1.0,
                            "current_qty": float(round(to_dec(r[2]), 2)),
                        }
                    )

            return Response({"col_priorities": col_priorities, "row_priorities": row_priorities})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _compute_suggestions(self, d):
        fd = d.get("sales_from") or "2025-07-01"
        td = d.get("sales_to") or "2026-12-01"
        base_stock = to_dec(d.get("base_stock"))
        incr_pct = to_dec(d.get("incr_percent"))
        multiples = to_dec(d.get("multiples_of"))
        display_neg = d.get("display_negative", False)

        where_parts, params = self._build_stock_where(d, alias="stk")

        sales_where = ["ISNULL(tsd.Cancel, 0) = 0", "ISNULL(ts.Cancel, 0) = 0"] + where_parts[1:]
        sales_params = [f"{fd} 00:00:00", f"{td} 23:59:59"] + params

        with get_tran_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                f"""
                SELECT ISNULL(pm.Name, 'UNASSIGNED') AS ProductName,
                       SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0)) AS PeriodSalesQty
                FROM Trans_Sales_Det tsd WITH (NOLOCK)
                INNER JOIN Trans_Sales_Mas ts WITH (NOLOCK)
                    ON tsd.EntryID = ts.EntryID AND tsd.LocationCode = ts.LocationCode
                LEFT JOIN StockMas stk WITH (NOLOCK)
                    ON tsd.Barcode = stk.Barcode AND tsd.LocationCode = stk.LocationCode
                LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK)
                    ON pm.Code = COALESCE(stk.ProductCode, tsd.ProductCode)
                WHERE tsd.EntryDate >= ? AND tsd.EntryDate <= ? AND {' AND '.join(sales_where)}
                GROUP BY ISNULL(pm.Name, 'UNASSIGNED')
                """,
                sales_params,
            )
            sales_by_prod = {r[0]: to_dec(r[1]) for r in cur.fetchall()}

            cur.execute(
                f"""
                SELECT ISNULL(pm.Name, 'UNASSIGNED') AS ProductName,
                       SUM(ISNULL(stk.StockQty, 0)) AS CurrentStock
                FROM StockMas stk WITH (NOLOCK)
                LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = stk.ProductCode
                WHERE {' AND '.join(where_parts)}
                GROUP BY ISNULL(pm.Name, 'UNASSIGNED')
                """,
                params,
            )
            stock_by_prod = {r[0]: to_dec(r[1]) for r in cur.fetchall()}

        total_period_sales = sum(sales_by_prod.values(), Decimal("0"))
        total_current_stock = sum(stock_by_prod.values(), Decimal("0"))
        eff_base = base_stock if base_stock > 0 else total_period_sales
        total_required = eff_base * (Decimal("1") + incr_pct / Decimal("100"))
        total_suggested = total_required - total_current_stock
        if multiples > 0 and total_suggested > 0:
            total_suggested = _apply_round_multiple(total_suggested, multiples)

        all_prods = sorted(set(sales_by_prod.keys()) | set(stock_by_prod.keys()))
        row_prio_map = {rp["label"]: to_dec(rp.get("priority", 1)) for rp in (d.get("row_priorities") or [])}
        consider_prio = d.get("consider_assigned_priority", False) and bool(row_prio_map)

        weight_sum = sum(
            (row_prio_map.get(p, Decimal("0")) if consider_prio else Decimal("1"))
            for p in all_prods
        ) or Decimal("1")

        rows = []
        for p in all_prods:
            p_sale = sales_by_prod.get(p, Decimal("0"))
            c_stk = stock_by_prod.get(p, Decimal("0"))
            if base_stock > 0:
                w = row_prio_map.get(p, Decimal("0")) if consider_prio else Decimal("1")
                req = (total_required * w / weight_sum)
            else:
                req = p_sale * (Decimal("1") + incr_pct / Decimal("100"))
            sugg = req - c_stk
            if multiples > 0 and sugg > 0:
                sugg = _apply_round_multiple(sugg, multiples)
            if not display_neg and sugg < 0:
                sugg = Decimal("0")
            rows.append(
                {
                    "product": p,
                    "period_sales_qty": float(round(p_sale, 2)),
                    "required_qty": float(round(req, 2)),
                    "current_stock": float(round(c_stk, 2)),
                    "suggested_qty": float(round(sugg, 2)),
                }
            )

        return {
            "summary": {
                "base_stock": float(round(eff_base, 2)),
                "period_sales_qty": float(round(total_period_sales, 2)),
                "required_qty": float(round(total_required, 2)),
                "current_stock": float(round(total_current_stock, 2)),
                "suggested": float(round(max(total_suggested, Decimal("0")) if not display_neg else total_suggested, 2)),
            },
            "rows": rows,
            "count": len(rows),
        }

    @action(detail=False, methods=["post"], url_path="analyze")
    def analyze(self, request):
        ser = PurchaseAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._compute_suggestions(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save_preset")
    def save_preset(self, request):
        ser = PurchaseAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        name = (d.get("name") or "").strip()
        if not name:
            return Response({"error": "Save As name is required."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            res = self._compute_suggestions(d)
            s = res["summary"]
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    """
                    DECLARE @ERR INT = 0;
                    EXEC SPTRANS_PURCHASEANALYSIS_MAS
                        @LOCATIONCODE=?, @NAME=?, @ITEMCODE=?, @COMPANYCODE=?, @SUPPLIERCODE=?,
                        @ITEMCATEGORYCODE1=?, @ITEMCATEGORYCODE2=?, @ITEMCATEGORYCODE3=?,
                        @ITEMCATEGORYCODE4=?, @ITEMCATEGORYCODE5=?, @ITEMCATEGORYCODE6=?,
                        @ITEMCATEGORYCODE7=?, @ITEMCATEGORYCODE8=?, @ITEMCATEGORYCODE9=?,
                        @ITEMCATEGORYCODE10=?, @SALESPERIODFROM=?, @SALESPERIODTO=?,
                        @BASESTOCK=?, @PERIODSALESQTY=?, @REQUIREDQTY=?, @CURRENTSTOCK=?,
                        @SUGGESSTED=?, @INCRPERCENT=?, @RANGESELECTION=?, @RANGEFROM=?,
                        @RANGETO=?, @MULTIPLESOF=?, @COLUMNSELECTED=?, @DISPLAYNEGATIVE=?,
                        @SYSTEMNAME=?, @USERID=?, @REMARKS=?, @ERR=@ERR OUT;
                    SELECT @ERR;
                    """,
                    [
                        d.get("location_code") or 4,
                        name,
                        d.get("item_code") or 0,
                        0 if d.get("ignore_company") else (d.get("company_code") or 0),
                        0 if d.get("ignore_supplier") else (d.get("supplier_code") or 0),
                        *[0 if d.get(f"ignore_cat{i}") else (d.get(f"cat{i}") or 0) for i in range(1, 11)],
                        f"{d.get('sales_from')} 00:00:00" if d.get("sales_from") else None,
                        f"{d.get('sales_to')} 23:59:59" if d.get("sales_to") else None,
                        s["base_stock"],
                        s["period_sales_qty"],
                        s["required_qty"],
                        s["current_stock"],
                        s["suggested"],
                        float(d.get("incr_percent") or 0),
                        1 if d.get("range_selection") else 0,
                        float(d.get("range_from") or 0),
                        float(d.get("range_to") or 0),
                        float(d.get("multiples_of") or 0),
                        d.get("column_selected") or "",
                        1 if d.get("display_negative") else 0,
                        "WEB",
                        d.get("user_code") or 1,
                        d.get("remarks") or "",
                    ],
                )
                for idx, cp in enumerate(d.get("col_priorities") or [], start=1):
                    cur.execute(
                        "INSERT INTO Trans_PurchaseAnalysisCol_Det "
                        "(LocationCode, Name, EntryOrderID, ItemCode, ItemCategoryCode, Ratio, Cancel, Verified, Edited, Uploaded) "
                        "VALUES (?, ?, ?, ?, ?, ?, 0, 1, 0, 0)",
                        [d.get("location_code") or 4, name, idx, d.get("item_code") or 0, cp["category_code"], float(cp["ratio"])],
                    )
                conn.commit()
            return Response({"status": "saved", "name": name})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = PurchaseAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            res = self._compute_suggestions(ser.validated_data)
            headers = ["Product", "Period Sales Qty", "Required Qty", "Current Stock", "Suggested Qty"]
            rows = [[r["product"], r["period_sales_qty"], r["required_qty"], r["current_stock"], r["suggested_qty"]] for r in res["rows"]]
            return build_csv_response("PurchaseAnalysisSuggestions.csv", headers, rows)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
