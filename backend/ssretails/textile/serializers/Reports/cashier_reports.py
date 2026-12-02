from rest_framework import serializers

# 1. Settlement Document / Summary Report
class SettlementDocumentFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    counter_code = serializers.IntegerField(required=False, allow_null=True)
    cancel_settlement = serializers.BooleanField(default=False)

class SettlementDocumentRowSerializer(serializers.Serializer):
    entry_no = serializers.CharField()
    entry_date = serializers.DateField(format="%d/%m/%Y")
    customer = serializers.CharField(allow_blank=True, default='')
    cash = serializers.DecimalField(max_digits=18, decimal_places=2)
    card = serializers.DecimalField(max_digits=18, decimal_places=2)
    cheque = serializers.DecimalField(max_digits=18, decimal_places=2)
    others = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance = serializers.DecimalField(max_digits=18, decimal_places=2)
    bill_amt = serializers.DecimalField(max_digits=18, decimal_places=2)
    disc_amt = serializers.DecimalField(max_digits=18, decimal_places=2)
    refund_amt = serializers.DecimalField(max_digits=18, decimal_places=2)


# 2. Unsettled Sales Bill Report
class UnSettledSalesBillFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    system_code = serializers.IntegerField(required=False, allow_null=True)
    counter_code = serializers.IntegerField(required=False, allow_null=True)
    except_card = serializers.BooleanField(default=False)
    system_name = serializers.BooleanField(default=False)
    auto_refresh = serializers.BooleanField(default=False)
    biller_name = serializers.BooleanField(default=False)
    print_type = serializers.CharField(default='Multi Column')

class UnSettledSalesBillRowSerializer(serializers.Serializer):
    bill_no = serializers.CharField()
    system_name = serializers.CharField(allow_blank=True, default='')
    biller_name = serializers.CharField(allow_blank=True, default='')
    bill_time = serializers.CharField(allow_blank=True, default='')
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)


# 3. Cashier Wise Report
class CashierWiseFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    counter_code = serializers.IntegerField(required=False, allow_null=True)
    cashier_code = serializers.IntegerField(required=False, allow_null=True)
    cancel_settlement = serializers.BooleanField(default=False)

class CashierWiseRowSerializer(serializers.Serializer):
    cashier_name = serializers.CharField()
    counter_name = serializers.CharField()
    cash = serializers.DecimalField(max_digits=18, decimal_places=2)
    card = serializers.DecimalField(max_digits=18, decimal_places=2)
    cheque = serializers.DecimalField(max_digits=18, decimal_places=2)
    others = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance = serializers.DecimalField(max_digits=18, decimal_places=2)
    total_net_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    refund_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    net_collected = serializers.DecimalField(max_digits=18, decimal_places=2)


# 4. Settlement Bill Copy
class SettlementBillCopyFilterSerializer(serializers.Serializer):
    entry_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    counter_code = serializers.IntegerField(required=False, allow_null=True)
    settlement_no = serializers.CharField(required=False, allow_blank=True, default='')
    bill_no = serializers.CharField(required=False, allow_blank=True, default='')
    printer_port = serializers.CharField(default='LPT1')

class SettlementBillCopyRowSerializer(serializers.Serializer):
    settlement_no = serializers.CharField()
    settlement_date = serializers.CharField(allow_blank=True, default='')
    bill_no = serializers.CharField(allow_blank=True, default='')
    bill_date = serializers.CharField(allow_blank=True, default='')
    counter_name = serializers.CharField(allow_blank=True, default='')
    cashier_name = serializers.CharField(allow_blank=True, default='')
    bill_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    cash = serializers.DecimalField(max_digits=18, decimal_places=2)
    card = serializers.DecimalField(max_digits=18, decimal_places=2)
    cheque = serializers.DecimalField(max_digits=18, decimal_places=2)
    others = serializers.DecimalField(max_digits=18, decimal_places=2)
    refund = serializers.DecimalField(max_digits=18, decimal_places=2)
    net_amount = serializers.DecimalField(max_digits=18, decimal_places=2)


# 5. Settlement Sales Report
class SettlementSalesFilterSerializer(serializers.Serializer):
    entry_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    counter_code = serializers.IntegerField(required=False, allow_null=True)
    cashier_code = serializers.IntegerField(required=False, allow_null=True)
    only_cash = serializers.BooleanField(default=False)
    only_card = serializers.BooleanField(default=False)
    net_amount = serializers.BooleanField(default=False)
    settled = serializers.BooleanField(default=False)
    voucher = serializers.BooleanField(default=False)

class SettlementSalesRowSerializer(serializers.Serializer):
    bill_no = serializers.CharField()
    bill_date = serializers.CharField(allow_blank=True, default='')
    counter = serializers.CharField(allow_blank=True, default='')
    cashier = serializers.CharField(allow_blank=True, default='')
    net_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    cash_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    card_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    voucher_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    status = serializers.CharField(default='Settled')


# 6. Manual Voucher Bill Copy
class ManualVoucherBillCopyFilterSerializer(serializers.Serializer):
    entry_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    voucher_no = serializers.CharField(required=False, allow_blank=True, default='')
    printer_port = serializers.CharField(default='LPT1')

class ManualVoucherBillCopyRowSerializer(serializers.Serializer):
    voucher_no = serializers.CharField()
    entry_date = serializers.CharField(allow_blank=True, default='')
    voucher_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    issue_cashier = serializers.CharField(allow_blank=True, default='')
    received_cashier = serializers.CharField(allow_blank=True, default='')
    status = serializers.CharField(default='Active')


# 7. Manual Voucher Document / Summary Report
class ManualVoucherFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    cashier_code = serializers.IntegerField(required=False, allow_null=True)
    voucher_type = serializers.CharField(default='Manual Voucher')
    status_mode = serializers.CharField(default='Issue')  # Issue, Received, Pending, Cancel

class ManualVoucherRowSerializer(serializers.Serializer):
    voucher_no = serializers.CharField()
    entry_date = serializers.DateField(format="%d/%m/%Y")
    issue_cashier = serializers.CharField(allow_blank=True, default='')
    received_cashier = serializers.CharField(allow_blank=True, default='')
    amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    days = serializers.IntegerField(default=0)
    status = serializers.CharField(default='Issue')


# 8. Sales vs Settlement Report
class SalesVsSettlementFilterSerializer(serializers.Serializer):
    date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    general = serializers.BooleanField(default=False)

class SalesVsSettlementRowSerializer(serializers.Serializer):
    bill_no = serializers.CharField()
    counter_name = serializers.CharField(allow_blank=True, default='')
    sales_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    settlement_no = serializers.CharField(allow_blank=True, default='')
    settlement_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    variance = serializers.DecimalField(max_digits=18, decimal_places=2)
    status = serializers.CharField(default='Matched')


# 9. Balance Settlement Report
class BalanceSettlementFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    customer_code = serializers.IntegerField(required=False, allow_null=True)

class BalanceSettlementRowSerializer(serializers.Serializer):
    entry_no = serializers.CharField()
    entry_date = serializers.DateField(format="%d/%m/%Y")
    customer = serializers.CharField(allow_blank=True, default='')
    total_bill_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    settled_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    balance_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    status = serializers.CharField(default='Pending')


# 10. Settlement Abstraction Report
class SettlementAbstractionFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    user_names = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    system_code = serializers.IntegerField(required=False, allow_null=True)
    counter_code = serializers.IntegerField(required=False, allow_null=True)
    floor_code = serializers.IntegerField(required=False, allow_null=True)

class SettlementAbstractionRowSerializer(serializers.Serializer):
    user_name = serializers.CharField()
    counter_name = serializers.CharField()
    system_name = serializers.CharField(allow_blank=True, default='')
    cash_sales = serializers.DecimalField(max_digits=18, decimal_places=2)
    card_sales = serializers.DecimalField(max_digits=18, decimal_places=2)
    cheque_sales = serializers.DecimalField(max_digits=18, decimal_places=2)
    voucher_sales = serializers.DecimalField(max_digits=18, decimal_places=2)
    others = serializers.DecimalField(max_digits=18, decimal_places=2)
    net_sales_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
    refunds = serializers.DecimalField(max_digits=18, decimal_places=2)
    net_settlement_amount = serializers.DecimalField(max_digits=18, decimal_places=2)
