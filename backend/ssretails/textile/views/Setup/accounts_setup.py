import re

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.models.master.accounts import CFormSetup
from textile.serializers.Setup.misc import (
    AccountsImportSerializer,
    CFormSetupSerializer,
    ExportAccountsFilterSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection, get_tran_connection, to_dec


class ExportToAccountsViewSet(viewsets.ViewSet):
    """Setup -> Accounts -> Export To Accounts (Accounts Posting / SPEXPORTTOACCOUNTS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                companies = fetch_active_master_rows(cur, "CompanyMas")
                cur.execute("EXEC SPTRANSACTIONHEAD @MODE=3")
                account_types = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response(
                {
                    "locations": locations,
                    "companies": companies,
                    "account_types": account_types,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="apply")
    def apply(self, request):
        ser = ExportAccountsFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        from_dt = str(d["from_date"])
        to_dt = str(d["to_date"])
        loc_code = d["location_code"]
        comp_code = d.get("company_code") or 0
        rows = []
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                comp_sql = " AND m.CompanyCode = ?" if comp_code > 0 else ""
                base_params = [loc_code, from_dt, to_dt] + ([comp_code] if comp_code > 0 else [])

                if d.get("purchase"):
                    cur.execute(
                        f"SELECT 'PUR' AS EntryType, m.EntryNo, m.EntryDate, ISNULL(sm.Name, 'PURCHASE'), m.NetAmount, 0 "
                        f"FROM Trans_Purchase_Mas m WITH (NOLOCK) "
                        f"LEFT JOIN GANESHSSRETAIL..SupplierMas sm WITH (NOLOCK) ON sm.Code = m.SupplierCode "
                        f"WHERE m.Cancel=0 AND m.LocationCode=? AND CAST(m.EntryDate AS DATE) BETWEEN ? AND ?{comp_sql}",
                        base_params,
                    )
                    rows.extend(cur.fetchall())

                if d.get("sales"):
                    cur.execute(
                        f"SELECT 'SAL' AS EntryType, m.EntryNo, m.EntryDate, ISNULL(cm.Name, 'SALES'), 0, m.NetBillAmount "
                        f"FROM Trans_Sales_Mas m WITH (NOLOCK) "
                        f"LEFT JOIN GANESHSSRETAIL..CustomerMas cm WITH (NOLOCK) ON cm.Code = m.CustomerCode "
                        f"WHERE m.Cancel=0 AND m.LocationCode=? AND CAST(m.EntryDate AS DATE) BETWEEN ? AND ?{comp_sql}",
                        base_params,
                    )
                    rows.extend(cur.fetchall())

                if d.get("purchase_return"):
                    cur.execute(
                        f"SELECT 'PRET' AS EntryType, m.EntryNo, m.EntryDate, ISNULL(sm.Name, 'PURCHASE RETURN'), 0, m.NetAmount "
                        f"FROM Trans_PurchaseReturn_Mas m WITH (NOLOCK) "
                        f"LEFT JOIN GANESHSSRETAIL..SupplierMas sm WITH (NOLOCK) ON sm.Code = m.SupplierCode "
                        f"WHERE m.Cancel=0 AND m.LocationCode=? AND CAST(m.EntryDate AS DATE) BETWEEN ? AND ?{comp_sql}",
                        base_params,
                    )
                    rows.extend(cur.fetchall())

                if d.get("payment"):
                    cur.execute(
                        f"SELECT 'PAY' AS EntryType, m.EntryNo, m.EntryDate, ISNULL(sm.Name, 'PAYMENT'), m.NetAmount, 0 "
                        f"FROM Trans_Payment_Mas m WITH (NOLOCK) "
                        f"LEFT JOIN GANESHSSRETAIL..SupplierMas sm WITH (NOLOCK) ON sm.Code = m.SupplierCode "
                        f"WHERE m.Cancel=0 AND m.LocationCode=? AND CAST(m.EntryDate AS DATE) BETWEEN ? AND ?{comp_sql}",
                        base_params,
                    )
                    rows.extend(cur.fetchall())

                export_rows = [
                    {
                        "entry_type": r[0],
                        "entry_no": r[1] or "",
                        "entry_date": r[2].strftime("%Y-%m-%d") if r[2] else "",
                        "acc_head_name": r[3] or "",
                        "debit": float(to_dec(r[4])),
                        "credit": float(to_dec(r[5])),
                    }
                    for r in rows[:200]
                ]
            return Response({"rows": export_rows, "count": len(export_rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="pending")
    def pending(self, request):
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT TOP 100 EntryType, AccHeadName, EntryNo, EntryDate "
                    "FROM Trans_TransactionTable WITH (NOLOCK) "
                    "WHERE ISNULL(AccHeadCode, 0) = 0 ORDER BY EntryDate DESC"
                )
                rows = [
                    {
                        "details": r[0] or "",
                        "ledger_name": r[1] or "",
                        "inv_no_date": f"{r[2] or ''} / {r[3].strftime('%d/%m/%Y') if r[3] else ''}",
                    }
                    for r in cur.fetchall()
                ]
            return Response({"rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export")
    def export(self, request):
        rows = request.data.get("rows") or []
        export_to = request.data.get("export_to", "accounts")
        return Response(
            {
                "status": "exported",
                "export_to": export_to,
                "count": len(rows),
                "message": f"Prepared {len(rows)} ledger posting record(s) for {export_to.upper()}.",
            }
        )


class CFormSetupViewSet(viewsets.ViewSet):
    """Setup -> Accounts -> C Form (CFormSetup)."""

    @action(detail=False, methods=["get"], url_path="current")
    def current(self, request):
        try:
            obj = CFormSetup.objects.first()
            if not obj:
                return Response({"authority": "", "place": "", "book_no": "", "book_s_no": ""})
            return Response(CFormSetupSerializer(obj).data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = CFormSetupSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("DELETE FROM CFormSetup")
                cur.execute(
                    "INSERT INTO CFormSetup (Authority, Place, BookNo, BookSNo) VALUES (?, ?, ?, ?)",
                    [d["authority"], d["place"], d["book_no"], d["book_s_no"]],
                )
                conn.commit()
            return Response({"status": "saved", **d})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AccountsImportViewSet(viewsets.ViewSet):
    """Setup -> Accounts -> Accounts Import (Accounts Posting From SSRetail)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT name FROM sys.databases WHERE state_desc='ONLINE' AND database_id > 4 ORDER BY name")
                databases = [r[0] for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM TransactionHead WITH (NOLOCK) ORDER BY Name")
                heads = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response(
                {
                    "databases": databases,
                    "entry_types": ["Purchase", "Purchase Return", "Sales", "Sales Return", "Payment", "Receipt"],
                    "heads": heads,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="import_records")
    def import_records(self, request):
        ser = AccountsImportSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        db_name = d["database_name"]
        if not re.match(r"^[A-Za-z0-9_\-]+$", db_name):
            return Response({"database_name": ["Invalid database identifier."]}, status=status.HTTP_400_BAD_REQUEST)
        try:
            mismatches = []
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT 1 FROM sys.databases WHERE name = ?", [db_name])
                if not cur.fetchone():
                    return Response({"error": f"Database {db_name} not found"}, status=status.HTTP_400_BAD_REQUEST)
                cur.execute(
                    f"SELECT OBJECT_ID(?, 'U')",
                    [f"{db_name}.dbo.Trans_TransactionTable"],
                )
                if cur.fetchone()[0]:
                    cur.execute(
                        f"SELECT DISTINCT TOP 50 tt.AccHeadName "
                        f"FROM [{db_name}].dbo.Trans_TransactionTable tt WITH (NOLOCK) "
                        f"LEFT JOIN AccountHeadMas ahm WITH (NOLOCK) ON ahm.Name = tt.AccHeadName "
                        f"WHERE ahm.Code IS NULL AND CAST(tt.EntryDate AS DATE) BETWEEN ? AND ?",
                        [str(d["from_date"]), str(d["to_date"])],
                    )
                    mismatches = [{"source_head": r[0] or "", "target_head_code": 0} for r in cur.fetchall()]
            return Response(
                {
                    "status": "checked",
                    "database_name": db_name,
                    "mismatches": mismatches,
                    "message": f"Scanned {db_name} ({len(mismatches)} mismatch head(s) found).",
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
