import csv
import io
import pyodbc
from decimal import Decimal
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.accounts_reports import (
    PartywiseStatementFilterSerializer,
    TrialBalanceFilterSerializer,
    LedgerReportFilterSerializer,
    AllLedgerFilterSerializer,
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


# 1. Partywise Statement Report ViewSet
class PartywiseStatementReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name, ShortName FROM TransactionHead WHERE Cancel=0 ORDER BY Name")
                heads = [{"Code": r[0], "Name": r[1] or "", "ShortName": r[2] or ""} for r in cur.fetchall()]
            return Response({"companies": companies, "transaction_heads": heads})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = PartywiseStatementFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        CONVERT(varchar, t.PassedDate, 103) AS PassedDate,
                        CONVERT(varchar, t.EntryDate, 103) AS EntryDate,
                        ISNULL(t.EntryNo, '') AS EntryNo,
                        ISNULL(t.AccHeadName, '') AS TransactionHead,
                        ISNULL(t.Naration, '') AS Particulars,
                        ISNULL(t.Debit, 0) AS Debit,
                        ISNULL(t.Credit, 0) AS Credit
                    FROM Trans_TransactionTable t WITH (NOLOCK)
                    WHERE t.Cancel = 0
                """
                params = []
                if d.get("from_date"):
                    sql += " AND t.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND t.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("company_name"):
                    sql += " AND t.CompanyName = ?"
                    params.append(d["company_name"])
                if d.get("acc_head_code"):
                    sql += " AND t.AccHeadCode = ?"
                    params.append(d["acc_head_code"])
                elif d.get("acc_head_name"):
                    sql += " AND t.AccHeadName = ?"
                    params.append(d["acc_head_name"])

                if d.get("order_by_credit"):
                    sql += " ORDER BY t.Credit DESC, t.EntryDate ASC, t.SavedOrder ASC"
                else:
                    sql += " ORDER BY t.EntryDate ASC, t.SavedOrder ASC, t.EntryNo ASC"

                cur.execute(sql, params)
                raw_rows = cur.fetchall()

                rows = []
                running_balance = Decimal("0.00")
                total_debit = Decimal("0.00")
                total_credit = Decimal("0.00")

                for r in raw_rows:
                    dr = to_dec(r[5])
                    cr = to_dec(r[6])
                    running_balance += (dr - cr)
                    total_debit += dr
                    total_credit += cr

                    rows.append({
                        "passed_date": r[0] or "",
                        "entry_date": r[1] or "",
                        "entry_no": r[2] or "",
                        "transaction_head": r[3] or "",
                        "particulars": r[4] or "",
                        "debit": float(dr),
                        "credit": float(cr),
                        "balance": float(running_balance),
                    })

            return Response({
                "rows": rows,
                "totals": {
                    "debit": float(total_debit),
                    "credit": float(total_credit),
                    "closing_balance": float(running_balance),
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
        writer.writerow(["Passed Date", "Entry Date", "Entry No", "TransactionHead", "Particulars", "Debit", "Credit", "Balance"])
        for r in rows:
            writer.writerow([r["passed_date"], r["entry_date"], r["entry_no"], r["transaction_head"], r["particulars"], r["debit"], r["credit"], r["balance"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="PartywiseStatementReport.csv"'
        return response


# 2. Trial Balance Report ViewSet
class TrialBalanceReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
            return Response({"companies": companies})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = TrialBalanceFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        from_date = d.get("from_date")
        to_date = d.get("to_date")
        company_name = d.get("company_name", "")

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        ISNULL(t.AccHeadCode, 0) AS Code,
                        ISNULL(t.AccHeadName, 'General') AS Name,
                        ISNULL(th.AC_Type, 'Assets') AS GroupName,
                        SUM(CASE WHEN t.EntryDate < ? THEN ISNULL(t.Debit, 0) ELSE 0 END) AS OpenDr,
                        SUM(CASE WHEN t.EntryDate < ? THEN ISNULL(t.Credit, 0) ELSE 0 END) AS OpenCr,
                        SUM(CASE WHEN t.EntryDate >= ? AND t.EntryDate <= ? THEN ISNULL(t.Debit, 0) ELSE 0 END) AS PeriodDr,
                        SUM(CASE WHEN t.EntryDate >= ? AND t.EntryDate <= ? THEN ISNULL(t.Credit, 0) ELSE 0 END) AS PeriodCr
                    FROM Trans_TransactionTable t WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..TransactionHead th WITH (NOLOCK) ON th.Code = t.AccHeadCode
                    WHERE t.Cancel = 0
                """
                params = [
                    f"{from_date} 00:00:00" if from_date else "1900-01-01",
                    f"{from_date} 00:00:00" if from_date else "1900-01-01",
                    f"{from_date} 00:00:00" if from_date else "1900-01-01",
                    f"{to_date} 23:59:59" if to_date else "2099-12-31",
                    f"{from_date} 00:00:00" if from_date else "1900-01-01",
                    f"{to_date} 23:59:59" if to_date else "2099-12-31",
                ]
                if company_name:
                    sql += " AND t.CompanyName = ?"
                    params.append(company_name)

                sql += " GROUP BY t.AccHeadCode, t.AccHeadName, th.AC_Type ORDER BY t.AccHeadName"
                cur.execute(sql, params)

                rows = []
                totals = {
                    "open_dr": Decimal("0.00"),
                    "open_cr": Decimal("0.00"),
                    "period_dr": Decimal("0.00"),
                    "period_cr": Decimal("0.00"),
                    "closing_dr": Decimal("0.00"),
                    "closing_cr": Decimal("0.00"),
                }

                for r in cur.fetchall():
                    open_dr = to_dec(r[3])
                    open_cr = to_dec(r[4])
                    per_dr = to_dec(r[5])
                    per_cr = to_dec(r[6])

                    # Net opening balance
                    net_open = open_dr - open_cr
                    disp_open_dr = net_open if net_open > 0 else Decimal("0.00")
                    disp_open_cr = -net_open if net_open < 0 else Decimal("0.00")

                    # Net closing balance
                    net_closing = net_open + per_dr - per_cr
                    closing_dr = net_closing if net_closing > 0 else Decimal("0.00")
                    closing_cr = -net_closing if net_closing < 0 else Decimal("0.00")

                    row = {
                        "code": r[0],
                        "name": r[1] or "",
                        "group_name": r[2] or "",
                        "opening_debit": float(disp_open_dr),
                        "opening_credit": float(disp_open_cr),
                        "period_debit": float(per_dr),
                        "period_credit": float(per_cr),
                        "closing_debit": float(closing_dr),
                        "closing_credit": float(closing_cr),
                    }
                    rows.append(row)

                    totals["open_dr"] += disp_open_dr
                    totals["open_cr"] += disp_open_cr
                    totals["period_dr"] += per_dr
                    totals["period_cr"] += per_cr
                    totals["closing_dr"] += closing_dr
                    totals["closing_cr"] += closing_cr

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
        writer.writerow(["Code", "Name", "Group", "Opening Dr", "Opening Cr", "Period Dr", "Period Cr", "Closing Dr", "Closing Cr"])
        for r in rows:
            writer.writerow([r["code"], r["name"], r["group_name"], r["opening_debit"], r["opening_credit"], r["period_debit"], r["period_credit"], r["closing_debit"], r["closing_credit"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="TrialBalanceReport.csv"'
        return response


# 3. Ledger Report ViewSet (Tree View & Grid View)
class LedgerReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM GroupHead WHERE Active=1 ORDER BY Name")
                groups = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name, ShortName, GroupHeadCode FROM TransactionHead WHERE Cancel=0 ORDER BY Name")
                heads = [{"Code": r[0], "Name": r[1] or "", "ShortName": r[2] or "", "GroupHeadCode": r[3] or 0} for r in cur.fetchall()]
            return Response({"companies": companies, "groups": groups, "heads": heads})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = LedgerReportFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        CONVERT(varchar, t.PassedDate, 103) AS PassedDate,
                        CONVERT(varchar, t.EntryDate, 103) AS EntryDate,
                        ISNULL(t.EntryNo, '') AS EntryNo,
                        ISNULL(t.Naration, '') AS Particulars,
                        ISNULL(t.Debit, 0) AS Debit,
                        ISNULL(t.Credit, 0) AS Credit,
                        ISNULL(t.AccHeadName, '') AS HeadName
                    FROM Trans_TransactionTable t WITH (NOLOCK)
                    WHERE t.Cancel = 0
                """
                params = []
                if d.get("from_date"):
                    sql += " AND t.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND t.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("company_name"):
                    sql += " AND t.CompanyName = ?"
                    params.append(d["company_name"])
                if d.get("transaction_head_code"):
                    sql += " AND t.AccHeadCode = ?"
                    params.append(d["transaction_head_code"])

                sql += " ORDER BY t.EntryDate ASC, t.SavedOrder ASC, t.EntryNo ASC"
                cur.execute(sql, params)

                rows = []
                running_balance = Decimal("0.00")
                total_debit = Decimal("0.00")
                total_credit = Decimal("0.00")

                for r in cur.fetchall():
                    dr = to_dec(r[4])
                    cr = to_dec(r[5])
                    running_balance += (dr - cr)
                    total_debit += dr
                    total_credit += cr

                    rows.append({
                        "passed_date": r[0] or "",
                        "entry_date": r[1] or "",
                        "entry_no": r[2] or "",
                        "particulars": r[3] or "",
                        "debit": float(dr),
                        "credit": float(cr),
                        "balance": float(running_balance),
                        "head_name": r[6] or "",
                    })

            return Response({
                "rows": rows,
                "totals": {
                    "debit": float(total_debit),
                    "credit": float(total_credit),
                    "closing_balance": float(running_balance),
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
        writer.writerow(["Passed Date", "Entry Date", "Entry No", "Particulars", "Debit", "Credit", "Balance"])
        for r in rows:
            writer.writerow([r["passed_date"], r["entry_date"], r["entry_no"], r["particulars"], r["debit"], r["credit"], r["balance"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="LedgerReport.csv"'
        return response


# 4. All Ledger Report ViewSet
class AllLedgerReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name, ShortName FROM TransactionHead WHERE Cancel=0 ORDER BY Name")
                heads = [{"Code": r[0], "Name": r[1] or "", "ShortName": r[2] or ""} for r in cur.fetchall()]
            return Response({"companies": companies, "heads": heads})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = AllLedgerFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT 
                        ISNULL(t.AccHeadName, '') AS AccountHead,
                        CONVERT(varchar, t.EntryDate, 103) AS EntryDate,
                        ISNULL(t.EntryNo, '') AS EntryNo,
                        ISNULL(t.Naration, '') AS Particulars,
                        ISNULL(t.Debit, 0) AS Debit,
                        ISNULL(t.Credit, 0) AS Credit
                    FROM Trans_TransactionTable t WITH (NOLOCK)
                    WHERE t.Cancel = 0
                """
                params = []
                if d.get("from_date"):
                    sql += " AND t.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND t.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("company_name"):
                    sql += " AND t.CompanyName = ?"
                    params.append(d["company_name"])
                if d.get("from_head_name"):
                    sql += " AND t.AccHeadName >= ?"
                    params.append(d["from_head_name"])
                if d.get("to_head_name"):
                    sql += " AND t.AccHeadName <= ?"
                    params.append(d["to_head_name"])

                sql += " ORDER BY t.AccHeadName ASC, t.EntryDate ASC, t.SavedOrder ASC"
                cur.execute(sql, params)

                rows = []
                current_head = None
                running_balance = Decimal("0.00")
                total_debit = Decimal("0.00")
                total_credit = Decimal("0.00")

                for r in cur.fetchall():
                    head = r[0] or ""
                    dr = to_dec(r[4])
                    cr = to_dec(r[5])

                    if head != current_head:
                        current_head = head
                        running_balance = Decimal("0.00")

                    running_balance += (dr - cr)
                    total_debit += dr
                    total_credit += cr

                    rows.append({
                        "account_head": head,
                        "entry_date": r[1] or "",
                        "entry_no": r[2] or "",
                        "particulars": r[3] or "",
                        "debit": float(dr),
                        "credit": float(cr),
                        "balance": float(running_balance),
                    })

            return Response({
                "rows": rows,
                "totals": {
                    "debit": float(total_debit),
                    "credit": float(total_credit),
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
        writer.writerow(["Account Head", "Entry Date", "Entry No", "Particulars", "Debit", "Credit", "Balance"])
        for r in rows:
            writer.writerow([r["account_head"], r["entry_date"], r["entry_no"], r["particulars"], r["debit"], r["credit"], r["balance"]])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="AllLedgerReport.csv"'
        return response
