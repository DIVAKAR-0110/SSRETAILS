from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.master_combine_reports import (
    AgentTransactionHeadFilterSerializer,
    CombineGroupLedgerFilterSerializer,
    CombineTPLBalanceFilterSerializer,
    GroupTransactionHeadListFilterSerializer,
)
from textile.views.Reports.combine_reports import (
    append_company_filter,
    build_csv_response,
    fetch_master_lookups,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)


# 1. Combine Group Ledger Report ViewSet
class CombineGroupLedgerReportViewSet(viewsets.ViewSet):
    """ViewSet for Combine Group Ledger Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups(include_groups=True, include_heads=True)
            return Response({"groups": data["groups"], "heads": data["heads"]})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CombineGroupLedgerFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        is_all = d.get("is_all", False)
        is_nil = d.get("is_nil", False)

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        CONVERT(varchar, t.EntryDate, 103) AS EntryDate,
                        ISNULL(t.EntryNo, '') AS EntryNo,
                        ISNULL(t.CompanyName, '') AS CompanyName,
                        ISNULL(gh.Name, ISNULL(th.AC_Type, 'General Group')) AS GroupHead,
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
                if not is_all:
                    if d.get("group_head_code"):
                        sql += " AND gh.Code = ?"
                        params.append(d["group_head_code"])
                    elif d.get("group_head_name"):
                        sql += " AND gh.Name = ?"
                        params.append(d["group_head_name"])
                    if d.get("transaction_head_code"):
                        sql += " AND t.AccHeadCode = ?"
                        params.append(d["transaction_head_code"])
                    elif d.get("transaction_head_name"):
                        sql += " AND t.AccHeadName = ?"
                        params.append(d["transaction_head_name"])
                if not is_nil:
                    sql += " AND (ISNULL(t.Debit, 0) <> 0 OR ISNULL(t.Credit, 0) <> 0)"

                sql += " ORDER BY GroupHead ASC, TransactionHead ASC, t.EntryDate ASC, t.SavedOrder ASC"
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
        headers = ["Entry Date", "Entry No", "Company", "Group Head", "Transaction Head", "Particulars", "Debit", "Credit", "Balance"]
        data_rows = [
            [r["entry_date"], r["entry_no"], r["company_name"], r["group_head"], r["transaction_head"], r["particulars"], r["debit"], r["credit"], r["balance"]]
            for r in rows
        ]
        return build_csv_response("CombineGroupLedgerReport.csv", headers, data_rows)


# 2. Combine T_P_L_Balance Report ViewSet
class CombineTPLBalanceReportViewSet(viewsets.ViewSet):
    """ViewSet for Combine Trading, Profit & Loss and Balance Sheet Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups()
            return Response({"companies": data["companies"]})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CombineTPLBalanceFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        report_type = d.get("report_type", "Group")
        combine_report = d.get("combine_report", False)
        company_names = d.get("company_names", [])

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                if report_type == "Single":
                    head_expr = "ISNULL(t.AccHeadName, 'General Ledger')"
                    group_cols = "t.AccHeadName, gh.Name, th.AC_Type"
                else:
                    head_expr = "ISNULL(gh.Name, ISNULL(t.AccHeadName, 'General Group'))"
                    group_cols = "gh.Name, t.AccHeadName, th.AC_Type"

                if not combine_report:
                    comp_expr = "ISNULL(t.CompanyName, '')"
                    group_cols += ", t.CompanyName"
                else:
                    comp_expr = "'COMBINED'"

                sql = f"""
                    SELECT
                        {head_expr} AS Particulars,
                        ISNULL(th.AC_Type, '') AS AcType,
                        {comp_expr} AS CompanyName,
                        SUM(ISNULL(t.Debit, 0)) AS TotalDebit,
                        SUM(ISNULL(t.Credit, 0)) AS TotalCredit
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

                sql = append_company_filter(sql, params, company_names)
                sql += f" GROUP BY {group_cols} ORDER BY Particulars ASC"
                cur.execute(sql, params)
                heads = cur.fetchall()

            trading = []
            profit_loss = []
            balance_sheet = []

            tot_sales = Decimal("0.00")
            tot_purchases = Decimal("0.00")
            tot_direct_exp = Decimal("0.00")
            tot_indirect_exp = Decimal("0.00")
            tot_indirect_inc = Decimal("0.00")

            for r in heads:
                name = (r[0] or "").strip()
                ac_type = (r[1] or "").strip().lower()
                comp = (r[2] or "").strip()
                deb = to_dec(r[3])
                cred = to_dec(r[4])
                nl = name.lower()
                label = f"{name} ({comp})" if (not combine_report and comp) else name

                if "sale" in nl:
                    amt = cred - deb
                    tot_sales += amt
                    trading.append({"particulars": label, "debit": 0.0 if amt >= 0 else float(abs(amt)), "credit": float(amt) if amt >= 0 else 0.0, "side": "Credit"})
                elif "purchase" in nl:
                    amt = deb - cred
                    tot_purchases += amt
                    trading.append({"particulars": label, "debit": float(amt) if amt >= 0 else 0.0, "credit": 0.0 if amt >= 0 else float(abs(amt)), "side": "Debit"})
                elif any(k in nl for k in ["wages", "freight", "carriage", "duty"]):
                    amt = deb - cred
                    tot_direct_exp += amt
                    trading.append({"particulars": label, "debit": float(amt) if amt >= 0 else 0.0, "credit": 0.0 if amt >= 0 else float(abs(amt)), "side": "Debit"})
                elif "expense" in ac_type or any(k in nl for k in ["salary", "rent", "office", "stationery", "telephone", "discount", "expense"]):
                    amt = deb - cred
                    tot_indirect_exp += amt
                    profit_loss.append({"particulars": label, "debit": float(amt) if amt >= 0 else 0.0, "credit": 0.0 if amt >= 0 else float(abs(amt)), "side": "Debit"})
                elif "income" in ac_type or any(k in nl for k in ["interest", "commission", "dividend", "income"]):
                    amt = cred - deb
                    tot_indirect_inc += amt
                    profit_loss.append({"particulars": label, "debit": 0.0 if amt >= 0 else float(abs(amt)), "credit": float(amt) if amt >= 0 else 0.0, "side": "Credit"})
                elif "asset" in ac_type or any(k in nl for k in ["bank", "cash", "debtor", "stock", "furniture", "building", "asset"]):
                    amt = deb - cred
                    balance_sheet.append({"particulars": label, "debit": float(amt) if amt >= 0 else 0.0, "credit": 0.0 if amt >= 0 else float(abs(amt)), "side": "Assets"})
                else:
                    amt = cred - deb
                    balance_sheet.append({"particulars": label, "debit": 0.0 if amt >= 0 else float(abs(amt)), "credit": float(amt) if amt >= 0 else 0.0, "side": "Liabilities"})

            gross_profit = tot_sales - (tot_purchases + tot_direct_exp)
            net_profit = gross_profit + tot_indirect_inc - tot_indirect_exp

            if heads:
                trading.append({
                    "particulars": "Gross Profit c/d" if gross_profit >= 0 else "Gross Loss c/d",
                    "debit": float(gross_profit) if gross_profit >= 0 else 0.0,
                    "credit": 0.0 if gross_profit >= 0 else float(abs(gross_profit)),
                    "side": "Debit" if gross_profit >= 0 else "Credit",
                })
                profit_loss.insert(0, {
                    "particulars": "Gross Profit b/d" if gross_profit >= 0 else "Gross Loss b/d",
                    "debit": 0.0 if gross_profit >= 0 else float(abs(gross_profit)),
                    "credit": float(gross_profit) if gross_profit >= 0 else 0.0,
                    "side": "Credit" if gross_profit >= 0 else "Debit",
                })
                profit_loss.append({
                    "particulars": "Net Profit transferred to Capital" if net_profit >= 0 else "Net Loss transferred to Capital",
                    "debit": float(net_profit) if net_profit >= 0 else 0.0,
                    "credit": 0.0 if net_profit >= 0 else float(abs(net_profit)),
                    "side": "Debit" if net_profit >= 0 else "Credit",
                })
                balance_sheet.append({
                    "particulars": "Net Profit / (Loss)",
                    "debit": 0.0 if net_profit >= 0 else float(abs(net_profit)),
                    "credit": float(net_profit) if net_profit >= 0 else 0.0,
                    "side": "Liabilities" if net_profit >= 0 else "Assets",
                })

            return Response({
                "trading": trading,
                "profit_loss": profit_loss,
                "balance_sheet": balance_sheet,
                "gross_profit": float(gross_profit),
                "net_profit": float(net_profit),
                "count": len(trading) + len(profit_loss) + len(balance_sheet),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        headers = ["Section", "Particulars", "Debit / Assets", "Credit / Liabilities"]
        data_rows = []
        for item in res.data.get("trading", []):
            data_rows.append(["Trading", item["particulars"], item["debit"], item["credit"]])
        for item in res.data.get("profit_loss", []):
            data_rows.append(["Profit & Loss", item["particulars"], item["debit"], item["credit"]])
        for item in res.data.get("balance_sheet", []):
            data_rows.append(["Balance Sheet", item["particulars"], item["debit"], item["credit"]])
        return build_csv_response("CombineTPLBalanceReport.csv", headers, data_rows)


# 3. Group Transaction Head List ViewSet
class GroupTransactionHeadListViewSet(viewsets.ViewSet):
    """ViewSet for Master Reports -> Group Transaction Head List."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups(include_groups=True)
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPLOCATIONMAS @MODE=3")
                locations = [
                    {"Code": r[0], "Name": r[1] or "", "ShortName": r[2] or "", "Active": bool(r[4])}
                    for r in cur.fetchall()
                    if bool(r[4])
                ]
                cur.execute("SELECT DISTINCT ISNULL(ShortName, '') FROM TransactionHead WHERE Cancel=0 AND ISNULL(ShortName, '') <> '' ORDER BY 1")
                lookups_list = [r[0] for r in cur.fetchall()]
            return Response({
                "locations": locations,
                "companies": data["companies"],
                "groups": data["groups"],
                "lookups": lookups_list,
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = GroupTransactionHeadListFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        th.Code,
                        ISNULL(th.Name, '') AS Name,
                        ISNULL(th.ShortName, '') AS ShortName,
                        ISNULL(gh.Name, '') AS GroupHeadName,
                        ISNULL(th.AC_Type, '') AS AcType,
                        ISNULL(th.HeadType, 0) AS HeadType,
                        ISNULL(lm.Name, '') AS LocationName,
                        CASE WHEN ISNULL(th.Cancel, 0) = 0 THEN 'Active' ELSE 'Canceled' END AS Status
                    FROM TransactionHead th WITH (NOLOCK)
                    LEFT JOIN GroupHead gh WITH (NOLOCK) ON gh.Code = th.GroupHeadCode
                    LEFT JOIN LocationMas lm WITH (NOLOCK) ON lm.Code = th.LocationCode
                    WHERE ISNULL(th.Cancel, 0) = 0
                """
                params = []
                if d.get("location_code"):
                    sql += " AND th.LocationCode = ?"
                    params.append(d["location_code"])
                if d.get("group_head_code"):
                    sql += " AND th.GroupHeadCode = ?"
                    params.append(d["group_head_code"])
                if d.get("lookup"):
                    sql += " AND th.ShortName = ?"
                    params.append(d["lookup"])

                sql += " ORDER BY gh.Name ASC, th.Name ASC"
                cur.execute(sql, params)
                rows = [
                    {
                        "code": r[0] or 0,
                        "name": r[1] or "",
                        "shortname": r[2] or "",
                        "group_head_name": r[3] or "",
                        "ac_type": r[4] or "",
                        "head_type": r[5] or 0,
                        "location_name": r[6] or "",
                        "status": r[7] or "Active",
                    }
                    for r in cur.fetchall()
                ]

            return Response({"rows": rows, "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        headers = ["Code", "Transaction Head", "ShortName / LookUp", "Group Head", "AC Type", "Head Type", "Location", "Status"]
        data_rows = [
            [r["code"], r["name"], r["shortname"], r["group_head_name"], r["ac_type"], r["head_type"], r["location_name"], r["status"]]
            for r in rows
        ]
        return build_csv_response("GroupTransactionHeadList.csv", headers, data_rows)


# 4. Agent For Transaction Head ViewSet
class AgentForTransactionHeadViewSet(viewsets.ViewSet):
    """ViewSet for Master Reports -> Agent For Transaction Head."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups()
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPAGENTMAS @MODE=3")
                agents = [
                    {
                        "Code": r[0],
                        "Name": r[1] or "",
                        "ShortName": r[2] or "",
                        "Active": bool(r[3]),
                    }
                    for r in cur.fetchall()
                    if bool(r[3])
                ]
                shortnames = sorted({a["ShortName"] for a in agents if a["ShortName"]})
            return Response({
                "companies": data["companies"],
                "agents": agents,
                "shortnames": shortnames,
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = AgentTransactionHeadFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        view_mode = d.get("view_mode", "grid")

        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        a.Code,
                        ISNULL(a.Name, '') AS AgentName,
                        ISNULL(a.ShortName, '') AS ShortName,
                        ISNULL(a.CommissionPercent, 0) AS CommissionPercent,
                        ISNULL(c.Name, '') AS CityName,
                        ISNULL(a.Mobile, ISNULL(a.Phoneno, '')) AS Mobile,
                        ISNULL(a.AccountHeadCode, 0) AS AccHeadCode,
                        ISNULL(th.Name, ISNULL(a.AccHeadName, '')) AS AccHeadName,
                        ISNULL(cm.Name, '') AS CompanyName,
                        ISNULL(acm.OpeningBalance, 0) AS OpeningBalance
                    FROM AgentMas a WITH (NOLOCK)
                    LEFT JOIN CityMas c WITH (NOLOCK) ON c.Code = a.CityCode
                    LEFT JOIN TransactionHead th WITH (NOLOCK) ON th.Code = a.AccountHeadCode
                    LEFT JOIN AgentCompanyMas acm WITH (NOLOCK) ON acm.AgentCode = a.Code
                    LEFT JOIN CompanyMas cm WITH (NOLOCK) ON cm.Code = acm.CompanyCode
                    WHERE a.Active = 1
                """
                params = []
                if d.get("agent_code"):
                    sql += " AND a.Code = ?"
                    params.append(d["agent_code"])
                if d.get("shortname"):
                    sql += " AND a.ShortName = ?"
                    params.append(d["shortname"])
                if d.get("company_name"):
                    sql += " AND (cm.Name = ? OR cm.Name IS NULL)"
                    params.append(d["company_name"])

                sql += " ORDER BY a.Name ASC, cm.Name ASC"
                cur.execute(sql, params)

                rows = []
                tot_open = Decimal("0.00")
                for r in cur.fetchall():
                    open_bal = to_dec(r[9])
                    comm_pct = to_dec(r[3])
                    tot_open += open_bal
                    rows.append({
                        "agent_code": r[0] or 0,
                        "agent_name": r[1] or "",
                        "shortname": r[2] or "",
                        "commission_percent": float(comm_pct),
                        "city_name": r[4] or "",
                        "mobile": r[5] or "",
                        "acc_head_code": r[6] or 0,
                        "acc_head_name": r[7] or "",
                        "company_name": r[8] or (d.get("company_name") or ""),
                        "opening_balance": float(open_bal),
                    })

            return Response({
                "view_mode": view_mode,
                "rows": rows,
                "totals": {"opening_balance": float(tot_open)},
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
        headers = ["Agent Code", "Agent Name", "ShortName", "Comm %", "City", "Mobile", "Head Code", "Transaction Head", "Company", "Opening Balance"]
        data_rows = [
            [
                r["agent_code"], r["agent_name"], r["shortname"], r["commission_percent"],
                r["city_name"], r["mobile"], r["acc_head_code"], r["acc_head_name"],
                r["company_name"], r["opening_balance"],
            ]
            for r in rows
        ]
        return build_csv_response("AgentForTransactionHead.csv", headers, data_rows)
