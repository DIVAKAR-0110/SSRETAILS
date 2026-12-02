from datetime import datetime
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.models.Setup.general import CommonSetupMas, DailyOpeningBalance, GeneralSetupMas
from textile.serializers.Setup.general import (
    CommonSetupMasSerializer,
    DailyOpeningBalanceSerializer,
    DateChangeSerializer,
    GeneralSetupMasSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection, get_tran_connection, to_dec


class DateChangeViewSet(viewsets.ViewSet):
    """Setup -> General -> Date Change (SPDATECHANGE)."""

    @action(detail=False, methods=["get"], url_path="current")
    def current(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPDATECHANGE @MODE=2")
                row = cur.fetchone()
            if row:
                return Response(
                    {
                        "last_date": row[0].strftime("%Y-%m-%d") if row[0] else datetime.now().strftime("%Y-%m-%d"),
                        "user_id": row[1] or 0,
                        "purchase_last_no": row[2] or 0,
                    }
                )
            return Response({"last_date": datetime.now().strftime("%Y-%m-%d"), "user_id": 0, "purchase_last_no": 0})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = DateChangeSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT COUNT(*) FROM DateChange WITH (NOLOCK)")
                exists = cur.fetchone()[0] > 0
                mode = 1 if exists else 0
                cur.execute(
                    "DECLARE @ERR INT=0; EXEC SPDATECHANGE @MODE=?, @LASTDATE=?, @USERID=?, @ERR=@ERR OUT; SELECT @ERR;",
                    [mode, f"{d['last_date']} 00:00:00", d.get("user_id") or 1],
                )
                conn.commit()
            return Response({"status": "saved", "last_date": str(d["last_date"])})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class GeneralSetupViewSet(viewsets.ViewSet):
    """Setup -> General -> General Setup (GeneralSetupMas / SPGENERALSETUPMAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                data = {
                    "locations": fetch_active_locations(cur),
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "tailor_groups": fetch_active_master_rows(cur, "GroupMas"),
                }
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="current")
    def current(self, request):
        try:
            obj = GeneralSetupMas.objects.first()
            if not obj:
                return Response({})
            return Response(GeneralSetupMasSerializer(obj).data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        obj = GeneralSetupMas.objects.first()
        ser = GeneralSetupMasSerializer(obj, data=request.data, partial=True)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            mode = 1 if obj else 0
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    """
                    DECLARE @ERR INT = 0;
                    EXEC SPGENERALSETUPMAS
                        @MODE=?, @ACCOUNTS=?, @ACCOUNTSTYPE=?, @COMPANYBASEDBARCODE=?,
                        @LINKITEMWITHLR=?, @LOCATIONCODE=?, @COMPANYCODE=?, @ALLOWEDITTAXINPURRET=?,
                        @IMAGESAVELOCATION=?, @PRODUCTIMGSAVELOCATION=?, @PURCHASETAXCOMPULSORY=?,
                        @COMPANYBASED=?, @ALLOWEDITENTRYDATE=?, @BSPIN=?, @COUNTERBASEDPETTYCASH=?,
                        @SHORTDATEFORMAT=?, @DATESEPERATOR=?, @LONGDATEFORMAT=?, @MESSAGESTATUS=?,
                        @TRAYICONOPTION=?, @PETTYCASHDIRECTPRINT=?, @ENABLEEMAIL=?, @PORTNO=?,
                        @SMTPPROVIDER=?, @EMAILID=?, @PASSWORD=?, @DATECHANGEVERFICATION=?,
                        @ALLOWDATECHANGE=?, @ALLOWSALESCANCEL=?, @PETTYCASHSETUPBASED=?,
                        @TAILORGROUPCODE=?, @ALLOWLOYALTYCARD=?, @ALLOWSCHEME=?, @XMLEXPORT=?,
                        @DIRECTACCOUNTPOST=?, @SETONLYINTEMPSALES=?, @DELETETEMPSALESDAYS=?,
                        @DELETERETURNBILLCANCELDAYS=?, @PETTYCASHCOMPANYBASED=?, @PETTYCASHUSERBASED=?,
                        @UNSETTLEMENTVERIFY=?, @DEFAULTMAILID=?, @LOYALTYCARDTYPE=?, @TOMAILID=?,
                        @MDIHEADERNAME=?, @ERR=@ERR OUT;
                    SELECT @ERR;
                    """,
                    [
                        mode,
                        int(d.get("accounts", False)),
                        int(d.get("accounts_type", 0)),
                        int(d.get("company_based_barcode", False)),
                        int(d.get("link_item_with_lr", False)),
                        int(d.get("location_code", 0)),
                        int(d.get("company_code", 0)),
                        int(d.get("allow_edit_tax_in_pur_ret", False)),
                        d.get("image_save_location") or "",
                        d.get("product_img_save_location") or "",
                        int(d.get("purchase_tax_compulsory", False)),
                        int(d.get("company_based", False)),
                        int(d.get("allow_edit_entry_date", False)),
                        int(d.get("bspin", False)),
                        int(d.get("counter_based_petty_cash", False)),
                        d.get("short_date_format") or "dd/MM/yyyy",
                        (d.get("date_seperator") or "/")[:5],
                        d.get("long_date_format") or "dd MMMM, yyyy",
                        int(d.get("message_status", False)),
                        int(d.get("tray_icon_option", 0)),
                        int(d.get("petty_cash_direct_print", False)),
                        int(bool(d.get("enable_email", False))),
                        int(d.get("port_no") or 0),
                        d.get("smtp_provider") or "",
                        d.get("email_id") or "",
                        (d.get("password") or "")[:35],
                        int(d.get("date_change_verification", False)),
                        int(d.get("allow_date_change", False)),
                        int(d.get("allow_sales_cancel", False)),
                        int(d.get("petty_cash_setup_based", False)),
                        int(d.get("tailor_group_code", 0)),
                        int(d.get("allow_loyalty_card", False)),
                        int(bool(d.get("allow_scheme", False))),
                        int(d.get("xml_export", False)),
                        int(d.get("direct_account_post", False)),
                        int(d.get("set_only_in_temp_sales", False)),
                        int(d.get("delete_temp_sales_days", 0)),
                        int(d.get("delete_return_bill_cancel_days", 0)),
                        int(d.get("petty_cash_company_based", False)),
                        int(d.get("petty_cash_user_based", False)),
                        int(d.get("unsettlement_verify", False)),
                        int(d.get("default_mail_id", False)),
                        int(d.get("loyalty_card_type", 0)),
                        d.get("to_mail_id") or "",
                        d.get("mdi_header_name") or "",
                    ],
                )
                conn.commit()
            return Response({"status": "saved"})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CommonSetupViewSet(viewsets.ViewSet):
    """Setup -> General -> Common Setup (CommonSetupMas / SPCOMMONSETUPMAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                cur.execute("SELECT Code, Name FROM DiscountTypeMas WITH (NOLOCK) ORDER BY Name")
                discount_types = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
                if not discount_types:
                    discount_types = [{"Code": 3, "Name": "DISCOUNT"}]
            return Response({"locations": locations, "discount_types": discount_types})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        try:
            obj = CommonSetupMas.objects.filter(location_code=loc_code).first()
            if not obj:
                return Response({"location_code": loc_code})
            return Response(CommonSetupMasSerializer(obj).data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        loc_code = int(request.data.get("location_code") or 4)
        obj = CommonSetupMas.objects.filter(location_code=loc_code).first()
        ser = CommonSetupMasSerializer(obj, data=request.data, partial=True)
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
                    EXEC SPCOMMONSETUPMAS
                        @MODE=?, @CODE=@CODE OUTPUT, @LOCATIONCODE=?,
                        @AUTOINCREMENTQTY=?, @RETURNAGAINSTSINGLEPURCHASE=?, @ERR=@ERR OUT,
                        @LRSERVICEAMOUNT=?, @NOOFPRINTINPURCHASERETURN=?, @STICKERPRINTMETHOD=?,
                        @APPROVALMAXALLOWED=?, @DISCOUNTCODE=?, @SALESPRINTBASED=?,
                        @ALLOWSPLDISCOUNT=?, @LOCKALLDISCOUNT=?, @BARCODESTARPREFIX=?,
                        @ALLOWLOYALTYSCANTYPE=?, @ALLOWSALESMANSCANBARCODE=?,
                        @CHECKUSERACCESSTIME=?, @CALCLOYALTYFORDISCZERO=?, @ALLOWFESAUTOINCREMENT=?;
                    SELECT @CODE, @ERR;
                    """,
                    [
                        code,
                        mode,
                        loc_code,
                        int(d.get("auto_increment_qty", False)),
                        int(d.get("return_against_single_purchase", False)),
                        float(to_dec(d.get("lr_service_amount", 0))),
                        int(d.get("no_of_print_in_purchase_return", 0)),
                        d.get("sticker_print_method") or "",
                        int(d.get("approval_max_allowed", 0)),
                        int(d.get("discount_code", 3)),
                        (d.get("sales_print_based") or "N")[:1],
                        int(d.get("allow_spl_discount", False)),
                        int(d.get("lock_all_discount", False)),
                        d.get("barcode_star_prefix") or "",
                        int(d.get("allow_loyalty_scan_type", False)),
                        int(d.get("allow_salesman_scan_barcode", False)),
                        int(d.get("check_user_access_time", False)),
                        int(d.get("calc_loyalty_for_disc_zero", False)),
                        int(d.get("allow_fes_autoincrement", False)),
                    ],
                )
                conn.commit()
            return Response({"status": "saved", "location_code": loc_code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OpeningBalanceViewSet(viewsets.ViewSet):
    """Setup -> General -> Opening Balance (DailyOpeningBalance / SPDAILYOPENINGBALANCE)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                companies = fetch_active_master_rows(cur, "CompanyMas")
                cur.execute("EXEC SPCOUNTERMAS @MODE=3")
                counters = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall() if bool(r[4])]
            return Response({"companies": companies, "counters": counters})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="recent")
    def recent(self, request):
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT TOP 20 dob.LocationCode, dob.EntryDate, dob.CompanyCode, cm.Name, "
                    "dob.CounterCode, cnt.Name, dob.OpeningBalance "
                    "FROM DailyOpeningBalance dob WITH (NOLOCK) "
                    "LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = dob.CompanyCode "
                    "LEFT JOIN GANESHSSRETAIL..CounterMas cnt WITH (NOLOCK) ON cnt.Code = dob.CounterCode "
                    "ORDER BY dob.EntryDate DESC"
                )
                rows = [
                    {
                        "location_code": r[0],
                        "entry_date": r[1].strftime("%Y-%m-%d") if r[1] else "",
                        "company_code": r[2],
                        "company_name": r[3] or "",
                        "counter_code": r[4],
                        "counter_name": r[5] or "",
                        "opening_balance": float(to_dec(r[6])),
                    }
                    for r in cur.fetchall()
                ]
            return Response({"rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = DailyOpeningBalanceSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    """
                    DECLARE @ERR INT = 0;
                    EXEC SPDAILYOPENINGBALANCE
                        @LOCATIONCODE=?, @ENTRYDATE=?, @COMPANYCODE=?, @COUNTERCODE=?,
                        @OPENINGBALANCE=?, @ERR=@ERR OUT, @USERID=?;
                    SELECT @ERR;
                    """,
                    [
                        d.get("location_code") or 4,
                        f"{d['entry_date']} 00:00:00",
                        d.get("company_code") or 1,
                        d.get("counter_code") or 1,
                        float(d.get("opening_balance") or 0),
                        d.get("user_id") or 1,
                    ],
                )
                conn.commit()
            return Response({"status": "saved"})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
