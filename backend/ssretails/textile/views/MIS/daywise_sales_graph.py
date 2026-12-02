from datetime import datetime
from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.daywise_sales_graph import (
    DaywiseSalesGraphFilterSerializer,
    DaywiseSalesGraphGroupItemsSerializer,
)
from textile.views.MIS._helpers import (
    CATEGORY_SLOT_META,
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

GROUP_BY_META = {
    "LocationCode": ("Location", "LocationMas", "tsd.LocationCode", "ISNULL(lm.Name, 'UNKNOWN')"),
    "CompanyCode": ("Company", "CompanyMas", "COALESCE(stk.CompanyCode, tsd.CompanyCode)", "ISNULL(cm.Name, 'UNKNOWN')"),
    "ProductCode": ("Product", "ProductMas", "COALESCE(stk.ProductCode, tsd.ProductCode)", "ISNULL(pm.Name, 'UNKNOWN')"),
    "ItemCode": ("Item", "ItemMas", "COALESCE(stk.ItemCode, pm.ItemCode, 0)", "ISNULL(im.Name, 'UNKNOWN')"),
}
for _idx, _key, _label, _tbl, _col in CATEGORY_SLOT_META:
    GROUP_BY_META[_col] = (
        _label,
        _tbl,
        f"ISNULL(stk.{_col}, 0)",
        f"ISNULL(ic{_idx}.Name, 'UNASSIGNED')",
    )

CHART_NAME_TO_INT = {"Line": 0, "Bar": 1, "Area": 2, "Pie": 3}
CHART_INT_TO_NAME = {v: k for k, v in CHART_NAME_TO_INT.items()}


class MISDaywiseSalesGraphViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> Day Wise Sales Graph.
    Reads/writes user defaults in DlyGraphSaleSettings (GANESHSSRETAIL)
    and aggregates hourly sales series from Trans_Sales_Det (GANESHSSRETAILTRAN).
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        user_code = int(request.query_params.get("user_code") or 1)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                data = {
                    "locations": fetch_active_locations(cur),
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "products": fetch_active_master_rows(cur, "ProductMas"),
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                    "categories": fetch_all_category_lookups(cur),
                    "group_by_options": [
                        {"value": k, "label": v[0]} for k, v in GROUP_BY_META.items()
                    ],
                    "chart_types": ["Line", "Bar", "Area", "Pie"],
                    "default_settings": None,
                }
                cur.execute(
                    "SELECT TOP 1 UserCode, TimeFrom, TimeTo, Interval, GroupBy, ChartType, "
                    "LocationCode, CompanyCode, ProductCode, ItemCode, "
                    "ItemCategoryCode1, ItemCategoryCode2, ItemCategoryCode3, ItemCategoryCode4, "
                    "ItemCategoryCode5, ItemCategoryCode6, ItemCategoryCode7, ItemCategoryCode8, "
                    "ItemCategoryCode9, ItemCategoryCode10 "
                    "FROM DlyGraphSaleSettings WITH (NOLOCK) WHERE UserCode = ?",
                    [user_code],
                )
                row = cur.fetchone()
                if row:
                    data["default_settings"] = {
                        "user_code": row[0],
                        "time_from": row[1].strftime("%H:%M") if row[1] else "08:00",
                        "time_to": row[2].strftime("%H:%M") if row[2] else "23:59",
                        "interval": int(row[3] or 1),
                        "group_by": row[4] or "",
                        "chart_view_type": CHART_INT_TO_NAME.get(row[5], "Line"),
                        "location_code": row[6],
                        "company_code": row[7],
                        "product_code": row[8],
                        "item_code": row[9],
                        "item_category_code1": row[10],
                        "item_category_code2": row[11],
                        "item_category_code3": row[12],
                        "item_category_code4": row[13],
                        "item_category_code5": row[14],
                        "item_category_code6": row[15],
                        "item_category_code7": row[16],
                        "item_category_code8": row[17],
                        "item_category_code9": row[18],
                        "item_category_code10": row[19],
                    }
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="group_items")
    def group_items(self, request):
        ser = DaywiseSalesGraphGroupItemsSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        gb = (ser.validated_data.get("group_by") or "").strip()
        if gb not in GROUP_BY_META:
            return Response({"items": []})
        table_name = GROUP_BY_META[gb][1]
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                items = (
                    fetch_active_locations(cur)
                    if table_name == "LocationMas"
                    else fetch_active_master_rows(cur, table_name)
                )
            return Response({"items": items})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _save_default_settings(self, d):
        user_code = d.get("user_code") or 1
        t_from = datetime.combine(datetime(1900, 1, 1), d["time_from"])
        t_to = datetime.combine(datetime(1900, 1, 1), d["time_to"])
        chart_int = CHART_NAME_TO_INT.get(d.get("chart_view_type", "Line"), 0)

        vals = [
            t_from,
            t_to,
            d.get("interval", 1),
            d.get("group_by") or "",
            chart_int,
            d.get("location_code"),
            d.get("company_code"),
            d.get("product_code"),
            d.get("item_code"),
            d.get("item_category_code1"),
            d.get("item_category_code2"),
            d.get("item_category_code3"),
            d.get("item_category_code4"),
            d.get("item_category_code5"),
            d.get("item_category_code6"),
            d.get("item_category_code7"),
            d.get("item_category_code8"),
            d.get("item_category_code9"),
            d.get("item_category_code10"),
        ]
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute("SELECT COUNT(*) FROM DlyGraphSaleSettings WHERE UserCode = ?", [user_code])
            exists = cur.fetchone()[0] > 0
            if exists:
                cur.execute(
                    "UPDATE DlyGraphSaleSettings SET "
                    "TimeFrom=?, TimeTo=?, Interval=?, GroupBy=?, ChartType=?, "
                    "LocationCode=?, CompanyCode=?, ProductCode=?, ItemCode=?, "
                    "ItemCategoryCode1=?, ItemCategoryCode2=?, ItemCategoryCode3=?, ItemCategoryCode4=?, "
                    "ItemCategoryCode5=?, ItemCategoryCode6=?, ItemCategoryCode7=?, ItemCategoryCode8=?, "
                    "ItemCategoryCode9=?, ItemCategoryCode10=? WHERE UserCode=?",
                    vals + [user_code],
                )
            else:
                cur.execute(
                    "INSERT INTO DlyGraphSaleSettings ("
                    "UserCode, TimeFrom, TimeTo, Interval, GroupBy, ChartType, "
                    "LocationCode, CompanyCode, ProductCode, ItemCode, "
                    "ItemCategoryCode1, ItemCategoryCode2, ItemCategoryCode3, ItemCategoryCode4, "
                    "ItemCategoryCode5, ItemCategoryCode6, ItemCategoryCode7, ItemCategoryCode8, "
                    "ItemCategoryCode9, ItemCategoryCode10"
                    ") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    [user_code] + vals,
                )
            conn.commit()

    def _run_graph(self, d):
        if d.get("save_default"):
            self._save_default_settings(d)

        date_as_on = d["date_as_on"]
        t_from = d["time_from"]
        t_to = d["time_to"]
        interval = max(int(d.get("interval") or 1), 1)
        group_by = (d.get("group_by") or "").strip()
        selected_codes = d.get("selected_codes") or []

        from_dt = f"{date_as_on} {t_from.strftime('%H:%M:%S')}"
        to_dt = f"{date_as_on} {t_to.strftime('%H:%M:%S')}"

        if group_by in GROUP_BY_META:
            series_col = GROUP_BY_META[group_by][3]
            code_expr = GROUP_BY_META[group_by][2]
        else:
            series_col = "'All Sales'"
            code_expr = None

        where_parts = [
            "ISNULL(tsd.Cancel, 0) = 0",
            "ISNULL(ts.Cancel, 0) = 0",
            "tsd.EntryDate >= ?",
            "tsd.EntryDate <= ?",
            "CAST(COALESCE(tsd.EntryTime, ts.EntryTime, tsd.EntryDate) AS TIME) >= ?",
            "CAST(COALESCE(tsd.EntryTime, ts.EntryTime, tsd.EntryDate) AS TIME) <= ?",
        ]
        params = [
            f"{date_as_on} 00:00:00",
            f"{date_as_on} 23:59:59",
            t_from.strftime("%H:%M:%S"),
            t_to.strftime("%H:%M:%S"),
        ]

        if code_expr and selected_codes:
            placeholders = ", ".join("?" for _ in selected_codes)
            where_parts.append(f"{code_expr} IN ({placeholders})")
            params.extend(selected_codes)

        filter_cols = [
            ("location_code", "tsd.LocationCode"),
            ("company_code", "COALESCE(stk.CompanyCode, tsd.CompanyCode)"),
            ("product_code", "COALESCE(stk.ProductCode, tsd.ProductCode)"),
            ("item_code", "COALESCE(stk.ItemCode, pm.ItemCode, 0)"),
        ]
        for idx in range(1, 11):
            filter_cols.append((f"item_category_code{idx}", f"stk.ItemCategoryCode{idx}"))

        for key, expr in filter_cols:
            if d.get(key):
                where_parts.append(f"{expr} = ?")
                params.append(d[key])

        sql = f"""
            SELECT
                DATEPART(HOUR, COALESCE(tsd.EntryTime, ts.EntryTime, tsd.EntryDate)) AS SaleHour,
                {series_col} AS SeriesName,
                SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0)) AS SalesQty,
                SUM(ISNULL(tsd.NetAmount + tsd.BillRoundOff, 0)) AS SalesAmount
            FROM Trans_Sales_Det tsd WITH (NOLOCK)
            INNER JOIN Trans_Sales_Mas ts WITH (NOLOCK)
                ON tsd.EntryID = ts.EntryID AND tsd.LocationCode = ts.LocationCode
            LEFT JOIN StockMas stk WITH (NOLOCK)
                ON tsd.Barcode = stk.Barcode AND tsd.LocationCode = stk.LocationCode
            LEFT JOIN GANESHSSRETAIL..LocationMas lm WITH (NOLOCK) ON lm.Code = tsd.LocationCode
            LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = COALESCE(stk.CompanyCode, tsd.CompanyCode)
            LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = COALESCE(stk.ProductCode, tsd.ProductCode)
            LEFT JOIN GANESHSSRETAIL..ItemMas im WITH (NOLOCK) ON im.Code = COALESCE(stk.ItemCode, pm.ItemCode, 0)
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
            GROUP BY DATEPART(HOUR, COALESCE(tsd.EntryTime, ts.EntryTime, tsd.EntryDate)), {series_col}
            ORDER BY SaleHour, SeriesName
        """

        start_hr = t_from.hour
        end_hr = t_to.hour
        if end_hr < start_hr:
            end_hr = 23

        buckets = []
        h = start_hr
        while h <= end_hr:
            b_end = min(h + interval - 1, 23)
            buckets.append(
                {
                    "start_hour": h,
                    "end_hour": b_end,
                    "label": f"{h:02d}:00 - {b_end:02d}:59",
                }
            )
            h += interval

        with get_tran_connection() as conn:
            cur = conn.cursor()
            cur.execute(sql, params)
            fetched = cur.fetchall()

        series_map = {}
        tot_qty = Decimal("0")
        tot_amt = Decimal("0")

        for r in fetched:
            sale_hr = int(r[0] or 0)
            s_name = r[1] or "All Sales"
            qty = to_dec(r[2])
            amt = to_dec(r[3])
            tot_qty += qty
            tot_amt += amt

            if s_name not in series_map:
                series_map[s_name] = {
                    b["label"]: {"qty": Decimal("0"), "amount": Decimal("0")}
                    for b in buckets
                }
            for b in buckets:
                if b["start_hour"] <= sale_hr <= b["end_hour"]:
                    series_map[s_name][b["label"]]["qty"] += qty
                    series_map[s_name][b["label"]]["amount"] += amt
                    break

        if not series_map:
            series_map["All Sales"] = {
                b["label"]: {"qty": Decimal("0"), "amount": Decimal("0")}
                for b in buckets
            }

        series_list = []
        rows_out = []
        for s_name, b_dict in series_map.items():
            points = []
            s_qty = Decimal("0")
            s_amt = Decimal("0")
            for b in buckets:
                lbl = b["label"]
                q = b_dict[lbl]["qty"]
                a = b_dict[lbl]["amount"]
                s_qty += q
                s_amt += a
                points.append({"label": lbl, "qty": float(round(q, 2)), "amount": float(round(a, 2))})
                rows_out.append(
                    {"time_slot": lbl, "series": s_name, "sales_qty": float(round(q, 2)), "sales_amount": float(round(a, 2))}
                )
            series_list.append(
                {
                    "name": s_name,
                    "points": points,
                    "total_qty": float(round(s_qty, 2)),
                    "total_amount": float(round(s_amt, 2)),
                }
            )

        return {
            "date_as_on": str(date_as_on),
            "chart_view_type": d.get("chart_view_type", "Line"),
            "buckets": buckets,
            "series": series_list,
            "rows": rows_out,
            "totals": {"sales_qty": float(round(tot_qty, 2)), "sales_amount": float(round(tot_amt, 2))},
        }

    @action(detail=False, methods=["post"], url_path="analyze")
    def analyze(self, request):
        ser = DaywiseSalesGraphFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_graph(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = DaywiseSalesGraphFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            res = self._run_graph(ser.validated_data)
            headers = ["Time Slot", "Series", "Sales Qty", "Sales Amount"]
            row_arrays = [[r["time_slot"], r["series"], r["sales_qty"], r["sales_amount"]] for r in res["rows"]]
            return build_csv_response("DaywiseSalesGraph.csv", headers, row_arrays)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
