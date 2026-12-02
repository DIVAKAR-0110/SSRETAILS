from rest_framework import serializers

# 1. Stock Transfer Report Serializers
class StockTransferFilterSerializer(serializers.Serializer):
    report_type = serializers.CharField(default='Outward')
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    from_location_code = serializers.IntegerField(required=False, allow_null=True)
    to_location_code = serializers.IntegerField(required=False, allow_null=True)
    status_type = serializers.CharField(default='Active')  # Active, Canceled, Both
    remove_cost = serializers.BooleanField(default=False)
    pending_list = serializers.BooleanField(default=False)
    purchase_no_wise = serializers.BooleanField(default=False)
    grid_detail = serializers.BooleanField(default=False)
    without_barcode = serializers.BooleanField(default=False)
    sales_rate = serializers.BooleanField(default=False)

class StockTransferRowSerializer(serializers.Serializer):
    from_location = serializers.CharField(default='')
    to_location = serializers.CharField(default='')
    entry_no = serializers.CharField(default='')
    entry_date = serializers.CharField(default='')
    qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    posted_by = serializers.CharField(default='')


# 2. STN Document Report Serializers
class STNDocumentFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    from_location_code = serializers.IntegerField(required=False, allow_null=True)
    to_location_code = serializers.IntegerField(required=False, allow_null=True)
    filter_type = serializers.CharField(default='STN')  # Barcode, STN, Purchase
    comp = serializers.BooleanField(default=False)
    purchase_no = serializers.CharField(required=False, allow_blank=True, default='')

class STNDocumentRowSerializer(serializers.Serializer):
    entry_no = serializers.CharField(default='')
    entry_date = serializers.CharField(default='')
    from_location = serializers.CharField(default='')
    to_location = serializers.CharField(default='')
    barcode = serializers.CharField(default='')
    particulars = serializers.CharField(default='')
    qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    rate = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)


# 3. Stock Inward Verification Report Serializers
class StockInwardVerificationFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    from_location_code = serializers.IntegerField(required=False, allow_null=True)
    stock_inward_no = serializers.CharField(required=False, allow_blank=True, default='')
    to_print_address = serializers.BooleanField(default=False)

class StockInwardVerificationRowSerializer(serializers.Serializer):
    mas_entry_id = serializers.CharField(default='')
    stn_entry_id = serializers.CharField(default='')
    entry_no = serializers.CharField(default='')
    entry_date = serializers.CharField(default='')
    inward_no = serializers.CharField(default='')
    inward_date = serializers.CharField(default='')
    received_qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    scanned_qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    missing_qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    extra_qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    cancel = serializers.IntegerField(default=0)


# 4. Manual Stock Transfer Report Serializers
class ManualStockTransferFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    from_location_code = serializers.IntegerField(required=False, allow_null=True)
    to_location_code = serializers.IntegerField(required=False, allow_null=True)
    entry_no = serializers.CharField(required=False, allow_blank=True, default='')
    cancel = serializers.BooleanField(default=False)

class ManualStockTransferRowSerializer(serializers.Serializer):
    from_location_name = serializers.CharField(default='')
    to_location_name = serializers.CharField(default='')
    entry_no = serializers.CharField(default='')
    entry_date = serializers.CharField(default='')
    mtrs = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    rate = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)


# 5. Return Bill Copy Report Serializers
class ReturnBillCopyFilterSerializer(serializers.Serializer):
    bill_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    counter_code = serializers.IntegerField(required=False, allow_null=True)
    system_code = serializers.IntegerField(required=False, allow_null=True)
    bill_no = serializers.CharField(required=False, allow_blank=True, default='')
    print_function = serializers.CharField(required=False, allow_blank=True, default='')

class ReturnBillCopyRowSerializer(serializers.Serializer):
    entry_id = serializers.CharField(default='')
    entry_no = serializers.CharField(default='')
    entry_date = serializers.CharField(default='')
    barcode = serializers.CharField(default='')
    description = serializers.CharField(default='')
    qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    rate = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    amount = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    salesman = serializers.CharField(default='')
    counter = serializers.CharField(default='')
    user_name = serializers.CharField(default='')


# 6. Sales Return Bill Wise Report Serializers
class SalesReturnBillWiseFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    view_option = serializers.CharField(default='Multi Column')  # Multi Column, Single Column, Only Cancel, WithCancel
    return_option = serializers.CharField(default='All')          # All, Return to Sales, Return not to Sale

class SalesReturnBillWiseRowSerializer(serializers.Serializer):
    entry_no = serializers.CharField(default='')
    amount = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    entry_date = serializers.CharField(default='')
    is_cancel = serializers.BooleanField(default=False)


# 7. Sales Return Register Report Serializers
class SalesReturnRegisterFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    company_code = serializers.IntegerField(required=False, allow_null=True)
    from_range = serializers.CharField(required=False, allow_blank=True, default='')
    to_range = serializers.CharField(required=False, allow_blank=True, default='')
    report_option = serializers.CharField(default='All Sales Return')
    tax = serializers.BooleanField(default=True)

class SalesReturnRegisterRowSerializer(serializers.Serializer):
    r_bill_no = serializers.CharField(default='')
    particulars = serializers.CharField(default='')
    qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    rate = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    employee_name = serializers.CharField(default='')
    tax_amt = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    is_cancel = serializers.BooleanField(default=False)


# 8. Sales Return Verification Report Serializers
class SalesReturnVerificationFilterSerializer(serializers.Serializer):
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    location_code = serializers.IntegerField(required=False, allow_null=True)
    verification_type = serializers.CharField(default='All')  # All, Verified, Verified but not Returned, Returned but not Verified, Difference Only
    item_type = serializers.CharField(default='Both')          # Pcs, Fabrics, Both
    summary = serializers.BooleanField(default=False)

class SalesReturnVerificationRowSerializer(serializers.Serializer):
    barcode = serializers.CharField(default='')
    particulars = serializers.CharField(default='')
    return_qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    verified_qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    difference_qty = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    return_date = serializers.CharField(default='')
    verified_date = serializers.CharField(default='')
    status = serializers.CharField(default='')


# 9. Sticker Printing Report Serializers
class StickerPrintingFilterSerializer(serializers.Serializer):
    print_mode = serializers.CharField(default='Manual')  # Manual, Invoice
    printer_port = serializers.CharField(default='LPT1')
    location_code = serializers.IntegerField(required=False, allow_null=True)
    from_date = serializers.DateField(required=False, allow_null=True)
    to_date = serializers.DateField(required=False, allow_null=True)
    print_type = serializers.CharField(default='Entry')    # Entry, Barcode
    entry_prefix = serializers.CharField(default='PUR')
    entry_no = serializers.CharField(required=False, allow_blank=True, default='')
    supplier = serializers.CharField(required=False, allow_blank=True, default='')
    from_barcode = serializers.CharField(required=False, allow_blank=True, default='')
    to_barcode = serializers.CharField(required=False, allow_blank=True, default='')

class StickerPrintingRowSerializer(serializers.Serializer):
    id = serializers.IntegerField(default=1)
    barcode = serializers.CharField(default='')
    product = serializers.CharField(default='')
    item = serializers.CharField(default='')
    cost = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    rate = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    sd_percent = serializers.DecimalField(max_digits=10, decimal_places=2, default=0)
    sd_rate = serializers.DecimalField(max_digits=18, decimal_places=2, default=0)
    design_no = serializers.CharField(default='')
    no_of_stickers = serializers.IntegerField(default=1)
    print = serializers.BooleanField(default=True)
    category1 = serializers.CharField(default='')
    category2 = serializers.CharField(default='')
    category3 = serializers.CharField(default='')
    category4 = serializers.CharField(default='')
    category6 = serializers.CharField(default='')


# 10. Employee Sticker Report Serializers
class EmployeeStickerFilterSerializer(serializers.Serializer):
    sticker_type = serializers.CharField(default='Employee')  # Employee, Customer, Supplier, Agent
    select_all = serializers.BooleanField(default=False)
    no_of_stickers = serializers.IntegerField(default=0)
    department_code = serializers.IntegerField(required=False, allow_null=True)
    entity_code = serializers.IntegerField(required=False, allow_null=True)

class EmployeeStickerRowSerializer(serializers.Serializer):
    entity_name = serializers.CharField(default='')
    entity_no = serializers.CharField(default='')
    address1 = serializers.CharField(default='')
    address2 = serializers.CharField(default='')
    city = serializers.CharField(default='')
    state = serializers.CharField(default='')
    phone_no = serializers.CharField(default='')
    mobile = serializers.CharField(default='')
    pincode = serializers.CharField(default='')
    qty = serializers.IntegerField(default=1)
    print = serializers.BooleanField(default=True)
