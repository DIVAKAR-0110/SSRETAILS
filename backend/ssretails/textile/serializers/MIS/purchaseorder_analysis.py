from rest_framework import serializers


class PODateRangeSerializer(serializers.Serializer):
    from_date = serializers.DateField()
    to_date = serializers.DateField()

    def validate(self, attrs):
        if attrs["from_date"] > attrs["to_date"]:
            raise serializers.ValidationError("From Date cannot exceed To Date.")
        return attrs


class PurchaseOrderAnalysisFilterSerializer(serializers.Serializer):
    location_codes = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        default=list,
    )
    date_ranges = serializers.ListField(
        child=PODateRangeSerializer(),
        required=False,
        default=list,
    )
    percentage_on = serializers.ChoiceField(
        choices=["Qty", "Amount", "Both"],
        default="Qty",
    )
