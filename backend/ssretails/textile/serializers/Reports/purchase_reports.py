from rest_framework import serializers

class PurchaseFilterSerializer(serializers.Serializer):
    from_date = serializers.CharField(required=False, allow_blank=True, default="")
    to_date = serializers.CharField(required=False, allow_blank=True, default="")
    location = serializers.CharField(required=False, allow_blank=True, default="")
    supplier = serializers.CharField(required=False, allow_blank=True, default="")
    company = serializers.CharField(required=False, allow_blank=True, default="")
    tax = serializers.CharField(required=False, allow_blank=True, default="")
    purchase_type = serializers.CharField(required=False, allow_blank=True, default="")
    type = serializers.CharField(required=False, default="active") # active, canceled, both
    dc = serializers.BooleanField(required=False, default=False)
    temp_report = serializers.BooleanField(required=False, default=False)
    details = serializers.BooleanField(required=False, default=False)
    brand_report = serializers.BooleanField(required=False, default=False)

class PurchaseReturnFilterSerializer(serializers.Serializer):
    from_date = serializers.CharField(required=False, allow_blank=True, default="")
    to_date = serializers.CharField(required=False, allow_blank=True, default="")
    location = serializers.CharField(required=False, allow_blank=True, default="")
    sup_group = serializers.CharField(required=False, allow_blank=True, default="")
    supplier = serializers.CharField(required=False, allow_blank=True, default="")
    agent = serializers.CharField(required=False, allow_blank=True, default="")
    dc = serializers.BooleanField(required=False, default=False)
    company = serializers.CharField(required=False, allow_blank=True, default="")
    type = serializers.CharField(required=False, default="active") # active, canceled, both

class PurchaseTaxwiseFilterSerializer(serializers.Serializer):
    from_date = serializers.CharField(required=False, allow_blank=True, default="")
    to_date = serializers.CharField(required=False, allow_blank=True, default="")
    location = serializers.CharField(required=False, allow_blank=True, default="")
    company = serializers.CharField(required=False, allow_blank=True, default="")
    supplier = serializers.CharField(required=False, allow_blank=True, default="")
    tax = serializers.CharField(required=False, allow_blank=True, default="")
    option = serializers.CharField(required=False, default="purchase") # purchase, purchase_return, both

class CreditDebitRateDiffFilterSerializer(serializers.Serializer):
    from_date = serializers.CharField(required=False, allow_blank=True, default="")
    to_date = serializers.CharField(required=False, allow_blank=True, default="")
    location = serializers.CharField(required=False, allow_blank=True, default="")
    company = serializers.CharField(required=False, allow_blank=True, default="")
    supplier = serializers.CharField(required=False, allow_blank=True, default="")
    entry_no = serializers.CharField(required=False, allow_blank=True, default="")
    note_type = serializers.CharField(required=False, default="debit") # debit, credit, rate_diff
    tax_wise = serializers.BooleanField(required=False, default=False)
    without_barcode = serializers.BooleanField(required=False, default=False)
    condence_mode_print = serializers.BooleanField(required=False, default=False)

class CreditDebitRateDiffSummaryFilterSerializer(serializers.Serializer):
    from_date = serializers.CharField(required=False, allow_blank=True, default="")
    to_date = serializers.CharField(required=False, allow_blank=True, default="")
    location = serializers.CharField(required=False, allow_blank=True, default="")
    company = serializers.CharField(required=False, allow_blank=True, default="")
    supplier = serializers.CharField(required=False, allow_blank=True, default="")
    note_type = serializers.CharField(required=False, default="debit") # debit, credit, rate_diff, all

class PurchaseSummaryFilterSerializer(serializers.Serializer):
    from_date = serializers.CharField(required=False, allow_blank=True, default="")
    to_date = serializers.CharField(required=False, allow_blank=True, default="")
    location = serializers.CharField(required=False, allow_blank=True, default="")
    company = serializers.CharField(required=False, allow_blank=True, default="")
    supplier = serializers.CharField(required=False, allow_blank=True, default="")
    detail = serializers.BooleanField(required=False, default=False)
    allow_partial = serializers.BooleanField(required=False, default=False)
    cancel = serializers.BooleanField(required=False, default=False)

class PurchaseAnalysisFilterSerializer(serializers.Serializer):
    template_name = serializers.CharField(required=False, allow_blank=True, default="")
    sales_date_range = serializers.BooleanField(required=False, default=False)
    filteration_details = serializers.BooleanField(required=False, default=False)
    column_priority_details = serializers.BooleanField(required=False, default=False)
    row_priority_details = serializers.BooleanField(required=False, default=False)
    qty_details = serializers.BooleanField(required=False, default=False)

class PurchaseStatementFilterSerializer(serializers.Serializer):
    from_date = serializers.CharField(required=False, allow_blank=True, default="")
    to_date = serializers.CharField(required=False, allow_blank=True, default="")
    location = serializers.CharField(required=False, allow_blank=True, default="")
    pattern = serializers.CharField(required=False, allow_blank=True, default="")
    item_type = serializers.CharField(required=False, allow_blank=True, default="")
    color = serializers.CharField(required=False, allow_blank=True, default="")
    product = serializers.CharField(required=False, allow_blank=True, default="")
    hsn_code = serializers.CharField(required=False, allow_blank=True, default="")
    item = serializers.CharField(required=False, allow_blank=True, default="")
    floor = serializers.CharField(required=False, allow_blank=True, default="")
    company = serializers.CharField(required=False, allow_blank=True, default="")
    section = serializers.CharField(required=False, allow_blank=True, default="")
    supplier = serializers.CharField(required=False, allow_blank=True, default="")
    section_group = serializers.CharField(required=False, allow_blank=True, default="")
    tax_type = serializers.CharField(required=False, allow_blank=True, default="")
    size_order = serializers.CharField(required=False, allow_blank=True, default="")
    brand = serializers.CharField(required=False, allow_blank=True, default="")
    purchase_type = serializers.CharField(required=False, allow_blank=True, default="")
    type = serializers.CharField(required=False, allow_blank=True, default="")
    style = serializers.CharField(required=False, allow_blank=True, default="")
    pur_range_from = serializers.CharField(required=False, allow_blank=True, default="")
    pur_range_to = serializers.CharField(required=False, allow_blank=True, default="")
    selected_headers = serializers.ListField(child=serializers.CharField(), required=False, default=list)

class BillPassFilterSerializer(serializers.Serializer):
    from_date = serializers.CharField(required=False, allow_blank=True, default="")
    to_date = serializers.CharField(required=False, allow_blank=True, default="")
    location = serializers.CharField(required=False, allow_blank=True, default="")
    company = serializers.CharField(required=False, allow_blank=True, default="")
    mgmt = serializers.CharField(required=False, allow_blank=True, default="")
    supplier = serializers.CharField(required=False, allow_blank=True, default="")
    section = serializers.CharField(required=False, allow_blank=True, default="")
    product = serializers.CharField(required=False, allow_blank=True, default="")

class PurchaseDueDateSummaryFilterSerializer(serializers.Serializer):
    location = serializers.CharField(required=False, allow_blank=True, default="")
    company = serializers.CharField(required=False, allow_blank=True, default="")
    supplier = serializers.CharField(required=False, allow_blank=True, default="")
    sup_city = serializers.CharField(required=False, allow_blank=True, default="")
    item_category_mas7 = serializers.CharField(required=False, allow_blank=True, default="")
    due_days_from = serializers.IntegerField(required=False, default=0)
    due_days_to = serializers.IntegerField(required=False, default=0)
