from datetime import datetime
from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.MIS.sales_analysis import SalesAnalysisFilterSerializer
from textile.views.Reports.combine_reports import (
    build_csv_response,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)


class MISSalesAnalysisViewSet(viewsets.ViewSet):
    """
    ViewSet for MIS -> Sales Analysis.
    Mirrors stored procedures SPSALESANALYSIS and SPSALESANALYSISCOVERDAYS.
    """

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPLOCATIONMAS @MODE=3")
                locations = [
                    {
                        "Code": r[0],
                        "Name": r[1] or "",
                        "ShortName": r[2] or "",
                        "Active": bool(r[4]),
                    }
                    for r in cur.fetchall()
                    if bool(r[4])
                ]
            return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="analyze")
    def analyze(self, request):
        ser = SalesAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        location_codes = d.get("location_codes") or []
        date_ranges = d.get("date_ranges") or []
        if not date_ranges:
            today = datetime.now().date()
            date_ranges = [{"from_date": today.replace(day=1), "to_date": today}]

        include_profit = d.get("include_profit", False)
        include_cover_days = d.get("include_cover_days", False)
        location_wise = d.get("location_wise", False)

        try:
            raw_period_rows = []
            with get_tran_connection() as conn:
                cur = conn.cursor()
                for dr in date_ranges:
                    fd = dr["from_date"]
                    td = dr["to_date"]
                    days_span = max((td - fd).days + 1, 1)
                    period_label = f"{fd.strftime('%d/%m/%Y')} - {td.strftime('%d/%m/%Y')}"

                    loc_select = "lm.Name AS LocationName" if location_wise else "'ALL SELECTED' AS LocationName"
                    loc_group = ", lm.Name" if location_wise else ""

                    sql = f"""
                        SELECT
                            {loc_select},
                            SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0)) AS SalesQty,
                            SUM(ISNULL(tsd.NetAmount + tsd.BillRoundOff, 0)) AS SaleAmt,
                            SUM(ISNULL(tsd.TotalQty - tsd.LastBit, 0) * ISNULL(stk.LandedCost, 0)) AS LandedValue,
                            SUM(CASE WHEN ISNULL(stk.StockQty, 0) > 0 THEN ISNULL(stk.StockQty, 0) ELSE 0 END) AS StockQty,
                            COUNT(DISTINCT tsd.EntryID) AS BillCount
                        FROM Trans_Sales_Det tsd WITH (NOLOCK)
                        INNER JOIN Trans_Sales_Mas ts WITH (NOLOCK)
                            ON tsd.EntryID = ts.EntryID AND tsd.LocationCode = ts.LocationCode
                        LEFT JOIN StockMas stk WITH (NOLOCK)
                            ON tsd.Barcode = stk.Barcode AND tsd.LocationCode = stk.LocationCode
                        LEFT JOIN GANESHSSRETAIL..LocationMas lm WITH (NOLOCK)
                            ON lm.Code = tsd.LocationCode
                        WHERE ISNULL(tsd.Cancel, 0) = 0 AND ISNULL(ts.Cancel, 0) = 0
                          AND tsd.EntryDate >= ? AND tsd.EntryDate <= ?
                    """
                    params = [f"{fd} 00:00:00", f"{td} 23:59:59"]

                    if location_codes:
                        placeholders = ", ".join("?" for _ in location_codes)
                        sql += f" AND tsd.LocationCode IN ({placeholders})"
                        params.extend(location_codes)

                    if location_wise:
                        sql += f" GROUP BY lm.Name"

                    cur.execute(sql, params)
                    fetched = cur.fetchall()
                    if not fetched:
                        raw_period_rows.append({
                            "period": period_label,
                            "location": "ALL SELECTED" if not location_wise else "-",
                            "sales_qty": Decimal("0.00"),
                            "sale_amt": Decimal("0.00"),
                            "landed_value": Decimal("0.00"),
                            "stock_qty": Decimal("0.00"),
                            "bill_count": 0,
                            "days_span": days_span,
                        })
                    else:
                        for r in fetched:
                            raw_period_rows.append({
                                "period": period_label,
                                "location": r[0] or "ALL SELECTED",
                                "sales_qty": to_dec(r[1]),
                                "sale_amt": to_dec(r[2]),
                                "landed_value": to_dec(r[3]),
                                "stock_qty": to_dec(r[4]),
                                "bill_count": int(r[5] or 0),
                                "days_span": days_span,
                            })

            tot_qty = sum((x["sales_qty"] for x in raw_period_rows), Decimal("0.00"))
            tot_amt = sum((x["sale_amt"] for x in raw_period_rows), Decimal("0.00"))
            tot_cost = sum((x["landed_value"] for x in raw_period_rows), Decimal("0.00"))

            rows = []
            for item in raw_period_rows:
                qty = item["sales_qty"]
                amt = item["sale_amt"]
                cost = item["landed_value"]
                profit = amt - cost
                qty_pct = (qty / tot_qty * Decimal("100")) if tot_qty > 0 else Decimal("0.00")
                amt_pct = (amt / tot_amt * Decimal("100")) if tot_amt > 0 else Decimal("0.00")
                profit_pct = (profit / amt * Decimal("100")) if amt > 0 else Decimal("0.00")
                avg_daily = qty / Decimal(item["days_span"])
                cover_days = (item["stock_qty"] / avg_daily) if avg_daily > 0 else Decimal("0.00")

                rows.append({
                    "period": item["period"],
                    "location": item["location"],
                    "bill_count": item["bill_count"],
                    "sales_qty": float(qty),
                    "qty_percent": round(float(qty_pct), 2),
                    "sale_amount": float(amt),
                    "amount_percent": round(float(amt_pct), 2),
                    "profit": float(profit) if include_profit else 0.0,
                    "profit_percent": round(float(profit_pct), 2) if include_profit else 0.0,
                    "stock_qty": float(item["stock_qty"]) if include_cover_days else 0.0,
                    "cover_days": round(float(cover_days), 1) if include_cover_days else 0.0,
                })

            return Response({
                "rows": rows,
                "totals": {
                    "sales_qty": float(tot_qty),
                    "sale_amount": float(tot_amt),
                    "profit": float(tot_amt - tot_cost) if include_profit else 0.0,
                },
                "count": len(rows),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.analyze(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        headers = ["Period", "Location", "Bills", "Sales Qty", "Qty %", "Sale Amount", "Amount %", "Profit", "Profit %", "Stock Qty", "Cover Days"]
        data_rows = [
            [
                r["period"], r["location"], r["bill_count"], r["sales_qty"], r["qty_percent"],
                r["sale_amount"], r["amount_percent"], r["profit"], r["profit_percent"],
                r["stock_qty"], r["cover_days"],
            ]
            for r in rows
        ]
        return build_csv_response("MISSalesAnalysis.csv", headers, data_rows)
