from datetime import datetime
from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.purchaseorder_analysis import PurchaseOrderAnalysisFilterSerializer
from textile.views.MIS._helpers import fetch_active_locations
from textile.views.Reports.combine_reports import (
    build_csv_response,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)


class MISPurchaseOrderAnalysisViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> PurchaseOrder Analysis.
    Mirrors SPPURCHSEORDERANALYSIS across Trans_PurchaseOrder_Mas,
    Trans_PurchaseOrder_Det, and Trans_PurchaseOrderSize_Det.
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

    def _run_po_analysis(self, d):
        location_codes = d.get("location_codes") or []
        date_ranges = d.get("date_ranges") or []
        if not date_ranges:
            today = datetime.now().date()
            date_ranges = [{"from_date": today.replace(day=1), "to_date": today}]

        pct_on = d.get("percentage_on", "Qty")
        raw_rows = []

        with get_tran_connection() as conn:
            cur = conn.cursor()
            for dr in date_ranges:
                fd, td = dr["from_date"], dr["to_date"]
                period_lbl = f"{fd.strftime('%d/%m/%Y')} - {td.strftime('%d/%m/%Y')}"

                sql = """
                    SELECT
                        ISNULL(lm.Name, 'UNKNOWN') AS LocationName,
                        ISNULL(pm.Name, 'UNASSIGNED') AS ProductName,
                        COUNT(DISTINCT pom.EntryID) AS Orders,
                        SUM(COALESCE(
                            CASE WHEN ISNULL(psd.Mtrs, 0) = 0 THEN psd.Qty ELSE psd.Qty * psd.Mtrs END,
                            CASE WHEN ISNULL(pod.Mtrs, 0) = 0 THEN pod.Qty ELSE pod.Qty * pod.Mtrs END,
                            0
                        )) AS OrderQty,
                        SUM(COALESCE(psd.RecvdQty, pod.RecvdQty, 0)) AS RecvdQty,
                        SUM(COALESCE(psd.Qty * psd.NetRate, pod.Amount, 0)) AS OrderAmount
                    FROM Trans_PurchaseOrder_Mas pom WITH (NOLOCK)
                    INNER JOIN Trans_PurchaseOrder_Det pod WITH (NOLOCK)
                        ON pod.EntryID = pom.EntryID AND pod.LocationCode = pom.LocationCode
                    LEFT JOIN Trans_PurchaseOrderSize_Det psd WITH (NOLOCK)
                        ON psd.EntryID = pom.EntryID AND psd.LocationCode = pom.LocationCode
                        AND psd.MasEntryOrderID = pod.EntryOrderID AND ISNULL(psd.Cancel, 0) = 0
                    LEFT JOIN GANESHSSRETAIL..LocationMas lm WITH (NOLOCK) ON lm.Code = pom.LocationCode
                    LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = pod.ProductCode
                    WHERE ISNULL(pom.Cancel, 0) = 0 AND ISNULL(pod.Cancel, 0) = 0
                      AND pom.EntryDate >= ? AND pom.EntryDate <= ?
                """
                params = [f"{fd} 00:00:00", f"{td} 23:59:59"]
                if location_codes:
                    placeholders = ", ".join("?" for _ in location_codes)
                    sql += f" AND pom.LocationCode IN ({placeholders})"
                    params.extend(location_codes)

                sql += " GROUP BY ISNULL(lm.Name, 'UNKNOWN'), ISNULL(pm.Name, 'UNASSIGNED') ORDER BY OrderAmount DESC"
                cur.execute(sql, params)
                for r in cur.fetchall():
                    raw_rows.append((period_lbl, r))

        tot_qty = sum((to_dec(r[1][3]) for r in raw_rows), Decimal("0"))
        tot_recvd = sum((to_dec(r[1][4]) for r in raw_rows), Decimal("0"))
        tot_amt = sum((to_dec(r[1][5]) for r in raw_rows), Decimal("0"))
        tot_orders = sum(int(r[1][2] or 0) for r in raw_rows)

        rows = []
        for period_lbl, r in raw_rows:
            oq = to_dec(r[3])
            rq = to_dec(r[4])
            pq = oq - rq
            amt = to_dec(r[5])
            qty_pct = (oq / tot_qty * Decimal("100")) if tot_qty > 0 else Decimal("0")
            amt_pct = (amt / tot_amt * Decimal("100")) if tot_amt > 0 else Decimal("0")
            rows.append(
                {
                    "period": period_lbl,
                    "location": r[0] or "UNKNOWN",
                    "product": r[1] or "UNASSIGNED",
                    "orders": int(r[2] or 0),
                    "order_qty": float(round(oq, 2)),
                    "recvd_qty": float(round(rq, 2)),
                    "pending_qty": float(round(pq, 2)),
                    "order_amount": float(round(amt, 2)),
                    "qty_pct": float(round(qty_pct, 2)),
                    "amt_pct": float(round(amt_pct, 2)),
                }
            )

        return {
            "percentage_on": pct_on,
            "rows": rows,
            "totals": {
                "orders": tot_orders,
                "order_qty": float(round(tot_qty, 2)),
                "recvd_qty": float(round(tot_recvd, 2)),
                "pending_qty": float(round(tot_qty - tot_recvd, 2)),
                "order_amount": float(round(tot_amt, 2)),
            },
            "count": len(rows),
        }

    @action(detail=False, methods=["post"], url_path="analyze")
    def analyze(self, request):
        ser = PurchaseOrderAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(self._run_po_analysis(ser.validated_data))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        ser = PurchaseOrderAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            res = self._run_po_analysis(ser.validated_data)
            headers = ["Period", "Location", "Product", "Orders", "Order Qty", "Recvd Qty", "Pending Qty", "Order Amount", "Qty %", "Amt %"]
            rows = [
                [r["period"], r["location"], r["product"], r["orders"], r["order_qty"], r["recvd_qty"], r["pending_qty"], r["order_amount"], r["qty_pct"], r["amt_pct"]]
                for r in res["rows"]
            ]
            return build_csv_response("PurchaseOrderAnalysis.csv", headers, rows)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
