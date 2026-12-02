from rest_framework import serializers


class StockComparisonFilterSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    from_month = serializers.RegexField(regex=r"^\d{4}-\d{2}$", required=True)
    to_month = serializers.RegexField(regex=r"^\d{4}-\d{2}$", required=True)

    pq = serializers.BooleanField(default=True)
    sq = serializers.BooleanField(default=True)
    cq = serializers.BooleanField(default=True)
    selection_option = serializers.ChoiceField(
        choices=[
            "Product", "Item", "Supplier", "Brand", "Type", "Style",
            "Pattern", "Color", "Hsn Code", "Floor", "Section", "Section Group", "Size Order",
        ],
        default="Product",
    )

    product_code = serializers.IntegerField(required=False, allow_null=True)
    item_code = serializers.IntegerField(required=False, allow_null=True)
    supplier_code = serializers.IntegerField(required=False, allow_null=True)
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

    def validate(self, attrs):
        if attrs["from_month"] > attrs["to_month"]:
            raise serializers.ValidationError("From Month cannot exceed To Month.")
        return attrs
