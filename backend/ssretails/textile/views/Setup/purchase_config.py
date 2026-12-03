from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.models.Setup.purchase import PurchaseSetupMas
from textile.serializers.Setup.purchase import (
    CostEncryptionBatchSerializer,
    PurchaseSetupBundleSerializer,
    PurchaseSetupMasSerializer,
    PurchaseTypeDocumentBatchSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection

ENCRYPT_NUMBERS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "-"]


class PurchaseSetupViewSet(viewsets.ViewSet):
    """Setup -> Purchase -> Purchase (PurchaseSetupMas / ColumnOrderSetup / PurchaseColorSetup)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                tax_types = fetch_active_master_rows(cur, "TaxTypeMas")
            return Response(
                {
                    "locations": locations,
                    "tax_types": tax_types,
                    "size_methods": [
                        {"Code": "CL", "Name": "Center Lower"},
                        {"Code": "LF", "Name": "Lower First"},
                        {"Code": "LL", "Name": "Lower Last"},
                    ],
                    "duedate_options": ["InvoiceDate", "EntryDate", "LRDate"],
                    "roundoff_options": [
                        {"Code": 0, "Name": "None"},
                        {"Code": 1, "Name": "Normal"},
                        {"Code": 2, "Name": "Upper"},
                        {"Code": 3, "Name": "Lower"},
                    ],
                    "generation_types": ["", "YEARLY", "MONTHLY", "DAILY", "CONTINUOUS"],
                    "color_conditions": ["", "<", ">", "=", "<=", ">=", "BETWEEN"],
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _fetch_columns(self, cur, entry_type, loc_code):
        cur.execute(
            "SELECT ColumnName, Visible, ColumnOrder, ISNULL(FocusColumn, '') "
            "FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType = ? AND LocationCode = ? "
            "ORDER BY CASE WHEN ColumnOrder < 0 THEN 9999 ELSE ColumnOrder END, ColumnName",
            [entry_type, loc_code],
        )
        rows = cur.fetchall()
        if not rows and loc_code != 4:
            cur.execute(
                "SELECT ColumnName, Visible, ColumnOrder, ISNULL(FocusColumn, '') "
                "FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType = ? AND LocationCode = 4 "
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
            obj = PurchaseSetupMas.objects.filter(location_code=loc_code).first()
            setup_data = (
                PurchaseSetupMasSerializer(obj).data
                if obj
                else {"location_code": loc_code, "size_method": "CL", "duedate_option": "InvoiceDate"}
            )
            with get_mas_connection() as conn:
                cur = conn.cursor()
                item_columns = self._fetch_columns(cur, "PID", loc_code)
                size_columns = self._fetch_columns(cur, "PSD", loc_code)
                cur.execute("EXEC SPPURCHASECOLORSETUP @MODE=2, @LOCATIONCODE=?", [loc_code])
                color_rows = [
                    {
                        "value1": int(r[0] or 0),
                        "value2": int(r[1] or 0),
                        "condition": r[2] or "",
                        "color": int(r[3] or 0),
                    }
                    for r in cur.fetchall()
                ]
            return Response(
                {
                    "setup": setup_data,
                    "item_columns": item_columns,
                    "size_columns": size_columns,
                    "color_rows": color_rows,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = PurchaseSetupBundleSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        bundle = ser.validated_data
        s = bundle["setup"]
        loc_code = int(s.get("location_code") or 4)
        existing = PurchaseSetupMas.objects.filter(location_code=loc_code).first()
        mode = 1 if existing else 0
        setup_code = existing.code if existing else 0
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    """
                    DECLARE @CODE INT = ?, @ERR INT = 0;
                    EXEC SPPURCHASESETUPMAS
                        @MODE=?, @SIZEMETHOD=?, @ENCRYPTCOSTPRICE=?, @ENCRYPTPROFITPERCENT=?,
                        @ENCRYPTLANDINGCOST=?, @ENCRYPTMRP=?, @VISIBLECOSTPRICE=?, @VISIBLEPROFITPERCENT=?,
                        @VISIBLELANDINGCOST=?, @VISIBLEMRP=?, @GROUPBILL=?, @ROWDISCOUNT=?,
                        @PURCHASETAX2=?, @PURCHASETAX3=?, @SALESTAX2=?, @SALESTAX3=?,
                        @SALESDISCOUNT=?, @SALESFIXEDDISCOUNT=?, @WHOLESALE=?,
                        @ALLOWSIZEMETHOD=?, @ALLOWDOUBLEFROMSIZE=?, @ALLOWIMAGEDISPLAY=?,
                        @ALLOWMATRIXDISPLAY=?, @APPLYDISCOUNTON=?, @APPLYROUNDOFFON=?,
                        @ROUNDOFFOPTION=?, @ALLOWEDITOFADDPERCENT=?, @CONSIDERROWDISCFORACCEPTEDRATE=?,
                        @CRDDBTNOTEFORZEROQTYDIFF=?, @DEFAULTPROFITPERCENTFROM=?, @LRDETAILS=?,
                        @AGENTDETAILS=?, @MARGINDETAILS=?, @CASHDISCOUNT=?,
                        @CHANGEPRODUCTINFESTIVAL=?, @ALLOWSIZEDIFFREFRESH=?, @EDITSALESRATE=?,
                        @EDITSDRATE=?, @EDITFDRATE=?, @EDITWHOLESALERATE=?, @ROWDISCOUNT2=?,
                        @LOCATIONCODE=?, @MARGINSETUPMAS=?, @CODE=@CODE OUTPUT, @EDITMRP=?,
                        @GUARENTEE=?, @DRYWASH=?, @PRODUCTSELECTION=?, @DUEDATEOPTION=?,
                        @STARENCRIPTION=?, @ERR=@ERR OUT, @DEFAULTTAXTYPECODE=?,
                        @LRINVNOANDDATE=?, @SIZEDETFOCUS=?, @SAVECONFIRMATION=?,
                        @ITEMCATEGORYBASEDONPRODUCT=?, @DISCOUNTMARKUP=?, @DISCOUNTMARGIN=?,
                        @ALLOWSEASONDISCOUNT=?, @FESTIVALSTOCKCHECK=?, @CASHINVNOAUTOGEN=?,
                        @INVNOPREFIX=?, @GENERATIONTYPE=?, @ALLOWEDITCOSTINFEST=?;
                    SELECT @CODE, @ERR;
                    """,
                    [
                        setup_code,
                        mode,
                        (s.get("size_method") or "CL")[:2],
                        int(s.get("encrypt_cost_price", False)),
                        int(s.get("encrypt_profit_percent", False)),
                        int(s.get("encrypt_landing_cost", False)),
                        int(s.get("encrypt_mrp", False)),
                        int(s.get("visible_cost_price", False)),
                        int(s.get("visible_profit_percent", False)),
                        int(s.get("visible_landing_cost", False)),
                        int(s.get("visible_mrp", False)),
                        int(s.get("group_bill", False)),
                        int(s.get("row_discount", False)),
                        int(s.get("purchase_tax2", False)),
                        int(s.get("purchase_tax3", False)),
                        int(s.get("sales_tax2", False)),
                        int(s.get("sales_tax3", False)),
                        int(s.get("sales_discount", True)),
                        int(s.get("sales_fixed_discount", False)),
                        int(s.get("whole_sale", False)),
                        int(s.get("allow_size_method", True)),
                        int(s.get("allow_double_from_size", False)),
                        int(s.get("allow_image_display", False)),
                        int(s.get("allow_matrix_display", False)),
                        int(s.get("apply_discount_on", False)),
                        int(s.get("apply_roundoff_on", False)),
                        int(s.get("roundoff_option", 1)),
                        int(s.get("allow_edit_of_add_percent", False)),
                        int(s.get("consider_row_disc_for_accepted_rate", False)),
                        int(s.get("crd_dbt_note_for_zero_qty_diff", True)),
                        int(s.get("default_profit_percent_from", False)),
                        int(s.get("lr_details", False)),
                        int(s.get("agent_details", True)),
                        int(s.get("margin_details", True)),
                        int(s.get("cash_discount", False)),
                        int(s.get("change_product_in_festival", False)),
                        int(s.get("allow_size_diff_refresh", True)),
                        int(s.get("edit_sales_rate", True)),
                        int(s.get("edit_sd_rate", True)),
                        int(s.get("edit_fd_rate", False)),
                        int(s.get("edit_whole_sale_rate", False)),
                        int(s.get("row_discount2", False)),
                        loc_code,
                        int(s.get("margin_setup_mas", False)),
                        int(s.get("edit_mrp", True)),
                        int(s.get("guarentee", False)),
                        int(s.get("dry_wash", False)),
                        int(s.get("product_selection", False)),
                        s.get("duedate_option") or "InvoiceDate",
                        int(s.get("star_encription", False)),
                        int(s.get("default_tax_type_code") or 1),
                        int(s.get("lr_inv_no_and_date", False)),
                        int(s.get("size_det_focus", False)),
                        int(s.get("save_confirmation", True)),
                        int(s.get("item_category_based_on_product", True)),
                        int(s.get("discount_markup", False)),
                        int(s.get("discount_margin", False)),
                        int(s.get("allow_season_discount", True)),
                        int(s.get("festival_stock_check", False)),
                        int(s.get("cash_inv_no_auto_gen", False)),
                        (s.get("inv_no_prefix") or "")[:10],
                        (s.get("generation_type") or "")[:15],
                        int(s.get("allow_edit_cost_in_fest", False)),
                    ],
                )
                res_row = cur.fetchone()
                if res_row and res_row[0]:
                    setup_code = int(res_row[0])

                for entry_type, cols in [("PID", bundle.get("item_columns", [])), ("PSD", bundle.get("size_columns", []))]:
                    for col in cols:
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
                                setup_code,
                            ],
                        )

                cur.execute("DELETE FROM PurchaseColorSetup WHERE LOCATIONCODE=?", [loc_code])
                for c in bundle.get("color_rows", []):
                    if not c.get("condition") and not c.get("value1") and not c.get("value2") and not c.get("color"):
                        continue
                    cur.execute(
                        "DECLARE @ERR INT=0; EXEC SPPURCHASECOLORSETUP @ERR=@ERR OUT, @MODE=0, "
                        "@VALUE1=?, @VALUE2=?, @CONDITION=?, @COLOR=?, @LOCATIONCODE=?, @SETUPCODE=?;",
                        [
                            int(c.get("value1") or 0),
                            int(c.get("value2") or 0),
                            (c.get("condition") or "")[:10],
                            int(c.get("color") or 0),
                            loc_code,
                            setup_code,
                        ],
                    )
                conn.commit()
            return Response({"status": "saved", "code": setup_code, "location_code": loc_code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BasePurchaseEntryNoViewSet(viewsets.ViewSet):
    """Shared ViewSet for Purchase Entry No & Purchase Group Entry No via SPPURCHASETYPEDOCUMENTMAS."""

    document_type = "Purchase EntryNo"

    @action(detail=False, methods=["get"], url_path="list_all")
    def list_all(self, request):
        show_all = request.query_params.get("all", "").lower() in ("1", "true")
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT EntryOrderID, LocationCode, CompanyCode, PurchaseTypeCode, "
                    "ISNULL(Prefix, ''), ISNULL(NoGenerationType, ''), ISNULL(NoLength, 6), "
                    "RTRIM(ISNULL(Seperator, '/')), Active "
                    "FROM PurchaseTypeDocumentMas WITH (NOLOCK) WHERE DocumentType = ? "
                    "ORDER BY LocationCode, CompanyCode, EntryOrderID",
                    [self.document_type],
                )
                saved_map = {}
                saved_rows = []
                loc_names = {r["Code"]: r["Name"] for r in fetch_active_locations(cur)}
                comp_names = {r["Code"]: r["Name"] for r in fetch_active_master_rows(cur, "CompanyMas")}
                cur.execute("SELECT Code, Name FROM PurchaseTypeMas WITH (NOLOCK) WHERE Active = 1 ORDER BY Name")
                pt_names = {r[0]: r[1] or "" for r in cur.fetchall()}

                for r in cur.fetchall():
                    item = {
                        "entry_order_id": r[0],
                        "location_code": r[1],
                        "location_name": loc_names.get(r[1], str(r[1])),
                        "company_code": r[2],
                        "company_name": comp_names.get(r[2], str(r[2])),
                        "purchase_type_code": r[3],
                        "purchase_type_name": pt_names.get(r[3], str(r[3])),
                        "document_type": self.document_type,
                        "prefix": r[4] or "",
                        "no_generation_type": r[5] or "",
                        "no_length": int(r[6] or 6),
                        "seperator": (r[7] or "/")[:1],
                        "active": bool(r[8]),
                    }
                    saved_map[(r[1], r[2], r[3])] = item
                    saved_rows.append(item)

                rows = saved_rows
                if show_all or not rows:
                    merged = []
                    for l_code, l_name in loc_names.items():
                        for c_code, c_name in comp_names.items():
                            for p_code, p_name in pt_names.items():
                                key = (l_code, c_code, p_code)
                                merged.append(
                                    saved_map.get(
                                        key,
                                        {
                                            "entry_order_id": 0,
                                            "location_code": l_code,
                                            "location_name": l_name,
                                            "company_code": c_code,
                                            "company_name": c_name,
                                            "purchase_type_code": p_code,
                                            "purchase_type_name": p_name,
                                            "document_type": self.document_type,
                                            "prefix": "",
                                            "no_generation_type": "",
                                            "no_length": 6,
                                            "seperator": "/",
                                            "active": False,
                                        },
                                    )
                                )
                    rows = merged if show_all else merged[:1]
            return Response(
                {
                    "document_type": self.document_type,
                    "generation_types": ["", "YEAR", "MONTH", "DAY", "CONTINUOUS"],
                    "rows": rows,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = PurchaseTypeDocumentBatchSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        rows = ser.validated_data["rows"]
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                for idx, r in enumerate(rows):
                    cur.execute(
                        "SELECT EntryOrderID FROM PurchaseTypeDocumentMas WITH (NOLOCK) "
                        "WHERE DocumentType=? AND LocationCode=? AND CompanyCode=? AND PurchaseTypeCode=?",
                        [self.document_type, r["location_code"], r["company_code"], r["purchase_type_code"]],
                    )
                    existing = cur.fetchone()
                    if existing:
                        entry_id = int(existing[0])
                        cur.execute(
                            "UPDATE PurchaseTypeDocumentMas SET Prefix=?, NoGenerationType=?, Active=?, "
                            "NoLength=?, Seperator=? "
                            "WHERE DocumentType=? AND LocationCode=? AND CompanyCode=? AND PurchaseTypeCode=?",
                            [
                                r.get("prefix") or "",
                                r.get("no_generation_type") or "",
                                int(r.get("active", False)),
                                int(r.get("no_length") or 6),
                                (r.get("seperator") or "/")[:1],
                                self.document_type,
                                r["location_code"],
                                r["company_code"],
                                r["purchase_type_code"],
                            ],
                        )
                    else:
                        cur.execute("SELECT ISNULL(MAX(EntryOrderID), 0) + 1 FROM PurchaseTypeDocumentMas WITH (NOLOCK)")
                        entry_id = int(cur.fetchone()[0] or (idx + 1))
                        cur.execute(
                            "DECLARE @ERR INT=0; EXEC SPPURCHASETYPEDOCUMENTMAS @ERR=@ERR OUT, @MODE=0, "
                            "@COMPANYCODE=?, @PURCHASETYPECODE=?, @NOGENERATIONTYPE=?, @DOCUMENTTYPE=?, "
                            "@PREFIX=?, @ACTIVE=?, @ENTRYORDERID=?, @LOCATIONCODE=?;",
                            [
                                r["company_code"],
                                r["purchase_type_code"],
                                r.get("no_generation_type") or "",
                                self.document_type,
                                r.get("prefix") or "",
                                int(r.get("active", False)),
                                entry_id,
                                r["location_code"],
                            ],
                        )
                conn.commit()
            return Response({"status": "saved", "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class PurchaseEntryNoViewSet(BasePurchaseEntryNoViewSet):
    document_type = "Purchase EntryNo"


class PurchaseGroupEntryNoViewSet(BasePurchaseEntryNoViewSet):
    document_type = "Purchase Group EntryNo"


class CostEncryptionViewSet(viewsets.ViewSet):
    """Setup -> Purchase -> Cost Encryption (NumberEncrypt / SPTRANS_NUMBERENCRYPT_SETUP_MAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
            return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "EXEC SPTRANS_NUMBERENCRYPT_SETUP_MAS @MODE=2, @LOCATIONCODE=?",
                    [loc_code],
                )
                saved = {}
                display_char = ""
                for r in cur.fetchall():
                    key = (r[0] or "").strip()
                    val = (r[1] or "").strip()
                    dc = (r[2] or "").strip()
                    if dc and not display_char:
                        display_char = dc[:1]
                    saved[key] = val[:1]
            rows = [{"number": num, "string": saved.get(num, "")} for num in ENCRYPT_NUMBERS]
            return Response({"location_code": loc_code, "display_char": display_char, "rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = CostEncryptionBatchSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        loc_code = d["location_code"]
        display_char = (d.get("display_char") or "")[:1]
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                for r in d["rows"]:
                    num = r["number"][:1]
                    alpha = (r.get("string") or "")[:1]
                    cur.execute(
                        "SELECT COUNT(*) FROM NumberEncrypt WITH (NOLOCK) WHERE LocationCode=? AND Number=?",
                        [loc_code, num],
                    )
                    mode = 1 if cur.fetchone()[0] > 0 else 0
                    cur.execute(
                        "DECLARE @ERR INT=0; EXEC SPTRANS_NUMBERENCRYPT_SETUP_MAS @MODE=?, "
                        "@DETAILS='<ROOT></ROOT>', @LOCATIONCODE=?, @NUMBER=?, @STRING=?, "
                        "@DISPLAYCHAR=?, @ERR=@ERR OUT;",
                        [mode, loc_code, num, alpha, display_char],
                    )
                conn.commit()
            return Response({"status": "saved", "location_code": loc_code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
