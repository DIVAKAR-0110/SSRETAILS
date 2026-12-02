from rest_framework import serializers


# 1. Daywise Analysis Serializers
class DaywiseAnalysisFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    transaction_head_code = serializers.IntegerField(required=False, allow_null=True)
    transaction_head_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")


# 2. Monthwise Analysis Serializers
class MonthwiseAnalysisFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    transaction_head_code = serializers.IntegerField(required=False, allow_null=True)
    transaction_head_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")


# 3. Yearwise Analysis Serializers
class YearwiseAnalysisFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    transaction_head_code = serializers.IntegerField(required=False, allow_null=True)
    transaction_head_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")


# 4. Custom Head Analysis Serializers
class CustomHeadAnalysisFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    group_head_code = serializers.IntegerField(required=False, allow_null=True)
    transaction_head_code = serializers.IntegerField(required=False, allow_null=True)
    transaction_head_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
