# backend/ssretails/textile/serializers/Reports/tax_discount_reports.py
"""
Serializers Layer: Reports -> Sales -> Tax & Discount Reports (11 Components)
Strict MS SQL Server attribute type validations.
"""
from rest_framework import serializers


class ESalesFilterSerializer(serializers.Serializer):
    """
    Validates parameters for E-Sales Report (connected to SPESALESREPORT).
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=1)
    month_view = serializers.BooleanField(required=False, default=False)


class SalesTaxwiseFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Sales Taxwise Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)
    sales_invoice_cash = serializers.BooleanField(required=False, default=False)
    sales_invoice = serializers.BooleanField(required=False, default=False)
    tax_split = serializers.BooleanField(required=False, default=False)
    tax_only = serializers.BooleanField(required=False, default=False)
    single_column = serializers.BooleanField(required=False, default=False)
    condense = serializers.BooleanField(required=False, default=False)
    remove_print_date = serializers.BooleanField(required=False, default=False)
    tax_details = serializers.BooleanField(required=False, default=False)
    file_path = serializers.CharField(required=False, allow_blank=True, default='')


class CounterwiseTaxFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Counterwise Tax Report.
    """
    entry_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    counter_code = serializers.IntegerField(required=False, default=0)
    tax_code = serializers.IntegerField(required=False, default=0)
    company_code = serializers.IntegerField(required=False, default=0)
    tax_split = serializers.BooleanField(required=False, default=False)
    settlement_summary = serializers.BooleanField(required=False, default=False)


class ProductwiseSalesTaxFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Productwise Sales Tax Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    company_code = serializers.IntegerField(required=False, default=0)
    product_name = serializers.CharField(required=False, allow_blank=True, default='')
    location_code = serializers.IntegerField(required=False, default=1)
    tax_code = serializers.IntegerField(required=False, default=0)
    summary = serializers.BooleanField(required=False, default=False)
    sales_invoice = serializers.BooleanField(required=False, default=False)


class MonthwiseSalesTaxFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Month Wise Sales Tax Report.
    """
    month_str = serializers.CharField(required=True)  # e.g. "2025-08" or "Aug/2025"
    company_code = serializers.IntegerField(required=False, default=0)
    location_code = serializers.IntegerField(required=False, default=1)
    counter_code = serializers.IntegerField(required=False, default=0)
    tax_split = serializers.BooleanField(required=False, default=False)
    round_off = serializers.BooleanField(required=False, default=False)
    print_new_format = serializers.BooleanField(required=False, default=False)


class GSTTaxFilterSerializer(serializers.Serializer):
    """
    Validates parameters for GST Tax Report.
    """
    report_type = serializers.ChoiceField(choices=['Date Wise', 'Month wise'], default='Date Wise')
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    date_val = serializers.CharField(required=True)
    counter_code = serializers.IntegerField(required=False, default=0)
    tax_split = serializers.BooleanField(required=False, default=False)
    tax_only = serializers.BooleanField(required=False, default=False)
    cash_and_card = serializers.BooleanField(required=False, default=False)


class GSTR1FilterSerializer(serializers.Serializer):
    """
    Validates parameters for GST R 1 Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=1)
    product_name = serializers.CharField(required=False, allow_blank=True, default='')
    hsn_summary = serializers.BooleanField(required=False, default=False)
    purchase_type = serializers.CharField(required=False, allow_blank=True, default='')
    hsn_code = serializers.CharField(required=False, allow_blank=True, default='')
    item_category = serializers.CharField(required=False, allow_blank=True, default='')
    is_purchase = serializers.BooleanField(required=False, default=False)
    is_sales = serializers.BooleanField(required=False, default=True)
    is_sales_invoice = serializers.BooleanField(required=False, default=False)
    is_sales_invoice_return = serializers.BooleanField(required=False, default=False)


class EInvoiceBillFilterSerializer(serializers.Serializer):
    """
    Validates parameters for eINVOICE BILL (Sales - Detail Report).
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    company_code = serializers.IntegerField(required=False, default=1)
    location_code = serializers.IntegerField(required=False, default=1)
    customer_name = serializers.CharField(required=False, allow_blank=True, default='')
    invoice_type = serializers.ChoiceField(choices=['All', 'Retail', 'WholeSale', 'WH RETURN'], default='All')
    summary = serializers.BooleanField(required=False, default=False)
    file_path = serializers.CharField(required=False, allow_blank=True, default='')


class SalesDiscountFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Sales Discount Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)
    discount_type = serializers.ChoiceField(
        choices=['All', 'Sales Discount', 'Fixed Discount', 'Loyalty Discount', 'Final Discount'],
        default='All'
    )
    affected_discount = serializers.BooleanField(required=False, default=False)


class FinalDiscountFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Final Discount Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)


class DiscountVerificationFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Sales Discount Verification Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=1)
    counter_code = serializers.IntegerField(required=False, default=0)
    employee_code = serializers.IntegerField(required=False, default=0)
    disc_per = serializers.DecimalField(max_digits=5, decimal_places=2, required=False, default=0.0)
    bill_detail = serializers.BooleanField(required=False, default=False)
    biller_report = serializers.BooleanField(required=False, default=False)
    manual_report = serializers.BooleanField(required=False, default=False)
    discount_type_filter = serializers.BooleanField(required=False, default=False)
