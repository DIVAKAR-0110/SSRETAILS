from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.analysis_reports import (
    CustomHeadAnalysisFilterSerializer,
    DaywiseAnalysisFilterSerializer,
    MonthwiseAnalysisFilterSerializer,
    YearwiseAnalysisFilterSerializer,
)
from textile.views.Reports.combine_reports import (
    build_csv_response,
    fetch_master_lookups,
    get_tran_connection,
    to_dec,
)


def compute_opening_balance(cur, d):
    """Compute opening balance (Debit - Credit) strictly prior to from_date."""
    from_date = d.get("from_date")
    if not from_date:
        return Decimal("0.00")

    sql = """
        SELECT SUM(ISNULL(t.Debit, 0) - ISNULL(t.Credit, 0))
        FROM Trans_TransactionTable t WITH (NOLOCK)
        WHERE t.Cancel = 0 AND t.EntryDate < ?
    """
    params = [f"{from_date} 00:00:00"]
    if d.get("company_name"):
        sql += " AND t.CompanyName = ?"
        params.append(d["company_name"])
    if d.get("transaction_head_code"):
        sql += " AND t.AccHeadCode = ?"
        params.append(d["transaction_head_code"])
    elif d.get("transaction_head_name"):
        sql += " AND t.AccHeadName = ?"
        params.append(d["transaction_head_name"])

    cur.execute(sql, params)
    row = cur.fetchone()
    return to_dec(row[0] if row else 0)


def execute_period_analysis(d, period_kind):
    """
    Shared engine for Daywise, Monthwise, and Yearwise ledger analysis
    against Trans_TransactionTable.
    """
    with get_tran_connection() as conn:
        cur = conn.cursor()
        running_balance = compute_opening_balance(cur, d)

        if period_kind == "day":
            select_label = "CONVERT(varchar, CAST(t.EntryDate AS DATE), 103) AS PeriodLabel"
            sort_expr = "CAST(t.EntryDate AS DATE)"
            group_expr = "CAST(t.EntryDate AS DATE)"
        elif period_kind == "month":
            select_label = "DATENAME(month, t.EntryDate) + ' ' + CAST(YEAR(t.EntryDate) AS varchar(4)) AS PeriodLabel"
            sort_expr = "YEAR(t.EntryDate), MONTH(t.EntryDate)"
            group_expr = "YEAR(t.EntryDate), MONTH(t.EntryDate), DATENAME(month, t.EntryDate)"
        else:  # financial year (Apr-Mar)
            fy_start = "CASE WHEN MONTH(t.EntryDate) >= 4 THEN YEAR(t.EntryDate) ELSE YEAR(t.EntryDate) - 1 END"
            select_label = f"CAST({fy_start} AS varchar(4)) + '-' + CAST(({fy_start}) + 1 AS varchar(4)) AS PeriodLabel"
            sort_expr = fy_start
            group_expr = fy_start

        sql = f"""
            SELECT
                {select_label},
                SUM(ISNULL(t.Debit, 0)) AS TotalDebit,
                SUM(ISNULL(t.Credit, 0)) AS TotalCredit
            FROM Trans_TransactionTable t WITH (NOLOCK)
            WHERE t.Cancel = 0 AND t.EntryDate IS NOT NULL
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
        elif d.get("transaction_head_name"):
            sql += " AND t.AccHeadName = ?"
            params.append(d["transaction_head_name"])

        sql += f" GROUP BY {group_expr} ORDER BY {sort_expr} ASC"
        cur.execute(sql, params)

        rows = []
        tot_dr = Decimal("0.00")
        tot_cr = Decimal("0.00")
        for r in cur.fetchall():
            open_bal = running_balance
            dr = to_dec(r[1])
            cr = to_dec(r[2])
            close_bal = open_bal + dr - cr
            running_balance = close_bal
            tot_dr += dr
            tot_cr += cr
            rows.append({
                "period": r[0] or "",
                "opening_balance": float(open_bal),
                "debit": float(dr),
                "credit": float(cr),
                "closing_balance": float(close_bal),
            })

    return {
        "rows": rows,
        "totals": {
            "debit": float(tot_dr),
            "credit": float(tot_cr),
            "closing_balance": float(running_balance),
        },
        "count": len(rows),
    }


class BasePeriodAnalysisViewSet(viewsets.ViewSet):
    """Shared ViewSet base for Daywise, Monthwise, and Yearwise Analysis."""
    serializer_class = DaywiseAnalysisFilterSerializer
    period_kind = "day"
    csv_filename = "AnalysisReport.csv"
    first_col_header = "Period"

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups(include_heads=True)
            return Response({"companies": data["companies"], "heads": data["heads"]})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = self.serializer_class(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            return Response(execute_period_analysis(ser.validated_data, self.period_kind))
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        headers = [self.first_col_header, "Opening Balance", "Debit", "Credit", "Closing Balance"]
        data_rows = [
            [r["period"], r["opening_balance"], r["debit"], r["credit"], r["closing_balance"]]
            for r in rows
        ]
        return build_csv_response(self.csv_filename, headers, data_rows)


class DaywiseAnalysisReportViewSet(BasePeriodAnalysisViewSet):
    serializer_class = DaywiseAnalysisFilterSerializer
    period_kind = "day"
    csv_filename = "DaywiseAnalysisReport.csv"
    first_col_header = "Date"


class MonthwiseAnalysisReportViewSet(BasePeriodAnalysisViewSet):
    serializer_class = MonthwiseAnalysisFilterSerializer
    period_kind = "month"
    csv_filename = "MonthwiseAnalysisReport.csv"
    first_col_header = "Month"


class YearwiseAnalysisReportViewSet(BasePeriodAnalysisViewSet):
    serializer_class = YearwiseAnalysisFilterSerializer
    period_kind = "year"
    csv_filename = "YearwiseAnalysisReport.csv"
    first_col_header = "Financial Year"


# 4. Custom Head Analysis Report ViewSet
class CustomHeadAnalysisReportViewSet(viewsets.ViewSet):
    """ViewSet for Reports -> Accounts -> Analysis Reports -> Custom Head Analysis."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups(include_groups=True, include_heads=True)
            return Response({
                "companies": data["companies"],
                "groups": data["groups"],
                "heads": data["heads"],
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CustomHeadAnalysisFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        CONVERT(varchar, t.EntryDate, 103) AS EntryDate,
                        ISNULL(t.EntryNo, '') AS EntryNo,
                        ISNULL(t.CompanyName, '') AS CompanyName,
                        ISNULL(gh.Name, ISNULL(th.AC_Type, 'General')) AS GroupHead,
                        ISNULL(t.AccHeadName, '') AS TransactionHead,
                        ISNULL(t.Naration, '') AS Particulars,
                        ISNULL(t.Debit, 0) AS Debit,
                        ISNULL(t.Credit, 0) AS Credit
                    FROM Trans_TransactionTable t WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..TransactionHead th WITH (NOLOCK) ON th.Code = t.AccHeadCode
                    LEFT JOIN GANESHSSRETAIL..GroupHead gh WITH (NOLOCK) ON gh.Code = th.GroupHeadCode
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
                if d.get("group_head_code"):
                    sql += " AND gh.Code = ?"
                    params.append(d["group_head_code"])
                if d.get("transaction_head_code"):
                    sql += " AND t.AccHeadCode = ?"
                    params.append(d["transaction_head_code"])
                elif d.get("transaction_head_name"):
                    sql += " AND t.AccHeadName = ?"
                    params.append(d["transaction_head_name"])

                sql += " ORDER BY t.EntryDate ASC, t.SavedOrder ASC, t.EntryNo ASC"
                cur.execute(sql, params)

                rows = []
                running_balance = Decimal("0.00")
                tot_dr = Decimal("0.00")
                tot_cr = Decimal("0.00")

                for r in cur.fetchall():
                    dr = to_dec(r[6])
                    cr = to_dec(r[7])
                    running_balance += (dr - cr)
                    tot_dr += dr
                    tot_cr += cr
                    rows.append({
                        "entry_date": r[0] or "",
                        "entry_no": r[1] or "",
                        "company_name": r[2] or "",
                        "group_head": r[3] or "",
                        "transaction_head": r[4] or "",
                        "particulars": r[5] or "",
                        "debit": float(dr),
                        "credit": float(cr),
                        "balance": float(running_balance),
                    })

            return Response({
                "rows": rows,
                "totals": {
                    "debit": float(tot_dr),
                    "credit": float(tot_cr),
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
        headers = ["Date", "Entry No", "Company", "Group Head", "Transaction Head", "Particulars", "Debit", "Credit", "Balance"]
        data_rows = [
            [r["entry_date"], r["entry_no"], r["company_name"], r["group_head"], r["transaction_head"], r["particulars"], r["debit"], r["credit"], r["balance"]]
            for r in rows
        ]
        return build_csv_response("CustomHeadAnalysisReport.csv", headers, data_rows)
