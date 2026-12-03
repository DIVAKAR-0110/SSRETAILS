from rest_framework import serializers
from textile.models.master.general import UserGroup
from textile.models.transaction.stock import ExportSetupMas
from textile.models.transaction.stock_options import StockMergeMas
from textile.models.Setup.general import (
    CommonSetupMas,
    DailyOpeningBalance,
    GeneralSetupMas,
)


class DateChangeSerializer(serializers.Serializer):
    last_date = serializers.DateField(required=True)
    user_id = serializers.IntegerField(required=False, default=1)
    purchase_last_no = serializers.IntegerField(required=False, default=0)


class GeneralSetupMasSerializer(serializers.ModelSerializer):
    class Meta:
        model = GeneralSetupMas
        fields = "__all__"


class CommonSetupMasSerializer(serializers.ModelSerializer):
    class Meta:
        model = CommonSetupMas
        fields = "__all__"


class DailyOpeningBalanceSerializer(serializers.ModelSerializer):
    entry_date = serializers.DateField(required=True)

    class Meta:
        model = DailyOpeningBalance
        fields = [
            "location_code",
            "entry_date",
            "company_code",
            "counter_code",
            "opening_balance",
            "user_id",
        ]


class UserGroupSerializer(serializers.ModelSerializer):
    name = serializers.CharField(max_length=50, required=True)
    shortname = serializers.CharField(max_length=25, required=False, allow_blank=True, allow_null=True, default="")
    default_page = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True, default="")
    access_time_from_str = serializers.CharField(max_length=15, required=False, write_only=True, default="00:00:00")
    access_time_to_str = serializers.CharField(max_length=15, required=False, write_only=True, default="23:59:59")
    company_codes = serializers.ListField(child=serializers.IntegerField(), required=False, write_only=True)
    rights_items = serializers.ListField(child=serializers.DictField(), required=False, write_only=True)
    mac_items = serializers.ListField(child=serializers.DictField(), required=False, write_only=True)

    class Meta:
        model = UserGroup
        fields = [
            "id",
            "name",
            "shortname",
            "editing_no_of_days",
            "profit_from_cost",
            "apply_to_users",
            "system_restrict",
            "sales_less_cost_in_pur",
            "sales_less_cost_in_sales",
            "old_bill_cancel",
            "default_page",
            "desc_edit",
            "change_emp_rights",
            "active",
            "location_code",
            "allow_sales_discount",
            "admin_id",
            "stock_verification",
            "allow_lock_date",
            "allow_change_location",
            "allow_view_actual_sales",
            "report_column_change",
            "allow_all_user",
            "allow_view_cost",
            "is_admin",
            "approved",
            "allow_multi_systems",
            "no_of_systems",
            "display_company_form",
            "access_time_from_str",
            "access_time_to_str",
            "company_codes",
            "rights_items",
            "mac_items",
        ]


class ItemCategorySetupItemSerializer(serializers.Serializer):
    item_category = serializers.CharField(max_length=50)
    item_category_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    default_value = serializers.IntegerField(required=False, allow_null=True, default=0)
    allow_incentive = serializers.BooleanField(default=False)
    hide_category = serializers.BooleanField(default=False)


class ItemCategorySetupBatchSerializer(serializers.Serializer):
    rows = serializers.ListField(child=ItemCategorySetupItemSerializer(), required=True)


class EntrySetupRowSerializer(serializers.Serializer):
    company_code = serializers.IntegerField(default=0)
    document_code = serializers.IntegerField(required=True)
    document_type = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    prefix = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")
    no_length = serializers.IntegerField(min_value=1, max_value=20, default=6)
    seperator = serializers.CharField(max_length=10, required=False, allow_blank=True, default="/")
    no_generation_type = serializers.CharField(max_length=15, required=False, allow_blank=True, default="YEARLY")
    last_no = serializers.IntegerField(min_value=0, default=0)
    direct_print = serializers.BooleanField(default=False)


class EntrySetupBatchSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=True)
    update_last_no = serializers.BooleanField(default=False)
    user_id = serializers.IntegerField(required=False, default=1)
    rows = serializers.ListField(child=EntrySetupRowSerializer(), required=True)


class ExportSetupMasSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExportSetupMas
        fields = "__all__"


class StockMergeDetSerializer(serializers.Serializer):
    table_name = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    saved_order = serializers.IntegerField(required=False, default=0)
    condition_table = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")
    join_table = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")
    condition_column = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")
    join_column = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")
    join_table_condition = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")


class StockMergeMasSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source="code", required=False)
    table_name = serializers.CharField(max_length=100, required=True)
    actual_col = serializers.CharField(max_length=1000, required=False, allow_blank=True, allow_null=True, default="")
    mapped_col = serializers.CharField(max_length=1000, required=False, allow_blank=True, allow_null=True, default="")
    condition = serializers.CharField(max_length=100, required=False, allow_blank=True, allow_null=True, default="")
    details = StockMergeDetSerializer(many=True, required=False, write_only=True)

    class Meta:
        model = StockMergeMas
        fields = [
            "id",
            "table_name",
            "actual_col",
            "mapped_col",
            "date_based",
            "having_det_table",
            "condition",
            "location_code",
            "details",
        ]


class MasterExportTableItemSerializer(serializers.Serializer):
    entry_order_id = serializers.IntegerField()
    table_name = serializers.CharField(max_length=50)
    active = serializers.BooleanField()
    tran_table = serializers.BooleanField()


class MasterExportBatchSerializer(serializers.Serializer):
    rows = serializers.ListField(child=MasterExportTableItemSerializer(), required=True)
