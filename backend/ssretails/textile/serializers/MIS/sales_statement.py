from rest_framework import serializers


class SalesStatementFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=True)
    to_date = serializers.DateField(required=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    item_type_code = serializers.IntegerField(required=False, allow_null=True)
    product_code = serializers.IntegerField(required=False, allow_null=True)
    item_code = serializers.IntegerField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    supplier_code = serializers.IntegerField(required=False, allow_null=True)
    tax_type_code = serializers.IntegerField(required=False, allow_null=True)
    brand_code = serializers.IntegerField(required=False, allow_null=True)
    type_code = serializers.IntegerField(required=False, allow_null=True)
    style_code = serializers.IntegerField(required=False, allow_null=True)
    pattern_code = serializers.IntegerField(required=False, allow_null=True)
    color_code = serializers.IntegerField(required=False, allow_null=True)
    hsn_code = serializers.IntegerField(required=False, allow_null=True)
    floor_code = serializers.IntegerField(required=False, allow_null=True)
    floor_mas_code = serializers.IntegerField(required=False, allow_null=True)
    section_code = serializers.IntegerField(required=False, allow_null=True)
    section_group_code = serializers.IntegerField(required=False, allow_null=True)
    size_order_code = serializers.IntegerField(required=False, allow_null=True)
    sales_type = serializers.ChoiceField(
        choices=["", "ALL", "CASH", "CARD", "CREDIT", "CHEQUE", "OTHER"],
        required=False,
        allow_blank=True,
        default="",
    )
    sp_from = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, allow_null=True)
    sp_to = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, allow_null=True)
    profit_mark_up = serializers.BooleanField(default=False)
    profit_mark_down = serializers.BooleanField(default=False)
    barcode_type = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")
    barcode = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    not_in_display = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")
    emp_from = serializers.IntegerField(required=False, allow_null=True)
    emp_to = serializers.IntegerField(required=False, allow_null=True)
    manual_bill = serializers.BooleanField(default=False)
    headers = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )
    values_headers = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=lambda: ["Net Amount", "Net Qty"],
    )
    file_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")

    def validate(self, attrs):
        if attrs["from_date"] > attrs["to_date"]:
            raise serializers.ValidationError("From Date cannot be greater than To Date.")
        if (
            attrs.get("sp_from") is not None
            and attrs.get("sp_to") is not None
            and attrs["sp_from"] > attrs["sp_to"]
        ):
            raise serializers.ValidationError("SP Range From cannot exceed SP Range To.")
        if (
            attrs.get("emp_from") is not None
            and attrs.get("emp_to") is not None
            and attrs["emp_from"] > attrs["emp_to"]
        ):
            raise serializers.ValidationError("Emp From cannot exceed Emp To.")
        return attrs
