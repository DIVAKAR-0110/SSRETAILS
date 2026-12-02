from rest_framework import serializers
from textile.models.MIS.sales_graph import DlyGraphSaleSettings


class DlyGraphSaleSettingsSerializer(serializers.ModelSerializer):
    interval = serializers.IntegerField(min_value=1, max_value=24, default=1)
    group_by = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = DlyGraphSaleSettings
        fields = [
            "user_code",
            "time_from",
            "time_to",
            "interval",
            "group_by",
            "chart_type",
            "location_code",
            "company_code",
            "product_code",
            "item_code",
            "item_category_code1",
            "item_category_code2",
            "item_category_code3",
            "item_category_code4",
            "item_category_code5",
            "item_category_code6",
            "item_category_code7",
            "item_category_code8",
            "item_category_code9",
            "item_category_code10",
        ]


class DaywiseSalesGraphGroupItemsSerializer(serializers.Serializer):
    group_by = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")


class DaywiseSalesGraphFilterSerializer(serializers.Serializer):
    date_as_on = serializers.DateField(required=True)
    time_from = serializers.TimeField(required=False, default="08:00:00")
    time_to = serializers.TimeField(required=False, default="23:59:00")
    interval = serializers.IntegerField(min_value=1, max_value=24, default=1)
    group_by = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    selected_codes = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        default=list,
    )
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    product_code = serializers.IntegerField(required=False, allow_null=True)
    item_code = serializers.IntegerField(required=False, allow_null=True)
    item_category_code1 = serializers.IntegerField(required=False, allow_null=True)
    item_category_code2 = serializers.IntegerField(required=False, allow_null=True)
    item_category_code3 = serializers.IntegerField(required=False, allow_null=True)
    item_category_code4 = serializers.IntegerField(required=False, allow_null=True)
    item_category_code5 = serializers.IntegerField(required=False, allow_null=True)
    item_category_code6 = serializers.IntegerField(required=False, allow_null=True)
    item_category_code7 = serializers.IntegerField(required=False, allow_null=True)
    item_category_code8 = serializers.IntegerField(required=False, allow_null=True)
    item_category_code9 = serializers.IntegerField(required=False, allow_null=True)
    item_category_code10 = serializers.IntegerField(required=False, allow_null=True)
    chart_view_type = serializers.ChoiceField(
        choices=["Line", "Bar", "Area", "Pie"],
        default="Line",
    )
    save_default = serializers.BooleanField(default=False)
    user_code = serializers.IntegerField(required=False, default=1)
