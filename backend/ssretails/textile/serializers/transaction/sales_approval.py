# backend/ssretails/textile/serializers/transaction/sales_approval.py
"""
Serializers Layer: Sales Approval Suite
Validates inputs and payloads across:
1. Sales Approval Cancel
2. Sales Approval Return Cancel
"""
from rest_framework import serializers


class SalesApprovalCancelItemSerializer(serializers.Serializer):
    prefix = serializers.CharField(max_length=20, default="", allow_blank=True)
    bill_no = serializers.CharField(max_length=20)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    company = serializers.CharField(max_length=100, default="SRI GANESHAA SILKS", allow_blank=True)


class SalesApprovalCancelActionSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    company_code = serializers.IntegerField(default=1)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    group_bill = serializers.BooleanField(default=False)
    prefix = serializers.CharField(max_length=20, default="", allow_blank=True)
    group_bill_no = serializers.CharField(max_length=30, default="", allow_blank=True)
    reason = serializers.CharField(max_length=500, required=False, allow_blank=True)
    user_id = serializers.CharField(max_length=50, default="SUPERUSER")
    bill_no = serializers.CharField(max_length=20, required=False, allow_blank=True)
    bill_prefix = serializers.CharField(max_length=20, required=False, allow_blank=True)
    bills = SalesApprovalCancelItemSerializer(many=True, required=False)


class SalesApprovalReturnCancelItemSerializer(serializers.Serializer):
    prefix = serializers.CharField(max_length=20, default="", allow_blank=True)
    bill_no = serializers.CharField(max_length=20)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class SalesApprovalReturnCancelActionSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    company_code = serializers.IntegerField(default=1)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    group_bill = serializers.BooleanField(default=False)
    prefix = serializers.CharField(max_length=20, default="", allow_blank=True)
    group_bill_no = serializers.CharField(max_length=30, default="", allow_blank=True)
    reason = serializers.CharField(max_length=500, required=False, allow_blank=True)
    user_id = serializers.CharField(max_length=50, default="SUPERUSER")
    bill_no = serializers.CharField(max_length=20, required=False, allow_blank=True)
    bill_prefix = serializers.CharField(max_length=20, required=False, allow_blank=True)
    bills = SalesApprovalReturnCancelItemSerializer(many=True, required=False)
