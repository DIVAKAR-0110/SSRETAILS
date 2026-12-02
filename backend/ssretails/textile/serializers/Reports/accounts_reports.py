from rest_framework import serializers

# 1. Partywise Statement Report Serializers
class PartywiseStatementFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    acc_head_code = serializers.IntegerField(required=False, allow_null=True)
    acc_head_name = serializers.CharField(required=False, allow_blank=True, default='')
    is_all = serializers.BooleanField(default=False)
    order_by_credit = serializers.BooleanField(default=False)

class PartywiseStatementRowSerializer(serializers.Serializer):
    passed_date = serializers.CharField(allow_blank=True, default='')
    entry_date = serializers.CharField(allow_blank=True, default='')
    entry_no = serializers.CharField(allow_blank=True, default='')
    transaction_head = serializers.CharField(allow_blank=True, default='')
    particulars = serializers.CharField(allow_blank=True, default='')
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance = serializers.DecimalField(max_digits=18, decimal_places=2)


# 2. Trial Balance Report Serializers
class TrialBalanceFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    head_level = serializers.CharField(default='LedgerWise')  # LedgerWise, GroupWise, Summary, Single, Headwise or Single
    report_type = serializers.CharField(default='Opening')    # Opening, Closing

class TrialBalanceRowSerializer(serializers.Serializer):
    code = serializers.IntegerField()
    name = serializers.CharField()
    group_name = serializers.CharField(allow_blank=True, default='')
    opening_debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    opening_credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    period_debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    period_credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    closing_debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    closing_credit = serializers.DecimalField(max_digits=18, decimal_places=2)


# 3. Ledger Report Serializers
class LedgerReportFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    group_head_code = serializers.IntegerField(required=False, allow_null=True)
    lookup_code = serializers.CharField(required=False, allow_blank=True, default='')
    transaction_head_code = serializers.IntegerField(required=False, allow_null=True)
    is_nil = serializers.BooleanField(default=False)

class LedgerReportRowSerializer(serializers.Serializer):
    passed_date = serializers.CharField(allow_blank=True, default='')
    entry_date = serializers.CharField(allow_blank=True, default='')
    entry_no = serializers.CharField(allow_blank=True, default='')
    particulars = serializers.CharField(allow_blank=True, default='')
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance = serializers.DecimalField(max_digits=18, decimal_places=2)


# 4. All Ledger Report Serializers
class AllLedgerFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    company_name = serializers.CharField(required=False, allow_blank=True, default='')
    from_lookup = serializers.CharField(required=False, allow_blank=True, default='')
    to_lookup = serializers.CharField(required=False, allow_blank=True, default='')
    from_head_name = serializers.CharField(required=False, allow_blank=True, default='')
    to_head_name = serializers.CharField(required=False, allow_blank=True, default='')

class AllLedgerRowSerializer(serializers.Serializer):
    account_head = serializers.CharField()
    entry_date = serializers.CharField(allow_blank=True, default='')
    entry_no = serializers.CharField(allow_blank=True, default='')
    particulars = serializers.CharField(allow_blank=True, default='')
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance = serializers.DecimalField(max_digits=18, decimal_places=2)
