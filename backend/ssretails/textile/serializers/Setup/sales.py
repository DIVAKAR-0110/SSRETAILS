from rest_framework import serializers

from textile.models.Setup.sales import CommissionSetup, SalesSetupMas


class SalesSetupMasSerializer(serializers.ModelSerializer):
    """Serializer for SalesSetupMas enforcing varchar/decimal/tinyint SQL limits."""

    buyer_reg_no = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True, default="")
    buyer_reg_name = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True, default="")
    buyer_reg_address = serializers.CharField(max_length=100, required=False, allow_blank=True, allow_null=True, default="")
    save_shortcut_keycode = serializers.CharField(max_length=10, required=False, allow_blank=True, allow_null=True, default="0")
    greetings = serializers.CharField(max_length=500, required=False, allow_blank=True, allow_null=True, default="")
    ret_greetings = serializers.CharField(max_length=500, required=False, allow_blank=True, allow_null=True, default="")
    set_greetings = serializers.CharField(max_length=500, required=False, allow_blank=True, allow_null=True, default="")
    default_ret_prefix = serializers.CharField(max_length=10, required=False, allow_blank=True, allow_null=True, default="")
    default_ret_prefix_for_set = serializers.CharField(max_length=10, required=False, allow_blank=True, allow_null=True, default="")
    default_sal_prefix_for_set = serializers.CharField(max_length=10, required=False, allow_blank=True, allow_null=True, default="")
    group_bill_no_refresh_type = serializers.CharField(max_length=15, required=False, allow_blank=True, allow_null=True, default="")
    sales_inv_tax_type = serializers.CharField(max_length=1, required=False, allow_blank=True, allow_null=True, default="")
    symbol_for_sales = serializers.CharField(max_length=10, required=False, allow_blank=True, allow_null=True, default="\\")

    class Meta:
        model = SalesSetupMas
        fields = "__all__"


class SalesColumnOrderSerializer(serializers.Serializer):
    column_name = serializers.CharField(max_length=50)
    visible = serializers.BooleanField(default=True)
    column_order = serializers.IntegerField(default=-1)
    focus_column = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True, default="")
    hc_focus_column = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True, default="")


class SalesSetupBundleSerializer(serializers.Serializer):
    setup = SalesSetupMasSerializer()
    settlement_modes = serializers.ListField(child=SalesColumnOrderSerializer(), required=False, default=list)
    column_align = serializers.ListField(child=SalesColumnOrderSerializer(), required=False, default=list)
    bill_combination = serializers.ListField(child=SalesColumnOrderSerializer(), required=False, default=list)


class SalesPrefixHeaderSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=4)
    no_generation_type = serializers.BooleanField(default=True)
    payment_type = serializers.BooleanField(default=False)
    tax_wise = serializers.BooleanField(default=False)
    month_wise = serializers.BooleanField(default=False)
    refresh_type = serializers.IntegerField(min_value=0, max_value=255, default=2)


class SalesPrefixRowSerializer(serializers.Serializer):
    company_code = serializers.IntegerField(default=1)
    system_code = serializers.IntegerField(default=0)
    tax_type_code = serializers.IntegerField(default=0)
    pay_type = serializers.CharField(max_length=25, required=False, allow_blank=True, allow_null=True, default="CASH")
    month_code = serializers.IntegerField(min_value=0, max_value=255, default=0)
    prefix = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")
    last_no = serializers.IntegerField(min_value=0, default=0)
    active = serializers.BooleanField(default=False)


class SalesPrefixBundleSerializer(serializers.Serializer):
    header = SalesPrefixHeaderSerializer()
    base_on_type = serializers.BooleanField(default=True)
    update_last_no = serializers.BooleanField(default=False)
    rows = serializers.ListField(child=SalesPrefixRowSerializer(), required=True)


class SchemeDiscountRowSerializer(serializers.Serializer):
    range_from = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    range_to = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    discount_type = serializers.BooleanField(default=False)
    discount_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    discount_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    gift_voucher_code = serializers.IntegerField(default=0)
    product_code = serializers.IntegerField(default=0)
    item_category_code1 = serializers.IntegerField(default=0)


class SchemeQtyBaseRowSerializer(serializers.Serializer):
    buy_item_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    offer_item_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    allow_discount_item = serializers.BooleanField(default=False)
    last_item_discount_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    product_code = serializers.IntegerField(default=0)
    item_category_code1 = serializers.IntegerField(default=0)
    discount_per = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    discount_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    sales_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    range_from = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    range_to = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    above_qty = serializers.IntegerField(min_value=0, max_value=255, default=0)


class SchemeAreaRowSerializer(serializers.Serializer):
    entry_type = serializers.CharField(max_length=25, default="STATE")
    entry_type_code = serializers.IntegerField(default=0)


class SchemeSaveSerializer(serializers.Serializer):
    code = serializers.IntegerField(required=False, default=0)
    name = serializers.CharField(max_length=50)
    short_name = serializers.CharField(max_length=25)
    valid_from = serializers.DateField()
    valid_to = serializers.DateField()
    scheme_type = serializers.IntegerField(min_value=0, max_value=255, default=1)
    qty_base_type = serializers.IntegerField(min_value=0, max_value=255, default=1)
    happy_hours_type = serializers.IntegerField(min_value=0, max_value=255, default=1)
    from_time = serializers.CharField(max_length=10, required=False, allow_blank=True, default="00:00")
    to_time = serializers.CharField(max_length=10, required=False, allow_blank=True, default="23:59")
    allowed_days = serializers.CharField(max_length=30, required=False, allow_blank=True, default="")
    applied_type = serializers.CharField(max_length=10, required=False, allow_blank=True, default="State")
    allow_impose_discount = serializers.BooleanField(default=False)
    active = serializers.BooleanField(default=True)
    user_id = serializers.IntegerField(required=False, default=1)
    areas = serializers.ListField(child=SchemeAreaRowSerializer(), required=False, default=list)
    payment_mode_codes = serializers.ListField(child=serializers.IntegerField(), required=False, default=list)
    discount_details = serializers.ListField(child=SchemeDiscountRowSerializer(), required=False, default=list)
    qty_base_details = serializers.ListField(child=SchemeQtyBaseRowSerializer(), required=False, default=list)


class CommissionSetupSerializer(serializers.ModelSerializer):
    commision_type = serializers.IntegerField(min_value=0, max_value=255)
    round_off_option = serializers.IntegerField(min_value=0, max_value=255)

    class Meta:
        model = CommissionSetup
        fields = ["commision_type", "round_off_option"]


class CounterSectionRowSerializer(serializers.Serializer):
    code = serializers.IntegerField()
    section_code = serializers.IntegerField(default=0)


class CounterSectionBatchSerializer(serializers.Serializer):
    rows = serializers.ListField(child=CounterSectionRowSerializer(), required=True)


class DenominationRowSerializer(serializers.Serializer):
    particulars = serializers.DecimalField(max_digits=18, decimal_places=5)
    selected = serializers.BooleanField(default=False)
    entry_order_id = serializers.IntegerField(default=-1)


class DayBookRowSerializer(serializers.Serializer):
    income_expense_code = serializers.IntegerField(min_value=0, max_value=255, default=0)
    particulars = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")
    default_load = serializers.BooleanField(default=False)
    visible_order = serializers.IntegerField(default=0)


class DenominationDayBookSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=True)
    counter_type = serializers.IntegerField(min_value=0, max_value=255, default=0)
    user_id = serializers.IntegerField(required=False, default=1)
    denominations = serializers.ListField(child=DenominationRowSerializer(), required=False, default=list)
    daybook_rows = serializers.ListField(child=DayBookRowSerializer(), required=False, default=list)


class LocationIncentiveSlabSerializer(serializers.Serializer):
    range_from = serializers.DecimalField(max_digits=18, decimal_places=5, default=1)
    range_to = serializers.DecimalField(max_digits=18, decimal_places=5, default=2000000)
    incentive_percentage = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    incentive_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class LocationIncentiveSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=True)
    entry_type = serializers.CharField(max_length=10, default="P")
    incentive_qty_based = serializers.BooleanField(default=False)
    incentive_rate_based = serializers.BooleanField(default=True)
    product_codes = serializers.ListField(child=serializers.IntegerField(), required=False, default=list)
    slabs = serializers.ListField(child=LocationIncentiveSlabSerializer(), required=True)
