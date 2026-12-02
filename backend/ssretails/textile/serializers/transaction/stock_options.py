# backend/ssretails/textile/serializers/transaction/stock_options.py
"""
Serializers Layer: Stock Options Suite
Validates inputs and payloads across:
1. Stock Check Clear & Stock Check
2. Year Stock Check
3. Stock Item Change
4. Stock Merge
5. Apply Discount
"""
from rest_framework import serializers


class StockCheckClearSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    action = serializers.CharField(default="CLEAR")


class StockCheckItemSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50)
    stock_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    add_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class StockCheckSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    company_code = serializers.IntegerField(default=1)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    reason = serializers.CharField(max_length=500, required=False, allow_blank=True)
    is_update = serializers.BooleanField(default=False)
    items = StockCheckItemSerializer(many=True)


class YearStockCheckItemSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50)
    stock_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    add_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    less_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class YearStockCheckSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    company_code = serializers.IntegerField(default=1)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    reason = serializers.CharField(max_length=500, required=False, allow_blank=True)
    items = YearStockCheckItemSerializer(many=True)


class StockItemChangeItemSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50)
    product_code = serializers.IntegerField(default=1)
    item_code = serializers.IntegerField(default=1)
    brand_code = serializers.IntegerField(default=0)
    type_code = serializers.IntegerField(default=0)
    style_code = serializers.IntegerField(default=0)
    pattern_code = serializers.IntegerField(default=0)
    color_code = serializers.IntegerField(default=0)
    hsn_code = serializers.IntegerField(default=0)
    floor_code = serializers.IntegerField(default=0)
    section_code = serializers.IntegerField(default=0)


class StockItemChangeSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    company_code = serializers.IntegerField(default=1)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    items = StockItemChangeItemSerializer(many=True)


class StockMergeActionSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    source_filters = serializers.DictField(required=False)
    target_filters = serializers.DictField(required=False)
    update_active = serializers.BooleanField(default=True)
    fabric = serializers.BooleanField(default=False)


class ApplyDiscountItemSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50)
    stock_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    cost = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    sale_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    disc_perc = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    disc_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    fixed_disc_perc = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    fixed_disc_rate = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class ApplyDiscountActionSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=1)
    company_code = serializers.IntegerField(default=1)
    supplier_code = serializers.IntegerField(default=1)
    apply_option = serializers.BooleanField(default=False) # 0=Discount, 1=Star Item
    apply_type = serializers.BooleanField(default=False)   # 0=Item Code, 1=Others
    item_code = serializers.CharField(max_length=50, default="", allow_blank=True)
    entry_date = serializers.DateTimeField(required=False, allow_null=True)
    disc_perc = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    disc_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    fixed_disc_perc = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    fixed_disc_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    items = ApplyDiscountItemSerializer(many=True)
