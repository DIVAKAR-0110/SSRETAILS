from rest_framework import serializers


class ColumnPriorityItemSerializer(serializers.Serializer):
    category_code = serializers.IntegerField()
    name = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    ratio = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class RowPriorityItemSerializer(serializers.Serializer):
    key = serializers.CharField(max_length=120)
    label = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")
    range = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")
    priority = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    current_qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class PurchaseAnalysisFilterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    location_code = serializers.IntegerField(required=False, default=4)
    item_code = serializers.IntegerField(required=False, allow_null=True)
    ignore_company = serializers.BooleanField(default=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    ignore_supplier = serializers.BooleanField(default=True)
    supplier_code = serializers.IntegerField(required=False, allow_null=True)

    ignore_cat1 = serializers.BooleanField(default=False)
    cat1 = serializers.IntegerField(required=False, allow_null=True)
    ignore_cat2 = serializers.BooleanField(default=False)
    cat2 = serializers.IntegerField(required=False, allow_null=True)
    ignore_cat3 = serializers.BooleanField(default=False)
    cat3 = serializers.IntegerField(required=False, allow_null=True)
    ignore_cat4 = serializers.BooleanField(default=False)
    cat4 = serializers.IntegerField(required=False, allow_null=True)
    ignore_cat5 = serializers.BooleanField(default=False)
    cat5 = serializers.IntegerField(required=False, allow_null=True)
    ignore_cat6 = serializers.BooleanField(default=False)
    cat6 = serializers.IntegerField(required=False, allow_null=True)
    ignore_cat7 = serializers.BooleanField(default=False)
    cat7 = serializers.IntegerField(required=False, allow_null=True)
    ignore_cat8 = serializers.BooleanField(default=False)
    cat8 = serializers.IntegerField(required=False, allow_null=True)
    ignore_cat9 = serializers.BooleanField(default=False)
    cat9 = serializers.IntegerField(required=False, allow_null=True)
    ignore_cat10 = serializers.BooleanField(default=False)
    cat10 = serializers.IntegerField(required=False, allow_null=True)

    sales_from = serializers.DateField(required=False, allow_null=True)
    sales_to = serializers.DateField(required=False, allow_null=True)
    base_stock = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    incr_percent = serializers.DecimalField(max_digits=10, decimal_places=5, default=0)
    range_selection = serializers.BooleanField(default=False)
    display_negative = serializers.BooleanField(default=False)
    range_from = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    range_to = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    multiples_of = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)

    column_selected = serializers.CharField(max_length=50, required=False, allow_blank=True, default="Section")
    consider_assigned_ratio = serializers.BooleanField(default=False)
    consider_assigned_priority = serializers.BooleanField(default=False)
    col_priorities = serializers.ListField(child=ColumnPriorityItemSerializer(), required=False, default=list)
    row_priorities = serializers.ListField(child=RowPriorityItemSerializer(), required=False, default=list)
    remarks = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    user_code = serializers.IntegerField(required=False, default=1)
