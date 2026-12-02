# backend/ssretails/textile/serializers/transaction/sales_invoice.py
"""
Serializers Layer: Sales Invoice Suite
Covers:
1. Sales Invoice Entry
2. Sales Invoice Edit & Manual Edit
3. Sales Invoice Return
4. Sales Invoice Cancel
5. Sales Invoice Return Cancel
"""
from rest_framework import serializers


class SalesInvoiceLineSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50)
    description = serializers.CharField(max_length=100, default="", allow_blank=True)
    salesman1_code = serializers.IntegerField(default=0)
    salesman2_code = serializers.IntegerField(default=0)
    mcm = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    qty = serializers.IntegerField(default=1)
    rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    last_bit = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    sale_disc_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    sale_disc_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    barcode_type = serializers.CharField(max_length=25, default="BATCH")
    auto_or_manual = serializers.BooleanField(default=False)
    description_edit = serializers.BooleanField(default=False)


class SalesInvoiceTaxLineSerializer(serializers.Serializer):
    tax_type_code = serializers.IntegerField(default=0)
    particulars = serializers.CharField(max_length=100, default="", allow_blank=True)
    add_or_less_type = serializers.BooleanField(default=False)  # 0 = Less, 1 = Add
    tax_on_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    tax_percent = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    round_off = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    net_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    include = serializers.BooleanField(default=True)


class SalesInvoiceAdvanceLineSerializer(serializers.Serializer):
    pay_type = serializers.CharField(max_length=20, default="CASH")
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    reference_no = serializers.CharField(max_length=50, default="", allow_blank=True)
    date = serializers.CharField(max_length=30, default="", allow_blank=True)
    bank = serializers.CharField(max_length=50, default="", allow_blank=True)


class SalesInvoiceSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    company_code = serializers.IntegerField(default=1)
    counter_code = serializers.IntegerField(default=1)
    customer_code = serializers.IntegerField(default=1)
    customer_print_name = serializers.CharField(max_length=50, default="", allow_blank=True)
    rate_mode = serializers.IntegerField(default=0)
    tax_sales_type = serializers.BooleanField(default=False)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    remarks = serializers.CharField(max_length=500, default="", allow_blank=True)
    user_id = serializers.CharField(max_length=50, default="SUPERUSER")
    items = SalesInvoiceLineSerializer(many=True)
    taxes = SalesInvoiceTaxLineSerializer(many=True, required=False)
    advances = SalesInvoiceAdvanceLineSerializer(many=True, required=False)


class SalesInvoiceEditSerializer(serializers.Serializer):
    entry_no = serializers.CharField(max_length=20)
    location_code = serializers.IntegerField(default=1)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    remarks = serializers.CharField(max_length=500, default="", allow_blank=True)
    user_id = serializers.CharField(max_length=50, default="SUPERUSER")
    is_manual = serializers.BooleanField(default=False)
    items = SalesInvoiceLineSerializer(many=True)
    taxes = SalesInvoiceTaxLineSerializer(many=True, required=False)
    advances = SalesInvoiceAdvanceLineSerializer(many=True, required=False)


class SalesInvoiceReturnLineSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50)
    description = serializers.CharField(max_length=100, default="", allow_blank=True)
    salesman1_code = serializers.IntegerField(default=0)
    mcm = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    qty = serializers.IntegerField(default=1)
    rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    last_bit = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    sale_disc_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    sales_invoice_no = serializers.CharField(max_length=30, default="", allow_blank=True)


class SalesInvoiceReturnSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    company_code = serializers.IntegerField(default=1)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    remarks = serializers.CharField(max_length=500, default="", allow_blank=True)
    user_id = serializers.CharField(max_length=50, default="SUPERUSER")
    items = SalesInvoiceReturnLineSerializer(many=True)


class SalesInvoiceCancelItemSerializer(serializers.Serializer):
    prefix = serializers.CharField(max_length=20, default="", allow_blank=True)
    bill_no = serializers.CharField(max_length=20)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class SalesInvoiceCancelActionSerializer(serializers.Serializer):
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
    bills = SalesInvoiceCancelItemSerializer(many=True, required=False)


class SalesInvoiceReturnCancelActionSerializer(serializers.Serializer):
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
    bills = SalesInvoiceCancelItemSerializer(many=True, required=False)
