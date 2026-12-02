from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.models.transaction.stock import ExportSetupMas
from textile.serializers.Setup.general import (
    EntrySetupBatchSerializer,
    ExportSetupMasSerializer,
    ItemCategorySetupBatchSerializer,
    MasterExportBatchSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection


class ItemCategorySetupViewSet(viewsets.ViewSet):
    """Setup -> General -> Item Category (ItemCategoryMasSetup / SPITEMCATEGORYMASSETUP)."""

    @action(detail=False, methods=["get"], url_path="list_all")
    def list_all(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPITEMCATEGORYMASSETUP @MODE=2")
                rows = [
                    {
                        "item_category": r[0] or "",
                        "item_category_name": r[1] or "",
                        "default_value": r[2] or 0,
                        "allow_incentive": bool(r[3]),
                        "hide_category": bool(r[4]),
                    }
                    for r in cur.fetchall()
                ]
            return Response({"rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = ItemCategorySetupBatchSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        rows = ser.validated_data["rows"]
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("DECLARE @ERR INT=0; EXEC SPITEMCATEGORYMASSETUP @MODE=1, @ERR=@ERR OUT;")
                for r in rows:
                    cur.execute(
                        "DECLARE @ERR INT=0; EXEC SPITEMCATEGORYMASSETUP @MODE=0, "
                        "@ITEMCATEGORY=?, @ITEMCATEGORYNAME=?, @DEFAULTVALUE=?, "
                        "@ALLOWINCENTIVE=?, @HIDECATEGORY=?, @ERR=@ERR OUT;",
                        [
                            r["item_category"],
                            r.get("item_category_name") or "",
                            r.get("default_value") or 0,
                            int(r.get("allow_incentive", False)),
                            int(r.get("hide_category", False)),
                        ],
                    )
                conn.commit()
            return Response({"status": "saved", "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class EntrySetupViewSet(viewsets.ViewSet):
    """Setup -> General -> Entry Setup (SetupDocumentMas / SPSETUPDOCUMENTMAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                companies = fetch_active_master_rows(cur, "CompanyMas")
            return Response(
                {
                    "locations": locations,
                    "companies": companies,
                    "generation_types": ["YEARLY", "MONTHLY", "DAILY", "CONTINUOUS"],
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT s.CompanyCode, ISNULL(cm.Name, '') AS CompanyName, s.DocumentCode, "
                    "COALESCE(NULLIF(s.DocumentType, ''), dtm.Name, '') AS DocumentTypeName, "
                    "ISNULL(s.Prefix, '') AS Prefix, s.NoLength, RTRIM(ISNULL(s.Seperator, '/')) AS Seperator, "
                    "ISNULL(s.NoGenerationType, 'YEARLY') AS GenerationType, s.Lastno, s.DirectPrint "
                    "FROM SetupDocumentMas s WITH (NOLOCK) "
                    "LEFT JOIN CompanyMas cm WITH (NOLOCK) ON cm.Code = s.CompanyCode "
                    "LEFT JOIN DocumentTypeMas dtm WITH (NOLOCK) ON dtm.Code = s.DocumentCode "
                    "WHERE s.LocationCode = ? ORDER BY s.CompanyCode DESC, DocumentTypeName",
                    [loc_code],
                )
                rows = [
                    {
                        "company_code": r[0] or 0,
                        "company_name": r[1] or "",
                        "document_code": r[2],
                        "document_type": r[3] or "",
                        "prefix": r[4] or "",
                        "no_length": int(r[5] or 6),
                        "seperator": (r[6] or "/")[:1],
                        "no_generation_type": r[7] or "YEARLY",
                        "last_no": int(r[8] or 0),
                        "direct_print": bool(r[9]),
                    }
                    for r in cur.fetchall()
                ]
            return Response({"location_code": loc_code, "rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = EntrySetupBatchSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        loc_code = d["location_code"]
        update_last = int(d.get("update_last_no", False))
        user_id = d.get("user_id") or 1
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                for r in d["rows"]:
                    cur.execute(
                        """
                        DECLARE @ERR INT = 0;
                        EXEC SPSETUPDOCUMENTMAS
                            @MODE=1, @COMPANYCODE=?, @DOCUMENTCODE=?, @PREFIX=?, @NOLENGTH=?,
                            @SEPERATOR=?, @NOGENERATIONTYPE=?, @DIRECTPRINT=?, @LOCATIONCODE=?,
                            @LASTNO=?, @ERR=@ERR OUT, @ISUPDATELASTNO=?, @USERID=?;
                        """,
                        [
                            r["company_code"],
                            r["document_code"],
                            r.get("prefix") or "",
                            r.get("no_length") or 6,
                            (r.get("seperator") or "/")[:1],
                            r.get("no_generation_type") or "YEARLY",
                            int(r.get("direct_print", False)),
                            loc_code,
                            r.get("last_no") or 0,
                            update_last,
                            user_id,
                        ],
                    )
                conn.commit()
            return Response({"status": "saved", "count": len(d["rows"])})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ExportSetupViewSet(viewsets.ViewSet):
    """Setup -> General -> Export Setup / Accounts Setup (ExportSetupMas / SPEXPORTSETUPMAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                cur.execute("EXEC SPTRANSACTIONHEAD @MODE=3")
                heads = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response({"locations": locations, "heads": heads})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        try:
            obj = ExportSetupMas.objects.filter(location_code=loc_code).first()
            if not obj:
                return Response({"location_code": loc_code, "export_to": "A"})
            return Response(ExportSetupMasSerializer(obj).data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        loc_code = int(request.data.get("location_code") or 4)
        obj = ExportSetupMas.objects.filter(location_code=loc_code).first()
        ser = ExportSetupMasSerializer(obj, data=request.data, partial=True)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            mode = 1 if obj else 0
            code = obj.code if obj else 0
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    """
                    DECLARE @CODE INT = ?, @ERR INT = 0;
                    EXEC SPEXPORTSETUPMAS
                        @MODE=?, @CODE=@CODE OUTPUT, @LOCATIONCODE=?,
                        @PURCHASE=?, @PURCHASERETURN=?, @CRDRPURCHASE=?, @CRDRSALES=?,
                        @SALES=?, @SALESRETURN=?, @SALESINVOICE=?, @SALESINVOICERETURN=?,
                        @EXPORTTO=?, @EXPORTFILEPATH=?, @EXPORTFILETYPE=?,
                        @INCLUDESETTLEMENTDISC=?, @SALESACCHEADCODE=?, @CASHACCHEADCODE=?,
                        @CARDACCHEADCODE=?, @CARDCOMMISIONACCHEADCODE=?, @ALLOWIMPORTPURCHASE=?,
                        @INCLUDEACCMASTER=?, @ALLOWGROUPSUPPLIERPAYMENT=?,
                        @BANKCOMMISSIONHEADCODE=?, @ROUNDOFFHEADCODE=?, @DISPLAYREFENTRYNO=?,
                        @ERR=@ERR OUT;
                    SELECT @CODE, @ERR;
                    """,
                    [
                        code,
                        mode,
                        loc_code,
                        int(d.get("purchase", False)),
                        int(d.get("purchase_return", False)),
                        int(d.get("cr_dr_purchase", False)),
                        int(d.get("cr_dr_sales", False)),
                        int(d.get("sales", False)),
                        int(d.get("sales_return", False)),
                        int(d.get("sales_invoice", False)),
                        int(d.get("sales_invoice_return", False)),
                        (d.get("export_to") or "A")[:1],
                        d.get("export_file_path") or "",
                        (d.get("export_file_type") or "")[:1],
                        int(d.get("include_settlement_disc", False)),
                        int(d.get("sales_acc_head_code", 0)),
                        int(d.get("cash_acc_head_code", 0)),
                        int(d.get("card_acc_head_code", 0)),
                        int(d.get("card_commission_acc_head_code", 0)),
                        int(d.get("allow_import_purchase", False)),
                        int(d.get("include_acc_master", False)),
                        int(d.get("allow_group_supplier_payment", False)),
                        int(d.get("bank_commission_head_code", 0)),
                        int(d.get("round_off_head_code", 0)),
                        int(d.get("display_ref_entry_no", False)),
                    ],
                )
                conn.commit()
            return Response({"status": "saved", "location_code": loc_code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class MasterExportSetupViewSet(viewsets.ViewSet):
    """Setup -> General -> Master Export Setup (DataTable / SPDATATABLE)."""

    @action(detail=False, methods=["get"], url_path="list_all")
    def list_all(self, request):
        tran_only = request.query_params.get("tran_only", "").lower() in ("1", "true")
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                sql = "SELECT EntryOrderID, ISNULL(TableName, ''), Active, TranTable FROM DataTable WITH (NOLOCK)"
                if tran_only:
                    sql += " WHERE TranTable = 1"
                sql += " ORDER BY EntryOrderID"
                cur.execute(sql)
                rows = [
                    {
                        "entry_order_id": r[0],
                        "table_name": r[1] or "",
                        "active": bool(r[2]),
                        "tran_table": bool(r[3]),
                    }
                    for r in cur.fetchall()
                ]
            return Response({"rows": rows, "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = MasterExportBatchSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        rows = ser.validated_data["rows"]
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                for r in rows:
                    cur.execute(
                        "UPDATE DataTable SET Active = ?, TranTable = ? WHERE EntryOrderID = ?",
                        [int(r["active"]), int(r["tran_table"]), r["entry_order_id"]],
                    )
                conn.commit()
            return Response({"status": "saved", "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
