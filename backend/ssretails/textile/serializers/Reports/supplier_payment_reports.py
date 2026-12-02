from rest_framework import serializers


# 1. Supplier Cheque Printing Serializers
class ChequePrintingV2FilterSerializer(serializers.Serializer):
    filter_type = serializers.ChoiceField(
        choices=["Entry No", "Cheque No", "Bank"],
        default="Entry No",
    )
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    from_entry_no = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")
    to_entry_no = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")
    company_code = serializers.IntegerField(required=False, allow_null=True)
    from_cheque_no = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")
    to_cheque_no = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")
    bank_code = serializers.IntegerField(required=False, allow_null=True)
    is_all = serializers.BooleanField(default=True)
    dos_based = serializers.BooleanField(default=False)
    is_ac_payee = serializers.BooleanField(default=True)
    cheque_print_type = serializers.ChoiceField(
        choices=["Gen Cheque", "Acc Cheque"],
        default="Acc Cheque",
    )
    name = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    amount = serializers.DecimalField(max_digits=18, decimal_places=2, required=False, default=0)
    cheque_date = serializers.DateField(required=False, allow_null=True)


class ChequePrintingGenSaveSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    cheque_date = serializers.DateField(required=False, allow_null=True)
    user_id = serializers.IntegerField(required=False, default=1)


# 2. General Cheque List Report Serializers
class GeneralChequeListFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)


# 3. Supplier Payment Slip Print Serializers
class SupplierPaymentSlipFilterSerializer(serializers.Serializer):
    filter_type = serializers.ChoiceField(choices=["Entry No", "Bank"], default="Entry No")
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    from_entry_no = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")
    to_entry_no = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")
    use_filter = serializers.BooleanField(default=False)


# 4. Supplier Payment Pending Serializers
class SupplierPaymentPendingFilterSerializer(serializers.Serializer):
    to_date = serializers.DateField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    city_code = serializers.IntegerField(required=False, allow_null=True)
    acc_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    supplier_code = serializers.IntegerField(required=False, allow_null=True)
    aging_from = serializers.IntegerField(required=False, default=0, min_value=0)
    aging_to = serializers.IntegerField(required=False, default=0, min_value=0)
    date_filter = serializers.ChoiceField(
        choices=["Inv Date", "Entry Date", "Credit Date"],
        default="Credit Date",
    )
    bill_filter = serializers.ChoiceField(
        choices=["Purchase Bill", "All"],
        default="Purchase Bill",
    )


# 5. Address Print Serializers
class AddressPrintFilterSerializer(serializers.Serializer):
    filter_type = serializers.ChoiceField(
        choices=["EntryNo", "Party", "General"],
        default="EntryNo",
    )
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    from_entry_no = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")
    to_entry_no = serializers.CharField(max_length=15, required=False, allow_blank=True, default="")
    account_no = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    supplier_code = serializers.IntegerField(required=False, allow_null=True)
    name = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    address = serializers.CharField(max_length=400, required=False, allow_blank=True, default="")
    path = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")


# 6. Supplier Payment Group List Serializers
class SupplierPaymentGroupListFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)


# 7. Supplier Payment Details Serializers
class SupplierPaymentDetailsFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    lookup = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")
    transaction_head_code = serializers.IntegerField(required=False, allow_null=True)
    only_cheque = serializers.BooleanField(default=True)
    bank_cheque = serializers.BooleanField(default=True)


# 8. Cheque Cancel Serializers
class ChequeCancelFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    bank_code = serializers.IntegerField(required=False, allow_null=True)


# 9. Companywise Pending Serializers
class CompanywisePendingFilterSerializer(serializers.Serializer):
    as_of_date = serializers.DateField(required=False, allow_null=True)
    option = serializers.ChoiceField(
        choices=["Supplier", "Other Creditors"],
        default="Supplier",
    )
    cheque_option = serializers.ChoiceField(
        choices=["IsAllCheque", "PassedChequeOnly"],
        default="IsAllCheque",
    )
    area_wise = serializers.BooleanField(default=False)
