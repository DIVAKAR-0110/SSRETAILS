# backend/ssretails/textile/serializers/transaction/sales.py
"""
Serializers Layer: Sales Suite
Validates inputs and payloads across:
1. Sales Cancel
2. Sales Return Cancel
3. Sales Discount Less
4. Sales Check / Sales Entry (Billing)
"""
from rest_framework import serializers


class SalesCancelBillItemSerializer(serializers.Serializer):
    prefix = serializers.CharField(max_length=20, default="", allow_blank=True)
    bill_no = serializers.CharField(max_length=20)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    company = serializers.CharField(max_length=100, default="SRI GANESHAA SILKS", allow_blank=True)


class SalesCancelActionSerializer(serializers.Serializer):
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
    bills = SalesCancelBillItemSerializer(many=True, required=False)


class SalesReturnCancelActionSerializer(serializers.Serializer):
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
    bills = SalesCancelBillItemSerializer(many=True, required=False)


class SalesDiscountLessItemSerializer(serializers.Serializer):
    prefix = serializers.CharField(max_length=20, default="", allow_blank=True)
    bill_no = serializers.CharField(max_length=20)
    before_disc_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    cur_disc_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    cur_disc_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    bill_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    new_disc_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    new_disc_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    new_bill_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class SalesDiscountLessActionSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    bill_no = serializers.CharField(max_length=20, required=False, allow_blank=True)
    bill_prefix = serializers.CharField(max_length=20, default="", allow_blank=True)
    new_disc_per = serializers.DecimalField(max_digits=10, decimal_places=5, required=False, default=0)
    new_disc_amt = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, default=0)
    new_net_amount = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, default=0)
    bills = SalesDiscountLessItemSerializer(many=True, required=False)


class SalesCheckBillingLineSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50)
    description = serializers.CharField(max_length=100, default="", allow_blank=True)
    salesman1_code = serializers.IntegerField(default=0)
    salesman2_code = serializers.IntegerField(default=0)
    sale_disc_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    sale_disc_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    fixed_disc_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    fixed_disc_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    mcm = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    qty = serializers.IntegerField(default=1)
    rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    secondary_tax_on = serializers.IntegerField(default=0)
    sales_tax2_code = serializers.IntegerField(default=0)
    sales_tax2_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    sales_tax2_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    third_tax_on = serializers.IntegerField(default=0)
    sales_tax3_code = serializers.IntegerField(default=0)
    sales_tax3_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    sales_tax3_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class SalesCheckSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    company_code = serializers.IntegerField(default=1)
    counter_code = serializers.IntegerField(default=1)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    scheme = serializers.BooleanField(default=False)
    sms = serializers.BooleanField(default=False)
    customer_code = serializers.IntegerField(default=1)
    remarks = serializers.CharField(max_length=500, required=False, allow_blank=True)
    items = SalesCheckBillingLineSerializer(many=True)
