import csv
import io
import pyodbc
from decimal import Decimal
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.cashier_reports import (
    SettlementDocumentFilterSerializer,
    UnSettledSalesBillFilterSerializer,
    CashierWiseFilterSerializer,
    SettlementBillCopyFilterSerializer,
    SettlementSalesFilterSerializer,
    ManualVoucherBillCopyFilterSerializer,
    ManualVoucherFilterSerializer,
    SalesVsSettlementFilterSerializer,
    BalanceSettlementFilterSerializer,
    SettlementAbstractionFilterSerializer,
)

TRAN_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;"
MAS_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAIL;Trusted_Connection=yes;"

def get_tran_connection():
    return pyodbc.connect(TRAN_CONN)

def get_mas_connection():
    return pyodbc.connect(MAS_CONN)

def to_dec(val):
    if val is None:
        return Decimal("0.00")
    try:
        return Decimal(str(val))
    except Exception:
        return Decimal("0.00")


# 1. Settlement Document / Summary Report ViewSet
class SettlementDocumentReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CounterCode, ShortName, CounterName FROM CounterMas WHERE Active=1 ORDER BY ShortName")
                counters = [{"CounterCode": r[0], "ShortName": r[1] or r[2]} for r in cur.fetchall()]
            return Response({"locations": locations, "counters": counters})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SettlementDocumentFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        s.EntryNo,
                        CONVERT(varchar, s.EntryDate, 23) AS EntryDate,
                        ISNULL(c.CustomerName, 'Walk-in') AS Customer,
                        ISNULL(s.Cash, 0) AS Cash,
                        ISNULL(s.Card, 0) AS Card,
                        ISNULL(s.Cheque, 0) AS Cheque,
                        ISNULL(s.Others, 0) AS Others,
                        ISNULL(s.Balance, 0) AS Balance,
                        ISNULL(s.TotalAmount, 0) AS BillAmt,
                        ISNULL(s.DiscAmt, 0) AS DiscAmt,
                        ISNULL(s.Refund, 0) AS RefundAmt
                    FROM Trans_Settlement_Mas s WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..CustomerMas c WITH (NOLOCK) ON c.CustomerCode = s.CustomerCode
                    WHERE 1=1
                """
                params = []
                if d.get("from_date"):
                    sql += " AND s.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND s.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("location_code"):
                    sql += " AND s.LocationCode = ?"
                    params.append(d["location_code"])
                if d.get("counter_code"):
                    sql += " AND s.CounterCode = ?"
                    params.append(d["counter_code"])
                if d.get("cancel_settlement"):
                    sql += " AND s.Cancel = 1"
                else:
                    sql += " AND s.Cancel = 0"
                sql += " ORDER BY s.EntryDate DESC, s.EntryNo DESC"

                cur.execute(sql, params)
                rows = []
                totals = {
                    "cash": Decimal("0.00"),
                    "card": Decimal("0.00"),
                    "cheque": Decimal("0.00"),
                    "others": Decimal("0.00"),
                    "balance": Decimal("0.00"),
                    "bill_amt": Decimal("0.00"),
                    "disc_amt": Decimal("0.00"),
                    "refund_amt": Decimal("0.00"),
                }

                for r in cur.fetchall():
                    row = {
                        "entry_no": r[0] or "",
                        "entry_date": r[1] or "",
                        "customer": r[2] or "",
                        "cash": float(r[3]),
                        "card": float(r[4]),
                        "cheque": float(r[5]),
                        "others": float(r[6]),
                        "balance": float(r[7]),
                        "bill_amt": float(r[8]),
                        "disc_amt": float(r[9]),
                        "refund_amt": float(r[10]),
                    }
                    rows.append(row)
                    totals["cash"] += to_dec(r[3])
                    totals["card"] += to_dec(r[4])
                    totals["cheque"] += to_dec(r[5])
                    totals["others"] += to_dec(r[6])
                    totals["balance"] += to_dec(r[7])
                    totals["bill_amt"] += to_dec(r[8])
                    totals["disc_amt"] += to_dec(r[9])
                    totals["refund_amt"] += to_dec(r[10])

            return Response({
                "rows": rows,
                "totals": {k: float(v) for k, v in totals.items()},
                "count": len(rows),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Entry No", "Entry Date", "Customer", "Cash", "Card", "Cheque", "Others", "Balance", "Bill Amt", "Disc Amt", "Refund Amt"])
        for r in rows:
            writer.writerow([r["entry_no"], r["entry_date"], r["customer"], r["cash"], r["card"], r["cheque"], r["others"], r["balance"], r["bill_amt"], r["disc_amt"], r["refund_amt"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="SettlementDocumentReport.csv"'
        return response


# 2. UnSettled Sales Bill Report ViewSet
class UnSettledSalesBillReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CounterCode, ShortName, CounterName FROM CounterMas WHERE Active=1 ORDER BY ShortName")
                counters = [{"CounterCode": r[0], "ShortName": r[1] or r[2]} for r in cur.fetchall()]
                cur.execute("SELECT SystemCode, SystemName FROM SystemCounterMas ORDER BY SystemName")
                systems = [{"SystemCode": r[0], "SystemName": r[1]} for r in cur.fetchall()]
            return Response({"locations": locations, "companies": companies, "counters": counters, "systems": systems})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = UnSettledSalesBillFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        sm.EntryNo AS BillNo,
                        ISNULL(sm.SystemName, '') AS SystemName,
                        ISNULL(em.Name, '') AS BillerName,
                        CONVERT(varchar, sm.EntryDate, 108) AS BillTime,
                        ISNULL(sm.NetAmount, 0) AS Amount
                    FROM Trans_Sales_Mas sm WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..EmployeeMas em WITH (NOLOCK) ON em.Code = sm.UserID
                    WHERE sm.Cancel = 0 
                      AND sm.EntryID NOT IN (SELECT DISTINCT SalesEntryID FROM Trans_SettlementSalesBill_Det WITH (NOLOCK) WHERE Cancel = 0)
                """
                params = []
                if d.get("from_date"):
                    sql += " AND CONVERT(date, sm.EntryDate) = ?"
                    params.append(d["from_date"])
                if d.get("location_code"):
                    sql += " AND sm.LocationCode = ?"
                    params.append(d["location_code"])
                if d.get("company_code"):
                    sql += " AND sm.CompanyCode = ?"
                    params.append(d["company_code"])
                if d.get("counter_code"):
                    sql += " AND sm.CounterCode = ?"
                    params.append(d["counter_code"])
                if d.get("system_code"):
                    sql += " AND sm.SystemCode = ?"
                    params.append(d["system_code"])

                sql += " ORDER BY sm.EntryDate DESC, sm.EntryNo DESC"
                cur.execute(sql, params)

                rows = []
                total_amount = Decimal("0.00")
                for r in cur.fetchall():
                    row = {
                        "bill_no": r[0] or "",
                        "system_name": r[1] or "",
                        "biller_name": r[2] or "",
                        "bill_time": r[3] or "",
                        "amount": float(r[4]),
                    }
                    rows.append(row)
                    total_amount += to_dec(r[4])

            return Response({
                "rows": rows,
                "total_amount": float(total_amount),
                "count": len(rows),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Bill No", "System Name", "Biller Name", "Bill Time", "Amount"])
        for r in rows:
            writer.writerow([r["bill_no"], r["system_name"], r["biller_name"], r["bill_time"], r["amount"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="UnSettledSalesBillReport.csv"'
        return response


# 3. Cashier Wise Report ViewSet
class CashierWiseReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CounterCode, ShortName, CounterName FROM CounterMas WHERE Active=1 ORDER BY ShortName")
                counters = [{"CounterCode": r[0], "ShortName": r[1] or r[2]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name, ShortName FROM EmployeeMas WHERE Active=1 ORDER BY Name")
                cashiers = [{"Code": r[0], "Name": r[1] or r[2]} for r in cur.fetchall()]
            return Response({"locations": locations, "companies": companies, "counters": counters, "cashiers": cashiers})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CashierWiseFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        ISNULL(em.Name, 'Unknown') AS CashierName,
                        ISNULL(c.ShortName, 'General') AS CounterName,
                        SUM(ISNULL(s.Cash, 0)) AS Cash,
                        SUM(ISNULL(s.Card, 0)) AS Card,
                        SUM(ISNULL(s.Cheque, 0)) AS Cheque,
                        SUM(ISNULL(s.Others, 0)) AS Others,
                        SUM(ISNULL(s.Balance, 0)) AS Balance,
                        SUM(ISNULL(s.NetAmount, 0)) AS TotalNetAmount,
                        SUM(ISNULL(s.Refund, 0)) AS RefundAmount,
                        SUM(ISNULL(s.Cash, 0) + ISNULL(s.Card, 0) + ISNULL(s.Cheque, 0) + ISNULL(s.Others, 0) - ISNULL(s.Refund, 0)) AS NetCollected
                    FROM Trans_Settlement_Mas s WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..EmployeeMas em WITH (NOLOCK) ON em.Code = s.UserID
                    LEFT JOIN GANESHSSRETAIL..CounterMas c WITH (NOLOCK) ON c.CounterCode = s.CounterCode
                    WHERE 1=1
                """
                params = []
                if d.get("from_date"):
                    sql += " AND s.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND s.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("location_code"):
                    sql += " AND s.LocationCode = ?"
                    params.append(d["location_code"])
                if d.get("counter_code"):
                    sql += " AND s.CounterCode = ?"
                    params.append(d["counter_code"])
                if d.get("cashier_code"):
                    sql += " AND s.UserID = ?"
                    params.append(d["cashier_code"])
                if d.get("cancel_settlement"):
                    sql += " AND s.Cancel = 1"
                else:
                    sql += " AND s.Cancel = 0"

                sql += " GROUP BY em.Name, c.ShortName ORDER BY em.Name, c.ShortName"
                cur.execute(sql, params)

                rows = []
                totals = {
                    "cash": Decimal("0.00"),
                    "card": Decimal("0.00"),
                    "cheque": Decimal("0.00"),
                    "others": Decimal("0.00"),
                    "balance": Decimal("0.00"),
                    "total_net_amount": Decimal("0.00"),
                    "refund_amount": Decimal("0.00"),
                    "net_collected": Decimal("0.00"),
                }

                for r in cur.fetchall():
                    row = {
                        "cashier_name": r[0] or "",
                        "counter_name": r[1] or "",
                        "cash": float(r[2]),
                        "card": float(r[3]),
                        "cheque": float(r[4]),
                        "others": float(r[5]),
                        "balance": float(r[6]),
                        "total_net_amount": float(r[7]),
                        "refund_amount": float(r[8]),
                        "net_collected": float(r[9]),
                    }
                    rows.append(row)
                    totals["cash"] += to_dec(r[2])
                    totals["card"] += to_dec(r[3])
                    totals["cheque"] += to_dec(r[4])
                    totals["others"] += to_dec(r[5])
                    totals["balance"] += to_dec(r[6])
                    totals["total_net_amount"] += to_dec(r[7])
                    totals["refund_amount"] += to_dec(r[8])
                    totals["net_collected"] += to_dec(r[9])

            return Response({
                "rows": rows,
                "totals": {k: float(v) for k, v in totals.items()},
                "count": len(rows),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Cashier Name", "Counter Name", "Cash", "Card", "Cheque", "Others", "Balance", "Total Net Amount", "Refund Amount", "Net Collected"])
        for r in rows:
            writer.writerow([r["cashier_name"], r["counter_name"], r["cash"], r["card"], r["cheque"], r["others"], r["balance"], r["total_net_amount"], r["refund_amount"], r["net_collected"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="CashierWiseReport.csv"'
        return response


# 4. Settlement Bill Copy Report ViewSet
class SettlementBillCopyReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn_m:
                cur_m = conn_m.cursor()
                cur_m.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur_m.fetchall()]
                cur_m.execute("SELECT CounterCode, ShortName, CounterName FROM CounterMas WHERE Active=1 ORDER BY ShortName")
                counters = [{"CounterCode": r[0], "ShortName": r[1] or r[2]} for r in cur_m.fetchall()]

            with get_tran_connection() as conn_t:
                cur_t = conn_t.cursor()
                cur_t.execute("SELECT DISTINCT TOP 50 EntryNo FROM Trans_Settlement_Mas ORDER BY EntryNo DESC")
                settlements = [r[0] for r in cur_t.fetchall() if r[0]]
                cur_t.execute("SELECT DISTINCT TOP 50 SalesEntryNo FROM Trans_SettlementSalesBill_Det ORDER BY SalesEntryNo DESC")
                bills = [r[0] for r in cur_t.fetchall() if r[0]]

            return Response({
                "locations": locations,
                "counters": counters,
                "settlements": settlements,
                "bills": bills,
                "printer_ports": ["LPT1", "LPT2", "COM1", "USB001"],
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SettlementBillCopyFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                # Use SPPRINTCASHIERBILL if settlement_no is provided
                if d.get("settlement_no") and d.get("entry_date"):
                    try:
                        cur.execute(
                            "EXEC SPPRINTCASHIERBILL @ENTRYDATE=?, @ENTRYNO=?, @LOCATIONCODE=?, @MODE=0",
                            [d["entry_date"], d["settlement_no"], d.get("location_code", 1)]
                        )
                        sp_rows = cur.fetchall()
                        if sp_rows:
                            results = []
                            for r in sp_rows:
                                results.append({
                                    "settlement_no": r[0] or "",
                                    "settlement_date": str(r[1]) if r[1] else "",
                                    "bill_no": r[2] or "",
                                    "bill_date": str(r[3]) if r[3] else "",
                                    "bill_amount": float(r[4] or 0),
                                    "counter_name": r[6] or "",
                                    "cash": float(r[8] or 0),
                                    "card": float(r[9] or 0),
                                    "cheque": float(r[10] or 0),
                                    "others": float(r[11] or 0),
                                    "refund": float(r[17] or 0),
                                    "net_amount": float(r[16] or 0),
                                    "cashier_name": r[21] or "",
                                })
                            return Response({"rows": results, "count": len(results)})
                    except Exception:
                        pass  # Fallback to direct select query

                sql = """
                    SELECT 
                        s.EntryNo AS SettlementNo,
                        CONVERT(varchar, s.EntryDate, 23) AS SettlementDate,
                        ISNULL(sb.SalesEntryNo, '') AS BillNo,
                        CONVERT(varchar, sb.SalesEntryDate, 23) AS BillDate,
                        ISNULL(c.ShortName, '') AS CounterName,
                        ISNULL(em.Name, '') AS CashierName,
                        ISNULL(sb.BillAmount, s.TotalAmount) AS BillAmount,
                        ISNULL(s.Cash, 0) AS Cash,
                        ISNULL(s.Card, 0) AS Card,
                        ISNULL(s.Cheque, 0) AS Cheque,
                        ISNULL(s.Others, 0) AS Others,
                        ISNULL(s.Refund, 0) AS Refund,
                        ISNULL(s.NetAmount, 0) AS NetAmount
                    FROM Trans_Settlement_Mas s WITH (NOLOCK)
                    LEFT JOIN Trans_SettlementSalesBill_Det sb WITH (NOLOCK) ON sb.EntryID = s.EntryID
                    LEFT JOIN GANESHSSRETAIL..CounterMas c WITH (NOLOCK) ON c.CounterCode = s.CounterCode
                    LEFT JOIN GANESHSSRETAIL..EmployeeMas em WITH (NOLOCK) ON em.Code = s.UserID
                    WHERE 1=1
                """
                params = []
                if d.get("entry_date"):
                    sql += " AND CONVERT(date, s.EntryDate) = ?"
                    params.append(d["entry_date"])
                if d.get("location_code"):
                    sql += " AND s.LocationCode = ?"
                    params.append(d["location_code"])
                if d.get("counter_code"):
                    sql += " AND s.CounterCode = ?"
                    params.append(d["counter_code"])
                if d.get("settlement_no"):
                    sql += " AND s.EntryNo = ?"
                    params.append(d["settlement_no"])
                if d.get("bill_no"):
                    sql += " AND sb.SalesEntryNo = ?"
                    params.append(d["bill_no"])

                sql += " ORDER BY s.EntryNo DESC"
                cur.execute(sql, params)

                rows = []
                for r in cur.fetchall():
                    rows.append({
                        "settlement_no": r[0] or "",
                        "settlement_date": r[1] or "",
                        "bill_no": r[2] or "",
                        "bill_date": r[3] or "",
                        "counter_name": r[4] or "",
                        "cashier_name": r[5] or "",
                        "bill_amount": float(r[6]),
                        "cash": float(r[7]),
                        "card": float(r[8]),
                        "cheque": float(r[9]),
                        "others": float(r[10]),
                        "refund": float(r[11]),
                        "net_amount": float(r[12]),
                    })

            return Response({"rows": rows, "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# 5. Settlement Sales Report ViewSet
class SettlementSalesReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CounterCode, ShortName, CounterName FROM CounterMas WHERE Active=1 ORDER BY ShortName")
                counters = [{"CounterCode": r[0], "ShortName": r[1] or r[2]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name, ShortName FROM EmployeeMas WHERE Active=1 ORDER BY Name")
                cashiers = [{"Code": r[0], "Name": r[1] or r[2]} for r in cur.fetchall()]
            return Response({"locations": locations, "companies": companies, "counters": counters, "cashiers": cashiers})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SettlementSalesFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        sb.SalesEntryNo AS BillNo,
                        CONVERT(varchar, sb.SalesEntryDate, 23) AS BillDate,
                        ISNULL(c.ShortName, '') AS Counter,
                        ISNULL(em.Name, '') AS Cashier,
                        ISNULL(sb.BillAmount, 0) AS NetAmount,
                        ISNULL(s.Cash, 0) AS CashAmount,
                        ISNULL(sb.CardAmount, 0) AS CardAmount,
                        ISNULL(s.Others, 0) AS VoucherAmount,
                        CASE WHEN s.Cancel = 1 THEN 'Cancelled' ELSE 'Settled' END AS Status
                    FROM Trans_SettlementSalesBill_Det sb WITH (NOLOCK)
                    INNER JOIN Trans_Settlement_Mas s WITH (NOLOCK) ON s.EntryID = sb.EntryID
                    LEFT JOIN GANESHSSRETAIL..CounterMas c WITH (NOLOCK) ON c.CounterCode = sb.CounterCode
                    LEFT JOIN GANESHSSRETAIL..EmployeeMas em WITH (NOLOCK) ON em.Code = s.UserID
                    WHERE 1=1
                """
                params = []
                if d.get("entry_date"):
                    sql += " AND CONVERT(date, sb.SalesEntryDate) = ?"
                    params.append(d["entry_date"])
                if d.get("location_code"):
                    sql += " AND sb.LocationCode = ?"
                    params.append(d["location_code"])
                if d.get("company_code"):
                    sql += " AND sb.CompanyCode = ?"
                    params.append(d["company_code"])
                if d.get("counter_code"):
                    sql += " AND sb.CounterCode = ?"
                    params.append(d["counter_code"])
                if d.get("cashier_code"):
                    sql += " AND s.UserID = ?"
                    params.append(d["cashier_code"])
                if d.get("only_cash"):
                    sql += " AND s.Cash > 0 AND s.Card = 0"
                if d.get("only_card"):
                    sql += " AND sb.CardAmount > 0 AND s.Cash = 0"
                if d.get("voucher"):
                    sql += " AND s.Others > 0"

                sql += " ORDER BY sb.SalesEntryDate DESC, sb.SalesEntryNo DESC"
                cur.execute(sql, params)

                rows = []
                totals = {
                    "net_amount": Decimal("0.00"),
                    "cash_amount": Decimal("0.00"),
                    "card_amount": Decimal("0.00"),
                    "voucher_amount": Decimal("0.00"),
                }

                for r in cur.fetchall():
                    row = {
                        "bill_no": r[0] or "",
                        "bill_date": r[1] or "",
                        "counter": r[2] or "",
                        "cashier": r[3] or "",
                        "net_amount": float(r[4]),
                        "cash_amount": float(r[5]),
                        "card_amount": float(r[6]),
                        "voucher_amount": float(r[7]),
                        "status": r[8] or "Settled",
                    }
                    rows.append(row)
                    totals["net_amount"] += to_dec(r[4])
                    totals["cash_amount"] += to_dec(r[5])
                    totals["card_amount"] += to_dec(r[6])
                    totals["voucher_amount"] += to_dec(r[7])

            return Response({
                "rows": rows,
                "totals": {k: float(v) for k, v in totals.items()},
                "count": len(rows),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Bill No", "Bill Date", "Counter", "Cashier", "Net Amount", "Cash Amount", "Card Amount", "Voucher Amount", "Status"])
        for r in rows:
            writer.writerow([r["bill_no"], r["bill_date"], r["counter"], r["cashier"], r["net_amount"], r["cash_amount"], r["card_amount"], r["voucher_amount"], r["status"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="SettlementSalesReport.csv"'
        return response


# 6. Manual Voucher Bill Copy ViewSet
class ManualVoucherBillCopyReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn_m:
                cur_m = conn_m.cursor()
                cur_m.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur_m.fetchall()]

            with get_tran_connection() as conn_t:
                cur_t = conn_t.cursor()
                cur_t.execute("""
                    SELECT DISTINCT TOP 50 EntryNo FROM Trans_SettlementVoucher_Mas
                    UNION
                    SELECT DISTINCT TOP 50 EntryNo FROM Trans_GiftVoucherIssue_Mas
                    ORDER BY EntryNo DESC
                """)
                vouchers = [r[0] for r in cur_t.fetchall() if r[0]]

            return Response({
                "locations": locations,
                "vouchers": vouchers,
                "printer_ports": ["LPT1", "LPT2", "COM1", "USB001"],
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = ManualVoucherBillCopyFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        v.EntryNo AS VoucherNo,
                        CONVERT(varchar, v.EntryDate, 23) AS EntryDate,
                        ISNULL(v.VoucherAmount, 0) AS VoucherAmount,
                        ISNULL(em1.Name, '') AS IssueCashier,
                        ISNULL(em2.Name, '') AS ReceivedCashier,
                        CASE WHEN v.Cancel = 1 THEN 'Cancelled' ELSE 'Active' END AS Status
                    FROM Trans_SettlementVoucher_Mas v WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..EmployeeMas em1 WITH (NOLOCK) ON em1.Code = v.IssueCashierCode
                    LEFT JOIN GANESHSSRETAIL..EmployeeMas em2 WITH (NOLOCK) ON em2.Code = v.ReceivedCashierCode
                    WHERE 1=1
                """
                params = []
                if d.get("entry_date"):
                    sql += " AND CONVERT(date, v.EntryDate) = ?"
                    params.append(d["entry_date"])
                if d.get("location_code"):
                    sql += " AND v.LocationCode = ?"
                    params.append(d["location_code"])
                if d.get("voucher_no"):
                    sql += " AND v.EntryNo = ?"
                    params.append(d["voucher_no"])

                sql += " ORDER BY v.EntryNo DESC"
                cur.execute(sql, params)

                rows = []
                for r in cur.fetchall():
                    rows.append({
                        "voucher_no": r[0] or "",
                        "entry_date": r[1] or "",
                        "voucher_amount": float(r[2]),
                        "issue_cashier": r[3] or "",
                        "received_cashier": r[4] or "",
                        "status": r[5],
                    })

            return Response({"rows": rows, "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# 7. Manual Voucher Document / Summary Report ViewSet
class ManualVoucherReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name, ShortName FROM EmployeeMas WHERE Active=1 ORDER BY Name")
                cashiers = [{"Code": r[0], "Name": r[1] or r[2]} for r in cur.fetchall()]
            return Response({"locations": locations, "cashiers": cashiers})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = ManualVoucherFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                if d.get("voucher_type") == "Gift Voucher":
                    sql = """
                        SELECT 
                            gv.EntryNo AS VoucherNo,
                            CONVERT(varchar, gv.EntryDate, 23) AS EntryDate,
                            ISNULL(em.Name, '') AS IssueCashier,
                            '' AS ReceivedCashier,
                            ISNULL(gv.Amount, 0) AS Amount,
                            ISNULL(d.Days, 0) AS Days,
                            CASE WHEN gv.Cancel = 1 THEN 'Cancel' ELSE 'Issue' END AS Status
                        FROM Trans_GiftVoucherIssue_Mas gv WITH (NOLOCK)
                        LEFT JOIN Trans_GiftVoucherIssue_Det d WITH (NOLOCK) ON d.EntryID = gv.EntryID
                        LEFT JOIN GANESHSSRETAIL..EmployeeMas em WITH (NOLOCK) ON em.Code = gv.UserID
                        WHERE 1=1
                    """
                    params = []
                    if d.get("from_date"):
                        sql += " AND gv.EntryDate >= ?"
                        params.append(f"{d['from_date']} 00:00:00")
                    if d.get("to_date"):
                        sql += " AND gv.EntryDate <= ?"
                        params.append(f"{d['to_date']} 23:59:59")
                    if d.get("location_code"):
                        sql += " AND gv.LocationCode = ?"
                        params.append(d["location_code"])
                    if d.get("cashier_code"):
                        sql += " AND gv.UserID = ?"
                        params.append(d["cashier_code"])
                else:
                    sql = """
                        SELECT 
                            v.EntryNo AS VoucherNo,
                            CONVERT(varchar, v.EntryDate, 23) AS EntryDate,
                            ISNULL(em1.Name, '') AS IssueCashier,
                            ISNULL(em2.Name, '') AS ReceivedCashier,
                            ISNULL(v.VoucherAmount, 0) AS Amount,
                            0 AS Days,
                            CASE 
                                WHEN v.Cancel = 1 THEN 'Cancel'
                                WHEN v.ReceivedCashierCode > 0 THEN 'Received'
                                ELSE 'Issue'
                            END AS Status
                        FROM Trans_SettlementVoucher_Mas v WITH (NOLOCK)
                        LEFT JOIN GANESHSSRETAIL..EmployeeMas em1 WITH (NOLOCK) ON em1.Code = v.IssueCashierCode
                        LEFT JOIN GANESHSSRETAIL..EmployeeMas em2 WITH (NOLOCK) ON em2.Code = v.ReceivedCashierCode
                        WHERE 1=1
                    """
                    params = []
                    if d.get("from_date"):
                        sql += " AND v.EntryDate >= ?"
                        params.append(f"{d['from_date']} 00:00:00")
                    if d.get("to_date"):
                        sql += " AND v.EntryDate <= ?"
                        params.append(f"{d['to_date']} 23:59:59")
                    if d.get("location_code"):
                        sql += " AND v.LocationCode = ?"
                        params.append(d["location_code"])
                    if d.get("cashier_code"):
                        sql += " AND (v.IssueCashierCode = ? OR v.ReceivedCashierCode = ?)"
                        params.extend([d["cashier_code"], d["cashier_code"]])

                cur.execute(sql, params)
                rows = []
                total_amount = Decimal("0.00")
                status_filter = d.get("status_mode", "Issue")

                for r in cur.fetchall():
                    st = r[6] or "Issue"
                    if status_filter != "Pending" and status_filter.lower() != st.lower() and status_filter != "All":
                        continue
                    row = {
                        "voucher_no": r[0] or "",
                        "entry_date": r[1] or "",
                        "issue_cashier": r[2] or "",
                        "received_cashier": r[3] or "",
                        "amount": float(r[4]),
                        "days": int(r[5] or 0),
                        "status": st,
                    }
                    rows.append(row)
                    total_amount += to_dec(r[4])

            return Response({
                "rows": rows,
                "total_amount": float(total_amount),
                "count": len(rows),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Voucher No", "Entry Date", "Issue Cashier", "Received Cashier", "Amount", "Days", "Status"])
        for r in rows:
            writer.writerow([r["voucher_no"], r["entry_date"], r["issue_cashier"], r["received_cashier"], r["amount"], r["days"], r["status"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="ManualVoucherReport.csv"'
        return response


# 8. Sales Vs Settlement Report ViewSet
class SalesVsSettlementReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
            return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SalesVsSettlementFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        sm.EntryNo AS BillNo,
                        ISNULL(c.ShortName, '') AS CounterName,
                        ISNULL(sm.NetAmount, 0) AS SalesAmount,
                        ISNULL(sb.EntryNo, 'Unsettled') AS SettlementNo,
                        ISNULL(sb.BillAmount, 0) AS SettlementAmount,
                        ISNULL(sm.NetAmount, 0) - ISNULL(sb.BillAmount, 0) AS Variance,
                        CASE 
                            WHEN sb.EntryNo IS NULL THEN 'Unsettled'
                            WHEN ISNULL(sm.NetAmount, 0) = ISNULL(sb.BillAmount, 0) THEN 'Matched'
                            ELSE 'Variance'
                        END AS Status
                    FROM Trans_Sales_Mas sm WITH (NOLOCK)
                    LEFT JOIN Trans_SettlementSalesBill_Det sb WITH (NOLOCK) ON sb.SalesEntryID = sm.EntryID AND sb.Cancel = 0
                    LEFT JOIN GANESHSSRETAIL..CounterMas c WITH (NOLOCK) ON c.CounterCode = sm.CounterCode
                    WHERE sm.Cancel = 0
                """
                params = []
                if d.get("date"):
                    sql += " AND CONVERT(date, sm.EntryDate) = ?"
                    params.append(d["date"])
                if d.get("location_code"):
                    sql += " AND sm.LocationCode = ?"
                    params.append(d["location_code"])

                sql += " ORDER BY sm.EntryNo DESC"
                cur.execute(sql, params)

                rows = []
                total_sales = Decimal("0.00")
                total_settled = Decimal("0.00")
                total_variance = Decimal("0.00")

                for r in cur.fetchall():
                    row = {
                        "bill_no": r[0] or "",
                        "counter_name": r[1] or "",
                        "sales_amount": float(r[2]),
                        "settlement_no": r[3] or "",
                        "settlement_amount": float(r[4]),
                        "variance": float(r[5]),
                        "status": r[6] or "Matched",
                    }
                    rows.append(row)
                    total_sales += to_dec(r[2])
                    total_settled += to_dec(r[4])
                    total_variance += to_dec(r[5])

            return Response({
                "rows": rows,
                "totals": {
                    "sales_amount": float(total_sales),
                    "settlement_amount": float(total_settled),
                    "variance": float(total_variance),
                },
                "count": len(rows),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Bill No", "Counter", "Sales Amount", "Settlement No", "Settlement Amount", "Variance", "Status"])
        for r in rows:
            writer.writerow([r["bill_no"], r["counter_name"], r["sales_amount"], r["settlement_no"], r["settlement_amount"], r["variance"], r["status"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="SalesVsSettlementReport.csv"'
        return response


# 9. Balance Settlement Report ViewSet
class BalanceSettlementReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CustomerCode, CustomerName FROM CustomerMas ORDER BY CustomerName")
                customers = [{"CustomerCode": r[0], "CustomerName": r[1]} for r in cur.fetchall()]
            return Response({"locations": locations, "customers": customers})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = BalanceSettlementFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        s.EntryNo,
                        CONVERT(varchar, s.EntryDate, 23) AS EntryDate,
                        ISNULL(c.CustomerName, 'Walk-in') AS Customer,
                        ISNULL(s.TotalAmount, 0) AS TotalBillAmount,
                        ISNULL(s.NetAmount, 0) AS SettledAmount,
                        ISNULL(s.Balance, 0) AS BalanceAmount,
                        CASE WHEN s.Balance > 0 THEN 'Pending' ELSE 'Cleared' END AS Status
                    FROM Trans_Settlement_Mas s WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..CustomerMas c WITH (NOLOCK) ON c.CustomerCode = s.CustomerCode
                    WHERE s.Balance > 0 AND s.Cancel = 0
                """
                params = []
                if d.get("from_date"):
                    sql += " AND s.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND s.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("location_code"):
                    sql += " AND s.LocationCode = ?"
                    params.append(d["location_code"])
                if d.get("customer_code"):
                    sql += " AND s.CustomerCode = ?"
                    params.append(d["customer_code"])

                sql += " ORDER BY s.EntryDate DESC, s.EntryNo DESC"
                cur.execute(sql, params)

                rows = []
                totals = {
                    "total_bill_amount": Decimal("0.00"),
                    "settled_amount": Decimal("0.00"),
                    "balance_amount": Decimal("0.00"),
                }

                for r in cur.fetchall():
                    row = {
                        "entry_no": r[0] or "",
                        "entry_date": r[1] or "",
                        "customer": r[2] or "",
                        "total_bill_amount": float(r[3]),
                        "settled_amount": float(r[4]),
                        "balance_amount": float(r[5]),
                        "status": r[6] or "Pending",
                    }
                    rows.append(row)
                    totals["total_bill_amount"] += to_dec(r[3])
                    totals["settled_amount"] += to_dec(r[4])
                    totals["balance_amount"] += to_dec(r[5])

            return Response({
                "rows": rows,
                "totals": {k: float(v) for k, v in totals.items()},
                "count": len(rows),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Entry No", "Entry Date", "Customer", "Total Bill Amount", "Settled Amount", "Balance Amount", "Status"])
        for r in rows:
            writer.writerow([r["entry_no"], r["entry_date"], r["customer"], r["total_bill_amount"], r["settled_amount"], r["balance_amount"], r["status"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="BalanceSettlementReport.csv"'
        return response


# 10. Settlement Abstraction Report ViewSet
class SettlementAbstractionReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT SystemCode, SystemName FROM SystemCounterMas ORDER BY SystemName")
                systems = [{"SystemCode": r[0], "SystemName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CounterCode, ShortName, CounterName FROM CounterMas WHERE Active=1 ORDER BY ShortName")
                counters = [{"CounterCode": r[0], "ShortName": r[1] or r[2]} for r in cur.fetchall()]
                cur.execute("SELECT FloorCode, FloorName FROM FloorMas WHERE Active=1 ORDER BY FloorName")
                floors = [{"FloorCode": r[0], "FloorName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT DISTINCT Name FROM EmployeeMas WHERE Active=1 ORDER BY Name")
                users = [r[0] for r in cur.fetchall() if r[0]]
                if not users:
                    users = ["ADMIN", "SUPERUSER"]
            return Response({
                "locations": locations,
                "companies": companies,
                "systems": systems,
                "counters": counters,
                "floors": floors,
                "users": users,
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SettlementAbstractionFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        ISNULL(em.Name, 'ADMIN') AS UserName,
                        ISNULL(c.ShortName, 'General') AS CounterName,
                        ISNULL(s.SystemName, '') AS SystemName,
                        SUM(ISNULL(s.Cash, 0)) AS CashSales,
                        SUM(ISNULL(s.Card, 0)) AS CardSales,
                        SUM(ISNULL(s.Cheque, 0)) AS ChequeSales,
                        SUM(ISNULL(s.Others, 0)) AS VoucherSales,
                        0.0 AS Others,
                        SUM(ISNULL(s.TotalAmount, 0)) AS NetSalesAmount,
                        SUM(ISNULL(s.Refund, 0)) AS Refunds,
                        SUM(ISNULL(s.NetAmount, 0)) AS NetSettlementAmount
                    FROM Trans_Settlement_Mas s WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..EmployeeMas em WITH (NOLOCK) ON em.Code = s.UserID
                    LEFT JOIN GANESHSSRETAIL..CounterMas c WITH (NOLOCK) ON c.CounterCode = s.CounterCode
                    WHERE s.Cancel = 0
                """
                params = []
                if d.get("from_date"):
                    sql += " AND s.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND s.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("location_code"):
                    sql += " AND s.LocationCode = ?"
                    params.append(d["location_code"])
                if d.get("counter_code"):
                    sql += " AND s.CounterCode = ?"
                    params.append(d["counter_code"])
                if d.get("user_names"):
                    placeholders = ",".join(["?"] * len(d["user_names"]))
                    sql += f" AND em.Name IN ({placeholders})"
                    params.extend(d["user_names"])

                sql += " GROUP BY em.Name, c.ShortName, s.SystemName ORDER BY em.Name, c.ShortName"
                cur.execute(sql, params)

                rows = []
                totals = {
                    "cash_sales": Decimal("0.00"),
                    "card_sales": Decimal("0.00"),
                    "cheque_sales": Decimal("0.00"),
                    "voucher_sales": Decimal("0.00"),
                    "others": Decimal("0.00"),
                    "net_sales_amount": Decimal("0.00"),
                    "refunds": Decimal("0.00"),
                    "net_settlement_amount": Decimal("0.00"),
                }

                for r in cur.fetchall():
                    row = {
                        "user_name": r[0] or "",
                        "counter_name": r[1] or "",
                        "system_name": r[2] or "",
                        "cash_sales": float(r[3]),
                        "card_sales": float(r[4]),
                        "cheque_sales": float(r[5]),
                        "voucher_sales": float(r[6]),
                        "others": float(r[7]),
                        "net_sales_amount": float(r[8]),
                        "refunds": float(r[9]),
                        "net_settlement_amount": float(r[10]),
                    }
                    rows.append(row)
                    totals["cash_sales"] += to_dec(r[3])
                    totals["card_sales"] += to_dec(r[4])
                    totals["cheque_sales"] += to_dec(r[5])
                    totals["voucher_sales"] += to_dec(r[6])
                    totals["others"] += to_dec(r[7])
                    totals["net_sales_amount"] += to_dec(r[8])
                    totals["refunds"] += to_dec(r[9])
                    totals["net_settlement_amount"] += to_dec(r[10])

            return Response({
                "rows": rows,
                "totals": {k: float(v) for k, v in totals.items()},
                "count": len(rows),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["User", "Counter", "System", "Cash Sales", "Card Sales", "Cheque Sales", "Voucher Sales", "Others", "Net Sales", "Refunds", "Net Settlement"])
        for r in rows:
            writer.writerow([r["user_name"], r["counter_name"], r["system_name"], r["cash_sales"], r["card_sales"], r["cheque_sales"], r["voucher_sales"], r["others"], r["net_sales_amount"], r["refunds"], r["net_settlement_amount"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="SettlementAbstractionReport.csv"'
        return response
