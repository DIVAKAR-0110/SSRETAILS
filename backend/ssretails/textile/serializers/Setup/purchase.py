from rest_framework import serializers

from textile.models.Setup.purchase import MarginMas, PurchaseSetupMas


class PurchaseSetupMasSerializer(serializers.ModelSerializer):
    """Serializer for PurchaseSetupMas enforcing SQL varchar/tinyint/bit constraints."""

    size_method = serializers.CharField(max_length=2, default="CL")
    duedate_option = serializers.CharField(max_length=50, default="InvoiceDate")
    inv_no_prefix = serializers.CharField(max_length=10, required=False, allow_blank=True, allow_null=True, default="")
    generation_type = serializers.CharField(max_length=15, required=False, allow_blank=True, allow_null=True, default="")
    cost_line_prefix = serializers.CharField(max_length=10, required=False, allow_blank=True, allow_null=True, default="")
    roundoff_option = serializers.IntegerField(min_value=0, max_value=255, default=1)

    class Meta:
        model = PurchaseSetupMas
        fields = "__all__"


class ColumnOrderRowSerializer(serializers.Serializer):
    column_name = serializers.CharField(max_length=50)
    visible = serializers.BooleanField(default=True)
    column_order = serializers.IntegerField(default=-1)
    focus_column = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True, default="")


class PurchaseColorRowSerializer(serializers.Serializer):
    value1 = serializers.IntegerField(default=0)
    value2 = serializers.IntegerField(default=0)
    condition = serializers.CharField(max_length=10, required=False, allow_blank=True, default="")
    color = serializers.IntegerField(default=0)


class PurchaseSetupBundleSerializer(serializers.Serializer):
    setup = PurchaseSetupMasSerializer()
    item_columns = serializers.ListField(child=ColumnOrderRowSerializer(), required=False, default=list)
    size_columns = serializers.ListField(child=ColumnOrderRowSerializer(), required=False, default=list)
    color_rows = serializers.ListField(child=PurchaseColorRowSerializer(), required=False, default=list)


class PurchaseTypeDocumentRowSerializer(serializers.Serializer):
    entry_order_id = serializers.IntegerField(required=False, default=0)
    location_code = serializers.IntegerField(default=4)
    company_code = serializers.IntegerField(default=1)
    purchase_type_code = serializers.IntegerField(default=1)
    document_type = serializers.CharField(max_length=50, default="Purchase EntryNo")
    prefix = serializers.CharField(max_length=15, required=False, allow_blank=True, allow_null=True, default="")
    no_length = serializers.IntegerField(min_value=1, max_value=20, required=False, default=6)
    seperator = serializers.CharField(max_length=10, required=False, allow_blank=True, default="/")
    no_generation_type = serializers.CharField(max_length=15, required=False, allow_blank=True, allow_null=True, default="YEAR")
    active = serializers.BooleanField(default=False)


class PurchaseTypeDocumentBatchSerializer(serializers.Serializer):
    rows = serializers.ListField(child=PurchaseTypeDocumentRowSerializer(), required=True)


class NumberEncryptRowSerializer(serializers.Serializer):
    number = serializers.CharField(max_length=1)
    string = serializers.CharField(max_length=1, required=False, allow_blank=True, default="")


class CostEncryptionBatchSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=True)
    display_char = serializers.CharField(max_length=1, required=False, allow_blank=True, default="")
    rows = serializers.ListField(child=NumberEncryptRowSerializer(), required=True)


class BarCodeSetupDetRowSerializer(serializers.Serializer):
    particulars = serializers.CharField(max_length=35)
    char_length = serializers.IntegerField(min_value=0, max_value=255, default=0)
    char_type = serializers.CharField(max_length=20, required=False, allow_blank=True, default="0")
    prefix = serializers.CharField(max_length=25, required=False, allow_blank=True, allow_null=True, default="")


class BarCodeDatePartRowSerializer(serializers.Serializer):
    prefix = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")
    date_part_type = serializers.CharField(max_length=15)
    date_part = serializers.IntegerField()


class BarCodeSetupSaveSerializer(serializers.Serializer):
    code = serializers.IntegerField(required=False, default=0)
    company_code = serializers.IntegerField(required=True)
    location_code = serializers.IntegerField(required=True)
    valid_from = serializers.DateField()
    valid_to = serializers.DateField()
    is_date_wise = serializers.BooleanField(default=False)
    is_month_wise = serializers.BooleanField(default=False)
    increment_type = serializers.BooleanField(default=False)
    fixed_length = serializers.IntegerField(min_value=1, max_value=255, default=9)
    user_id = serializers.IntegerField(required=False, default=1)
    details = serializers.ListField(child=BarCodeSetupDetRowSerializer(), required=False, default=list)
    date_parts = serializers.ListField(child=BarCodeDatePartRowSerializer(), required=False, default=list)


class BarcodePrintDetRowSerializer(serializers.Serializer):
    across_code = serializers.IntegerField(min_value=0, max_value=255, default=1)
    prefix_content = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    particulars = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    suffix_content = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    encrypt = serializers.BooleanField(default=False)
    decimal_place = serializers.BooleanField(default=True)
    max_length = serializers.IntegerField(min_value=0, max_value=255, default=20)
    round_off = serializers.CharField(max_length=1, required=False, allow_blank=True, default="")


class BarcodePrintAppendRowSerializer(serializers.Serializer):
    setup_det_id = serializers.IntegerField(required=False, default=0)
    particulars = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    content_length = serializers.IntegerField(min_value=0, default=10)
    alignment = serializers.CharField(max_length=20, required=False, allow_blank=True, default="LEFT")
    encrypt = serializers.BooleanField(default=False)
    decimal_place = serializers.BooleanField(default=True)
    round_off = serializers.CharField(max_length=1, required=False, allow_blank=True, default="")
    suffix = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")


class BarcodePrintSaveSerializer(serializers.Serializer):
    code = serializers.IntegerField(required=False, default=0)
    name = serializers.CharField(max_length=50)
    print_type = serializers.BooleanField(default=False)
    no_of_copies = serializers.IntegerField(min_value=1, max_value=255, default=1)
    across = serializers.IntegerField(min_value=1, max_value=255, default=2)
    seperator = serializers.CharField(max_length=5, required=False, allow_blank=True, default="")
    header_content = serializers.CharField(max_length=1500, required=False, allow_blank=True, default="")
    footer_content = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    header_content1 = serializers.CharField(max_length=1500, required=False, allow_blank=True, default="")
    footer_content1 = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    qty_prefix = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    qty_suffix = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    qty_length = serializers.IntegerField(min_value=0, default=0)
    active = serializers.BooleanField(default=True)
    user_id = serializers.IntegerField(required=False, default=1)
    details = serializers.ListField(child=BarcodePrintDetRowSerializer(), required=False, default=list)
    append_details = serializers.ListField(child=BarcodePrintAppendRowSerializer(), required=False, default=list)


class MarginMasSerializer(serializers.ModelSerializer):
    """Serializer for MarginMas via SPMARGINMAS, aliasing PK 'code' to 'id' for Tools.jsx."""

    id = serializers.IntegerField(source="code", required=False)
    name = serializers.CharField(max_length=50, required=True)
    short_name = serializers.CharField(max_length=25, required=True)
    profit_percent = serializers.DecimalField(max_digits=10, decimal_places=5, required=False, default=0)
    sales_discount_percent = serializers.DecimalField(max_digits=10, decimal_places=5, required=False, default=0)
    fixed_discount_percent = serializers.DecimalField(max_digits=10, decimal_places=5, required=False, default=0)
    whole_sale_percent = serializers.DecimalField(max_digits=10, decimal_places=5, required=False, default=0)
    mrp_percent = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, default=0)
    allow_sale_disc_per = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, default=0)
    admin_id = serializers.IntegerField(source="user_id", required=False, default=1)

    class Meta:
        model = MarginMas
        fields = [
            "id",
            "name",
            "short_name",
            "profit_percent",
            "sales_discount_percent",
            "fixed_discount_percent",
            "sales_discount_include",
            "whole_sale_percent",
            "mrp_percent",
            "allow_sale_disc_per",
            "active",
            "admin_id",
        ]
