from rest_framework import serializers


class StockAnalysisDateRangeSerializer(serializers.Serializer):
    from_date = serializers.DateField()
    to_date = serializers.DateField()


class StockAnalysisFilterSerializer(serializers.Serializer):
    location_codes = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        default=list,
    )
    date_type = serializers.ChoiceField(
        choices=["Purchase Date", "Invoice Date"],
        default="Purchase Date",
    )
    date_ranges = serializers.ListField(
        child=StockAnalysisDateRangeSerializer(),
        required=False,
        default=list,
    )
    inward_selections = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )
    outward_selections = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )
    festival_analysis = serializers.BooleanField(default=False)

    show_qty = serializers.BooleanField(default=True)
    show_value = serializers.BooleanField(default=False)
    show_profit = serializers.BooleanField(default=False)
    show_gp = serializers.BooleanField(default=False)
    show_current_qty = serializers.BooleanField(default=False)

    valuation = serializers.ChoiceField(
        choices=["Cost Price", "Sales Price", "Discount Rate"],
        default="Cost Price",
    )
    view_stock_with_zero = serializers.BooleanField(default=False)
    avg_stock_hold_days = serializers.BooleanField(default=False)
    percentage = serializers.BooleanField(default=False)
    location_wise = serializers.BooleanField(default=False)
