import csv
import io
from decimal import Decimal
import pyodbc
from django.http import HttpResponse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.combine_reports import (
    CombineGroupBalanceFilterSerializer,
    CombineLedgerFilterSerializer,
    CombineMonthwiseFilterSerializer,
    CombineTrialBalanceFilterSerializer,
    CompanyConsolidateFilterSerializer,
)

TRAN_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;"
MAS_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAIL;Trusted_Connection=yes;"


def get_tran_connection():
    """Return a pyodbc connection to GANESHSSRETAILTRAN."""
    return pyodbc.connect(TRAN_CONN)


def get_mas_connection():
    """Return a pyodbc connection to GANESHSSRETAIL."""
    return pyodbc.connect(MAS_CONN)


def to_dec(val):
    """Safely convert numeric DB values to Decimal."""
    if val is None:
        return Decimal("0.00")
    try:
        return Decimal(str(val))
    except Exception:
        return Decimal("0.00")


def fetch_master_lookups(include_groups=False, include_heads=False):
    """Fetch active companies (SPCOMPANYMAS), groups (spGroupHead), and heads (SPTRANSACTIONHEAD)."""
    data = {"companies": [], "groups": [], "heads": []}
    with get_mas_connection() as conn:
        cur = conn.cursor()
        cur.execute("EXEC SPCOMPANYMAS @MODE=3")
        data["companies"] = [
            {"Code": r[0], "Name": r[1] or "", "ShortName": r[2] or "", "Active": bool(r[5])}
            for r in cur.fetchall()
            if bool(r[5])
        ]
        if include_groups:
            cur.execute("EXEC spGroupHead @MODE=3, @ACTIVE=1")
            data["groups"] = [
                {
                    "Code": r[0],
                    "ShortName": r[1] or "",
                    "Name": r[2] or "",
                    "AC_Type": r[3] or "",
                    "HeadType": r[4] or "",
                    "GroupHead": r[5] or "",
                }
                for r in cur.fetchall()
            ]
        if include_heads:
            cur.execute("EXEC SPTRANSACTIONHEAD @MODE=3")
            data["heads"] = [
                {
                    "Code": r[0],
                    "Name": r[1] or "",
                    "ShortName": r[2] or "",
                    "GroupHeadName": r[3] or "",
                }
                for r in cur.fetchall()
            ]
    return data


def append_company_filter(sql, params, company_names, alias="t"):
    """Append parameterized CompanyName IN (...) clause when specific companies are selected."""
    cleaned = [c.strip() for c in (company_names or []) if c and c.strip()]
    if cleaned:
        placeholders = ", ".join("?" for _ in cleaned)
        sql += f" AND {alias}.CompanyName IN ({placeholders})"
        params.extend(cleaned)
    return sql


def build_csv_response(filename, headers, row_arrays):
    """Stream rows as a downloadable CSV file."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headers)
    for r in row_arrays:
        writer.writerow(r)
    response = HttpResponse(output.getvalue(), content_type="text/csv")
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    return response


# 1. Combine Group Balance Report ViewSet
class CombineGroupBalanceReportViewSet(viewsets.ViewSet):
    """ViewSet for Combine Group Balance Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups(include_groups=True)
            return Response({"companies": data["companies"], "groups": data["groups"]})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CombineGroupBalanceFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        from_date = d.get("from_date")
        to_date = d.get("to_date")
        from_str = f"{from_date} 00:00:00" if from_date else "1900-01-01 00:00:00"
        to_str = f"{to_date} 23:59:59" if to_date else "2099-12-31 23:59:59"
        company_based = d.get("company_based", False)
        head_level = d.get("head_level", "Group")
        is_all = d.get("is_all", False)
        company_names = [] if is_all else d.get("company_names", [])

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                group_cols = ["ISNULL(gh.Name, ISNULL(th.AC_Type, 'General Group'))"]
                if head_level == "Single":
                    select_code = "ISNULL(t.AccHeadCode, 0)"
                    select_head = "ISNULL(t.AccHeadName, '')"
                    group_cols.extend(["t.AccHeadCode", "t.AccHeadName"])
                else:
                    select_code = "ISNULL(gh.Code, 0)"
                    select_head = "ISNULL(gh.Name, ISNULL(th.AC_Type, 'General Group'))"
                    group_cols.append("gh.Code")

                if company_based:
                    select_company = "ISNULL(t.CompanyName, '')"
                    group_cols.append("t.CompanyName")
                else:
                    select_company = "'ALL SELECTED'"

                sql = f"""
                    SELECT
                        {select_code} AS Code,
                        {select_head} AS HeadName,
                        ISNULL(gh.Name, ISNULL(th.AC_Type, 'General Group')) AS GroupName,
                        {select_company} AS CompanyName,
                        SUM(CASE WHEN t.EntryDate < ? THEN ISNULL(t.Debit, 0) - ISNULL(t.Credit, 0) ELSE 0 END) AS OpenBal,
                        SUM(CASE WHEN t.EntryDate >= ? AND t.EntryDate <= ? THEN ISNULL(t.Debit, 0) ELSE 0 END) AS PeriodDr,
                        SUM(CASE WHEN t.EntryDate >= ? AND t.EntryDate <= ? THEN ISNULL(t.Credit, 0) ELSE 0 END) AS PeriodCr
                    FROM Trans_TransactionTable t WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..TransactionHead th WITH (NOLOCK) ON th.Code = t.AccHeadCode
                    LEFT JOIN GANESHSSRETAIL..GroupHead gh WITH (NOLOCK) ON gh.Code = th.GroupHeadCode
                    WHERE t.Cancel = 0
                """
                params = [from_str, from_str, to_str, from_str, to_str]

                if d.get("group_code"):
                    sql += " AND gh.Code = ?"
                    params.append(d["group_code"])
                elif d.get("group_name"):
                    sql += " AND gh.Name = ?"
                    params.append(d["group_name"])

                sql = append_company_filter(sql, params, company_names)
                sql += f" GROUP BY {', '.join(group_cols)} ORDER BY HeadName"

                cur.execute(sql, params)
                rows = []
                tot_open = Decimal("0.00")
                tot_dr = Decimal("0.00")
                tot_cr = Decimal("0.00")
                tot_close = Decimal("0.00")

                for r in cur.fetchall():
                    open_bal = to_dec(r[4])
                    dr = to_dec(r[5])
                    cr = to_dec(r[6])
                    close_bal = open_bal + dr - cr

                    tot_open += open_bal
                    tot_dr += dr
                    tot_cr += cr
                    tot_close += close_bal

                    rows.append({
                        "code": r[0] or 0,
                        "head_name": r[1] or "",
                        "group_name": r[2] or "",
                        "company_name": r[3] or "",
                        "opening_balance": float(abs(open_bal)),
                        "debit": float(dr),
                        "credit": float(cr),
                        "closing_balance": float(abs(close_bal)),
                        "balance_type": "Dr" if close_bal >= 0 else "Cr",
                    })

            return Response({
                "rows": rows,
                "totals": {
                    "opening_balance": float(abs(tot_open)),
                    "debit": float(tot_dr),
                    "credit": float(tot_cr),
                    "closing_balance": float(abs(tot_close)),
                    "balance_type": "Dr" if tot_close >= 0 else "Cr",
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
        headers = ["Code", "Particulars", "Group", "Company", "Opening Balance", "Debit", "Credit", "Closing Balance", "Dr/Cr"]
        data_rows = [
            [r["code"], r["head_name"], r["group_name"], r["company_name"], r["opening_balance"], r["debit"], r["credit"], r["closing_balance"], r["balance_type"]]
            for r in rows
        ]
        return build_csv_response("CombineGroupBalanceReport.csv", headers, data_rows)


# 2. Combine Ledger Report ViewSet
class CombineLedgerReportViewSet(viewsets.ViewSet):
    """ViewSet for Combine Ledger Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups(include_heads=True)
            return Response({"companies": data["companies"], "heads": data["heads"]})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CombineLedgerFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        is_all = d.get("is_all", False)
        company_names = [] if is_all else d.get("company_names", [])

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        CONVERT(varchar, t.EntryDate, 103) AS EntryDate,
                        ISNULL(t.EntryNo, '') AS VNo,
                        ISNULL(t.AccHeadName, '') AS TransactionHead,
                        ISNULL(t.Naration, '') AS Particulars,
                        ISNULL(t.Debit, 0) AS Debit,
                        ISNULL(t.Credit, 0) AS Credit,
                        ISNULL(t.CompanyName, '') AS CompanyName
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
                if d.get("transaction_head_code"):
                    sql += " AND t.AccHeadCode = ?"
                    params.append(d["transaction_head_code"])
                elif d.get("transaction_head_name"):
                    sql += " AND t.AccHeadName = ?"
                    params.append(d["transaction_head_name"])

                sql = append_company_filter(sql, params, company_names)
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
                        "entry_date": r[0] or "",
                        "v_no": r[1] or "",
                        "transaction_head": r[2] or "",
                        "particulars": r[3] or "",
                        "debit": float(dr),
                        "credit": float(cr),
                        "balance": float(running_balance),
                        "company_name": r[6] or "",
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
        headers = ["Entry Date", "V.No", "TransactionHead", "Particulars", "Company", "Debit", "Credit", "Balance"]
        data_rows = [
            [r["entry_date"], r["v_no"], r["transaction_head"], r["particulars"], r["company_name"], r["debit"], r["credit"], r["balance"]]
            for r in rows
        ]
        return build_csv_response("CombineLedgerReport.csv", headers, data_rows)


# 3. Combine Monthwise Report ViewSet
class CombineMonthwiseReportViewSet(viewsets.ViewSet):
    """ViewSet for Combine Monthwise Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups(include_heads=True)
            return Response({"companies": data["companies"], "heads": data["heads"]})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CombineMonthwiseFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        YEAR(t.EntryDate) AS Yr,
                        MONTH(t.EntryDate) AS Mo,
                        DATENAME(month, t.EntryDate) + ' ' + CAST(YEAR(t.EntryDate) AS varchar(4)) AS MonthLabel,
                        ISNULL(t.CompanyName, '') AS CompanyName,
                        ISNULL(t.AccHeadName, 'All Heads') AS TransactionHead,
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
                if d.get("transaction_head_code"):
                    sql += " AND t.AccHeadCode = ?"
                    params.append(d["transaction_head_code"])
                elif d.get("transaction_head_name"):
                    sql += " AND t.AccHeadName = ?"
                    params.append(d["transaction_head_name"])

                sql = append_company_filter(sql, params, d.get("company_names", []))
                sql += """
                    GROUP BY YEAR(t.EntryDate), MONTH(t.EntryDate), DATENAME(month, t.EntryDate), t.CompanyName, t.AccHeadName
                    ORDER BY Yr ASC, Mo ASC, CompanyName ASC, TransactionHead ASC
                """

                cur.execute(sql, params)
                rows = []
                tot_dr = Decimal("0.00")
                tot_cr = Decimal("0.00")

                for r in cur.fetchall():
                    dr = to_dec(r[5])
                    cr = to_dec(r[6])
                    net = dr - cr
                    tot_dr += dr
                    tot_cr += cr
                    rows.append({
                        "year_num": r[0] or 0,
                        "month_num": r[1] or 0,
                        "month_label": r[2] or "",
                        "company_name": r[3] or "",
                        "transaction_head": r[4] or "",
                        "debit": float(dr),
                        "credit": float(cr),
                        "net_balance": float(abs(net)),
                        "balance_type": "Dr" if net >= 0 else "Cr",
                    })

                tot_net = tot_dr - tot_cr

            return Response({
                "rows": rows,
                "totals": {
                    "debit": float(tot_dr),
                    "credit": float(tot_cr),
                    "net_balance": float(abs(tot_net)),
                    "balance_type": "Dr" if tot_net >= 0 else "Cr",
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
        headers = ["Month", "Company", "TransactionHead", "Debit", "Credit", "Net Balance", "Dr/Cr"]
        data_rows = [
            [r["month_label"], r["company_name"], r["transaction_head"], r["debit"], r["credit"], r["net_balance"], r["balance_type"]]
            for r in rows
        ]
        return build_csv_response("CombineMonthwiseReport.csv", headers, data_rows)


# 4. Company Consolidate Report ViewSet
class CompanyConsolidateReportViewSet(viewsets.ViewSet):
    """ViewSet for Company Consolidate Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups(include_groups=True)
            return Response({"companies": data["companies"], "groups": data["groups"]})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CompanyConsolidateFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        is_all = d.get("is_all", False)
        company_names = [] if is_all else d.get("company_names", [])
        report_type = d.get("report_type", "Group")

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                if report_type == "Single":
                    head_expr = "ISNULL(t.AccHeadName, '')"
                    code_expr = "ISNULL(t.AccHeadCode, 0)"
                    grp_expr = "ISNULL(gh.Name, ISNULL(th.AC_Type, 'General'))"
                    group_by = "t.AccHeadCode, t.AccHeadName, gh.Name, th.AC_Type, t.CompanyName"
                else:
                    head_expr = "ISNULL(gh.Name, ISNULL(th.AC_Type, 'General Group'))"
                    code_expr = "ISNULL(gh.Code, 0)"
                    grp_expr = "ISNULL(gh.Name, ISNULL(th.AC_Type, 'General Group'))"
                    group_by = "gh.Code, gh.Name, th.AC_Type, t.CompanyName"

                sql = f"""
                    SELECT
                        {code_expr} AS Code,
                        {head_expr} AS HeadName,
                        {grp_expr} AS GroupName,
                        ISNULL(t.CompanyName, '') AS CompanyName,
                        SUM(ISNULL(t.Debit, 0)) AS TotalDebit,
                        SUM(ISNULL(t.Credit, 0)) AS TotalCredit
                    FROM Trans_TransactionTable t WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..TransactionHead th WITH (NOLOCK) ON th.Code = t.AccHeadCode
                    LEFT JOIN GANESHSSRETAIL..GroupHead gh WITH (NOLOCK) ON gh.Code = th.GroupHeadCode
                    WHERE t.Cancel = 0
                """
                params = []
                if d.get("to_date"):
                    sql += " AND t.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("group_head_code"):
                    sql += " AND gh.Code = ?"
                    params.append(d["group_head_code"])
                elif d.get("group_head_name"):
                    sql += " AND gh.Name = ?"
                    params.append(d["group_head_name"])

                sql = append_company_filter(sql, params, company_names)
                sql += f" GROUP BY {group_by} ORDER BY HeadName ASC"

                cur.execute(sql, params)
                grouped = {}
                discovered_companies = set(c for c in company_names if c)

                for r in cur.fetchall():
                    code = r[0] or 0
                    head_name = r[1] or ""
                    group_name = r[2] or ""
                    comp_name = r[3] or "Default"
                    dr = to_dec(r[4])
                    cr = to_dec(r[5])
                    net = dr - cr

                    discovered_companies.add(comp_name)
                    key = (code, head_name, group_name)
                    if key not in grouped:
                        grouped[key] = {
                            "code": code,
                            "head_name": head_name,
                            "group_name": group_name,
                            "company_balances": {},
                            "total_debit": Decimal("0.00"),
                            "total_credit": Decimal("0.00"),
                        }
                    prev = grouped[key]["company_balances"].get(comp_name, Decimal("0.00"))
                    grouped[key]["company_balances"][comp_name] = prev + net
                    grouped[key]["total_debit"] += dr
                    grouped[key]["total_credit"] += cr

                sorted_companies = sorted(discovered_companies)
                rows = []
                grand_dr = Decimal("0.00")
                grand_cr = Decimal("0.00")

                for item in grouped.values():
                    net_bal = item["total_debit"] - item["total_credit"]
                    grand_dr += item["total_debit"]
                    grand_cr += item["total_credit"]
                    rows.append({
                        "code": item["code"],
                        "head_name": item["head_name"],
                        "group_name": item["group_name"],
                        "company_balances": {c: float(item["company_balances"].get(c, Decimal("0.00"))) for c in sorted_companies},
                        "total_debit": float(item["total_debit"]),
                        "total_credit": float(item["total_credit"]),
                        "net_balance": float(abs(net_bal)),
                        "balance_type": "Dr" if net_bal >= 0 else "Cr",
                    })

                grand_net = grand_dr - grand_cr

            return Response({
                "selected_companies": sorted_companies,
                "rows": rows,
                "totals": {
                    "total_debit": float(grand_dr),
                    "total_credit": float(grand_cr),
                    "net_balance": float(abs(grand_net)),
                    "balance_type": "Dr" if grand_net >= 0 else "Cr",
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
        companies = res.data.get("selected_companies", [])
        rows = res.data.get("rows", [])
        headers = ["Code", "Particulars", "Group"] + companies + ["Total Debit", "Total Credit", "Net Balance", "Dr/Cr"]
        data_rows = []
        for r in rows:
            comp_vals = [r["company_balances"].get(c, 0.0) for c in companies]
            data_rows.append([r["code"], r["head_name"], r["group_name"]] + comp_vals + [r["total_debit"], r["total_credit"], r["net_balance"], r["balance_type"]])
        return build_csv_response("CompanyConsolidateReport.csv", headers, data_rows)


# 5. Combine Trial Balance Report ViewSet
class CombineTrialBalanceReportViewSet(viewsets.ViewSet):
    """ViewSet for Combine Trial Balance Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups()
            return Response({"companies": data["companies"]})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CombineTrialBalanceFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        from_date = d.get("from_date")
        to_date = d.get("to_date")
        from_str = f"{from_date} 00:00:00" if from_date else "1900-01-01 00:00:00"
        to_str = f"{to_date} 23:59:59" if to_date else "2099-12-31 23:59:59"
        head_level = d.get("head_level", "Ledgerwise")
        company_names = d.get("company_names", [])

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                if head_level in ("Groupwise", "Summary"):
                    code_expr = "ISNULL(gh.Code, 0)"
                    name_expr = "ISNULL(gh.Name, ISNULL(th.AC_Type, 'General Group'))"
                    group_cols = "gh.Code, gh.Name, th.AC_Type, t.CompanyName"
                else:
                    code_expr = "ISNULL(t.AccHeadCode, 0)"
                    name_expr = "ISNULL(t.AccHeadName, '')"
                    group_cols = "t.AccHeadCode, t.AccHeadName, gh.Name, th.AC_Type, t.CompanyName"

                sql = f"""
                    SELECT
                        {code_expr} AS Code,
                        {name_expr} AS Particulars,
                        ISNULL(gh.Name, ISNULL(th.AC_Type, 'Assets')) AS GroupName,
                        ISNULL(t.CompanyName, '') AS CompanyName,
                        SUM(CASE WHEN t.EntryDate < ? THEN ISNULL(t.Debit, 0) ELSE 0 END) AS OpenDr,
                        SUM(CASE WHEN t.EntryDate < ? THEN ISNULL(t.Credit, 0) ELSE 0 END) AS OpenCr,
                        SUM(CASE WHEN t.EntryDate >= ? AND t.EntryDate <= ? THEN ISNULL(t.Debit, 0) ELSE 0 END) AS PeriodDr,
                        SUM(CASE WHEN t.EntryDate >= ? AND t.EntryDate <= ? THEN ISNULL(t.Credit, 0) ELSE 0 END) AS PeriodCr
                    FROM Trans_TransactionTable t WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..TransactionHead th WITH (NOLOCK) ON th.Code = t.AccHeadCode
                    LEFT JOIN GANESHSSRETAIL..GroupHead gh WITH (NOLOCK) ON gh.Code = th.GroupHeadCode
                    WHERE t.Cancel = 0
                """
                params = [from_str, from_str, from_str, to_str, from_str, to_str]
                sql = append_company_filter(sql, params, company_names)
                sql += f" GROUP BY {group_cols} ORDER BY Particulars ASC, CompanyName ASC"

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
                    open_dr = to_dec(r[4])
                    open_cr = to_dec(r[5])
                    per_dr = to_dec(r[6])
                    per_cr = to_dec(r[7])

                    net_open = open_dr - open_cr
                    disp_open_dr = net_open if net_open > 0 else Decimal("0.00")
                    disp_open_cr = -net_open if net_open < 0 else Decimal("0.00")

                    net_close = net_open + per_dr - per_cr
                    closing_dr = net_close if net_close > 0 else Decimal("0.00")
                    closing_cr = -net_close if net_close < 0 else Decimal("0.00")

                    rows.append({
                        "code": r[0] or 0,
                        "particulars": r[1] or "",
                        "group_name": r[2] or "",
                        "company_name": r[3] or "",
                        "opening_debit": float(disp_open_dr),
                        "opening_credit": float(disp_open_cr),
                        "period_debit": float(per_dr),
                        "period_credit": float(per_cr),
                        "closing_debit": float(closing_dr),
                        "closing_credit": float(closing_cr),
                    })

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
        headers = ["Code", "Particulars", "Group", "Company", "Opening Dr", "Opening Cr", "Period Dr", "Period Cr", "Closing Dr", "Closing Cr"]
        data_rows = [
            [
                r["code"], r["particulars"], r["group_name"], r["company_name"],
                r["opening_debit"], r["opening_credit"], r["period_debit"], r["period_credit"],
                r["closing_debit"], r["closing_credit"],
            ]
            for r in rows
        ]
        return build_csv_response("CombineTrialBalanceReport.csv", headers, data_rows)
