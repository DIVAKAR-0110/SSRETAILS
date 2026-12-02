from rest_framework import serializers


class BaseDaysReportFilterSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    item_type_code = serializers.IntegerField(required=False, allow_null=True)
    product_code = serializers.IntegerField(required=False, allow_null=True)
    item_code = serializers.IntegerField(required=False, allow_null=True)
    supplier_code = serializers.IntegerField(required=False, allow_null=True)
    tax_type_code = serializers.IntegerField(required=False, allow_null=True)
    brand_code = serializers.IntegerField(required=False, allow_null=True)
    type_code = serializers.IntegerField(required=False, allow_null=True)
    style_code = serializers.IntegerField(required=False, allow_null=True)
    pattern_code = serializers.IntegerField(required=False, allow_null=True)
    color_code = serializers.IntegerField(required=False, allow_null=True)
    hsn_code = serializers.IntegerField(required=False, allow_null=True)
    floor_code = serializers.IntegerField(required=False, allow_null=True)
    section_code = serializers.IntegerField(required=False, allow_null=True)
    section_group_code = serializers.IntegerField(required=False, allow_null=True)
    size_order_code = serializers.IntegerField(required=False, allow_null=True)
    c_qty_from = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, allow_null=True)
    c_qty_to = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, allow_null=True)
    days_list = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False,
        default=lambda: [30, 60, 90, 180],
    )
    headers = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )


class StockAgeingFilterSerializer(BaseDaysReportFilterSerializer):
    show_value = serializers.BooleanField(default=False)
    value_type = serializers.ChoiceField(
        choices=["Cost Price Value", "Sales Price Value"],
        default="Cost Price Value",
    )


class SalesLiquidationFilterSerializer(BaseDaysReportFilterSerializer):
    pur_from_date = serializers.DateField(required=False, allow_null=True)
    pur_to_date = serializers.DateField(required=False, allow_null=True)
    liquidation_type = serializers.ChoiceField(
        choices=["Percentage", "Qty", "Both"],
        default="Percentage",
    )
