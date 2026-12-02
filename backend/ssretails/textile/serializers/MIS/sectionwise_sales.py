from rest_framework import serializers


class SectionwiseSalesFilterSerializer(serializers.Serializer):
    location_codes = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False,
        default=list,
    )
    from_date = serializers.DateField(required=True)
    to_date = serializers.DateField(required=True)
    section_code = serializers.IntegerField(required=False, allow_null=True)
    cp_range = serializers.BooleanField(default=False)
    sp_range = serializers.BooleanField(default=False)

    def validate(self, attrs):
        if attrs["from_date"] > attrs["to_date"]:
            raise serializers.ValidationError("From Date cannot be greater than To Date.")
        return attrs
