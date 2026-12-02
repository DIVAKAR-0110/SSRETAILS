from rest_framework import serializers


class MatrixReportFilterSerializer(serializers.Serializer):
    mode = serializers.ChoiceField(choices=["stock", "sales"], default="stock")
    use_date_filter = serializers.BooleanField(default=False)
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)

    barcode = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    design_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    invoice_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")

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

    company_code = serializers.IntegerField(required=False, allow_null=True)
    supplier_code = serializers.IntegerField(required=False, allow_null=True)
    item_type_code = serializers.IntegerField(required=False, allow_null=True)
    item_code = serializers.IntegerField(required=False, allow_null=True)
    product_code = serializers.IntegerField(required=False, allow_null=True)

    headers = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )
    pivot_column = serializers.CharField(max_length=50, default="Size Order")
