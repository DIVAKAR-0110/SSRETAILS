from rest_framework import serializers


class DateRangeRowSerializer(serializers.Serializer):
    from_date = serializers.DateField()
    to_date = serializers.DateField()

    def validate(self, attrs):
        if attrs["from_date"] > attrs["to_date"]:
            raise serializers.ValidationError("From Date cannot exceed To Date.")
        return attrs


class ComparisonReportFilterSerializer(serializers.Serializer):
    mode = serializers.ChoiceField(
        choices=["purchase_vs_sales", "sales_vs_purchase", "sales_comparison"],
        default="purchase_vs_sales",
    )
    default_date = serializers.BooleanField(default=False)
    date_ranges = serializers.ListField(
        child=DateRangeRowSerializer(),
        required=False,
        default=list,
    )
    headings = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )
    display_from_date = serializers.DateField(required=False, allow_null=True)
    display_to_date = serializers.DateField(required=False, allow_null=True)

    company_code = serializers.IntegerField(required=False, allow_null=True)
    supplier_code = serializers.IntegerField(required=False, allow_null=True)
    product_code = serializers.IntegerField(required=False, allow_null=True)
    item_code = serializers.IntegerField(required=False, allow_null=True)
    design_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    barcode = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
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
    supplier_city_code = serializers.IntegerField(required=False, allow_null=True)
