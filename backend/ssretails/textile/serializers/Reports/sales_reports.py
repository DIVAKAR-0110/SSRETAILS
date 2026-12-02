# backend/ssretails/textile/serializers/reports/sales_reports.py
"""
Serializers Layer: Reports — Sales (Bill Copy), Loyalty, & Approvals Suite
Provides data validation and output serialization matching MS SQL Server attributes.
"""
from rest_framework import serializers


class BillCopyFilterSerializer(serializers.Serializer):
    """
    Validates parameters for fetching bill copy and executing SPPRINTSALESBILLCOPY.
    """
    bill_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=1)
    counter_code = serializers.IntegerField(required=False, default=0)
    system_name = serializers.CharField(required=False, allow_blank=True, default='')
    bill_no = serializers.CharField(required=False, allow_blank=True, default='')
    print_function = serializers.CharField(required=False, allow_blank=True, default='')
    mode = serializers.IntegerField(required=False, default=0)


class LoyaltySalesFilterSerializer(serializers.Serializer):
    """
    Validates filtering parameters for Loyalty Sales Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    customer_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)
    system_name = serializers.CharField(required=False, allow_blank=True, default='')
    card_type = serializers.CharField(required=False, allow_blank=True, default='')
    loyalty_slab = serializers.ChoiceField(choices=['Points', 'Amount', 'Products'], default='Points')
    is_summary = serializers.BooleanField(required=False, default=False)
    on_group_bill_no = serializers.BooleanField(required=False, default=False)
    only_customer_report = serializers.BooleanField(required=False, default=False)
    issued_cards = serializers.BooleanField(required=False, default=False)
    merged = serializers.BooleanField(required=False, default=False)
    cancelled = serializers.BooleanField(required=False, default=False)
    frequent = serializers.BooleanField(required=False, default=False)
    card_history = serializers.CharField(required=False, allow_blank=True, default='')
    card_address = serializers.CharField(required=False, allow_blank=True, default='')


class ManualRedemptionFilterSerializer(serializers.Serializer):
    """
    Validates filtering parameters for Manual & Redemption Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    company_code = serializers.IntegerField(required=False, default=0)
    report_type = serializers.ChoiceField(
        choices=['Redemption', 'Manual', 'Settlement', 'Company Wise'],
        default='Redemption'
    )
    cancel = serializers.BooleanField(required=False, default=False)
    summary = serializers.BooleanField(required=False, default=False)


class DailyLoyaltyFilterSerializer(serializers.Serializer):
    """
    Validates filtering parameters for Daily Loyalty Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    customer_code = serializers.IntegerField(required=False, default=0)


class SalesApprovalFilterSerializer(serializers.Serializer):
    """
    Validates filtering parameters for Sales Approval & Return Reports.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    customer_code = serializers.IntegerField(required=False, default=0)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    category_code = serializers.IntegerField(required=False, default=0)
    print_function = serializers.CharField(required=False, allow_blank=True, default='')
    invoice_no = serializers.CharField(required=False, allow_blank=True, default='')
    invoice_format = serializers.BooleanField(required=False, default=False)
    bill = serializers.BooleanField(required=False, default=False)
    approval_pending = serializers.BooleanField(required=False, default=False)
    detail_view = serializers.BooleanField(required=False, default=False)
    discount_rate_based = serializers.BooleanField(required=False, default=False)


class SalesApprovalStatementFilterSerializer(serializers.Serializer):
    """
    Validates 20 filter parameters and dynamic header column projections.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=0)
    item_type_code = serializers.IntegerField(required=False, default=0)
    product_code = serializers.IntegerField(required=False, default=0)
    item_code = serializers.IntegerField(required=False, default=0)
    company_code = serializers.IntegerField(required=False, default=0)
    supplier_code = serializers.IntegerField(required=False, default=0)
    tax_type_code = serializers.IntegerField(required=False, default=0)
    brand_code = serializers.IntegerField(required=False, default=0)
    type_code = serializers.IntegerField(required=False, default=0)
    style_code = serializers.IntegerField(required=False, default=0)
    pattern_code = serializers.IntegerField(required=False, default=0)
    color_code = serializers.IntegerField(required=False, default=0)
    hsn_code = serializers.IntegerField(required=False, default=0)
    floor_code = serializers.IntegerField(required=False, default=0)
    section_code = serializers.IntegerField(required=False, default=0)
    section_group_code = serializers.IntegerField(required=False, default=0)
    size_order_code = serializers.IntegerField(required=False, default=0)
    pur_range_from = serializers.CharField(required=False, allow_blank=True, default='')
    pur_range_to = serializers.CharField(required=False, allow_blank=True, default='')
    headers = serializers.DictField(required=False, default=dict)
