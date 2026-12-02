from rest_framework import serializers


class SalesAnalysisDateRangeSerializer(serializers.Serializer):
    from_date = serializers.DateField()
    to_date = serializers.DateField()


class SalesAnalysisFilterSerializer(serializers.Serializer):
    location_codes = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        default=list,
    )
    date_ranges = serializers.ListField(
        child=SalesAnalysisDateRangeSerializer(),
        required=False,
        default=list,
    )
    percentage_on = serializers.ChoiceField(
        choices=["Qty", "Amount", "Both"],
        default="Qty",
    )
    include_profit = serializers.BooleanField(default=False)
    include_cover_days = serializers.BooleanField(default=False)
    location_wise = serializers.BooleanField(default=False)
