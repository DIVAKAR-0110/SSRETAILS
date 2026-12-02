from rest_framework import status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from textile.models.master.general import UserGroup
from textile.models.transaction.stock_options import StockMergeMas
from textile.serializers.Setup.general import StockMergeMasSerializer, UserGroupSerializer
from textile.views.Reports.combine_reports import get_mas_connection


class UserRightsViewSet(viewsets.ModelViewSet):
    """Setup -> General -> User Rights (UserGroup / SPUSERGROUP)."""

    permission_classes = [AllowAny]
    queryset = UserGroup.objects.all().order_by("name")
    serializer_class = UserGroupSerializer

    def perform_create(self, serializer):
        d = serializer.validated_data
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                DECLARE @CODE INT = 0, @ERR INT = 0;
                EXEC SPUSERGROUP
                    @MODE=0, @NAME=?, @SHORTNAME=?, @EDITINGNOOFDAYS=?,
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
            conn.commit()

    def perform_update(self, serializer):
        d = serializer.validated_data
        code = self.get_object().pk
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                DECLARE @ERR INT = 0;
                EXEC SPUSERGROUP
                    @MODE=1, @NAME=?, @SHORTNAME=?, @EDITINGNOOFDAYS=?,
                    @PROFITFROMCOST=?, @SYSTEMRESTRICT=?, @APPLYTOUSERS=?,
                    @SALESLESSCOSTINPUR=?, @SALESLESSCOSTINSALES=?, @DEFAULTPAGE=?,
                    @DESCEDIT=?, @ACTIVE=?, @USERID=?, @CODE=?, @ERR=@ERR OUT,
                    @CHANGEEMPRIGHTS=?, @OLDBILLCANCEL=?, @ALLOWSALESDISCOUNT=?,
                    @STOCKVERIFICATION=?, @ALLOWLOCKDATE=?, @ALLOWCHANGELOCATION=?,
                    @ALLOWVIEWACTUALSALES=?, @REPORTCOLUMNCHANGE=?, @ALLOWALLUSER=?,
                    @ALLOWVIEWCOST=?, @ISADMIN=?, @APPROVED=?, @ALLOWMULTISYSTEMS=?,
                    @NOOFSYSTEMS=?, @DISPLAYCOMPANYFORM=?;
                """,
                [
                    d.get("name", ""),
                    d.get("shortname") or "",
                    int(d.get("editing_no_of_days", 0)),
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
            conn.commit()

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute("DECLARE @ERR INT=0; EXEC SPUSERGROUP @MODE=2, @CODE=?, @ERR=@ERR OUT;", [instance.pk])
            conn.commit()
        return Response(status=status.HTTP_204_NO_CONTENT)


class StockMergeSetupViewSet(viewsets.ModelViewSet):
    """Setup -> General -> Stock Merge Setup (StockMergeMas / SPSTOCKMERGESETUPMAS)."""

    permission_classes = [AllowAny]
    queryset = StockMergeMas.objects.all().order_by("table_name")
    serializer_class = StockMergeMasSerializer

    def perform_create(self, serializer):
        d = serializer.validated_data
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                DECLARE @CODE INT = 0, @ERR INT = 0;
                EXEC SPSTOCKMERGESETUPMAS
                    @LOCATIONCODE=?, @ERR=@ERR OUT, @MODE=0, @CODE=@CODE OUTPUT,
                    @TABLENAME=?, @ACTUALCOL=?, @MAPPEDCOL=?, @HAVINGDETTABLE=?,
                    @CONDITION=?, @DATEBASED=?, @USERID=1;
                """,
                [
                    int(d.get("location_code") or 1),
                    d["table_name"],
                    d.get("actual_col") or "",
                    d.get("mapped_col") or "",
                    int(d.get("having_det_table") or 0),
                    d.get("condition") or "",
                    int(d.get("date_based") or 0),
                ],
            )
            conn.commit()

    def perform_update(self, serializer):
        d = serializer.validated_data
        code = self.get_object().pk
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                DECLARE @ERR INT = 0;
                EXEC SPSTOCKMERGESETUPMAS
                    @LOCATIONCODE=?, @ERR=@ERR OUT, @MODE=1, @CODE=?,
                    @TABLENAME=?, @ACTUALCOL=?, @MAPPEDCOL=?, @HAVINGDETTABLE=?,
                    @CONDITION=?, @DATEBASED=?, @USERID=1;
                """,
                [
                    int(d.get("location_code") or 1),
                    code,
                    d.get("table_name", ""),
                    d.get("actual_col") or "",
                    d.get("mapped_col") or "",
                    int(d.get("having_det_table") or 0),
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
