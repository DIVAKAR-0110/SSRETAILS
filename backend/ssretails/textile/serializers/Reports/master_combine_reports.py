from rest_framework import serializers


# 1. Combine Group Ledger Report Serializers
class CombineGroupLedgerFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    group_head_code = serializers.IntegerField(required=False, allow_null=True)
    group_head_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    transaction_head_code = serializers.IntegerField(required=False, allow_null=True)
    transaction_head_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    is_all = serializers.BooleanField(default=False)
    is_nil = serializers.BooleanField(default=False)


class CombineGroupLedgerRowSerializer(serializers.Serializer):
    entry_date = serializers.CharField(max_length=20, allow_blank=True, default="")
    entry_no = serializers.CharField(max_length=15, allow_blank=True, default="")
    company_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    group_head = serializers.CharField(max_length=50, allow_blank=True, default="")
    transaction_head = serializers.CharField(max_length=50, allow_blank=True, default="")
    particulars = serializers.CharField(max_length=200, allow_blank=True, default="")
    debit = serializers.DecimalField(max_digits=18, decimal_places=2)
    credit = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance = serializers.DecimalField(max_digits=18, decimal_places=2)


# 2. Combine T_P_L_Balance Report Serializers
class CombineTPLBalanceFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    report_type = serializers.ChoiceField(choices=["Group", "Single"], default="Group")
    company_names = serializers.ListField(
        child=serializers.CharField(max_length=50),
        required=False,
        default=list,
    )
    combine_report = serializers.BooleanField(default=False)


# 3. Group Transaction Head List Serializers
class GroupTransactionHeadListFilterSerializer(serializers.Serializer):
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    group_head_code = serializers.IntegerField(required=False, allow_null=True)
    lookup = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")


class GroupTransactionHeadListRowSerializer(serializers.Serializer):
    code = serializers.IntegerField(default=0)
    name = serializers.CharField(max_length=50, allow_blank=True, default="")
    shortname = serializers.CharField(max_length=25, allow_blank=True, default="")
    group_head_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    ac_type = serializers.CharField(max_length=10, allow_blank=True, default="")
    head_type = serializers.IntegerField(default=0)
    location_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    status = serializers.CharField(max_length=15, allow_blank=True, default="Active")


# 4. Agent For Transaction Head Serializers
class AgentTransactionHeadFilterSerializer(serializers.Serializer):
    company_name = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    shortname = serializers.CharField(max_length=25, required=False, allow_blank=True, default="")
    agent_code = serializers.IntegerField(required=False, allow_null=True)
    view_mode = serializers.ChoiceField(
        choices=["grid", "agent_wise", "agent_details"],
        default="grid",
    )


class AgentTransactionHeadRowSerializer(serializers.Serializer):
    agent_code = serializers.IntegerField(default=0)
    agent_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    shortname = serializers.CharField(max_length=25, allow_blank=True, default="")
    commission_percent = serializers.DecimalField(max_digits=10, decimal_places=5)
    city_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    mobile = serializers.CharField(max_length=50, allow_blank=True, default="")
    acc_head_code = serializers.IntegerField(default=0)
    acc_head_name = serializers.CharField(max_length=100, allow_blank=True, default="")
    company_name = serializers.CharField(max_length=50, allow_blank=True, default="")
    opening_balance = serializers.DecimalField(max_digits=18, decimal_places=2)
