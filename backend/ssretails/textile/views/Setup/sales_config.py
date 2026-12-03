from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.models.Setup.sales import CommissionSetup, SalesSetupMas
from textile.serializers.Setup.sales import (
    CommissionSetupSerializer,
    CounterSectionBatchSerializer,
    SalesPrefixBundleSerializer,
    SalesSetupBundleSerializer,
    SalesSetupMasSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection


class SalesSetupViewSet(viewsets.ViewSet):
    """Setup -> Sales -> Sales (SalesSetupMas / SPSALESSETUPMAS / SPCOLUMNORDERSETUP)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                tax_types = fetch_active_master_rows(cur, "TaxTypeMas")
                cur.execute("SELECT Code, Name FROM DepartmentMas WITH (NOLOCK) WHERE Active = 1 ORDER BY Name")
                departments = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response(
                {
                    "locations": locations,
                    "tax_types": tax_types,
                    "departments": departments,
                    "price_types": [
                        {"Code": 0, "Name": "None"},
                        {"Code": 7, "Name": "Pur Rate"},
                        {"Code": 1, "Name": "Sales Rate"},
                        {"Code": 2, "Name": "MRP"},
                    ],
                    "roundoff_methods": [
                        {"Code": 0, "Name": "Normal"},
                        {"Code": 1, "Name": "Upper"},
                        {"Code": 2, "Name": "Lower"},
                    ],
                    "sales_return_types": [
                        {"Code": False, "Name": "All"},
                        {"Code": True, "Name": "Specific"},
                    ],
                    "inv_tax_types": ["", "I", "E"],
                    "refresh_types": ["", "YEARLY", "MONTHLY", "DAILY"],
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _fetch_column_order(self, cur, entry_type, loc_code):
        cur.execute(
            "SELECT ColumnName, Visible, ColumnOrder, ISNULL(FocusColumn, '') "
            "FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType=? AND LocationCode=? "
            "ORDER BY CASE WHEN ColumnOrder < 0 THEN 9999 ELSE ColumnOrder END, ColumnName",
            [entry_type, loc_code],
        )
        rows = cur.fetchall()
        if not rows and loc_code != 4:
            cur.execute(
                "SELECT ColumnName, Visible, ColumnOrder, ISNULL(FocusColumn, '') "
                "FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType=? AND LocationCode=4 "
                "ORDER BY CASE WHEN ColumnOrder < 0 THEN 9999 ELSE ColumnOrder END, ColumnName",
                [entry_type],
            )
            rows = cur.fetchall()
        return [
            {
                "column_name": r[0],
                "visible": bool(r[1]),
                "column_order": int(r[2]),
                "focus_column": r[3] or "",
            }
            for r in rows
        ]

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        try:
            obj = SalesSetupMas.objects.filter(location_code=loc_code).first()
            setup_data = SalesSetupMasSerializer(obj).data if obj else {"location_code": loc_code}
            with get_mas_connection() as conn:
                cur = conn.cursor()
                settlement_modes = self._fetch_column_order(cur, "SSS", loc_code)
                scas = self._fetch_column_order(cur, "SCAS", loc_code)
                shs_map = {r["column_name"]: r["focus_column"] for r in self._fetch_column_order(cur, "SHS", loc_code)}
                for r in scas:
                    r["hc_focus_column"] = shs_map.get(r["column_name"], "")
                bill_combination = self._fetch_column_order(cur, "SPC", loc_code)
            return Response(
                {
                    "setup": setup_data,
                    "settlement_modes": settlement_modes,
                    "column_align": scas,
                    "bill_combination": bill_combination,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = SalesSetupBundleSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        bundle = ser.validated_data
        s = bundle["setup"]
        loc_code = int(s.get("location_code") or 4)
        existing = SalesSetupMas.objects.filter(location_code=loc_code).first()
        mode = 1 if existing else 0
        code = existing.code if existing else 0
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    """
                    DECLARE @CODE INT = ?, @ERR INT = 0;
                    EXEC SPSALESSETUPMAS
                        @MODE=?, @ROWWISEROUNDOFF=?, @TOTALROUNDOFF=?, @ROUNDOFFTYPE=?,
                        @SALESMANFOCUS=?, @REMARKS=?, @BILLINGSETTLEMENT=?, @SHOWIMAGE=?,
                        @ALLOWDUPLICATE=?, @GROUPWISEBILL=?, @ALLOWRATEEDIT=?, @DEFAULTQTY=?,
                        @MAXQTY=?, @ABOVEMAXQTY=?, @ALLOWFINALDISCOUNT=?, @FINALDISCOUNTPERCENT=?,
                        @ALLOWSERVICECHARGE=?, @SERVICECHARGEPERCENT=?, @ALLOWREFBILL=?,
                        @GETPRINTNAME=?, @FULLSCREENVIEW=?, @AUTOPREVIOUSROW=?, @ALLOWPRINTBILL=?,
                        @APPLYSCHEME=?, @ALLOWNEGATIVEBILL=?, @DISPLAYPAYMODE=?,
                        @DISABLEDISCOUNTFORLASTBIT=?, @MAXNOOFLINES=?, @REFNODATECOMPULSORY=?,
                        @ALLOWDISCOUNTTYPE=?, @ALERTMESSAGEONVALUE=?, @REASONCOMBULSORY=?,
                        @SALESRETURNTYPECOMPULSORY=?, @SALESEXCHANGETYPE=?, @CONSIDERAMOUNT=?,
                        @BUYERREGNO=?, @BUYERREGNAME=?, @BUYERREGADDRESS=?, @GREETINGS=?,
                        @RETGREETINGS=?, @SETGREETINGS=?, @SAVESHORTCUTKEYCODE=?,
                        @DEFAULTRETPREFIX=?, @SALESINVOICEPRICETYPE=?, @SALESRETURNTYPE=?, @DAYS=?,
                        @ALLOWSALESBILLVERIFICATION=?, @AGENT=?, @LOCATIONCODE=?,
                        @ALLOWSETTLEMENTPRINT=?, @ALLOWRETURNVOUCHER=?, @MAXNOOFSALESMAN=?,
                        @ALLOWSALESMANDUPLICATION=?, @CODE=@CODE OUTPUT, @ERR=@ERR OUT,
                        @ALLOWMANUALBILLING=?, @PREVSETTLEMENTDAYS=?, @CHANGEPRINTFUNCTION=?,
                        @CHANGERATEOPTION=?, @ALLOWDELIVERYMAN=?, @LOCKHOLECODERATE=?,
                        @ALLOWRETURNINSETTLEMENT=?, @RETURNINSETTLEMENTTYPE=?,
                        @DEFAULTSALPREFIXFORSET=?, @DEFAULTRETPREFIXFORSET=?,
                        @ALERTSETTLEDISCOUNTAMT=?, @ALERTSETTLEDISCOUNTPER=?,
                        @CASHIERMAXREFUNDAMT=?, @DELIVERYMANDEPARTMENTCODE=?,
                        @ROUNDOFFMETHOD=?, @AUTHDEPTCODE=?, @AUTOCALCULATE=?,
                        @GRIDHEADERFONT=?, @GRIDROWFONT=?, @DEFAULTSALESMAN=?,
                        @GROUPBILLNOREFRESHTYPE=?, @ALLOWACCOUNTCOMPANY=?, @PREVIOUSDAYSETTLEMENT=?,
                        @SYMBOLFORSALES=?, @INVROUNDOFFHEAD=?, @INVROUNDOFFMETHOD=?,
                        @INVROUNDOFFTYPE=?, @INVROUNDOFF=?, @INVPAYTERMHEAD=?,
                        @SALESINVTAXTYPE=?, @INVPAYMODEMSG=?, @ALLOWSALESDISCOUNTKEYBASED=?,
                        @HIDEZEROBEFOREPOINT=?, @CONFIRMATIONMSG=?, @BILLSCANNINGINSETTLEMENT=?,
                        @VIEWSOLDTIMEANDBILLINGCOUNTER=?, @ALLOWMAXDISCOUNT=?,
                        @MINSALESBILLAMOUNT=?, @ALLOWSALEINVRATECHANGE=?, @AUTOSETTLECREDITMODE=?,
                        @AUTOSETTLECARDMODE=?, @DEFAULTDISCOUNTPER=?, @CRLIMITINSALES=?,
                        @LINEDISPLAY=?, @SALESBILLREFERENCE=?, @SALESBILLREFERENCEPRINT=?,
                        @SALESRETURNPASSWORD=?, @REDEMPTIONBILLVALUE=?, @SETTLEMENTROUNDOFF=?,
                        @CONSIDERRETFORFINALDISCOUNT=?;
                    SELECT @CODE, @ERR;
                    """,
                    [
                        code,
                        mode,
                        int(s.get("row_wise_round_off", False)),
                        int(s.get("total_round_off", True)),
                        int(s.get("round_off_type", 2)),
                        int(s.get("sales_man_focus", False)),
                        int(s.get("remarks", False)),
                        int(s.get("billing_settlement", True)),
                        int(s.get("show_image", False)),
                        int(s.get("allow_duplicate", 0)),
                        int(s.get("group_wise_bill", False)),
                        int(s.get("allow_rate_edit", False)),
                        float(s.get("default_qty") or 1),
                        float(s.get("max_qty") or 5000),
                        int(s.get("above_max_qty", True)),
                        int(s.get("allow_final_discount", False)),
                        float(s.get("final_discount_percent") or 0),
                        int(s.get("allow_service_charge", False)),
                        float(s.get("service_charge_percent") or 0),
                        int(s.get("allow_ref_bill", False)),
                        int(s.get("get_print_name", False)),
                        int(s.get("full_screen_view", False)),
                        int(s.get("auto_previous_row", True)),
                        int(s.get("allow_print_bill", True)),
                        int(s.get("apply_scheme", False)),
                        int(s.get("allow_negative_bill", True)),
                        int(s.get("display_pay_mode", 0)),
                        int(s.get("disable_discount_for_last_bit", False)),
                        int(s.get("max_no_of_lines") or 500),
                        int(s.get("ref_no_date_compulsory", False)),
                        int(s.get("allow_discount_type", False)),
                        float(s.get("alert_message_on_value") or 99999999),
                        int(s.get("reason_compulsory", True)),
                        int(s.get("sales_return_type_compulsory", False)),
                        int(s.get("sales_exchange_type", False)),
                        float(s.get("consider_amount") or 0),
                        s.get("buyer_reg_no") or "",
                        s.get("buyer_reg_name") or "",
                        s.get("buyer_reg_address") or "",
                        s.get("greetings") or "",
                        s.get("ret_greetings") or "",
                        s.get("set_greetings") or "",
                        s.get("save_shortcut_keycode") or "0",
                        s.get("default_ret_prefix") or "",
                        int(s.get("sales_invoice_price_type", 7)),
                        int(s.get("sales_return_type", False)),
                        int(s.get("days", 0)),
                        int(s.get("allow_sales_bill_verification", True)),
                        int(s.get("agent", False)),
                        loc_code,
                        int(s.get("settlement_print", False)),
                        int(s.get("refund_voucher", False)),
                        int(s.get("max_no_of_salesman", 0)),
                        int(s.get("allow_salesman_duplication", True)),
                        int(s.get("allow_manual_billing", True)),
                        int(s.get("prev_settlement_days", 0)),
                        int(s.get("change_print_function", True)),
                        int(s.get("change_rate_option", False)),
                        int(s.get("allow_delivery_man", False)),
                        int(s.get("lock_hole_code_rate", False)),
                        int(s.get("allow_return_in_settlement", False)),
                        int(s.get("return_in_settlement_type", 0)),
                        s.get("default_sal_prefix_for_set") or "",
                        s.get("default_ret_prefix_for_set") or "",
                        float(s.get("alert_settle_discount_amt") or 0),
                        float(s.get("alert_settle_discount_per") or 0),
                        float(s.get("cashier_max_refund_amt") or 0),
                        int(s.get("delivery_man_department_code", 0)),
                        int(s.get("round_off_method", 0)),
                        int(s.get("auth_dept_code", 0)),
                        int(s.get("auto_calculate", False)),
                        int(s.get("grid_header_font") or 8),
                        int(s.get("grid_row_font") or 10),
                        int(s.get("default_salesman", True)),
                        s.get("group_bill_no_refresh_type") or "",
                        int(s.get("allow_account_company", 0)),
                        int(s.get("previous_day_settlement", 0)),
                        s.get("symbol_for_sales") or "",
                        int(s.get("inv_round_off_head", 1)),
                        int(s.get("inv_round_off_method", 2)),
                        int(s.get("inv_round_off_type", 2)),
                        int(s.get("inv_round_off", False)),
                        int(s.get("inv_pay_term_head", 3)),
                        (s.get("sales_inv_tax_type") or " ")[:1],
                        int(s.get("inv_pay_mode_msg", False)),
                        int(s.get("allow_sales_discount_key_based", True)),
                        int(s.get("hide_zero_before_point", 0)),
                        int(s.get("confirmation_msg", 1)),
                        int(s.get("bill_scanning_in_settlement", 0)),
                        int(s.get("view_sold_time_and_billing_counter", False)),
                        int(s.get("allow_max_discount", False)),
                        float(s.get("min_sales_bill_amount") or -50000),
                        int(s.get("allow_sale_inv_rate_change", False)),
                        int(s.get("auto_settle_credit_mode", False)),
                        int(s.get("auto_settle_card_mode", False)),
                        int(s.get("default_discount_per", 0)),
                        int(s.get("cr_limit_in_sales", False)),
                        int(s.get("line_display", False)),
                        int(s.get("sales_bill_reference", 0)),
                        int(s.get("sales_bill_reference_print", 0)),
                        int(s.get("sales_return_password", False)),
                        float(s.get("redemption_bill_value") or 0),
                        int(s.get("settlement_roundoff", False)),
                        int(s.get("consider_ret_for_final_discount", False)),
                    ],
                )
                row = cur.fetchone()
                if row and row[0]:
                    code = int(row[0])

                for entry_type, rows in [
                    ("SSS", bundle.get("settlement_modes", [])),
                    ("SCAS", bundle.get("column_align", [])),
                    ("SPC", bundle.get("bill_combination", [])),
                ]:
                    for col in rows:
                        cur.execute(
                            "SELECT COUNT(*) FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType=? AND ColumnName=? AND LocationCode=?",
                            [entry_type, col["column_name"], loc_code],
                        )
                        col_mode = 1 if cur.fetchone()[0] > 0 else 0
                        cur.execute(
                            "DECLARE @ERR INT=0; EXEC SPCOLUMNORDERSETUP @ERR=@ERR OUT, @MODE=?, @COLUMNNAME=?, "
                            "@VISIBLE=?, @COLUMNORDER=?, @FOCUSCOLUMN=?, @ENTRYTYPE=?, @LOCATIONCODE=?, @SETUPCODE=?;",
                            [
                                col_mode,
                                col["column_name"],
                                int(col.get("visible", True)),
                                int(col.get("column_order", -1)),
                                col.get("focus_column") or "",
                                entry_type,
                                loc_code,
                                code,
                            ],
                        )
                        if entry_type == "SCAS":
                            cur.execute(
                                "SELECT COUNT(*) FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType='SHS' AND ColumnName=? AND LocationCode=?",
                                [col["column_name"], loc_code],
                            )
                            shs_mode = 1 if cur.fetchone()[0] > 0 else 0
                            cur.execute(
                                "DECLARE @ERR INT=0; EXEC SPCOLUMNORDERSETUP @ERR=@ERR OUT, @MODE=?, @COLUMNNAME=?, "
                                "@VISIBLE=?, @COLUMNORDER=?, @FOCUSCOLUMN=?, @ENTRYTYPE='SHS', @LOCATIONCODE=?, @SETUPCODE=?;",
                                [
                                    shs_mode,
                                    col["column_name"],
                                    int(col.get("visible", True)),
                                    int(col.get("column_order", -1)),
                                    col.get("hc_focus_column") or "",
                                    loc_code,
                                    code,
                                ],
                            )
                conn.commit()
            return Response({"status": "saved", "code": code, "location_code": loc_code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BaseSalesPrefixViewSet(viewsets.ViewSet):
    """Shared ViewSet for Sales Prefix, Sales Return Prefix, Settlement Prefix & Unaccountable Prefix."""

    entry_type = "SALES"
    alternative = False
    doc_table = "SalesSetupDocument"
    det_table = "SalesSetupDocumentDet"
    doc_sp = "SPSALESSETUPDOCUMENT"
    det_sp = "SPSALESSETUPDOCUMENTDET"

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                companies = fetch_active_master_rows(cur, "CompanyMas")
            return Response({"locations": locations, "companies": companies})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        alt_param = request.query_params.get("alternative")
        alt = self.alternative if alt_param is None else (alt_param.lower() in ("1", "true"))
        show_all = request.query_params.get("all", "").lower() in ("1", "true")
        base_on_param = request.query_params.get("base_on_type")
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    f"SELECT Code, NoGenerationType, PaymentType, TaxWise, MonthWise, RefreshType "
                    f"FROM [{self.doc_table}] WITH (NOLOCK) "
                    f"WHERE EntryType=? AND Alternative=? AND LocationCode=?",
                    [self.entry_type, int(alt), loc_code],
                )
                hdr = cur.fetchone()
                header = (
                    {
                        "code": hdr[0],
                        "location_code": loc_code,
                        "no_generation_type": bool(hdr[1]),
                        "payment_type": bool(hdr[2]),
                        "tax_wise": bool(hdr[3]),
                        "month_wise": bool(hdr[4]),
                        "refresh_type": int(hdr[5] or 0),
                    }
                    if hdr
                    else {
                        "code": 0,
                        "location_code": loc_code,
                        "no_generation_type": True,
                        "payment_type": False,
                        "tax_wise": False,
                        "month_wise": False,
                        "refresh_type": 2 if self.entry_type in ("SALES", "SET") else 0,
                    }
                )

                cur.execute(
                    f"SELECT d.OrderId, d.BaseOnType, d.CompanyCode, ISNULL(cm.Name, ''), "
                    f"d.SystemCode, d.TaxTypeCode, ISNULL(d.PayType, 'CASH'), d.MonthCode, "
                    f"ISNULL(d.Prefix, ''), d.Lastno, d.Active "
                    f"FROM [{self.det_table}] d WITH (NOLOCK) "
                    f"LEFT JOIN CompanyMas cm WITH (NOLOCK) ON cm.Code = d.CompanyCode "
                    f"WHERE d.EntryType=? AND d.Alternative=? AND d.LocationCode=? "
                    f"ORDER BY d.OrderId",
                    [self.entry_type, int(alt), loc_code],
                )
                saved = cur.fetchall()

                # Lookup Counter names and System names
                cur.execute("SELECT Code, Name FROM CounterMas WITH (NOLOCK) WHERE LocationCode=? ORDER BY Name", [loc_code])
                counters = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM SystemMas WITH (NOLOCK) ORDER BY Name")
                systems = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
                counter_map = {c["Code"]: c["Name"] for c in counters}
                system_map = {s["Code"]: s["Name"] for s in systems}
                companies = fetch_active_master_rows(cur, "CompanyMas")
                comp_map = {c["Code"]: c["Name"] for c in companies}
                default_company_code = companies[0]["Code"] if companies else 1
                default_company_name = companies[0]["Name"] if companies else ""

                base_on_type = (
                    (base_on_param.lower() in ("1", "true"))
                    if base_on_param is not None
                    else (bool(saved[0][1]) if saved else (not alt))
                )

                saved_by_sys = {int(r[4]): r for r in saved if bool(r[1]) == base_on_type}
                rows = []
                if show_all or not saved_by_sys:
                    targets = counters if base_on_type else systems
                    for t in targets:
                        hit = saved_by_sys.get(t["Code"])
                        rows.append(
                            {
                                "company_code": int(hit[2]) if hit else default_company_code,
                                "company_name": (hit[3] or default_company_name) if hit else default_company_name,
                                "system_code": t["Code"],
                                "target_name": t["Name"],
                                "tax_type_code": int(hit[5]) if hit else 0,
                                "pay_type": hit[6] if hit else "CASH",
                                "month_code": int(hit[7]) if hit else 0,
                                "prefix": (hit[8] or "") if hit else "",
                                "last_no": int(hit[9] or 0) if hit else 0,
                                "active": bool(hit[10]) if hit else False,
                            }
                        )
                else:
                    for r in saved:
                        if bool(r[1]) != base_on_type:
                            continue
                        name_map = counter_map if base_on_type else system_map
                        rows.append(
                            {
                                "company_code": int(r[2] or 0),
                                "company_name": r[3] or comp_map.get(int(r[2] or 0), default_company_name),
                                "system_code": int(r[4] or 0),
                                "target_name": name_map.get(int(r[4] or 0), str(r[4])),
                                "tax_type_code": int(r[5] or 0),
                                "pay_type": r[6] or "CASH",
                                "month_code": int(r[7] or 0),
                                "prefix": r[8] or "",
                                "last_no": int(r[9] or 0),
                                "active": bool(r[10]),
                            }
                        )

            return Response(
                {
                    "header": header,
                    "base_on_type": base_on_type,
                    "entry_type": self.entry_type,
                    "alternative": alt,
                    "rows": rows,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = SalesPrefixBundleSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        b = ser.validated_data
        h = b["header"]
        loc_code = int(h["location_code"])
        base_on = 1 if b.get("base_on_type", True) else 0
        update_last = 1 if b.get("update_last_no", False) else 0
        alt = 1 if self.alternative else 0
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    f"""
                    DECLARE @ERR INT = 0, @CODE INT = 0;
                    EXEC {self.doc_sp}
                        @MODE=1, @NOGENERATIONTYPE=?, @TAXWISE=?, @MONTHWISE=?,
                        @REFRESHTYPE=?, @PAYMENTTYPE=?, @ENTRYTYPE=?, @LOCATIONCODE=?,
                        @ERR=@ERR OUT, @ALTERNATIVE=?, @CODE=@CODE OUTPUT;
                    SELECT Code FROM [{self.doc_table}] WITH (NOLOCK)
                    WHERE EntryType=? AND Alternative=? AND LocationCode=?;
                    """,
                    [
                        int(h.get("no_generation_type", True)),
                        int(h.get("tax_wise", False)),
                        int(h.get("month_wise", False)),
                        int(h.get("refresh_type", 2)),
                        int(h.get("payment_type", False)),
                        self.entry_type,
                        loc_code,
                        alt,
                        self.entry_type,
                        alt,
                        loc_code,
                    ],
                )
                row = cur.fetchone()
                setup_code = int(row[0]) if row and row[0] else 0

                det_mode = 4 if self.entry_type == "SALES" else 6
                for r in b["rows"]:
                    if det_mode == 4:
                        cur.execute(
                            f"""
                            DECLARE @ERR INT = 0;
                            EXEC {self.det_sp}
                                @ERR=@ERR OUT, @MODE=4, @COMPANYCODE=?, @SYSTEMCODE=?,
                                @TAXTYPECODE=?, @MONTHCODE=?, @PREFIX=?, @PAYTYPE=?,
                                @ACTIVE=?, @BASEONTYPE=?, @ENTRYTYPE=?, @LASTNO=?,
                                @ISUPDATELASTNO=?, @ALTERNATIVE=?, @LOCATIONCODE=?, @SETUPCODE=?;
                            """,
                            [
                                int(r.get("company_code") or 0),
                                int(r["system_code"]),
                                int(r.get("tax_type_code") or 0),
                                int(r.get("month_code") or 0),
                                (r.get("prefix") or "")[:25],
                                (r.get("pay_type") or "CASH")[:25],
                                int(r.get("active", False)),
                                base_on,
                                self.entry_type,
                                int(r.get("last_no") or 0),
                                update_last,
                                alt,
                                loc_code,
                                setup_code,
                            ],
                        )
                    else:
                        cur.execute(
                            f"""
                            DECLARE @ERR INT = 0;
                            EXEC {self.det_sp}
                                @ERR=@ERR OUT, @MODE=6, @SYSTEMCODE=?, @PREFIX=?,
                                @ACTIVE=?, @BASEONTYPE=?, @ENTRYTYPE=?, @LASTNO=?,
                                @ISUPDATELASTNO=?, @LOCATIONCODE=?, @SETUPCODE=?;
                            """,
                            [
                                int(r["system_code"]),
                                (r.get("prefix") or "")[:25],
                                int(r.get("active", False)),
                                base_on,
                                self.entry_type,
                                int(r.get("last_no") or 0),
                                update_last,
                                loc_code,
                                setup_code,
                            ],
                        )
                conn.commit()
            return Response({"status": "saved", "count": len(b["rows"])})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SalesPrefixViewSet(BaseSalesPrefixViewSet):
    entry_type = "SALES"
    alternative = False


class SalesReturnPrefixViewSet(BaseSalesPrefixViewSet):
    entry_type = "RET"
    alternative = False


class SalesUnaccountablePrefixViewSet(BaseSalesPrefixViewSet):
    entry_type = "SALES"
    alternative = True


class SettlementPrefixViewSet(BaseSalesPrefixViewSet):
    entry_type = "SET"
    alternative = False
    doc_table = "SettlementSetupDocument"
    det_table = "SettlementSetupDocumentDet"
    doc_sp = "SPSETTLEMENTSETUPDOCUMENT"
    det_sp = "SPSETTLEMENTSETUPDOCUMENTDET"


class CommissionSetupViewSet(viewsets.ViewSet):
    """Setup -> Sales -> Employee Commision (CommissionSetup)."""

    @action(detail=False, methods=["get"], url_path="current")
    def current(self, request):
        try:
            obj = CommissionSetup.objects.first()
            data = (
                CommissionSetupSerializer(obj).data
                if obj
                else {"commision_type": 1, "round_off_option": 2}
            )
            return Response(
                {
                    **data,
                    "roundoff_options": [
                        {"Code": 0, "Name": "None"},
                        {"Code": 1, "Name": "Normal"},
                        {"Code": 2, "Name": "Upper"},
                        {"Code": 3, "Name": "Lower"},
                    ],
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = CommissionSetupSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT COUNT(*) FROM CommissionSetup WITH (NOLOCK)")
                if cur.fetchone()[0] > 0:
                    cur.execute(
                        "UPDATE CommissionSetup SET CommisionType=?, RoundOffOption=?",
                        [d["commision_type"], d["round_off_option"]],
                    )
                else:
                    cur.execute(
                        "INSERT INTO CommissionSetup (CommisionType, RoundOffOption) VALUES (?, ?)",
                        [d["commision_type"], d["round_off_option"]],
                    )
                conn.commit()
            return Response({"status": "saved", **d})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CounterSectionViewSet(viewsets.ViewSet):
    """Setup -> Sales -> Counter-Section (CounterMas.SectionCode <-> ItemCategoryMas8)."""

    @action(detail=False, methods=["get"], url_path="list_all")
    def list_all(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM ItemCategoryMas8 WITH (NOLOCK) WHERE Active = 1 ORDER BY Name")
                sections = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
                cur.execute(
                    "SELECT c.Code, c.Name, ISNULL(c.SectionCode, 0) "
                    "FROM CounterMas c WITH (NOLOCK) WHERE c.LocationCode = ? ORDER BY c.Name",
                    [loc_code],
                )
                rows = [{"code": r[0], "name": r[1] or "", "section_code": int(r[2] or 0)} for r in cur.fetchall()]
            return Response({"location_code": loc_code, "sections": sections, "rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = CounterSectionBatchSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        rows = ser.validated_data["rows"]
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                for r in rows:
                    cur.execute(
                        "UPDATE CounterMas SET SectionCode = ? WHERE Code = ?",
                        [int(r["section_code"]), int(r["code"])],
                    )
                conn.commit()
            return Response({"status": "saved", "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
