from rest_framework import serializers

# 1. Day Book Serializers
class DayBookFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    include_purchase = serializers.BooleanField(default=True)

class DayBookRowSerializer(serializers.Serializer):
    entry_no = serializers.CharField(allow_blank=True, default='')
    transaction_head = serializers.CharField(allow_blank=True, default='')
    narration = serializers.CharField(allow_blank=True, default='')
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance = serializers.DecimalField(max_digits=18, decimal_places=2)


# 2. Cash Book Serializers
class CashBookFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')

class CashBookRowSerializer(serializers.Serializer):
    entry_no = serializers.CharField(allow_blank=True, default='')
    entry_date = serializers.CharField(allow_blank=True, default='')
    transaction_head = serializers.CharField(allow_blank=True, default='')
    lookup = serializers.CharField(allow_blank=True, default='')
    narration = serializers.CharField(allow_blank=True, default='')
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)


# 3. Bank Book Serializers
class BankBookFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    bank_code = serializers.IntegerField(required=False, allow_null=True)
    bank_acc_no = serializers.CharField(required=False, allow_blank=True, default='')

class BankBookRowSerializer(serializers.Serializer):
    id = serializers.CharField(allow_blank=True, default='')
    entry_date = serializers.CharField(allow_blank=True, default='')
    acc_no = serializers.CharField(allow_blank=True, default='')
    acc_name = serializers.CharField(allow_blank=True, default='')
    place = serializers.CharField(allow_blank=True, default='')
    narration = serializers.CharField(allow_blank=True, default='')
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance = serializers.DecimalField(max_digits=18, decimal_places=2)
    group = serializers.CharField(allow_blank=True, default='')


# 4. Purchase Verification Serializers
class PurchaseVerificationFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    purchase_type = serializers.IntegerField(required=False, allow_null=True)

class PurchaseVerificationRowSerializer(serializers.Serializer):
    entry_no = serializers.CharField(allow_blank=True, default='')
    entry_date = serializers.CharField(allow_blank=True, default='')
    supplier_name = serializers.CharField(allow_blank=True, default='')
    purchase_type = serializers.CharField(allow_blank=True, default='')
    inv_no = serializers.CharField(allow_blank=True, default='')
    inv_date = serializers.CharField(allow_blank=True, default='')
    item_value = serializers.DecimalField(max_digits=18, decimal_places=2)
    invoice_value = serializers.DecimalField(max_digits=18, decimal_places=2)
    verified = serializers.BooleanField(default=False)
    status = serializers.CharField(default='Pending')


# 5. Transaction Head Verification Serializers
class TransactionHeadVerificationFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    tran_head_code = serializers.IntegerField(required=False, allow_null=True)
    acc_no = serializers.CharField(required=False, allow_blank=True, default='')
    employee_code = serializers.IntegerField(required=False, allow_null=True)

class TransactionHeadVerificationRowSerializer(serializers.Serializer):
    entry_no = serializers.CharField(allow_blank=True, default='')
    entry_date = serializers.CharField(allow_blank=True, default='')
    transaction_head = serializers.CharField(allow_blank=True, default='')
    acc_no = serializers.CharField(allow_blank=True, default='')
    narration = serializers.CharField(allow_blank=True, default='')
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    employee_name = serializers.CharField(allow_blank=True, default='')
    verification_status = serializers.CharField(default='Verified')
