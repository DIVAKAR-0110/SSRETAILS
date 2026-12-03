from xml.sax.saxutils import escape

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from textile.models.master.general import UserGroup
from textile.models.transaction.stock_options import StockMergeMas
from textile.serializers.Setup.general import StockMergeMasSerializer, UserGroupSerializer
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection, get_tran_connection

DEFAULT_RIGHTS_TREE = [
    {
        "key": "Master",
        "menu_name": "mnuMaster",
        "label": "Master",
        "children": [
            {"menu_name": "mnuLocation", "label": "Location"},
            {"menu_name": "mnuCompany", "label": "Company"},
            {"menu_name": "mnuSupplier", "label": "Supplier"},
            {"menu_name": "mnuCustomer", "label": "Customer"},
            {"menu_name": "mnuProduct", "label": "Product"},
            {"menu_name": "mnuItem", "label": "Item"},
            {"menu_name": "mnuEmployee", "label": "Employee"},
            {"menu_name": "mnuAgent", "label": "Agent"},
            {"menu_name": "mnuCity", "label": "City"},
            {"menu_name": "mnuState", "label": "State"},
            {"menu_name": "mnuCountry", "label": "Country"},
        ],
    },
    {
        "key": "Transaction",
        "menu_name": "mnuTransaction",
        "label": "Transaction",
        "children": [
            {"menu_name": "mnuPurchase", "label": "Purchase"},
            {"menu_name": "mnuPurchaseReturn", "label": "Purchase Return"},
            {"menu_name": "mnuSales", "label": "Sales"},
            {"menu_name": "mnuSalesReturn", "label": "Sales Return"},
            {"menu_name": "mnuSettlement", "label": "Settlement"},
            {"menu_name": "mnuPayment", "label": "Payment"},
            {"menu_name": "mnuStockTransfer", "label": "Stock Transfer"},
            {"menu_name": "mnuStockTaking", "label": "Stock Taking"},
        ],
    },
    {
        "key": "Reports",
        "menu_name": "mnuReports",
        "label": "Reports",
        "children": [
            {"menu_name": "mnuPurchaseReport", "label": "Purchase Reports"},
            {"menu_name": "mnuSalesReport", "label": "Sales Reports"},
            {"menu_name": "mnuStockReport", "label": "Stock Reports"},
            {"menu_name": "mnuAccountReport", "label": "Account Reports"},
        ],
    },
    {
        "key": "MIS",
        "menu_name": "mnuMIS",
        "label": "MIS",
        "children": [
            {"menu_name": "mnuMISReports", "label": "MIS Reports"},
            {"menu_name": "mnuDailySummary", "label": "Daily Summary"},
        ],
    },
    {
        "key": "Setup",
        "menu_name": "mnuSetup",
        "label": "Setup",
        "children": [
            {"menu_name": "mnuGeneralSetup", "label": "General Setup"},
            {"menu_name": "mnuPurchaseSetup", "label": "Purchase Setup"},
            {"menu_name": "mnuSalesSetup", "label": "Sales Setup"},
            {"menu_name": "mnuUserRights", "label": "User Rights"},
        ],
    },
    {
        "key": "Tools",
        "menu_name": "mnuTools",
        "label": "TooLs",
        "children": [
            {"menu_name": "mnuPasswordChange", "label": "User Password Change"},
            {"menu_name": "mnuExceptions", "label": "Exceptions"},
            {"menu_name": "mnuPayModeChange", "label": "Pay Mode Change"},
            {"menu_name": "mnuDenomination", "label": "Denomination"},
            {"menu_name": "mnuHoleCodeUpdate", "label": "Hole Code Update"},
            {"menu_name": "mnuItemChange", "label": "Item Change"},
            {"menu_name": "mnuStructureCheck", "label": "Structure Check"},
            {"menu_name": "mnuBackupDatabase", "label": "Backup Database"},
        ],
    },
]


def _normalize_dt_time(val, default_t):
    raw = (val or default_t or "00:00:00").strip()[:8]
    if len(raw) == 5:
        raw += ":00"
    return f"1900-01-01 {raw}"


class UserRightsViewSet(viewsets.ModelViewSet):
    """Setup -> General -> User Rights (UserGroup / SPUSERGROUP & detail tables)."""

    permission_classes = [AllowAny]
    queryset = UserGroup.objects.all().order_by("name")
    serializer_class = UserGroupSerializer

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                companies = fetch_active_master_rows(cur, "CompanyMas")
                cur.execute(
                    "SELECT DISTINCT ISNULL(MACID, ''), ISNULL(SystemName, '') "
                    "FROM User_MACID_SystemName WITH (NOLOCK) WHERE LEN(ISNULL(MACID, '')) > 0 "
                    "UNION "
                    "SELECT DISTINCT ISNULL(MACID, ''), ISNULL(Name, '') "
                    "FROM SystemMas WITH (NOLOCK) WHERE Active = 1 AND LEN(ISNULL(MACID, '')) > 0 "
                    "ORDER BY 2"
                )
                mac_systems = [{"macid": r[0] or "", "system_name": r[1] or ""} for r in cur.fetchall()]
            default_screens = ["", "Sales", "Purchase", "Sales Return", "Purchase Return", "Settlement", "Stock Report"]
            return Response(
                {
                    "companies": companies,
                    "mac_systems": mac_systems,
                    "default_screens": default_screens,
                    "menu_tree": DEFAULT_RIGHTS_TREE,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        data = dict(self.get_serializer(instance).data)
        data["access_time_from_str"] = (
            instance.access_time_from.strftime("%H:%M:%S") if instance.access_time_from else "00:00:00"
        )
        data["access_time_to_str"] = (
            instance.access_time_to.strftime("%H:%M:%S") if instance.access_time_to else "23:59:59"
        )
        code = instance.pk
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPUSERRIGHTSCOMPANYDET @MODE=4, @USERGROUPCODE=?, @USERCODE=0", [code])
                data["company_codes"] = [int(r[1]) for r in cur.fetchall()]

                cur.execute("EXEC SPUSERRIGHTSDET @MODE=4, @CODE=?, @USERCODE=0, @ISEDIT=0", [code])
                data["rights_items"] = [
                    {"menu_name": r[10] or "", "rights": r[11] or ""}
                    for r in cur.fetchall()
                ]

                cur.execute("EXEC SPUSER_MACID_SYSTEMNAME @MODE=4, @USERGROUPCODE=?, @USERCODE=0", [code])
                data["mac_items"] = [
                    {"macid": r[2] or "", "system_name": r[3] or ""}
                    for r in cur.fetchall()
                ]
        except Exception:
            data.setdefault("company_codes", [])
            data.setdefault("rights_items", [])
            data.setdefault("mac_items", [])
        return Response(data)

    def _save_children(self, cur, group_code, d):
        loc = int(d.get("location_code") or 4)
        apply_users = 1 if d.get("apply_to_users") else 0
        uid = int(d.get("admin_id") or 1)

        company_codes = d.get("company_codes")
        if company_codes is not None and len(company_codes) > 0:
            comp_xml = "".join(
                f"<COMPANYDET><COMPANYCODE>{int(c)}</COMPANYCODE><USERGROUPCODE>{group_code}</USERGROUPCODE></COMPANYDET>"
                for c in company_codes
            )
            cur.execute(
                "DECLARE @E INT=0; EXEC SPUSERRIGHTSCOMPANYDET @MODE=0, @LOCATIONCODE=?, @USERID=?, "
                "@USERGROUPCODE=?, @USERCODE=0, @APPLYTOUSER=?, @DETAILS=?, @ERR=@E OUT;",
                [loc, uid, group_code, apply_users, f"<ROOT>{comp_xml}</ROOT>"],
            )

        rights_items = d.get("rights_items")
        if rights_items is not None and len(rights_items) > 0:
            rights_xml = "".join(
                f"<RIGHTSDET><MENUNAME>{escape(str(r.get('menu_name') or ''))[:50]}</MENUNAME>"
                f"<RIGHTS>{escape(str(r.get('rights') or ''))[:50]}</RIGHTS>"
                f"<USERGROUPCODE>{group_code}</USERGROUPCODE></RIGHTSDET>"
                for r in rights_items
                if r.get("menu_name") and r.get("rights")
            )
            if rights_xml:
                cur.execute(
                    "DECLARE @E INT=0; EXEC SPUSERRIGHTSDET @MODE=0, @CODE=?, @USERCODE=0, @LOCATIONCODE=?, "
                    "@USERID=?, @APPLYTOUSER=?, @DETAILS=?, @ISEDIT=0, @ERR=@E OUT;",
                    [group_code, loc, uid, apply_users, f"<ROOT>{rights_xml}</ROOT>"],
                )

        mac_items = d.get("mac_items")
        if mac_items is not None and len(mac_items) > 0:
            mac_xml = "".join(
                f"<MACIDDET><MACID>{escape(str(m.get('macid') or ''))[:50]}</MACID>"
                f"<SYSTEMNAME>{escape(str(m.get('system_name') or ''))[:50]}</SYSTEMNAME>"
                f"<USERGROUPCODE>{group_code}</USERGROUPCODE></MACIDDET>"
                for m in mac_items
                if m.get("macid")
            )
            if mac_xml:
                cur.execute(
                    "DECLARE @E INT=0; EXEC SPUSER_MACID_SYSTEMNAME @MODE=0, @USERCODE=0, @USERGROUPCODE=?, "
                    "@APPLYTOUSER=?, @DETAILS=?, @LOCATIONCODE=?, @ERR=@E OUT;",
                    [group_code, apply_users, f"<ROOT>{mac_xml}</ROOT>", loc],
                )

    def perform_create(self, serializer):
        d = serializer.validated_data
        t_from = _normalize_dt_time(d.get("access_time_from_str"), "00:00:00")
        t_to = _normalize_dt_time(d.get("access_time_to_str"), "23:59:59")
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                DECLARE @CODE INT = 0, @ERR INT = 0;
                EXEC SPUSERGROUP
                    @MODE=0, @NAME=?, @SHORTNAME=?, @EDITINGNOOFDAYS=?,
                    @ACCESSTIMEFROM=?, @ACCESSTIMETO=?,
                    @PROFITFROMCOST=?, @SYSTEMRESTRICT=?, @APPLYTOUSERS=?,
                    @SALESLESSCOSTINPUR=?, @SALESLESSCOSTINSALES=?, @DEFAULTPAGE=?,
                    @DESCEDIT=?, @ACTIVE=?, @USERID=?, @CODE=@CODE OUTPUT, @ERR=@ERR OUT,
                    @CHANGEEMPRIGHTS=?, @OLDBILLCANCEL=?, @ALLOWSALESDISCOUNT=?,
                    @STOCKVERIFICATION=?, @ALLOWLOCKDATE=?, @ALLOWCHANGELOCATION=?,
                    @ALLOWVIEWACTUALSALES=?, @REPORTCOLUMNCHANGE=?, @ALLOWALLUSER=?,
                    @ALLOWVIEWCOST=?, @ISADMIN=?, @APPROVED=?, @ALLOWMULTISYSTEMS=?,
                    @NOOFSYSTEMS=?, @DISPLAYCOMPANYFORM=?;
                SELECT @CODE;
                """,
                [
                    d["name"],
                    d.get("shortname") or "",
                    int(d.get("editing_no_of_days", 0)),
                    t_from,
                    t_to,
                    int(d.get("profit_from_cost", False)),
                    int(d.get("system_restrict", False)),
                    int(d.get("apply_to_users", False)),
                    int(d.get("sales_less_cost_in_pur", False)),
                    int(d.get("sales_less_cost_in_sales", False)),
                    d.get("default_page") or "",
                    int(d.get("desc_edit", False)),
                    int(d.get("active", True)),
                    int(d.get("admin_id") or 1),
                    int(bool(d.get("change_emp_rights", False))),
                    int(d.get("old_bill_cancel", False)),
                    int(d.get("allow_sales_discount", False)),
                    int(d.get("stock_verification", False)),
                    int(d.get("allow_lock_date", False)),
                    int(d.get("allow_change_location", False)),
                    int(d.get("allow_view_actual_sales", False)),
                    int(d.get("report_column_change", False)),
                    int(d.get("allow_all_user", False)),
                    int(d.get("allow_view_cost", False)),
                    int(d.get("is_admin", False)),
                    int(d.get("approved", False)),
                    int(d.get("allow_multi_systems", False)),
                    int(d.get("no_of_systems", 0)),
                    int(d.get("display_company_form", False)),
                ],
            )
            code_row = cur.fetchone()
            new_code = int(code_row[0]) if code_row and code_row[0] else 0
            if new_code > 0:
                self._save_children(cur, new_code, d)
            conn.commit()

    def perform_update(self, serializer):
        d = serializer.validated_data
        code = self.get_object().pk
        t_from = _normalize_dt_time(d.get("access_time_from_str"), "00:00:00")
        t_to = _normalize_dt_time(d.get("access_time_to_str"), "23:59:59")
        apply_users = 1 if d.get("apply_to_users") else 0
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                DECLARE @ERR INT = 0;
                EXEC SPUSERGROUP
                    @MODE=1, @NAME=?, @SHORTNAME=?, @EDITINGNOOFDAYS=?,
                    @ACCESSTIMEFROM=?, @ACCESSTIMETO=?,
                    @PROFITFROMCOST=?, @SYSTEMRESTRICT=?, @APPLYTOUSERS=?,
                    @SALESLESSCOSTINPUR=?, @SALESLESSCOSTINSALES=?, @DEFAULTPAGE=?,
                    @DESCEDIT=?, @ACTIVE=?, @USERID=?, @CODE=?, @ERR=@ERR OUT,
                    @CHANGEEMPRIGHTS=?, @APPLYTOUSER=?, @OLDBILLCANCEL=?, @ALLOWSALESDISCOUNT=?,
                    @STOCKVERIFICATION=?, @ALLOWLOCKDATE=?, @ALLOWCHANGELOCATION=?,
                    @ALLOWVIEWACTUALSALES=?, @ISEDIT=0, @REPORTCOLUMNCHANGE=?, @ALLOWALLUSER=?,
                    @ALLOWVIEWCOST=?, @ISADMIN=?, @APPROVED=?, @ALLOWMULTISYSTEMS=?,
                    @NOOFSYSTEMS=?, @DISPLAYCOMPANYFORM=?;
                """,
                [
                    d.get("name", ""),
                    d.get("shortname") or "",
                    int(d.get("editing_no_of_days", 0)),
                    t_from,
                    t_to,
                    int(d.get("profit_from_cost", False)),
                    int(d.get("system_restrict", False)),
                    int(d.get("apply_to_users", False)),
                    int(d.get("sales_less_cost_in_pur", False)),
                    int(d.get("sales_less_cost_in_sales", False)),
                    d.get("default_page") or "",
                    int(d.get("desc_edit", False)),
                    int(d.get("active", True)),
                    int(d.get("admin_id") or 1),
                    code,
                    int(bool(d.get("change_emp_rights", False))),
                    apply_users,
                    int(d.get("old_bill_cancel", False)),
                    int(d.get("allow_sales_discount", False)),
                    int(d.get("stock_verification", False)),
                    int(d.get("allow_lock_date", False)),
                    int(d.get("allow_change_location", False)),
                    int(d.get("allow_view_actual_sales", False)),
                    int(d.get("report_column_change", False)),
                    int(d.get("allow_all_user", False)),
                    int(d.get("allow_view_cost", False)),
                    int(d.get("is_admin", False)),
                    int(d.get("approved", False)),
                    int(d.get("allow_multi_systems", False)),
                    int(d.get("no_of_systems", 0)),
                    int(d.get("display_company_form", False)),
                ],
            )
            self._save_children(cur, code, d)
            conn.commit()

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute("DECLARE @ERR INT=0; EXEC SPUSERGROUP @MODE=2, @CODE=?, @ERR=@ERR OUT;", [instance.pk])
            conn.commit()
        return Response(status=status.HTTP_204_NO_CONTENT)


class StockMergeSetupViewSet(viewsets.ModelViewSet):
    """Setup -> General -> Stock Merge Setup (StockMergeMas + StockMergeDet / SPSTOCKMERGESETUPMAS)."""

    permission_classes = [AllowAny]
    queryset = StockMergeMas.objects.all().order_by("table_name")
    serializer_class = StockMergeMasSerializer

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                locations = fetch_active_locations(conn.cursor())
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME")
                tables = [r[0] for r in cur.fetchall()]
            return Response({"locations": locations, "tables": tables})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="table_columns")
    def table_columns(self, request):
        tbl = (request.query_params.get("table_name") or "").strip()
        if not tbl:
            return Response({"columns": []})
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = ? ORDER BY ORDINAL_POSITION",
                    [tbl],
                )
                cols = [r[0] for r in cur.fetchall()]
            return Response({"columns": cols})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        data = dict(self.get_serializer(instance).data)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPSTOCKMERGESETUPMAS @MODE=4, @CODE=?, @TABLE='STOCKMERGEDET'", [instance.pk])
                data["details"] = [
                    {
                        "table_name": r[0] or "",
                        "saved_order": int(r[1] or 0),
                        "condition_table": r[2] or "",
                        "join_table": r[3] or "",
                        "condition_column": r[4] or "",
                        "join_column": r[5] or "",
                        "join_table_condition": r[6] or "",
                    }
                    for r in cur.fetchall()
                ]
        except Exception:
            data["details"] = []
        return Response(data)

    def _build_details_xml(self, d):
        if not d.get("having_det_table") or not d.get("details"):
            return ""
        items = "".join(
            f"<STOCKMERGEDET>"
            f"<TABLENAME>{escape(str(r.get('table_name') or ''))[:100]}</TABLENAME>"
            f"<SAVEDORDER>{int(r.get('saved_order') or 0)}</SAVEDORDER>"
            f"<CONDITIONTABLE>{escape(str(r.get('condition_table') or ''))[:100]}</CONDITIONTABLE>"
            f"<JOINTABLE>{escape(str(r.get('join_table') or ''))[:100]}</JOINTABLE>"
            f"<CONDITIONCOL>{escape(str(r.get('condition_column') or ''))[:100]}</CONDITIONCOL>"
            f"<JOINCOL>{escape(str(r.get('join_column') or ''))[:100]}</JOINCOL>"
            f"<JOINTABCONDITION>{escape(str(r.get('join_table_condition') or ''))[:100]}</JOINTABCONDITION>"
            f"</STOCKMERGEDET>"
            for r in d["details"]
            if (r.get("table_name") or "").strip()
        )
        return f"<ROOT>{items}</ROOT>" if items else ""

    def perform_create(self, serializer):
        d = serializer.validated_data
        det_xml = self._build_details_xml(d)
        has_det = 1 if (d.get("having_det_table") and det_xml) else 0
        with get_mas_connection() as conn:
            cur = conn.cursor()
            if has_det:
                cur.execute("SELECT ISNULL(MAX(CODE), 0) + 1 FROM StockMergeMas WITH (NOLOCK)")
                next_code = int(cur.fetchone()[0])
                cur.execute(
                    "INSERT INTO StockMergeMas (CODE, TableName, ActualCol, MappedCol, DateBased, HavingDetTable, Condition, LocationCode) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    [
                        next_code,
                        d["table_name"],
                        d.get("actual_col") or "",
                        d.get("mapped_col") or "",
                        int(d.get("date_based") or 0),
                        1,
                        d.get("condition") or "",
                        int(d.get("location_code") or 1),
                    ],
                )
                cur.execute(
                    """
                    DECLARE @ERR INT = 0;
                    EXEC SPSTOCKMERGESETUPMAS
                        @LOCATIONCODE=?, @ERR=@ERR OUT, @DETAILS=?, @MODE=1, @CODE=?,
                        @TABLENAME=?, @ACTUALCOL=?, @MAPPEDCOL=?, @HAVINGDETTABLE=1,
                        @CONDITION=?, @DATEBASED=?, @USERID=1;
                    """,
                    [
                        int(d.get("location_code") or 1),
                        det_xml,
                        next_code,
                        d["table_name"],
                        d.get("actual_col") or "",
                        d.get("mapped_col") or "",
                        d.get("condition") or "",
                        int(d.get("date_based") or 0),
                    ],
                )
            else:
                cur.execute(
                    """
                    DECLARE @CODE INT = 0, @ERR INT = 0;
                    EXEC SPSTOCKMERGESETUPMAS
                        @LOCATIONCODE=?, @ERR=@ERR OUT, @DETAILS=NULL, @MODE=0, @CODE=@CODE OUTPUT,
                        @TABLENAME=?, @ACTUALCOL=?, @MAPPEDCOL=?, @HAVINGDETTABLE=0,
                        @CONDITION=?, @DATEBASED=?, @USERID=1;
                    """,
                    [
                        int(d.get("location_code") or 1),
                        d["table_name"],
                        d.get("actual_col") or "",
                        d.get("mapped_col") or "",
                        d.get("condition") or "",
                        int(d.get("date_based") or 0),
                    ],
                )
            conn.commit()

    def perform_update(self, serializer):
        d = serializer.validated_data
        code = self.get_object().pk
        det_xml = self._build_details_xml(d)
        has_det = 1 if (d.get("having_det_table") and det_xml) else 0
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                DECLARE @ERR INT = 0;
                EXEC SPSTOCKMERGESETUPMAS
                    @LOCATIONCODE=?, @ERR=@ERR OUT, @DETAILS=?, @MODE=1, @CODE=?,
                    @TABLENAME=?, @ACTUALCOL=?, @MAPPEDCOL=?, @HAVINGDETTABLE=?,
                    @CONDITION=?, @DATEBASED=?, @USERID=1;
                """,
                [
                    int(d.get("location_code") or 1),
                    det_xml or None,
                    code,
                    d.get("table_name", ""),
                    d.get("actual_col") or "",
                    d.get("mapped_col") or "",
                    has_det,
                    d.get("condition") or "",
                    int(d.get("date_based") or 0),
                ],
            )
            conn.commit()

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute("DECLARE @ERR INT=0; EXEC SPSTOCKMERGESETUPMAS @MODE=2, @CODE=?, @ERR=@ERR OUT;", [instance.pk])
            conn.commit()
        return Response(status=status.HTTP_204_NO_CONTENT)
