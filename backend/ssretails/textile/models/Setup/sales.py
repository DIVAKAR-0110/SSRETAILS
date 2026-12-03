from django.db import models


class SalesSetupMas(models.Model):
    """MS SQL MAS.SalesSetupMas (105 columns) for Setup -> Sales -> Sales."""

    code = models.AutoField(primary_key=True, db_column="Code")
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    row_wise_round_off = models.BooleanField(db_column="RowWiseRoundOff", default=False)
    total_round_off = models.BooleanField(db_column="TotalRoundOff", default=True)
    round_off_type = models.SmallIntegerField(db_column="RoundOffType", default=2)
    sales_man_focus = models.BooleanField(db_column="SalesManFocus", default=False)
    remarks = models.BooleanField(db_column="Remarks", default=False)
    billing_settlement = models.BooleanField(db_column="BillingSettlement", default=True)
    show_image = models.BooleanField(db_column="ShowImage", default=False)
    allow_duplicate = models.SmallIntegerField(db_column="AllowDuplicate", default=0)
    group_wise_bill = models.BooleanField(db_column="GroupWiseBill", default=False)
    allow_rate_edit = models.BooleanField(db_column="AllowRateEdit", default=False)
    default_qty = models.DecimalField(max_digits=18, decimal_places=5, db_column="DefaultQty", default=1)
    max_qty = models.DecimalField(max_digits=18, decimal_places=5, db_column="MaxQty", default=5000)
    above_max_qty = models.BooleanField(db_column="AboveMaxQty", default=True)
    allow_final_discount = models.BooleanField(db_column="AllowFinalDiscount", default=False)
    final_discount_percent = models.DecimalField(
        max_digits=10, decimal_places=5, db_column="FinalDiscountPercent", default=0
    )
    allow_service_charge = models.BooleanField(db_column="AllowServiceCharge", default=False)
    service_charge_percent = models.DecimalField(
        max_digits=10, decimal_places=5, db_column="ServiceChargePercent", default=0
    )
    allow_ref_bill = models.BooleanField(db_column="AllowRefBill", default=False)
    get_print_name = models.BooleanField(db_column="GetPrintName", default=False)
    full_screen_view = models.BooleanField(db_column="FullScreenView", default=False)
    auto_previous_row = models.BooleanField(db_column="AutoPreviousRow", default=True)
    allow_print_bill = models.BooleanField(db_column="AllowPrintBill", default=True)
    apply_scheme = models.BooleanField(db_column="ApplyScheme", default=False)
    allow_negative_bill = models.BooleanField(db_column="AllowNegativeBill", default=True)
    display_pay_mode = models.SmallIntegerField(db_column="DisplayPayMode", default=0)
    disable_discount_for_last_bit = models.BooleanField(
        db_column="DisableDiscountForLastBit", default=False
    )
    max_no_of_lines = models.IntegerField(db_column="MaxNoOfLines", default=500)
    ref_no_date_compulsory = models.BooleanField(db_column="RefNoDateCompulsory", default=False)
    allow_discount_type = models.BooleanField(db_column="AllowDiscountType", default=False)
    alert_message_on_value = models.DecimalField(
        max_digits=18, decimal_places=5, db_column="AlertMessageonValue", default=99999999
    )
    reason_compulsory = models.BooleanField(db_column="ReasonCombulsory", default=True)
    sales_return_type_compulsory = models.BooleanField(
        db_column="SalesReturnTypeCompulsory", default=False
    )
    sales_exchange_type = models.BooleanField(db_column="SalesExchangeType", default=False)
    consider_amount = models.DecimalField(
        max_digits=18, decimal_places=5, db_column="ConsiderAmount", default=0
    )
    buyer_reg_no = models.CharField(max_length=50, db_column="BuyerRegNo", null=True, blank=True, default="")
    buyer_reg_name = models.CharField(
        max_length=50, db_column="BuyerRegName", null=True, blank=True, default=""
    )
    buyer_reg_address = models.CharField(
        max_length=100, db_column="BuyerRegAddress", null=True, blank=True, default=""
    )
    save_shortcut_keycode = models.CharField(
        max_length=10, db_column="SaveShortCutKeycode", null=True, blank=True, default="0"
    )
    greetings = models.CharField(max_length=500, db_column="Greetings", null=True, blank=True, default="")
    ret_greetings = models.CharField(
        max_length=500, db_column="RetGreetings", null=True, blank=True, default=""
    )
    set_greetings = models.CharField(
        max_length=500, db_column="SetGreetings", null=True, blank=True, default=""
    )
    sales_invoice_price_type = models.SmallIntegerField(db_column="SalesInvoicePriceType", default=7)
    default_ret_prefix = models.CharField(
        max_length=10, db_column="DefaultRetPrefix", null=True, blank=True, default=""
    )
    allow_all_locations_in_set = models.BooleanField(db_column="AllowAllLocationsInSet", default=False)
    sales_return_type = models.BooleanField(db_column="SalesReturnType", default=False)
    days = models.IntegerField(db_column="Days", default=0)
    allow_sales_bill_verification = models.BooleanField(
        db_column="AllowSalesBillVerification", default=True
    )
    agent = models.BooleanField(db_column="Agent", default=False)
    settlement_print = models.BooleanField(db_column="SettlementPrint", default=False)
    refund_voucher = models.BooleanField(db_column="RefundVoucher", default=False)
    max_no_of_salesman = models.IntegerField(db_column="MaxNoOfSalesMan", default=0)
    allow_salesman_duplication = models.BooleanField(db_column="AllowSalesmanDuplication", default=True)
    allow_manual_billing = models.BooleanField(db_column="AllowManualBilling", default=True)
    prev_settlement_days = models.IntegerField(db_column="PrevSettlementDays", default=0)
    change_print_function = models.BooleanField(db_column="ChangePrintFunction", default=True)
    change_rate_option = models.BooleanField(db_column="ChangeRateOption", default=False)
    alert_settle_discount_amt = models.DecimalField(
        max_digits=18, decimal_places=5, db_column="AlertSettleDiscountAmt", default=0
    )
    alert_settle_discount_per = models.DecimalField(
        max_digits=18, decimal_places=5, db_column="AlertSettleDiscountPer", default=0
    )
    allow_delivery_man = models.BooleanField(db_column="AllowDeliveryMan", default=False)
    allow_return_in_settlement = models.BooleanField(db_column="AllowReturnInSettlement", default=False)
    auth_dept_code = models.IntegerField(db_column="AuthDeptcode", default=0)
    cashier_max_refund_amt = models.DecimalField(
        max_digits=18, decimal_places=5, db_column="CashierMaxRefundAmt", default=0
    )
    default_ret_prefix_for_set = models.CharField(
        max_length=10, db_column="DefaultRetPrefixForSet", null=True, blank=True, default=""
    )
    default_sal_prefix_for_set = models.CharField(
        max_length=10, db_column="DefaultSalPrefixForSet", null=True, blank=True, default=""
    )
    delivery_man_department_code = models.IntegerField(db_column="DeliveryManDepartmentCode", default=0)
    lock_hole_code_rate = models.BooleanField(db_column="LockHoleCodeRate", default=False)
    return_in_settlement_type = models.SmallIntegerField(db_column="ReturnInSettlementType", default=0)
    round_off_method = models.SmallIntegerField(db_column="RoundOffMethod", default=0)
    auto_calculate = models.BooleanField(db_column="AutoCalculate", default=False)
    grid_header_font = models.IntegerField(db_column="GridHeaderFont", default=8)
    grid_row_font = models.IntegerField(db_column="GridRowFont", default=10)
    default_salesman = models.BooleanField(db_column="DefaultSalesman", default=True)
    group_bill_no_refresh_type = models.CharField(
        max_length=15, db_column="GroupBillNoRefreshType", null=True, blank=True, default=""
    )
    allow_account_company = models.SmallIntegerField(db_column="AllowAccountCompany", default=0)
    previous_day_settlement = models.IntegerField(db_column="PreviousDaySettlement", default=0)
    inv_pay_mode_msg = models.BooleanField(db_column="InvPayModeMsg", default=False)
    inv_pay_term_head = models.IntegerField(db_column="InvPayTermHead", default=3)
    inv_round_off = models.BooleanField(db_column="InvRoundOff", default=False)
    inv_round_off_head = models.IntegerField(db_column="InvRoundOffHead", default=1)
    inv_round_off_method = models.SmallIntegerField(db_column="InvRoundOffMethod", default=2)
    inv_round_off_type = models.SmallIntegerField(db_column="InvRoundOffType", default=2)
    sales_inv_tax_type = models.CharField(
        max_length=1, db_column="SalesInvTaxType", null=True, blank=True, default=""
    )
    symbol_for_sales = models.CharField(
        max_length=10, db_column="SymbolForSales", null=True, blank=True, default="\\"
    )
    allow_sales_discount_key_based = models.BooleanField(
        db_column="AllowSalesDiscountKeyBased", default=True
    )
    confirmation_msg = models.SmallIntegerField(db_column="ConfirmationMsg", default=1)
    hide_zero_before_point = models.SmallIntegerField(db_column="HideZeroBeforePoint", default=0)
    bill_scanning_in_settlement = models.SmallIntegerField(
        db_column="BillScanningInSettlement", default=0
    )
    min_sales_bill_amount = models.DecimalField(
        max_digits=18, decimal_places=5, db_column="MinSalesBillAmount", default=-50000
    )
    allow_sale_inv_rate_change = models.BooleanField(db_column="AllowSaleInvRateChange", default=False)
    auto_settle_credit_mode = models.BooleanField(db_column="AutoSettleCreditMode", default=False)
    auto_settle_card_mode = models.BooleanField(db_column="AutoSettleCardMode", default=False)
    allow_max_discount = models.BooleanField(db_column="AllowMaxDiscount", default=False)
    view_sold_time_and_billing_counter = models.BooleanField(
        db_column="ViewSoldTimeAndBillingCounter", default=False
    )
    default_discount_per = models.IntegerField(db_column="DefaultDiscountPer", default=0)
    cr_limit_in_sales = models.BooleanField(db_column="CrLimitInSales", default=False)
    line_display = models.BooleanField(db_column="LineDisplay", default=False)
    sales_bill_reference = models.SmallIntegerField(db_column="SalesBillReference", default=0)
    sales_bill_reference_print = models.SmallIntegerField(db_column="SalesBillReferencePrint", default=0)
    sales_return_password = models.BooleanField(db_column="SalesReturnPassWord", default=False)
    redemption_bill_value = models.DecimalField(
        max_digits=18, decimal_places=2, db_column="RedemptionBillValue", default=0
    )
    settlement_roundoff = models.BooleanField(db_column="SettlementRoundoff", default=False)
    stock_verified_message = models.SmallIntegerField(db_column="StockVerifiedMessage", default=0)
    consider_ret_for_final_discount = models.BooleanField(
        db_column="ConsiderRetForFinalDiscount", default=False
    )

    class Meta:
        app_label = "textile"
        db_table = "SalesSetupMas"
        managed = False


class SalesSetupDocument(models.Model):
    """MS SQL MAS.SalesSetupDocument for Sales Prefix, Sales Return Prefix, Unaccountable Prefix."""

    code = models.AutoField(primary_key=True, db_column="Code")
    no_generation_type = models.BooleanField(db_column="NoGenerationType", default=True)
    payment_type = models.BooleanField(db_column="PaymentType", default=False)
    tax_wise = models.BooleanField(db_column="TaxWise", default=False)
    month_wise = models.BooleanField(db_column="MonthWise", default=False)
    refresh_type = models.SmallIntegerField(db_column="RefreshType", default=2)
    entry_type = models.CharField(max_length=50, db_column="EntryType", null=True, blank=True)
    alternative = models.BooleanField(db_column="Alternative", default=False)
    location_code = models.IntegerField(db_column="LocationCode", default=4)

    class Meta:
        app_label = "textile"
        db_table = "SalesSetupDocument"
        managed = False


class SalesSetupDocumentDet(models.Model):
    """MS SQL MAS.SalesSetupDocumentDet for per-counter/system prefix rows."""

    order_id = models.AutoField(primary_key=True, db_column="OrderId")
    base_on_type = models.BooleanField(db_column="BaseOnType", default=True)
    company_code = models.IntegerField(db_column="CompanyCode", default=1)
    system_code = models.IntegerField(db_column="SystemCode", default=0)
    tax_type_code = models.IntegerField(db_column="TaxTypeCode", default=0)
    pay_type = models.CharField(max_length=25, db_column="PayType", null=True, blank=True)
    month_code = models.SmallIntegerField(db_column="MonthCode", default=0)
    prefix = models.CharField(max_length=25, db_column="Prefix", default="")
    no_length = models.SmallIntegerField(db_column="NoLength", default=6)
    seperator = models.CharField(max_length=10, db_column="Seperator", default="/")
    active = models.BooleanField(db_column="Active", default=True)
    last_no = models.IntegerField(db_column="Lastno", default=0)
    old_last_no = models.IntegerField(db_column="OldLastNo", default=0)
    entry_type = models.CharField(max_length=50, db_column="EntryType", null=True, blank=True)
    alternative = models.BooleanField(db_column="Alternative", default=False)
    setup_code = models.IntegerField(db_column="SetupCode", default=0)
    location_code = models.IntegerField(db_column="LocationCode", default=4)

    class Meta:
        app_label = "textile"
        db_table = "SalesSetupDocumentDet"
        managed = False


class SettlementSetupDocument(models.Model):
    """MS SQL MAS.SettlementSetupDocument for Setup -> Sales -> Settlement Prefix."""

    code = models.AutoField(primary_key=True, db_column="Code")
    no_generation_type = models.BooleanField(db_column="NoGenerationType", default=True)
    payment_type = models.BooleanField(db_column="PaymentType", default=False)
    tax_wise = models.BooleanField(db_column="TaxWise", default=False)
    month_wise = models.BooleanField(db_column="MonthWise", default=False)
    refresh_type = models.SmallIntegerField(db_column="RefreshType", default=2)
    entry_type = models.CharField(max_length=50, db_column="EntryType", null=True, blank=True)
    alternative = models.BooleanField(db_column="Alternative", default=False)
    location_code = models.IntegerField(db_column="LocationCode", default=4)

    class Meta:
        app_label = "textile"
        db_table = "SettlementSetupDocument"
        managed = False


class SettlementSetupDocumentDet(models.Model):
    """MS SQL MAS.SettlementSetupDocumentDet for Settlement Prefix rows."""

    order_id = models.AutoField(primary_key=True, db_column="OrderId")
    base_on_type = models.BooleanField(db_column="BaseOnType", default=True)
    company_code = models.IntegerField(db_column="CompanyCode", default=0)
    system_code = models.IntegerField(db_column="SystemCode", default=0)
    tax_type_code = models.IntegerField(db_column="TaxTypeCode", default=0)
    pay_type = models.CharField(max_length=25, db_column="PayType", null=True, blank=True)
    month_code = models.SmallIntegerField(db_column="MonthCode", default=0)
    prefix = models.CharField(max_length=25, db_column="Prefix", default="")
    no_length = models.SmallIntegerField(db_column="NoLength", default=6)
    seperator = models.CharField(max_length=10, db_column="Seperator", default="/")
    active = models.BooleanField(db_column="Active", default=True)
    last_no = models.IntegerField(db_column="Lastno", default=0)
    old_last_no = models.IntegerField(db_column="OldLastNo", default=0)
    entry_type = models.CharField(max_length=50, db_column="EntryType", null=True, blank=True)
    alternative = models.BooleanField(db_column="Alternative", default=False)
    setup_code = models.IntegerField(db_column="SetupCode", default=0)
    location_code = models.IntegerField(db_column="LocationCode", default=4)

    class Meta:
        app_label = "textile"
        db_table = "SettlementSetupDocumentDet"
        managed = False


class SchemeMas(models.Model):
    """MS SQL MAS.SchemeMas for Setup -> Sales -> Scheme Definition."""

    code = models.AutoField(primary_key=True, db_column="Code")
    name = models.CharField(max_length=50, db_column="Name")
    short_name = models.CharField(max_length=25, db_column="ShortName")
    valid_from = models.DateTimeField(db_column="ValidFrom", null=True, blank=True)
    valid_to = models.DateTimeField(db_column="ValidTo", null=True, blank=True)
    scheme_type = models.SmallIntegerField(db_column="SchemeType", default=1)
    qty_base_type = models.SmallIntegerField(db_column="QtyBaseType", default=1)
    happy_hours_type = models.SmallIntegerField(db_column="HappyHoursType", default=1)
    from_time = models.DateTimeField(db_column="FromTime", null=True, blank=True)
    to_time = models.DateTimeField(db_column="ToTime", null=True, blank=True)
    allowed_days = models.CharField(max_length=30, db_column="AllowedDays", null=True, blank=True, default="")
    applied_type = models.CharField(max_length=10, db_column="AppliedType", null=True, blank=True, default="State")
    active = models.BooleanField(db_column="Active", default=True)
    user_id = models.IntegerField(db_column="UserID", default=1)
    created_datetime = models.DateTimeField(db_column="CreatedDateTime", null=True, blank=True)
    allow_impose_discount = models.BooleanField(db_column="AllowImposeDiscount", default=False)

    class Meta:
        app_label = "textile"
        db_table = "SchemeMas"
        managed = False


class SchemeAllowedArea(models.Model):
    entry_order_id = models.IntegerField(primary_key=True, db_column="EntryOrderID")
    scheme_code = models.IntegerField(db_column="SchemeCode")
    entry_type = models.CharField(max_length=25, db_column="EntryType", null=True, blank=True)
    entry_type_code = models.IntegerField(db_column="EntryTypeCode", default=0)

    class Meta:
        app_label = "textile"
        db_table = "SchemeAllowedArea"
        managed = False


class SchemeDiscountDet(models.Model):
    entry_order_id = models.IntegerField(primary_key=True, db_column="EntryOrderID")
    scheme_code = models.IntegerField(db_column="SchemeCode")
    range_from = models.DecimalField(max_digits=18, decimal_places=5, db_column="RangeFrom", default=0)
    range_to = models.DecimalField(max_digits=18, decimal_places=5, db_column="RangeTo", default=0)
    discount_type = models.BooleanField(db_column="DiscountType", default=False)
    discount_per = models.DecimalField(max_digits=10, decimal_places=5, db_column="DiscountPer", default=0)
    discount_amt = models.DecimalField(max_digits=18, decimal_places=5, db_column="DiscountAmt", default=0)
    gift_voucher_code = models.IntegerField(db_column="GiftVoucherCode", default=0)
    product_code = models.IntegerField(db_column="ProductCode", default=0)
    item_category_code1 = models.IntegerField(db_column="ItemCategoryCode1", default=0)

    class Meta:
        app_label = "textile"
        db_table = "SchemeDiscountDet"
        managed = False


class SchemePaymentMode(models.Model):
    entry_order_id = models.IntegerField(primary_key=True, db_column="EntryOrderID")
    scheme_code = models.IntegerField(db_column="SchemeCode")
    payment_mode_code = models.IntegerField(db_column="PaymentModeCode", default=0)

    class Meta:
        app_label = "textile"
        db_table = "SchemePaymentMode"
        managed = False


class SchemeQtyBase(models.Model):
    entry_order_id = models.IntegerField(primary_key=True, db_column="EntryOrderID")
    scheme_code = models.IntegerField(db_column="SchemeCode")
    buy_item_qty = models.DecimalField(max_digits=18, decimal_places=5, db_column="BuyItemQty", default=0)
    offer_item_qty = models.DecimalField(max_digits=18, decimal_places=5, db_column="OfferItemQty", default=0)
    allow_discount_item = models.BooleanField(db_column="AllowDiscountItem", default=False)
    last_item_discount_per = models.DecimalField(
        max_digits=10, decimal_places=5, db_column="LastItemDiscountPer", default=0
    )
    product_code = models.IntegerField(db_column="ProductCode", default=0)
    item_category_code1 = models.IntegerField(db_column="ItemCategoryCode1", default=0)
    discount_per = models.DecimalField(max_digits=18, decimal_places=5, db_column="DiscountPer", default=0)
    discount_amount = models.DecimalField(max_digits=18, decimal_places=5, db_column="DiscountAmount", default=0)
    sales_rate = models.DecimalField(max_digits=18, decimal_places=5, db_column="SalesRate", default=0)
    range_from = models.DecimalField(max_digits=18, decimal_places=2, db_column="RangeFrom", default=0)
    range_to = models.DecimalField(max_digits=18, decimal_places=2, db_column="RangeTo", default=0)
    above_qty = models.SmallIntegerField(db_column="AboveQty", default=0)

    class Meta:
        app_label = "textile"
        db_table = "SchemeQtyBase"
        managed = False


class CommissionSetup(models.Model):
    """MS SQL MAS.CommissionSetup for Setup -> Sales -> Employee Commision."""

    commision_type = models.SmallIntegerField(primary_key=True, db_column="CommisionType", default=1)
    round_off_option = models.SmallIntegerField(db_column="RoundOffOption", default=2)

    class Meta:
        app_label = "textile"
        db_table = "CommissionSetup"
        managed = False


class DenominationSetupMas(models.Model):
    """MS SQL MAS.DenominationSetupMas for Setup -> Sales -> Denomination Setup."""

    code = models.AutoField(primary_key=True, db_column="Code")
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    counter_type = models.SmallIntegerField(db_column="CounterType", default=0)
    particulars = models.DecimalField(max_digits=18, decimal_places=5, db_column="Particulars", default=0)
    selected = models.SmallIntegerField(db_column="Selected", default=0)
    entry_order_id = models.IntegerField(db_column="EntryOrderID", default=-1)
    user_id = models.IntegerField(db_column="UserID", default=1)
    created_datetime = models.DateTimeField(db_column="CreatedDateTime", null=True, blank=True)

    class Meta:
        app_label = "textile"
        db_table = "DenominationSetupMas"
        managed = False


class LocationBasedIncentiveMas(models.Model):
    """MS SQL MAS.LocationBasedIncentiveMas (21 cols) for Setup -> Sales -> Location Based Incentive."""

    entry_order_id = models.AutoField(primary_key=True, db_column="EntryOrderID")
    location_code = models.IntegerField(db_column="LocationCode", null=True, blank=True, default=4)
    product_code = models.IntegerField(db_column="ProductCode", default=0)
    entry_type = models.CharField(max_length=10, db_column="EntryType", null=True, blank=True, default="P")
    incentive_qty_based = models.SmallIntegerField(db_column="IncentiveQtyBased", default=0)
    range_from = models.DecimalField(max_digits=18, decimal_places=5, db_column="RangeFrom", default=0)
    range_to = models.DecimalField(max_digits=18, decimal_places=5, db_column="RangeTo", default=0)
    incentive_percentage = models.DecimalField(
        max_digits=10, decimal_places=5, db_column="IncentivePercentage", default=0
    )
    incentive_amount = models.DecimalField(
        max_digits=18, decimal_places=5, db_column="IncentiveAmount", default=0
    )
    employee_code = models.IntegerField(db_column="EmployeeCode", null=True, blank=True, default=0)
    item_category_code1 = models.IntegerField(db_column="ItemCategoryCode1", default=0)
    item_category_code2 = models.IntegerField(db_column="ItemCategoryCode2", default=0)
    item_category_code3 = models.IntegerField(db_column="ItemCategoryCode3", default=0)
    item_category_code4 = models.IntegerField(db_column="ItemCategoryCode4", default=0)
    item_category_code5 = models.IntegerField(db_column="ItemCategoryCode5", default=0)
    item_category_code6 = models.IntegerField(db_column="ItemCategoryCode6", default=0)
    item_category_code7 = models.IntegerField(db_column="ItemCategoryCode7", default=0)
    item_category_code8 = models.IntegerField(db_column="ItemCategoryCode8", default=0)
    item_category_code9 = models.IntegerField(db_column="ItemCategoryCode9", default=0)
    item_category_code10 = models.IntegerField(db_column="ItemCategoryCode10", default=0)
    incentive_rate_based = models.BooleanField(db_column="IncentiveRateBased", default=False)

    class Meta:
        app_label = "textile"
        db_table = "LocationBasedIncentiveMas"
        managed = False
