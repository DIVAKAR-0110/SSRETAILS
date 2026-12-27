# backend/ssretails/textile/serializers/transaction/purchase.py
"""
Serializers Layer: Purchase Suite
Provides data validation and serialization for Purchase Entry, Purchase Return,
Credit/Debit/Rate Difference, and Festival Offer/Bit Conversion.
"""
from rest_framework import serializers


# ==============================================================================
# 1. Purchase Entry Serializers
# ==============================================================================
class PurchaseSizeDetItemSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50, required=False, allow_blank=True, default='')
    size = serializers.CharField(max_length=50, required=False, allow_blank=True, default='')
    size_code = serializers.IntegerField(default=1)
    qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    mtrs = serializers.DecimalField(max_digits=18, decimal_places=5, default=1)
    net_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    profit_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    mrp = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    sales_price = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    accepted_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    actual_received_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    actual_received_mtrs = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    star_item = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
    discount_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    discount_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class PurchaseDetItemSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50, required=False, allow_blank=True, default='')
    product_code = serializers.IntegerField(default=1)
    item_code = serializers.IntegerField(default=1)
    particulars = serializers.CharField(max_length=250, required=False, allow_blank=True, default='')
    design_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default='')
    qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=1)
    mtrs = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    discount_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    discount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    landed_cost = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    sales_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    mrp = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    size_type = serializers.CharField(max_length=10, required=False, allow_blank=True, default='CL')
    from_size_code = serializers.IntegerField(default=1)
    to_size_code = serializers.IntegerField(default=1)
    jump_ratio = serializers.IntegerField(default=1)
    matrix_cols = serializers.IntegerField(default=0)
    guarantee = serializers.BooleanField(default=False)
    dry_wash = serializers.BooleanField(default=False)
    image_name = serializers.CharField(max_length=250, required=False, allow_blank=True, default='')
    category_codes = serializers.DictField(required=False, default=dict)
    purchase_tax1_code = serializers.IntegerField(default=0)
    purchase_tax1_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    sales_tax1_code = serializers.IntegerField(default=0)
    sales_tax1_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    profit_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    row_discount_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    include_discount = serializers.BooleanField(default=True)
    include_fixed_discount = serializers.BooleanField(default=True)
    accepted_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    actual_received_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    actual_received_mtrs = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    barcode_type = serializers.CharField(max_length=15, required=False, allow_blank=True, default='Batch')
    size_rows = PurchaseSizeDetItemSerializer(many=True, required=False, default=[])


class PurchaseLRItemSerializer(serializers.Serializer):
    lr_entry_id = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')
    transport_code = serializers.IntegerField(default=0)
    lr_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default='')
    lr_date = serializers.DateTimeField(required=False, allow_null=True)
    no_of_bundles = serializers.IntegerField(default=0)
    opened = serializers.BooleanField(default=False)


class PurchaseMarginItemSerializer(serializers.Serializer):
    tax_code = serializers.IntegerField(default=0)
    particulars = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
    type = serializers.CharField(max_length=50, required=False, allow_blank=True, default='+')
    percent = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    amount_on = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    round_off = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    net_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    include = serializers.BooleanField(default=False)
    inv = serializers.BooleanField(default=True)


class PurchaseDiscountItemSerializer(serializers.Serializer):
    days = serializers.IntegerField(default=0)
    percent = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    include = serializers.BooleanField(default=False)


class PurchaseEntrySaveSerializer(serializers.Serializer):
    mode = serializers.IntegerField(default=0)  # 0 = Insert (Add), 1 = Update (Edit)
    entry_id = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')
    entry_no = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')
    location_code = serializers.IntegerField(required=True)
    company_code = serializers.IntegerField(default=1)
    purchase_type = serializers.IntegerField(default=1)
    entry_type = serializers.CharField(max_length=35, required=False, allow_blank=True, default='DIRECT')
    supplier_code = serializers.IntegerField(required=True)
    sub_supplier_code = serializers.IntegerField(default=0)
    entry_date = serializers.DateTimeField(required=False)
    inv_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default='')
    inv_date = serializers.DateTimeField(required=False, allow_null=True)
    due_date = serializers.DateTimeField(required=False, allow_null=True)
    dc_exists = serializers.BooleanField(default=False)
    dc_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default='')
    dc_date = serializers.DateTimeField(required=False, allow_null=True)
    agent_code = serializers.IntegerField(default=0)
    agent_comm_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    allow_row_discount = serializers.BooleanField(default=False)
    group_bill_exists = serializers.BooleanField(default=False)
    allow_partial = serializers.BooleanField(default=False)
    margin_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    additional_per = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    item_value = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    invoice_value = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    cash_inv_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    cash_bill_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    posted_by = serializers.IntegerField(default=1)
    acc_location_code = serializers.IntegerField(default=0)
    acc_company_code = serializers.IntegerField(default=0)
    user_id = serializers.IntegerField(default=1)
    remarks = serializers.CharField(max_length=500, required=False, allow_blank=True, default='')
    items = PurchaseDetItemSerializer(many=True, required=False, default=[])
    lr_details = PurchaseLRItemSerializer(many=True, required=False, default=[])
    margin_details = PurchaseMarginItemSerializer(many=True, required=False, default=[])
    discount_details = PurchaseDiscountItemSerializer(many=True, required=False, default=[])


class PurchaseEntryCancelSerializer(serializers.Serializer):
    entry_id = serializers.CharField(max_length=30, required=True)
    entry_no = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')
    location_code = serializers.IntegerField(default=4)
    user_id = serializers.IntegerField(default=1)


# ==============================================================================
# 2. Purchase Return Serializers
# ==============================================================================
class PurchaseReturnDetItemSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50, required=False, allow_blank=True, default='')
    particulars = serializers.CharField(max_length=250, required=False, allow_blank=True, default='')
    product_code = serializers.IntegerField(default=1)
    qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=1)
    meters = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    discount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    stock_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    reason_code = serializers.IntegerField(default=0)


class PurchaseReturnSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=True)
    company_code = serializers.IntegerField(default=1)
    supplier_code = serializers.IntegerField(required=True)
    purchase_no = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')
    dc_entry_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default='')
    entry_date = serializers.DateTimeField(required=False)
    remarks = serializers.CharField(max_length=500, required=False, allow_blank=True, default='')
    items = PurchaseReturnDetItemSerializer(many=True, required=True)


# ==============================================================================
# 3. Credit/Debit/Rate Difference Serializers
# ==============================================================================
class CreditDebitDetItemSerializer(serializers.Serializer):
    particulars = serializers.CharField(max_length=250, required=True)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class CreditDebitAddLessItemSerializer(serializers.Serializer):
    tax_type_code = serializers.IntegerField(default=0)
    add_or_less_type = serializers.BooleanField(default=True)
    tax_percent = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    tax_on_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    round_off = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    net_amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class CreditDebitNoteSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=True)
    company_code = serializers.IntegerField(default=1)
    supplier_code = serializers.IntegerField(required=True)
    note_type = serializers.ChoiceField(choices=['Debit', 'Credit', 'Rate Diff'], default='Debit')
    account_head_code = serializers.IntegerField(default=0)
    entry_date = serializers.DateTimeField(required=False)
    remarks = serializers.CharField(max_length=500, required=False, allow_blank=True, default='')
    items = CreditDebitDetItemSerializer(many=True, required=True)
    tax_add_less = CreditDebitAddLessItemSerializer(many=True, required=False, default=[])


# ==============================================================================
# 4. Festival Offer & Bit Conversion Serializers
# ==============================================================================
class FestivalOfferItemSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50, required=True)
    qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=1)
    mtrs = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    cost = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    new_profit_per = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    new_sales_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    star_item = serializers.CharField(max_length=25, default='NO')
    supplier = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
    stock_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    sales_discount_per = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    sales_discount_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class FestivalOfferSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=True)
    company_code = serializers.IntegerField(default=1)
    season_from_date = serializers.DateTimeField(required=False, allow_null=True)
    season_to_date = serializers.DateTimeField(required=False, allow_null=True)
    remarks = serializers.CharField(max_length=200, required=False, allow_blank=True, default='')
    items = FestivalOfferItemSerializer(many=True, required=True)
