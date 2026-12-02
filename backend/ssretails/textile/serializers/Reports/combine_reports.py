from rest_framework import serializers


# 1. Combine Group Balance Report Serializers
class CombineGroupBalanceFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    group_code = serializers.IntegerField(required=False, allow_null=True)
    group_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    head_level = serializers.ChoiceField(choices=["Group", "Single"], default="Group")
    company_names = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )
    is_all = serializers.BooleanField(default=False)
    company_based = serializers.BooleanField(default=False)


class CombineGroupBalanceRowSerializer(serializers.Serializer):
    code = serializers.IntegerField(default=0)
    head_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    group_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    company_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    opening_balance = serializers.DecimalField(max_digits=18, decimal_places=2)
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    closing_balance = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance_type = serializers.CharField(max_length=5, allow_blank=True, default="Dr")


# 2. Combine Ledger Report Serializers
class CombineLedgerFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    transaction_head_code = serializers.IntegerField(required=False, allow_null=True)
    transaction_head_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    is_all = serializers.BooleanField(default=False)
    company_names = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )


class CombineLedgerRowSerializer(serializers.Serializer):
    entry_date = serializers.CharField(max_length=20, allow_blank=True, default="")
    v_no = serializers.CharField(max_length=15, allow_blank=True, default="")
    transaction_head = serializers.CharField(max_length=50, allow_blank=True, default="")
    particulars = serializers.CharField(max_length=200, allow_blank=True, default="")
    company_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance = serializers.DecimalField(max_digits=18, decimal_places=2)


# 3. Combine Monthwise Report Serializers
class CombineMonthwiseFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    transaction_head_code = serializers.IntegerField(required=False, allow_null=True)
    transaction_head_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    company_names = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )


class CombineMonthwiseRowSerializer(serializers.Serializer):
    month_label = serializers.CharField(max_length=30, allow_blank=True, default="")
    year_num = serializers.IntegerField(default=0)
    month_num = serializers.IntegerField(default=0)
    company_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    transaction_head = serializers.CharField(max_length=50, allow_blank=True, default="")
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    net_balance = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance_type = serializers.CharField(max_length=5, allow_blank=True, default="Dr")


# 4. Company Consolidate Report Serializers
class CompanyConsolidateFilterSerializer(serializers.Serializer):
    to_date = serializers.DateField(required=False, allow_null=True)
    group_head_code = serializers.IntegerField(required=False, allow_null=True)
    group_head_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    report_type = serializers.ChoiceField(choices=["Group", "Single"], default="Group")
    is_all = serializers.BooleanField(default=False)
    company_names = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )


class CompanyConsolidateRowSerializer(serializers.Serializer):
    code = serializers.IntegerField(default=0)
    head_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    group_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    company_balances = serializers.DictField(child=serializers.DecimalField(max_digits=18, decimal_places=2), default=dict)
    total_debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    total_credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    net_balance = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance_type = serializers.CharField(max_length=5, allow_blank=True, default="Dr")


# 5. Combine Trial Balance Report Serializers
class CombineTrialBalanceFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    balance_type = serializers.ChoiceField(
        choices=["Opening Balance", "Closing Balance"],
        default="Opening Balance",
    )
    head_level = serializers.ChoiceField(
        choices=["Ledgerwise", "Groupwise", "Summary", "Single"],
        default="Ledgerwise",
    )
    company_names = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )


class CombineTrialBalanceRowSerializer(serializers.Serializer):
    code = serializers.IntegerField(default=0)
    particulars = serializers.CharField(max_length=50, allow_blank=True, default="")
    group_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    company_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    opening_debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    opening_credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    period_debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    period_credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    closing_debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    closing_credit = serializers.DecimalField(max_digits=18, decimal_places=2)
