# backend/ssretails/textile/serializers/Reports/sales_statements.py
"""
Serializers Layer: Reports — Sales Statements Suite (8 Components)
Validates filter parameters and formats tabular query/SP responses.
"""
from rest_framework import serializers


class MultiViewFilterSerializer(serializers.Serializer):
    """
    Validates parameters for executing SPMULTIVIEW.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    company_code = serializers.IntegerField(required=False, default=1)
    location_code = serializers.IntegerField(required=False, default=1)
    mode = serializers.IntegerField(required=False, default=0)
    columns = serializers.DictField(required=False, default=dict)


class ConsolidateCounterBillFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Consolidate Counter Bill Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)
    cashier_name = serializers.CharField(required=False, allow_blank=True, default='')
    user_name = serializers.CharField(required=False, allow_blank=True, default='')
    product_wise = serializers.BooleanField(required=False, default=False)
    with_settlement = serializers.BooleanField(required=False, default=False)


class ConsolidateSystemBillFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Consolidate System Bill Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    system_name = serializers.CharField(required=False, allow_blank=True, default='')
    group_by = serializers.ChoiceField(
        choices=['System Wise', 'Counter Wise', 'User Wise'],
        default='System Wise'
    )
    cancel = serializers.BooleanField(required=False, default=False)


class SalesMultiColumnFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Sales Multi-Column Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)
    system_name = serializers.CharField(required=False, allow_blank=True, default='')
    option_type = serializers.CharField(required=False, default='Multi Column')
    system_wise_sales = serializers.BooleanField(required=False, default=False)
    counter_wise = serializers.BooleanField(required=False, default=True)
    only_settled_bill = serializers.BooleanField(required=False, default=False)
    group_bill_based = serializers.BooleanField(required=False, default=False)


class TotalSalesFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Total Sales Report.
    """
    record_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)


class DateWiseSalesRegisterFilterSerializer(serializers.Serializer):
    """
    Validates parameters for DateWise Sales Register.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)
    file_path = serializers.CharField(required=False, allow_blank=True, default='')
    backup = serializers.BooleanField(required=False, default=False)
    remove_print_date = serializers.BooleanField(required=False, default=False)
    group_bill = serializers.BooleanField(required=False, default=False)


class SectionWiseSalesFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Section-Wise Sales Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)
    section_code = serializers.IntegerField(required=False, default=0)
    summary = serializers.BooleanField(required=False, default=False)
    for_thermal = serializers.BooleanField(required=False, default=True)


class DailySalesFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Daily Sales Report.
    """
    sales_date = serializers.CharField(required=True)
    rate_wise = serializers.BooleanField(required=False, default=False)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)
    user_name = serializers.CharField(required=False, allow_blank=True, default='')
    bill_pass = serializers.BooleanField(required=False, default=False)
    bill_pass_other_format = serializers.BooleanField(required=False, default=False)


class CounterSectionSalesFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Counter-Section Sales 1 Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    counter_code = serializers.IntegerField(required=False, default=0)


class DaywiseProfitFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Daywise Profit Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)


class FloorWiseSalesFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Floor Wise Sales Summary.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    by_counter = serializers.BooleanField(required=False, default=False)
    by_floor = serializers.BooleanField(required=False, default=False)
    by_totamt = serializers.BooleanField(required=False, default=False)
    selected_floors = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        default=list
    )


class CombinedSummaryFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Combined Summary Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    by_counter = serializers.BooleanField(required=False, default=False)
    by_system = serializers.BooleanField(required=False, default=False)
    by_settlement = serializers.BooleanField(required=False, default=True)


class StatusReportFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Status Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    mode = serializers.ChoiceField(choices=['View', 'Print', 'Both'], default='View')


class EmployeeTargetFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Employee Target Report.
    """
    old_from_date = serializers.CharField(required=True)
    old_to_date = serializers.CharField(required=True)
    current_from_date = serializers.CharField(required=True)
    current_to_date = serializers.CharField(required=True)
    company_code = serializers.IntegerField(required=False, default=0)
    floor_code = serializers.IntegerField(required=False, default=0)
    section_code = serializers.IntegerField(required=False, default=0)
    ratio = serializers.DecimalField(max_digits=10, decimal_places=4, required=False, default=1.0)


class ProfitLossFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Profit Loss Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    section_code = serializers.IntegerField(required=False, default=0)
    product_name = serializers.CharField(required=False, allow_blank=True, default='')
    mode = serializers.ChoiceField(choices=['Cost > Sales', 'Sales > Cost', 'Both'], default='Both')


class MonthwiseSalesFilterSerializer(serializers.Serializer):
    """
    Validates parameters for MonthWise Sales Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    section_code = serializers.IntegerField(required=False, default=0)


class BillWiseReferenceFilterSerializer(serializers.Serializer):
    """
    Validates parameters for Bill Wise Reference Report.
    """
    from_date = serializers.CharField(required=True)
    to_date = serializers.CharField(required=True)
    location_code = serializers.IntegerField(required=False, default=1)
    company_code = serializers.IntegerField(required=False, default=0)
    system_name = serializers.CharField(required=False, allow_blank=True, default='')
    salesman_code = serializers.IntegerField(required=False, default=0)
    product_name = serializers.CharField(required=False, allow_blank=True, default='')
    mode = serializers.ChoiceField(
        choices=['LastBit Sales', 'Discount Sales', 'Loyalty Sales'],
        default='LastBit Sales'
    )
    summary = serializers.BooleanField(required=False, default=False)
    group_billno_wise = serializers.BooleanField(required=False, default=False)
