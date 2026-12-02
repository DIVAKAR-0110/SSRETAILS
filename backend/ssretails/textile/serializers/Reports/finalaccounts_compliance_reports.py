from rest_framework import serializers

# 1. Final Accounts (Trading, P&L, Balance Sheet) Serializers
class FinalAccountsFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    include_trading = serializers.BooleanField(default=True)
    include_profit_loss = serializers.BooleanField(default=True)
    include_balance_sheet = serializers.BooleanField(default=True)
    report_type = serializers.CharField(default='Group')    # Group, Single
    report_format = serializers.CharField(default='L Format')# L Format, T Format

class FinalAccountsRowSerializer(serializers.Serializer):
    section = serializers.CharField()
    particulars = serializers.CharField()
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    side = serializers.CharField() # Debit, Credit, Liabilities, Assets


# 2. Season Head Report Serializers
class SeasonHeadReportFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    season_head_code = serializers.IntegerField(required=False, allow_null=True)
    cash_payment = serializers.BooleanField(default=True)
    cash_receipt = serializers.BooleanField(default=False)
    bank_payment = serializers.BooleanField(default=False)
    bank_receipt = serializers.BooleanField(default=False)
    journal_entry = serializers.BooleanField(default=False)
    other_credit_bill = serializers.BooleanField(default=False)

class SeasonHeadReportRowSerializer(serializers.Serializer):
    entry_date = serializers.CharField(allow_blank=True, default='')
    entry_no = serializers.CharField(allow_blank=True, default='')
    season_head = serializers.CharField(allow_blank=True, default='')
    entry_type = serializers.CharField(allow_blank=True, default='')
    account_head = serializers.CharField(allow_blank=True, default='')
    narration = serializers.CharField(allow_blank=True, default='')
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)


# 3. C Form Preparation Report Serializers
class CFormPreparationFilterSerializer(serializers.Serializer):
    period = serializers.CharField(default='First Quarter') # First Quarter, Second Quarter, Third Quarter, Fourth Quarter
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    print_like_cform = serializers.BooleanField(default=True)

class CFormPreparationRowSerializer(serializers.Serializer):
    invoice_no = serializers.CharField()
    invoice_date = serializers.CharField(allow_blank=True, default='')
    party_name = serializers.CharField(allow_blank=True, default='')
    cst_no = serializers.CharField(allow_blank=True, default='')
    commodity = serializers.CharField(allow_blank=True, default='')
    gross_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    cst_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    total_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    cform_status = serializers.CharField(default='Pending')


# 4. C Form Print Report Serializers
class CFormPrintFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    cf_entry_no = serializers.CharField(required=False, allow_blank=True, default='')
    cf_to_entry_no = serializers.CharField(required=False, allow_blank=True, default='')
    is_certificate_needed = serializers.BooleanField(default=False)

class CFormPrintRowSerializer(serializers.Serializer):
    authority = serializers.CharField()
    place = serializers.CharField()
    book_no = serializers.CharField()
    serial_no = serializers.CharField()
    issuing_state = serializers.CharField(default='Karnataka')
    purchasing_dealer = serializers.CharField(default='SRI GANESHAA SILKS')
    total_value = serializers.DecimalField(max_digits=18, decimal_places=2)


# 5. VAT Report Serializers
class VATReportFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    group_head_code = serializers.IntegerField(required=False, allow_null=True)
    report_type = serializers.CharField(default='Annex_I (Purchase)') # Annex_I (Purchase), Annex_II (Sales), Annex_III (Purchase Return), Annex_IV_Import, Annex_IV_EXport
    tax_only = serializers.BooleanField(default=True)

class VATReportRowSerializer(serializers.Serializer):
    bill_no = serializers.CharField()
    bill_date = serializers.CharField(allow_blank=True, default='')
    party_name = serializers.CharField(allow_blank=True, default='')
    tin_no = serializers.CharField(allow_blank=True, default='')
    commodity_code = serializers.CharField(allow_blank=True, default='')
    taxable_turnover = serializers.DecimalField(max_digits=18, decimal_places=2)
    tax_percent = serializers.DecimalField(max_digits=18, decimal_places=2)
    tax_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    total_bill_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
