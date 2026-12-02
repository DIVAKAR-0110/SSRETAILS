from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.stock_analysis import StockAnalysisFilterSerializer
from textile.views.MIS._helpers import fetch_active_locations
from textile.views.Reports.combine_reports import (
    build_csv_response,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)

INWARD_MAP = {
    "Purchase": "ISNULL(stk.PurQty, 0)",
    "Sales Return": "ISNULL(stk.SalRetQty, 0)",
    "Festival Inward": "ISNULL(stk.FestInwardQty, 0)",
    "San Add": "ISNULL(stk.SanAddQty, 0)",
    "Stn Inward": "ISNULL(stk.InwardQty, 0)",
    "Invoice Return": "ISNULL(stk.SalInvRetQty, 0)",
    "Open Stk": "ISNULL(stk.OpeningQty, 0)",
    "Offer": "ISNULL(stk.OfferQty, 0)",
}

OUTWARD_MAP = {
    "Sales": "ISNULL(stk.SalQty, 0)",
    "Purchase Return": "ISNULL(stk.PurRetQty, 0)",
    "San Less": "ISNULL(stk.SanLessQty, 0)",
    "Festival Outward": "ISNULL(stk.FestOutWardQty, 0)",
    "Stn Outward": "ISNULL(stk.OutWardQty, 0)",
    "Approval": "ISNULL(stk.ApprovalQty, 0)",
    "Sales Invoice": "ISNULL(stk.SalInvQty, 0)",
}


class MISStockAnalysisViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> Stock Analysis.
    Evaluates inward/outward stock quantities, valuation (Cost/Sales/Discount),
    hold days, GP/Profit across multi-period date ranges.
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
            return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _run_analysis(self, d):
        location_codes = d.get("location_codes") or []
        date_type = d.get("date_type", "Purchase Date")
        date_ranges = d.get("date_ranges") or []
        inward_sel = [k for k in (d.get("inward_selections") or []) if k in INWARD_MAP]
        outward_sel = [k for k in (d.get("outward_selections") or []) if k in OUTWARD_MAP]
        if not inward_sel and not outward_sel:
            inward_sel = ["Purchase"]
            outward_sel = ["Sales"]

        valuation = d.get("valuation", "Cost Price")
        if valuation == "Sales Price":
            val_rate_expr = "ISNULL(stk.SaleRate, 0)"
        elif valuation == "Discount Rate":
            val_rate_expr = "CASE WHEN ISNULL(stk.SalesDiscountRate,0) > 0 THEN stk.SalesDiscountRate ELSE ISNULL(stk.SaleRate, 0) END"
        else:
            val_rate_expr = "ISNULL(stk.LandedCost, 0)"

        date_col = "ISNULL(stk.PurEntryDate, stk.InvDate)" if date_type == "Purchase Date" else "ISNULL(stk.InvDate, stk.PurEntryDate)"
        location_wise = d.get("location_wise", False)
        view_zero = d.get("view_stock_with_zero", False)

        inward_sum_expr = " + ".join(INWARD_MAP[k] for k in inward_sel) if inward_sel else "0"
        outward_sum_expr = " + ".join(OUTWARD_MAP[k] for k in outward_sel) if outward_sel else "0"

        ranges = date_ranges if date_ranges else [{"from_date": None, "to_date": None}]
        raw_rows = []

        with get_tran_connection() as conn:
            cur = conn.cursor()
            for dr in ranges:
                fd = dr.get("from_date")
                td = dr.get("to_date")
                period_lbl = (
                    f"{fd.strftime('%d/%m/%Y')} - {td.strftime('%d/%m/%Y')}"
                    if fd and td
                    else "All Dates"
                )

                loc_select = "ISNULL(lm.Name, 'UNKNOWN') AS LocationName" if location_wise else "'ALL SELECTED' AS LocationName"
                sql = f"""
                    SELECT
                        {loc_select},
                        ISNULL(pm.Name, 'UNASSIGNED') AS ProductName,
                        SUM({inward_sum_expr}) AS InwardQty,
                        SUM({outward_sum_expr}) AS OutwardQty,
                        SUM(ISNULL(stk.StockQty, 0)) AS CurrentQty,
                        SUM(ISNULL(stk.StockQty, 0) * {val_rate_expr}) AS StockValue,
                        SUM(({outward_sum_expr}) * ISNULL(stk.SaleRate, 0)) AS OutwardSaleVal,
                        SUM(({outward_sum_expr}) * ISNULL(stk.LandedCost, 0)) AS OutwardCostVal,
                        AVG(CAST(DATEDIFF(DAY, {date_col}, GETDATE()) AS FLOAT)) AS AvgHoldDays
                    FROM StockMas stk WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..LocationMas lm WITH (NOLOCK) ON lm.Code = stk.LocationCode
                    LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = stk.ProductCode
                    WHERE 1 = 1
                """
                params = []
                if fd and td:
                    sql += f" AND {date_col} >= ? AND {date_col} <= ?"
                    params.extend([f"{fd} 00:00:00", f"{td} 23:59:59"])
                if location_codes:
                    placeholders = ", ".join("?" for _ in location_codes)
                    sql += f" AND stk.LocationCode IN ({placeholders})"
                    params.extend(location_codes)
                if not view_zero:
                    sql += " AND (ISNULL(stk.StockQty, 0) <> 0 OR ISNULL(stk.PurQty, 0) <> 0)"

                grp = ["ISNULL(pm.Name, 'UNASSIGNED')"]
                if location_wise:
                    grp.insert(0, "ISNULL(lm.Name, 'UNKNOWN')")
                sql += f" GROUP BY {', '.join(grp)} ORDER BY StockValue DESC"

                cur.execute(sql, params)
                for r in cur.fetchall():
                    raw_rows.append((period_lbl, r))

        tot_inw = sum((to_dec(r[1][2]) for r in raw_rows), Decimal("0"))
        tot_out = sum((to_dec(r[1][3]) for r in raw_rows), Decimal("0"))
        tot_cur = sum((to_dec(r[1][4]) for r in raw_rows), Decimal("0"))
        tot_val = sum((to_dec(r[1][5]) for r in raw_rows), Decimal("0"))

        rows_out = []
        tot_profit = Decimal("0")
        for period_lbl, r in raw_rows:
            inw_q = to_dec(r[2])
            out_q = to_dec(r[3])
            cur_q = to_dec(r[4])
            stk_v = to_dec(r[5])
            out_sale = to_dec(r[6])
            out_cost = to_dec(r[7])
            profit = out_sale - out_cost
            gp_pct = (profit / out_sale * Decimal("100")) if out_sale != 0 else Decimal("0")
            hold_days = round(float(r[8] or 0), 1)
            pct_share = (stk_v / tot_val * Decimal("100")) if tot_val > 0 else Decimal("0")
            tot_profit += profit

            rows_out.append(
                {
                    "period": period_lbl,
                    "location": r[0] or "ALL SELECTED",
                    "product": r[1] or "UNASSIGNED",
                    "inward_qty": float(round(inw_q, 2)),
                    "outward_qty": float(round(out_q, 2)),
                    "current_qty": float(round(cur_q, 2)),
                    "stock_value": float(round(stk_v, 2)),
                    "profit": float(round(profit, 2)),
                    "gp_pct": float(round(gp_pct, 2)),
                    "avg_hold_days": hold_days,
                    "pct_share": float(round(pct_share, 2)),
                }
            )

        return {
            "rows": rows_out,
            "totals": {
                "inward_qty": float(round(tot_inw, 2)),
                "outward_qty": float(round(tot_out, 2)),
                "current_qty": float(round(tot_cur, 2)),
                "stock_value": float(round(tot_val, 2)),
                "profit": float(round(tot_profit, 2)),
            },
            "count": len(rows_out),
        }

    @action(detail=False, methods=["post"], url_path="analyze")
    def analyze(self, request):
        ser = StockAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_analysis(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = StockAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            res = self._run_analysis(ser.validated_data)
            headers = ["Period", "Location", "Product", "Inward Qty", "Outward Qty", "Current Qty", "Stock Value", "Profit", "GP %", "Hold Days", "Share %"]
            rows = [
                [r["period"], r["location"], r["product"], r["inward_qty"], r["outward_qty"], r["current_qty"], r["stock_value"], r["profit"], r["gp_pct"], r["avg_hold_days"], r["pct_share"]]
                for r in res["rows"]
            ]
            return build_csv_response("StockAnalysis.csv", headers, rows)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
