from rest_framework import serializers


class ProductChangeSaveSerializer(serializers.Serializer):
    sales_date = serializers.DateField(required=True)
    product_code = serializers.IntegerField(required=True)
    new_product_code = serializers.IntegerField(required=True)
    bill_entry_ids = serializers.ListField(child=serializers.CharField(max_length=30), required=True)


class CityMergeSaveSerializer(serializers.Serializer):
    target_city_code = serializers.IntegerField(required=True)
    source_city_codes = serializers.ListField(child=serializers.IntegerField(), required=True)


class PortMappingSaveSerializer(serializers.Serializer):
    system_code = serializers.IntegerField(default=0)
    printer_name = serializers.CharField(max_length=50, required=True)
    printer_port = serializers.CharField(max_length=10, required=True)
    entry_type = serializers.CharField(max_length=10, required=False, allow_blank=True, default="0")


class SMSSendSerializer(serializers.Serializer):
    recipient_type = serializers.ChoiceField(choices=["supplier", "customer", "employee"], default="supplier")
    sender_id = serializers.CharField(max_length=20, required=False, default="ATIKLM")
    message = serializers.CharField(max_length=300, required=True)
    recipients = serializers.ListField(child=serializers.DictField(), required=True)


class PasswordChangeSerializer(serializers.Serializer):
    user_id = serializers.IntegerField(required=False, default=1)
    old_password = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    new_password = serializers.CharField(max_length=50, required=True)
    retype_password = serializers.CharField(max_length=50, required=True)

    def validate(self, attrs):
        if attrs["new_password"] != attrs["retype_password"]:
            raise serializers.ValidationError({"retype_password": ["New Password and Retype Password must match."]})
        return attrs


class ExceptionsUpdateSerializer(serializers.Serializer):
    option = serializers.CharField(max_length=25, required=True)
    barcodes = serializers.ListField(child=serializers.CharField(max_length=50), required=True)
    target_value = serializers.IntegerField(required=True)


class PayModeChangeRowSerializer(serializers.Serializer):
    bill_entry_id = serializers.CharField(max_length=30)
    bill_entry_no = serializers.CharField(max_length=15)
    bill_entry_date = serializers.DateField()
    from_mode = serializers.CharField(max_length=15)


class PayModeChangeSaveSerializer(serializers.Serializer):
    entry_date = serializers.DateField(required=True)
    location_code = serializers.IntegerField(default=4)
    to_mode = serializers.ChoiceField(choices=["CASH", "CARD"])
    user_id = serializers.IntegerField(required=False, default=1)
    rows = serializers.ListField(child=PayModeChangeRowSerializer(), required=True)


class DenominationCounterRowSerializer(serializers.Serializer):
    particulars = serializers.CharField(max_length=50)
    amount = serializers.DecimalField(max_digits=18, decimal_places=5, default=0)
    counter_code = serializers.IntegerField(default=0)
    amt_count = serializers.IntegerField(default=0)
    entry_type = serializers.CharField(max_length=15, required=False, allow_blank=True, default="Counter")


class DenominationSaveSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(default=4)
    entry_date = serializers.DateField(required=True)
    user_id = serializers.IntegerField(default=1)
    confirmed = serializers.BooleanField(default=False)
    based_on = serializers.ChoiceField(choices=["System", "Counter"], default="Counter")
    rows = serializers.ListField(child=DenominationCounterRowSerializer(), required=True)


class HoleCodeRowSerializer(serializers.Serializer):
    barcode = serializers.CharField(max_length=50)
    barcode_type = serializers.CharField(max_length=25, required=False, default="Manual")
    company_code = serializers.IntegerField(required=False, default=1)
    supplier_code = serializers.IntegerField(required=False, default=0)
    product_code = serializers.IntegerField(required=True)
    item_code = serializers.IntegerField(required=False, default=0)
    design_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    particulars = serializers.CharField(max_length=250, required=False, allow_blank=True, default="")
    location_code = serializers.IntegerField(required=False, default=4)
    item_category_code1 = serializers.IntegerField(required=False, default=0)
    item_category_code2 = serializers.IntegerField(required=False, default=0)
    item_category_code3 = serializers.IntegerField(required=False, default=0)
    item_category_code4 = serializers.IntegerField(required=False, default=0)
    item_category_code5 = serializers.IntegerField(required=False, default=0)
    item_category_code6 = serializers.IntegerField(required=False, default=0)
    item_category_code7 = serializers.IntegerField(required=False, default=0)
    item_category_code8 = serializers.IntegerField(required=False, default=0)
    item_category_code9 = serializers.IntegerField(required=False, default=0)
    item_category_code10 = serializers.IntegerField(required=False, default=0)
    minimum_rate = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, default=0)
    maximum_rate = serializers.DecimalField(max_digits=18, decimal_places=5, required=False, default=0)
    allow_sale = serializers.BooleanField(required=False, default=True)
    stock_maintain = serializers.BooleanField(required=False, default=True)


class HoleCodeSaveSerializer(serializers.Serializer):
    entry_date = serializers.DateField(required=False)
    location_code = serializers.IntegerField(required=False, default=4)
    company_code = serializers.IntegerField(required=False, default=1)
    supplier_code = serializers.IntegerField(required=False, default=0)
    user_id = serializers.IntegerField(required=False, default=1)
    rows = serializers.ListField(child=HoleCodeRowSerializer(), required=False)
    # Optional single-row fields for backward compatibility
    barcode = serializers.CharField(max_length=50, required=False)
    product_code = serializers.IntegerField(required=False)

    def validate(self, attrs):
        if attrs.get("rows"):
            if len(attrs["rows"]) == 0:
                raise serializers.ValidationError({"rows": ["Add at least one Hole Code row."]})
            return attrs
        if not (attrs.get("barcode") or "").strip() or not attrs.get("product_code"):
            raise serializers.ValidationError({"rows": ["Provide at least one row with Manual Code and Product."]})
        return attrs


class StructureCheckAnalyzeSerializer(serializers.Serializer):
    mode = serializers.ChoiceField(choices=["Export", "Import"], default="Export")
    db_type = serializers.ChoiceField(choices=["Master", "Transaction"], default="Master")
    objects = serializers.ListField(child=serializers.DictField(), required=False, default=list)
    imported_schema = serializers.ListField(child=serializers.DictField(), required=False, default=list)


class BackupDatabaseSerializer(serializers.Serializer):
    database_name = serializers.CharField(max_length=128, required=True)
    backup_path = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    backup_file_name = serializers.CharField(max_length=260, required=True)


class IndexUpdationRunSerializer(serializers.Serializer):
    db_type = serializers.ChoiceField(choices=["Master", "Transaction", "Both"], default="Both")


class OfflineCreationSerializer(serializers.Serializer):
    system_name = serializers.CharField(max_length=50, required=True)
    authentication = serializers.ChoiceField(choices=["SQL", "Windows"], default="SQL")
    user_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    password = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    location_code = serializers.IntegerField(required=False, default=4)
    user_id = serializers.IntegerField(required=False, default=1)

    def validate(self, attrs):
        if attrs["authentication"] == "SQL" and not (attrs.get("user_name") or "").strip():
            raise serializers.ValidationError({"user_name": ["User Name is required for SQL authentication."]})
        return attrs


class OfflineSystemMasSerializer(serializers.Serializer):
    code = serializers.IntegerField(required=False, default=0)
    location_code = serializers.IntegerField(required=True)
    name = serializers.CharField(max_length=50, required=True)
    short_name = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")
    server_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    db_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    server_uid = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    server_pwd = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    server_mode = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    protocol = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    ip_address = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    prefix = serializers.CharField(max_length=1, required=False, allow_blank=True, default="")
    active = serializers.BooleanField(default=True)
    user_id = serializers.IntegerField(required=False, default=1)


class EXEVersionSerializer(serializers.Serializer):
    version = serializers.CharField(max_length=50, required=True)
