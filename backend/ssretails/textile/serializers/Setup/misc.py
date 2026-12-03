from rest_framework import serializers

from textile.models.master.accounts import CFormSetup


class ProductIncentiveRowSerializer(serializers.Serializer):
    product_code = serializers.IntegerField(required=True)
    old_from_date = serializers.DateField(required=False, allow_null=True)
    old_to_date = serializers.DateField(required=False, allow_null=True)
    new_from_date = serializers.DateField(required=False, allow_null=True)
    new_to_date = serializers.DateField(required=False, allow_null=True)
    old_com_per = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    old_com_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    new_com_per = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    new_com_amt = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)


class ProductIncentiveBatchSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=True)
    rows = serializers.ListField(child=ProductIncentiveRowSerializer(), required=True)


class EmployeeMappingRowSerializer(serializers.Serializer):
    employee_code = serializers.IntegerField(required=True)
    employee_code1 = serializers.IntegerField(default=0)
    commission_amount = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)


class EmployeeMappingBatchSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=True)
    rows = serializers.ListField(child=EmployeeMappingRowSerializer(), required=True)


class BulkSalesProcessSerializer(serializers.Serializer):
    sales_date = serializers.DateField(required=True)
    entry_date = serializers.DateField(required=True)
    location_code = serializers.IntegerField(default=4)
    company_code = serializers.IntegerField(default=1)
    counter_code = serializers.IntegerField(required=False, default=0)
    tax_type_code = serializers.IntegerField(required=False, default=0)
    required_amount = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)


class ColumnOrderItemSerializer(serializers.Serializer):
    column_name = serializers.CharField(max_length=50)
    visible = serializers.BooleanField(default=True)
    column_order = serializers.IntegerField(default=-1)
    focus_column = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")


class LRSetupSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=4)
    columns = serializers.ListField(child=ColumnOrderItemSerializer(), required=True)


class PaymentSetupBundleSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=4)
    allow_supplier_advance = serializers.BooleanField(default=False)
    user_id = serializers.IntegerField(required=False, default=1)
    columns = serializers.ListField(child=ColumnOrderItemSerializer(), required=False, default=list)


class StockTakingRowSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50)
    qty = serializers.DecimalField(max_digits=18, decimal_places=5, default=1)


class StockTakingSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=4)
    company_code = serializers.IntegerField(default=1)
    user_id = serializers.IntegerField(required=False, default=1)
    rows = serializers.ListField(child=StockTakingRowSerializer(), required=True)


class ExportAccountsFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=True)
    to_date = serializers.DateField(required=True)
    location_code = serializers.IntegerField(default=4)
    company_code = serializers.IntegerField(required=False, default=0)
    purchase = serializers.BooleanField(default=False)
    purchase_return = serializers.BooleanField(default=False)
    cr_dr_purchase = serializers.BooleanField(default=False)
    cr_dr_sales = serializers.BooleanField(default=False)
    sales = serializers.BooleanField(default=False)
    sales_invoice = serializers.BooleanField(default=False)
    sales_invoice_return = serializers.BooleanField(default=False)
    payment = serializers.BooleanField(default=False)
    export_to = serializers.CharField(max_length=15, default="accounts")


class CFormSetupSerializer(serializers.ModelSerializer):
    authority = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    place = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    book_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    book_s_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")

    class Meta:
        model = CFormSetup
        fields = ["authority", "place", "book_no", "book_s_no"]


class AccountsImportSerializer(serializers.Serializer):
    database_name = serializers.CharField(max_length=100)
    from_date = serializers.DateField(required=True)
    to_date = serializers.DateField(required=True)
    entry_type = serializers.CharField(max_length=50, required=False, allow_blank=True, default="Sales")
    with_add_or_less = serializers.BooleanField(default=True)
