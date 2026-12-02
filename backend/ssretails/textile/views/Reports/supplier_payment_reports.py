from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.supplier_payment_reports import (
    AddressPrintFilterSerializer,
    ChequeCancelFilterSerializer,
    ChequePrintingGenSaveSerializer,
    ChequePrintingV2FilterSerializer,
    CompanywisePendingFilterSerializer,
    GeneralChequeListFilterSerializer,
    SupplierPaymentDetailsFilterSerializer,
    SupplierPaymentGroupListFilterSerializer,
    SupplierPaymentPendingFilterSerializer,
    SupplierPaymentSlipFilterSerializer,
)
from textile.views.Reports.combine_reports import (
    build_csv_response,
    fetch_master_lookups,
    get_mas_connection,
    get_tran_connection,
    to_dec,
)


def fetch_payment_entry_nos():
    """Fetch distinct active Payment EntryNo values from Trans_Payment_Mas."""
    with get_tran_connection() as conn:
        cur = conn.cursor()
        cur.execute("""
            SELECT DISTINCT EntryNo
            FROM Trans_Payment_Mas WITH (NOLOCK)
            WHERE ISNULL(Cancel, 0) = 0 AND ISNULL(EntryNo, '') <> ''
            ORDER BY EntryNo DESC
        """)
        return [r[0] for r in cur.fetchall()]


def fetch_banks_and_suppliers():
    """Fetch active banks and suppliers (with city, pincode, address, acc_no) from GANESHSSRETAIL."""
    with get_mas_connection() as conn:
        cur = conn.cursor()
        cur.execute("SELECT Code, Name, Shortname FROM BankMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name")
        banks = [{"Code": r[0], "Name": r[1] or "", "ShortName": r[2] or ""} for r in cur.fetchall()]

        cur.execute("""
            SELECT
                s.Code,
                ISNULL(s.Name, '') AS Name,
                ISNULL(s.ShortName, '') AS ShortName,
                ISNULL(s.Address, '') AS Address,
                ISNULL(c.Name, '') AS CityName,
                ISNULL(s.Pincode, '') AS Pincode,
                ISNULL(s.Mobile, ISNULL(s.Phoneno, '')) AS Mobile,
                ISNULL(s.AccountNo, '') AS AccountNo,
                ISNULL(s.CreditDays, 0) AS CreditDays
            FROM SupplierMas s WITH (NOLOCK)
            LEFT JOIN CityMas c WITH (NOLOCK) ON c.Code = s.CityCode
            WHERE s.Active = 1
            ORDER BY s.Name ASC
        """)
        suppliers = [
            {
                "Code": r[0],
                "Name": r[1] or "",
                "ShortName": r[2] or "",
                "Address": r[3] or "",
                "CityName": r[4] or "",
                "Pincode": r[5] or "",
                "Mobile": r[6] or "",
                "AccountNo": r[7] or "",
                "CreditDays": r[8] or 0,
            }
            for r in cur.fetchall()
        ]
    return banks, suppliers


# 1. Supplier Cheque Printing ViewSet
class SupplierChequePrintingViewSet(viewsets.ViewSet):
    """ViewSet for Accounts -> Supplier Payment Reports -> Cheque Printing."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            comp_data = fetch_master_lookups()
            banks, _ = fetch_banks_and_suppliers()
            entry_nos = fetch_payment_entry_nos()
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT ISNULL(FILENAME1, ''), ISNULL(FILEPATH, '') FROM ChequeDesignPath WITH (NOLOCK)")
                paths = [{"filename": r[0], "filepath": r[1]} for r in cur.fetchall()]
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute("""
                    SELECT DISTINCT DDorChequeNo
                    FROM Trans_PaymentMode_det WITH (NOLOCK)
                    WHERE ISNULL(Cancel, 0) = 0 AND ISNULL(DDorChequeNo, '') <> ''
                    ORDER BY DDorChequeNo DESC
                """)
                cheque_nos = [r[0] for r in cur.fetchall()]

            return Response({
                "companies": comp_data["companies"],
                "banks": banks,
                "entry_nos": entry_nos,
                "cheque_nos": cheque_nos,
                "design_paths": paths,
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = ChequePrintingV2FilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        cheque_print_type = d.get("cheque_print_type", "Acc Cheque")
        filter_type = d.get("filter_type", "Entry No")

        try:
            if cheque_print_type == "Gen Cheque":
                with get_mas_connection() as conn:
                    cur = conn.cursor()
                    cur.execute("EXEC SPGENERALCHQUEPRINT @MODE=1")
                    rows = []
                    tot_amt = to_dec(0)
                    for idx, r in enumerate(cur.fetchall(), start=1):
                        amt = to_dec(r[1])
                        tot_amt += amt
                        rows.append({
                            "entry_no": f"GEN-{idx}",
                            "entry_date": r[4].strftime("%d/%m/%Y") if r[4] else "",
                            "dd_cheque_date": r[2].strftime("%d/%m/%Y") if r[2] else "",
                            "supplier_name": r[0] or "",
                            "city_name": "",
                            "cheque_no": "GENERAL",
                            "amount": float(amt),
                            "is_select": True,
                        })
                return Response({"rows": rows, "total_amount": float(tot_amt), "count": len(rows)})

            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        ISNULL(m.EntryNo, '') AS EntryNo,
                        CONVERT(varchar, m.EntryDate, 103) AS EntryDate,
                        ISNULL(CONVERT(varchar, pm.DDorChequeDate, 103), '') AS DDChequeDate,
                        ISNULL(NULLIF(pm.DDFavourOf, ''), ISNULL(s.Name, '')) AS SupplierName,
                        ISNULL(c.Name, '') AS CityName,
                        ISNULL(pm.DDorChequeNo, '') AS ChequeNo,
                        ISNULL(pm.Amount, 0) AS Amount
                    FROM Trans_PaymentMode_det pm WITH (NOLOCK)
                    INNER JOIN Trans_Payment_Mas m WITH (NOLOCK) ON pm.EntryID = m.EntryID
                    LEFT JOIN GANESHSSRETAIL..SupplierMas s WITH (NOLOCK) ON m.SupplierCode = s.Code
                    LEFT JOIN GANESHSSRETAIL..CityMas c WITH (NOLOCK) ON s.CityCode = c.Code
                    WHERE ISNULL(m.Cancel, 0) = 0 AND ISNULL(pm.Cancel, 0) = 0
                """
                params = []
                if not d.get("is_all", True):
                    if d.get("from_date"):
                        sql += " AND m.EntryDate >= ?"
                        params.append(f"{d['from_date']} 00:00:00")
                    if d.get("to_date"):
                        sql += " AND m.EntryDate <= ?"
                        params.append(f"{d['to_date']} 23:59:59")
                    if d.get("company_code"):
                        sql += " AND m.CompanyCode = ?"
                        params.append(d["company_code"])
                    if filter_type == "Entry No":
                        if d.get("from_entry_no"):
                            sql += " AND m.EntryNo >= ?"
                            params.append(d["from_entry_no"])
                        if d.get("to_entry_no"):
                            sql += " AND m.EntryNo <= ?"
                            params.append(d["to_entry_no"])
                    elif filter_type == "Cheque No":
                        if d.get("from_cheque_no"):
                            sql += " AND pm.DDorChequeNo >= ?"
                            params.append(d["from_cheque_no"])
                        if d.get("to_cheque_no"):
                            sql += " AND pm.DDorChequeNo <= ?"
                            params.append(d["to_cheque_no"])
                    elif filter_type == "Bank" and d.get("bank_code"):
                        sql += " AND pm.BankCode = ?"
                        params.append(d["bank_code"])

                if d.get("name"):
                    sql += " AND (s.Name LIKE ? OR pm.DDFavourOf LIKE ?)"
                    params.extend([f"%{d['name']}%", f"%{d['name']}%"])

                sql += " ORDER BY m.EntryDate DESC, m.EntryNo DESC"
                cur.execute(sql, params)

                rows = []
                tot_amt = to_dec(0)
                for r in cur.fetchall():
                    amt = to_dec(r[6])
                    tot_amt += amt
                    rows.append({
                        "entry_no": r[0] or "",
                        "entry_date": r[1] or "",
                        "dd_cheque_date": r[2] or "",
                        "supplier_name": r[3] or "",
                        "city_name": r[4] or "",
                        "cheque_no": r[5] or "",
                        "amount": float(amt),
                        "is_select": False,
                    })

            return Response({"rows": rows, "total_amount": float(tot_amt), "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save_gen_cheque")
    def save_gen_cheque(self, request):
        ser = ChequePrintingGenSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "EXEC SPGENERALCHQUEPRINT @MODE=0, @NAME=?, @AMOUNT=?, @CHEQUEDATE=?, @CREATEDBY=?",
                    (d["name"], float(d["amount"]), d.get("cheque_date"), d.get("user_id", 1)),
                )
                conn.commit()
            return Response({"success": True, "message": "General cheque saved."})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save_path")
    def save_path(self, request):
        filename = (request.data.get("filename") or "DefaultCheque").strip()[:50]
        filepath = (request.data.get("filepath") or "").strip()[:500]
        if not filepath:
            return Response({"error": "filepath is required"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("DELETE FROM ChequeDesignPath WHERE FILENAME1 = ?", (filename,))
                cur.execute("INSERT INTO ChequeDesignPath (FILENAME1, FILEPATH, FILECONTENT) VALUES (?, ?, '')", (filename, filepath))
                conn.commit()
            return Response({"success": True, "filename": filename, "filepath": filepath})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        headers = ["EntryNo", "EntryDate", "DD_ChequeDate", "Supplier Name", "CityName", "ChequeNo", "Amount"]
        data_rows = [
            [r["entry_no"], r["entry_date"], r["dd_cheque_date"], r["supplier_name"], r["city_name"], r["cheque_no"], r["amount"]]
            for r in rows
        ]
        return build_csv_response("ChequePrinting.csv", headers, data_rows)


# 2. General Cheque List Report ViewSet
class GeneralChequeListReportViewSet(viewsets.ViewSet):
    """ViewSet for General Cheque List Report (SPGENERALCHQUEPRINT @MODE=1)."""

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = GeneralChequeListFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        ISNULL(g.Name, '') AS Name,
                        ISNULL(g.Amount, 0) AS ChequeAmount,
                        ISNULL(CONVERT(varchar, g.ChequeDate, 103), '') AS ChequeDate,
                        ISNULL(e.Name, 'User #' + CAST(g.UserID AS varchar(10))) AS CreatedBy,
                        ISNULL(CONVERT(varchar, g.CreatedDateTime, 103), '') AS CreatedOn
                    FROM GeneralChequePrint g WITH (NOLOCK)
                    LEFT JOIN EmployeeMas e WITH (NOLOCK) ON e.Code = g.UserID
                    WHERE 1=1
                """
                params = []
                if d.get("from_date"):
                    sql += " AND g.ChequeDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND g.ChequeDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")

                sql += " ORDER BY g.CreatedDateTime DESC, g.ChequeDate DESC"
                cur.execute(sql, params)

                rows = []
                tot_amt = to_dec(0)
                for r in cur.fetchall():
                    amt = to_dec(r[1])
                    tot_amt += amt
                    rows.append({
                        "name": r[0] or "",
                        "cheque_amount": float(amt),
                        "cheque_date": r[2] or "",
                        "created_by": r[3] or "",
                        "created_on": r[4] or "",
                    })

            return Response({"rows": rows, "total_amount": float(tot_amt), "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        headers = ["Name", "Cheque Amount", "Cheque Date", "Created By", "Created On"]
        data_rows = [[r["name"], r["cheque_amount"], r["cheque_date"], r["created_by"], r["created_on"]] for r in rows]
        return build_csv_response("GeneralChequeListReport.csv", headers, data_rows)


# 3. Supplier Payment Slip Print ViewSet
class SupplierPaymentSlipPrintViewSet(viewsets.ViewSet):
    """ViewSet for Supplier Payment Slip Print."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            comp_data = fetch_master_lookups()
            entry_nos = fetch_payment_entry_nos()
            return Response({"companies": comp_data["companies"], "entry_nos": entry_nos})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SupplierPaymentSlipFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        ISNULL(m.EntryNo, '') AS EntryNo,
                        ISNULL(CONVERT(varchar, m.EntryDate, 103), '') AS EntryDate,
                        ISNULL(cm.Name, '') AS CompanyName,
                        ISNULL(s.Name, '') AS SupplierName,
                        ISNULL(pd.InvNo, '') AS InvNo,
                        ISNULL(CONVERT(varchar, pd.InvDate, 103), '') AS InvDate,
                        ISNULL(pd.InvAmount, 0) AS InvAmount,
                        ISNULL(pd.PaidAmount, ISNULL(m.PaidAmount, 0)) AS PaidAmount,
                        ISNULL(pm.DDorChequeNo, '') AS ChequeNo,
                        ISNULL(b.Name, '') AS BankName
                    FROM Trans_Payment_Mas m WITH (NOLOCK)
                    LEFT JOIN Trans_Payment_Det pd WITH (NOLOCK) ON pd.EntryID = m.EntryID AND ISNULL(pd.Cancel, 0) = 0
                    LEFT JOIN Trans_PaymentMode_det pm WITH (NOLOCK) ON pm.EntryID = m.EntryID AND ISNULL(pm.Cancel, 0) = 0
                    LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = m.CompanyCode
                    LEFT JOIN GANESHSSRETAIL..SupplierMas s WITH (NOLOCK) ON s.Code = m.SupplierCode
                    LEFT JOIN GANESHSSRETAIL..BankMas b WITH (NOLOCK) ON b.Code = pm.BankCode
                    WHERE ISNULL(m.Cancel, 0) = 0
                """
                params = []
                if d.get("from_date"):
                    sql += " AND m.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND m.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("company_code"):
                    sql += " AND m.CompanyCode = ?"
                    params.append(d["company_code"])
                if d.get("from_entry_no"):
                    sql += " AND m.EntryNo >= ?"
                    params.append(d["from_entry_no"])
                if d.get("to_entry_no"):
                    sql += " AND m.EntryNo <= ?"
                    params.append(d["to_entry_no"])
                if d.get("filter_type") == "Bank":
                    sql += " AND ISNULL(pm.BankCode, 0) > 0"

                sql += " ORDER BY m.EntryDate DESC, m.EntryNo DESC"
                cur.execute(sql, params)

                rows = []
                tot_paid = to_dec(0)
                for r in cur.fetchall():
                    paid = to_dec(r[7])
                    inv_amt = to_dec(r[6])
                    tot_paid += paid
                    rows.append({
                        "entry_no": r[0] or "",
                        "entry_date": r[1] or "",
                        "company_name": r[2] or "",
                        "supplier_name": r[3] or "",
                        "inv_no": r[4] or "",
                        "inv_date": r[5] or "",
                        "inv_amount": float(inv_amt),
                        "paid_amount": float(paid),
                        "cheque_no": r[8] or "",
                        "bank_name": r[9] or "",
                    })

            return Response({"rows": rows, "total_paid": float(tot_paid), "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        headers = ["Entry No", "Entry Date", "Company", "Supplier", "Inv No", "Inv Date", "Inv Amount", "Paid Amount", "Cheque No", "Bank"]
        data_rows = [
            [r["entry_no"], r["entry_date"], r["company_name"], r["supplier_name"], r["inv_no"], r["inv_date"], r["inv_amount"], r["paid_amount"], r["cheque_no"], r["bank_name"]]
            for r in rows
        ]
        return build_csv_response("SupplierPaymentSlipPrint.csv", headers, data_rows)


# 4. Supplier Payment Pending ViewSet
class SupplierPaymentPendingViewSet(viewsets.ViewSet):
    """ViewSet for Supplier Payment Pending with Aging and Date Filters."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            comp_data = fetch_master_lookups()
            _, suppliers = fetch_banks_and_suppliers()
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPCITYMAS @MODE=3")
                cities = [
                    {"Code": r[0], "Name": r[1] or ""}
                    for r in cur.fetchall()
                ]
            acc_nos = sorted({s["AccountNo"] for s in suppliers if s["AccountNo"]})
            return Response({
                "companies": comp_data["companies"],
                "cities": cities,
                "suppliers": suppliers,
                "acc_nos": acc_nos,
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SupplierPaymentPendingFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        to_date = d.get("to_date")
        ref_date_expr = "ISNULL(bd.InvDate, bd.EntryDate)" if d.get("date_filter") != "Entry Date" else "bd.EntryDate"
        as_of_sql = f"'{to_date} 23:59:59'" if to_date else "GETDATE()"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = f"""
                    SELECT
                        ISNULL(cm.Name, '') AS CompanyName,
                        ISNULL(s.Name, '') AS SupplierName,
                        ISNULL(c.Name, '') AS CityName,
                        ISNULL(s.AccountNo, '') AS AccNo,
                        ISNULL(bd.EntryNo, '') AS EntryNo,
                        ISNULL(CONVERT(varchar, bd.EntryDate, 103), '') AS EntryDate,
                        ISNULL(bd.Invno, '') AS InvNo,
                        ISNULL(CONVERT(varchar, bd.InvDate, 103), '') AS InvDate,
                        ISNULL(s.CreditDays, 0) AS CreditDays,
                        DATEDIFF(day, {ref_date_expr}, {as_of_sql}) AS AgingDays,
                        ISNULL(bd.CreditAmount, 0) AS BillAmount,
                        ISNULL(bd.DebitAmount, 0) AS PaidAmount,
                        ISNULL(bd.Balance, 0) AS BalanceAmount
                    FROM Trans_Balance_Det bd WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = bd.CompanyCode
                    LEFT JOIN GANESHSSRETAIL..SupplierMas s WITH (NOLOCK) ON s.Code = bd.SupplierCode
                    LEFT JOIN GANESHSSRETAIL..CityMas c WITH (NOLOCK) ON c.Code = s.CityCode
                    WHERE ISNULL(bd.Cancel, 0) = 0 AND ISNULL(bd.Closed, 0) = 0 AND ISNULL(bd.Balance, 0) > 0
                """
                params = []
                if to_date:
                    sql += " AND bd.EntryDate <= ?"
                    params.append(f"{to_date} 23:59:59")
                if d.get("company_code"):
                    sql += " AND bd.CompanyCode = ?"
                    params.append(d["company_code"])
                if d.get("city_code"):
                    sql += " AND s.CityCode = ?"
                    params.append(d["city_code"])
                if d.get("supplier_code"):
                    sql += " AND bd.SupplierCode = ?"
                    params.append(d["supplier_code"])
                if d.get("acc_no"):
                    sql += " AND s.AccountNo = ?"
                    params.append(d["acc_no"])
                if d.get("bill_filter") == "Purchase Bill":
                    sql += " AND ISNULL(bd.EntryType, '') IN ('PUR', 'PU', '')"

                aging_from = d.get("aging_from", 0) or 0
                aging_to = d.get("aging_to", 0) or 0
                if aging_to > 0:
                    sql += f" AND DATEDIFF(day, {ref_date_expr}, {as_of_sql}) BETWEEN ? AND ?"
                    params.extend([aging_from, aging_to])

                sql += " ORDER BY s.Name ASC, bd.EntryDate ASC"
                cur.execute(sql, params)

                rows = []
                tot_bill = to_dec(0)
                tot_paid = to_dec(0)
                tot_bal = to_dec(0)
                for r in cur.fetchall():
                    bill = to_dec(r[10])
                    paid = to_dec(r[11])
                    bal = to_dec(r[12])
                    tot_bill += bill
                    tot_paid += paid
                    tot_bal += bal
                    rows.append({
                        "company_name": r[0] or "",
                        "supplier_name": r[1] or "",
                        "city_name": r[2] or "",
                        "acc_no": r[3] or "",
                        "entry_no": r[4] or "",
                        "entry_date": r[5] or "",
                        "inv_no": r[6] or "",
                        "inv_date": r[7] or "",
                        "credit_days": r[8] or 0,
                        "aging_days": r[9] or 0,
                        "bill_amount": float(bill),
                        "paid_amount": float(paid),
                        "balance_amount": float(bal),
                    })

            return Response({
                "rows": rows,
                "totals": {
                    "bill_amount": float(tot_bill),
                    "paid_amount": float(tot_paid),
                    "balance_amount": float(tot_bal),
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
        headers = ["Company", "Supplier", "City", "Acc No", "Entry No", "Entry Date", "Inv No", "Inv Date", "Credit Days", "Aging Days", "Bill Amount", "Paid Amount", "Pending Balance"]
        data_rows = [
            [
                r["company_name"], r["supplier_name"], r["city_name"], r["acc_no"],
                r["entry_no"], r["entry_date"], r["inv_no"], r["inv_date"],
                r["credit_days"], r["aging_days"], r["bill_amount"], r["paid_amount"], r["balance_amount"],
            ]
            for r in rows
        ]
        return build_csv_response("SupplierPaymentPending.csv", headers, data_rows)


# 5. Address Print ViewSet
class AddressPrintViewSet(viewsets.ViewSet):
    """ViewSet for Accounts -> Supplier Payment Reports -> Address Print."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            comp_data = fetch_master_lookups()
            _, suppliers = fetch_banks_and_suppliers()
            entry_nos = fetch_payment_entry_nos()
            acc_nos = sorted({s["AccountNo"] for s in suppliers if s["AccountNo"]})
            return Response({
                "companies": comp_data["companies"],
                "suppliers": suppliers,
                "entry_nos": entry_nos,
                "acc_nos": acc_nos,
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = AddressPrintFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        filter_type = d.get("filter_type", "EntryNo")

        try:
            if filter_type == "General":
                rows = [{
                    "entry_no": "GENERAL",
                    "name": d.get("name") or "",
                    "address": d.get("address") or "",
                    "city_name": "",
                    "pincode": "",
                    "mobile": "",
                    "account_no": d.get("account_no") or "",
                }]
                return Response({"rows": rows, "count": len(rows)})

            if filter_type == "Party":
                with get_mas_connection() as conn:
                    cur = conn.cursor()
                    sql = """
                        SELECT
                            'PARTY' AS EntryNo,
                            ISNULL(s.Name, '') AS Name,
                            ISNULL(s.Address, '') AS Address,
                            ISNULL(c.Name, '') AS CityName,
                            ISNULL(s.Pincode, '') AS Pincode,
                            ISNULL(s.Mobile, ISNULL(s.Phoneno, '')) AS Mobile,
                            ISNULL(s.AccountNo, '') AS AccountNo
                        FROM SupplierMas s WITH (NOLOCK)
                        LEFT JOIN CityMas c WITH (NOLOCK) ON c.Code = s.CityCode
                        WHERE s.Active = 1
                    """
                    params = []
                    if d.get("supplier_code"):
                        sql += " AND s.Code = ?"
                        params.append(d["supplier_code"])
                    elif d.get("name"):
                        sql += " AND s.Name LIKE ?"
                        params.append(f"%{d['name']}%")
                    if d.get("account_no"):
                        sql += " AND s.AccountNo = ?"
                        params.append(d["account_no"])
                    sql += " ORDER BY s.Name ASC"
                    cur.execute(sql, params)
                    rows = [
                        {
                            "entry_no": r[0] or "",
                            "name": r[1] or "",
                            "address": r[2] or "",
                            "city_name": r[3] or "",
                            "pincode": r[4] or "",
                            "mobile": r[5] or "",
                            "account_no": r[6] or "",
                        }
                        for r in cur.fetchall()
                    ]
                return Response({"rows": rows, "count": len(rows)})

            # Default: EntryNo mode from Trans_Payment_Mas
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        ISNULL(m.EntryNo, '') AS EntryNo,
                        ISNULL(s.Name, '') AS Name,
                        ISNULL(s.Address, '') AS Address,
                        ISNULL(c.Name, '') AS CityName,
                        ISNULL(s.Pincode, '') AS Pincode,
                        ISNULL(s.Mobile, ISNULL(s.Phoneno, '')) AS Mobile,
                        ISNULL(s.AccountNo, '') AS AccountNo
                    FROM Trans_Payment_Mas m WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..SupplierMas s WITH (NOLOCK) ON s.Code = m.SupplierCode
                    LEFT JOIN GANESHSSRETAIL..CityMas c WITH (NOLOCK) ON c.Code = s.CityCode
                    WHERE ISNULL(m.Cancel, 0) = 0
                """
                params = []
                if d.get("from_date"):
                    sql += " AND m.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND m.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("company_code"):
                    sql += " AND m.CompanyCode = ?"
                    params.append(d["company_code"])
                if d.get("from_entry_no"):
                    sql += " AND m.EntryNo >= ?"
                    params.append(d["from_entry_no"])
                if d.get("to_entry_no"):
                    sql += " AND m.EntryNo <= ?"
                    params.append(d["to_entry_no"])
                if d.get("supplier_code"):
                    sql += " AND m.SupplierCode = ?"
                    params.append(d["supplier_code"])
                if d.get("account_no"):
                    sql += " AND s.AccountNo = ?"
                    params.append(d["account_no"])

                sql += " ORDER BY m.EntryDate DESC, m.EntryNo DESC"
                cur.execute(sql, params)
                rows = [
                    {
                        "entry_no": r[0] or "",
                        "name": r[1] or "",
                        "address": r[2] or "",
                        "city_name": r[3] or "",
                        "pincode": r[4] or "",
                        "mobile": r[5] or "",
                        "account_no": r[6] or "",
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
        headers = ["Ref / EntryNo", "Name", "Address", "City", "Pincode", "Mobile", "Account No"]
        data_rows = [
            [r["entry_no"], r["name"], r["address"], r["city_name"], r["pincode"], r["mobile"], r["account_no"]]
            for r in rows
        ]
        return build_csv_response("AddressPrint.csv", headers, data_rows)


# 6. Supplier Payment Group List ViewSet
class SupplierPaymentGroupListViewSet(viewsets.ViewSet):
    """ViewSet for Supplier Payment Group List."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            comp_data = fetch_master_lookups()
            return Response({"companies": comp_data["companies"]})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SupplierPaymentGroupListFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        ISNULL(gm.Name, 'General Group') AS GroupName,
                        ISNULL(s.Name, '') AS SupplierName,
                        ISNULL(cm.Name, '') AS CompanyName,
                        COUNT(m.EntryID) AS PaymentCount,
                        SUM(ISNULL(m.AdvanceAmount, 0)) AS AdvanceAmount,
                        SUM(ISNULL(m.AddLessAmount, 0)) AS AddLessAmount,
                        SUM(ISNULL(m.TaxAmount, 0)) AS TaxAmount,
                        SUM(ISNULL(m.PaidAmount, 0)) AS PaidAmount
                    FROM Trans_Payment_Mas m WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..SupplierMas s WITH (NOLOCK) ON s.Code = m.SupplierCode
                    LEFT JOIN GANESHSSRETAIL..GroupMas gm WITH (NOLOCK) ON gm.Code = s.GroupCode
                    LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = m.CompanyCode
                    WHERE ISNULL(m.Cancel, 0) = 0
                """
                params = []
                if d.get("from_date"):
                    sql += " AND m.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND m.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("company_code"):
                    sql += " AND m.CompanyCode = ?"
                    params.append(d["company_code"])

                sql += " GROUP BY gm.Name, s.Name, cm.Name ORDER BY GroupName ASC, SupplierName ASC"
                cur.execute(sql, params)

                rows = []
                tot_paid = to_dec(0)
                for r in cur.fetchall():
                    paid = to_dec(r[7])
                    tot_paid += paid
                    rows.append({
                        "group_name": r[0] or "General Group",
                        "supplier_name": r[1] or "",
                        "company_name": r[2] or "",
                        "payment_count": r[3] or 0,
                        "advance_amount": float(to_dec(r[4])),
                        "add_less_amount": float(to_dec(r[5])),
                        "tax_amount": float(to_dec(r[6])),
                        "paid_amount": float(paid),
                    })

            return Response({"rows": rows, "total_paid": float(tot_paid), "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        headers = ["Group Name", "Supplier", "Company", "Payments", "Advance Amt", "Add/Less", "Tax Amt", "Paid Amount"]
        data_rows = [
            [r["group_name"], r["supplier_name"], r["company_name"], r["payment_count"], r["advance_amount"], r["add_less_amount"], r["tax_amount"], r["paid_amount"]]
            for r in rows
        ]
        return build_csv_response("SupplierPaymentGroupList.csv", headers, data_rows)


# 7. Supplier Payment Details ViewSet
class SupplierPaymentDetailsViewSet(viewsets.ViewSet):
    """ViewSet for Supplier Payment Details."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            data = fetch_master_lookups(include_heads=True)
            _, suppliers = fetch_banks_and_suppliers()
            lookups_list = sorted({s["ShortName"] for s in suppliers if s["ShortName"]})
            return Response({
                "companies": data["companies"],
                "heads": data["heads"],
                "lookups": lookups_list,
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SupplierPaymentDetailsFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        only_cheque = d.get("only_cheque", True)
        bank_cheque = d.get("bank_cheque", True)

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        ISNULL(m.EntryNo, '') AS EntryNo,
                        ISNULL(CONVERT(varchar, m.EntryDate, 103), '') AS EntryDate,
                        ISNULL(cm.Name, '') AS CompanyName,
                        ISNULL(s.Name, '') AS SupplierName,
                        ISNULL(s.ShortName, '') AS LookUp,
                        ISNULL(th.Name, ISNULL(s.AccHeadName, '')) AS TransactionHead,
                        ISNULL(pm.PayModeType, '') AS PayMode,
                        ISNULL(pm.DDorChequeNo, '') AS ChequeNo,
                        ISNULL(CONVERT(varchar, pm.DDorChequeDate, 103), '') AS ChequeDate,
                        ISNULL(b.Name, '') AS BankName,
                        ISNULL(pm.Amount, ISNULL(m.PaidAmount, 0)) AS Amount
                    FROM Trans_Payment_Mas m WITH (NOLOCK)
                    LEFT JOIN Trans_PaymentMode_det pm WITH (NOLOCK) ON pm.EntryID = m.EntryID AND ISNULL(pm.Cancel, 0) = 0
                    LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = m.CompanyCode
                    LEFT JOIN GANESHSSRETAIL..SupplierMas s WITH (NOLOCK) ON s.Code = m.SupplierCode
                    LEFT JOIN GANESHSSRETAIL..TransactionHead th WITH (NOLOCK) ON th.Code = s.AccountHeadCode
                    LEFT JOIN GANESHSSRETAIL..BankMas b WITH (NOLOCK) ON b.Code = pm.BankCode
                    WHERE ISNULL(m.Cancel, 0) = 0
                """
                params = []
                if d.get("from_date"):
                    sql += " AND m.EntryDate >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND m.EntryDate <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("company_code"):
                    sql += " AND m.CompanyCode = ?"
                    params.append(d["company_code"])
                if d.get("lookup"):
                    sql += " AND s.ShortName = ?"
                    params.append(d["lookup"])
                if d.get("transaction_head_code"):
                    sql += " AND s.AccountHeadCode = ?"
                    params.append(d["transaction_head_code"])
                if only_cheque:
                    sql += " AND (ISNULL(pm.DDorChequeNo, '') <> '' OR pm.PayModeType IN ('CQ', 'CH', 'DD'))"
                if bank_cheque:
                    sql += " AND ISNULL(pm.BankCode, 0) > 0"

                sql += " ORDER BY m.EntryDate DESC, m.EntryNo DESC"
                cur.execute(sql, params)

                rows = []
                tot_amt = to_dec(0)
                for r in cur.fetchall():
                    amt = to_dec(r[10])
                    tot_amt += amt
                    rows.append({
                        "entry_no": r[0] or "",
                        "entry_date": r[1] or "",
                        "company_name": r[2] or "",
                        "supplier_name": r[3] or "",
                        "lookup": r[4] or "",
                        "transaction_head": r[5] or "",
                        "pay_mode": r[6] or "",
                        "cheque_no": r[7] or "",
                        "cheque_date": r[8] or "",
                        "bank_name": r[9] or "",
                        "amount": float(amt),
                    })

            return Response({"rows": rows, "total_amount": float(tot_amt), "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        headers = ["Entry No", "Entry Date", "Company", "Supplier", "LookUp", "Transaction Head", "PayMode", "Cheque No", "Cheque Date", "Bank", "Amount"]
        data_rows = [
            [
                r["entry_no"], r["entry_date"], r["company_name"], r["supplier_name"],
                r["lookup"], r["transaction_head"], r["pay_mode"], r["cheque_no"],
                r["cheque_date"], r["bank_name"], r["amount"],
            ]
            for r in rows
        ]
        return build_csv_response("SupplierPaymentDetails.csv", headers, data_rows)


# 8. Cheque Cancel Report ViewSet
class ChequeCancelReportViewSet(viewsets.ViewSet):
    """ViewSet for Cheque Cancel Report."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            banks, _ = fetch_banks_and_suppliers()
            return Response({"banks": banks})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = ChequeCancelFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = """
                    SELECT
                        ISNULL(m.EntryNo, '') AS EntryNo,
                        ISNULL(CONVERT(varchar, m.EntryDate, 103), '') AS EntryDate,
                        ISNULL(pm.DDorChequeNo, '') AS ChequeNo,
                        ISNULL(CONVERT(varchar, pm.DDorChequeDate, 103), '') AS ChequeDate,
                        ISNULL(NULLIF(pm.DDFavourOf, ''), ISNULL(s.Name, '')) AS SupplierName,
                        ISNULL(b.Name, '') AS BankName,
                        ISNULL(pm.Amount, 0) AS Amount,
                        ISNULL(CONVERT(varchar, m.CancelUserEntryDateTime, 103), '') AS CancelDate
                    FROM Trans_PaymentMode_det pm WITH (NOLOCK)
                    INNER JOIN Trans_Payment_Mas m WITH (NOLOCK) ON pm.EntryID = m.EntryID
                    LEFT JOIN GANESHSSRETAIL..SupplierMas s WITH (NOLOCK) ON m.SupplierCode = s.Code
                    LEFT JOIN GANESHSSRETAIL..BankMas b WITH (NOLOCK) ON pm.BankCode = b.Code
                    WHERE (ISNULL(pm.Cancel, 0) = 1 OR ISNULL(m.Cancel, 0) = 1)
                """
                params = []
                if d.get("from_date"):
                    sql += " AND ISNULL(pm.DDorChequeDate, m.EntryDate) >= ?"
                    params.append(f"{d['from_date']} 00:00:00")
                if d.get("to_date"):
                    sql += " AND ISNULL(pm.DDorChequeDate, m.EntryDate) <= ?"
                    params.append(f"{d['to_date']} 23:59:59")
                if d.get("bank_code"):
                    sql += " AND pm.BankCode = ?"
                    params.append(d["bank_code"])

                sql += " ORDER BY m.EntryDate DESC, m.EntryNo DESC"
                cur.execute(sql, params)

                rows = []
                tot_amt = to_dec(0)
                for r in cur.fetchall():
                    amt = to_dec(r[6])
                    tot_amt += amt
                    rows.append({
                        "entry_no": r[0] or "",
                        "entry_date": r[1] or "",
                        "cheque_no": r[2] or "",
                        "cheque_date": r[3] or "",
                        "supplier_name": r[4] or "",
                        "bank_name": r[5] or "",
                        "amount": float(amt),
                        "cancel_date": r[7] or "",
                    })

            return Response({"rows": rows, "total_amount": float(tot_amt), "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        headers = ["Entry No", "Entry Date", "Cheque No", "Cheque Date", "Supplier / Payee", "Bank", "Amount", "Cancel Date"]
        data_rows = [
            [r["entry_no"], r["entry_date"], r["cheque_no"], r["cheque_date"], r["supplier_name"], r["bank_name"], r["amount"], r["cancel_date"]]
            for r in rows
        ]
        return build_csv_response("ChequeCancelReport.csv", headers, data_rows)


# 9. Companywise Pending Report ViewSet
class CompanywisePendingReportViewSet(viewsets.ViewSet):
    """ViewSet for Companywise Pending Report (F2->Process, F3->AreaWise, F6->Print)."""

    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CompanywisePendingFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        as_of_date = d.get("as_of_date")
        date_str = f"{as_of_date} 23:59:59" if as_of_date else "2099-12-31 23:59:59"
        option = d.get("option", "Supplier")
        cheque_option = d.get("cheque_option", "IsAllCheque")
        area_wise = d.get("area_wise", False)

        try:
            comp_data = fetch_master_lookups()
            companies = comp_data["companies"]

            with get_tran_connection() as conn:
                cur = conn.cursor()

                # Compute A/C Wise net pending per Company from Trans_TransactionTable
                ac_sql = """
                    SELECT
                        ISNULL(t.CompanyName, '') AS CompanyName,
                        ISNULL(t.LocationName, 'ALL') AS AreaName,
                        SUM(ISNULL(t.Credit, 0) - ISNULL(t.Debit, 0)) AS NetPending
                    FROM Trans_TransactionTable t WITH (NOLOCK)
                    WHERE t.Cancel = 0 AND (t.EntryDate IS NULL OR t.EntryDate <= ?)
                """
                ac_params = [date_str]
                if cheque_option == "PassedChequeOnly":
                    ac_sql += " AND (ISNULL(t.ChequeNo, '') = '' OR t.PassedDate IS NOT NULL)"
                ac_sql += " GROUP BY t.CompanyName, t.LocationName"
                cur.execute(ac_sql, ac_params)

                ac_map = {}
                for r in cur.fetchall():
                    key = (r[0] or "", r[1] or "ALL") if area_wise else (r[0] or "", "")
                    ac_map[key] = ac_map.get(key, to_dec(0)) + to_dec(r[2])

                # Compute Bill Wise pending per Company from Trans_Balance_Det
                bill_sql = """
                    SELECT
                        ISNULL(cm.Name, '') AS CompanyName,
                        ISNULL(lm.Name, 'ALL') AS AreaName,
                        SUM(ISNULL(bd.Balance, 0)) AS BillPending
                    FROM Trans_Balance_Det bd WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = bd.CompanyCode
                    LEFT JOIN GANESHSSRETAIL..LocationMas lm WITH (NOLOCK) ON lm.Code = bd.LocationCode
                    WHERE ISNULL(bd.Cancel, 0) = 0 AND ISNULL(bd.Closed, 0) = 0
                      AND (bd.EntryDate IS NULL OR bd.EntryDate <= ?)
                """
                bill_params = [date_str]
                if option == "Supplier":
                    bill_sql += " AND ISNULL(bd.SupplierCode, 0) > 0"
                bill_sql += " GROUP BY cm.Name, lm.Name"
                cur.execute(bill_sql, bill_params)

                bill_map = {}
                for r in cur.fetchall():
                    key = (r[0] or "", r[1] or "ALL") if area_wise else (r[0] or "", "")
                    bill_map[key] = bill_map.get(key, to_dec(0)) + to_dec(r[2])

            rows = []
            tot_ac = to_dec(0)
            tot_bill = to_dec(0)

            all_keys = sorted(set(ac_map.keys()) | set(bill_map.keys()))
            if not all_keys:
                all_keys = [(c["Name"], "ALL" if area_wise else "") for c in companies]

            for comp_name, area_name in all_keys:
                ac_val = ac_map.get((comp_name, area_name), to_dec(0))
                bill_val = bill_map.get((comp_name, area_name), to_dec(0))
                tot_ac += ac_val
                tot_bill += bill_val
                label = f"{comp_name} ({area_name})" if (area_wise and area_name) else comp_name
                rows.append({
                    "company_name": label,
                    "ac_wise": float(ac_val),
                    "bill_wise": float(bill_val),
                })

            return Response({
                "rows": rows,
                "totals": {
                    "ac_wise": float(tot_ac),
                    "bill_wise": float(tot_bill),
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
        headers = ["Company", "A/C Wise", "Bill Wise"]
        data_rows = [[r["company_name"], r["ac_wise"], r["bill_wise"]] for r in rows]
        return build_csv_response("CompanywisePendingReport.csv", headers, data_rows)

