# backend/ssretails/textile/models/transaction/purchase.py
"""
Models Layer: Purchase Suite
Maps MS SQL Server tables for Purchase Entry, Purchase Return,
Credit/Debit/Rate Difference, and Festival Offer/Bit Conversion.
"""
from django.db import models


# ==============================================================================
# 1. Purchase Entry & Updation Models
# ==============================================================================
class TransPurchaseMas(models.Model):
    """
    Purchase Master
    Maps to Trans_Purchase_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode')
    company_code = models.IntegerField(db_column='CompanyCode', default=1)
    purchase_type = models.IntegerField(db_column='PurchaseType', default=1)
    entry_type = models.CharField(db_column='EntryType', max_length=35, default='DIRECT', blank=True, null=True)
    ref_entry_id = models.CharField(db_column='RefEntryID', max_length=30, blank=True, null=True)
    supplier_code = models.IntegerField(db_column='SupplierCode')
    sub_supplier_code = models.IntegerField(db_column='SubSupplierCode', default=0)
    inv_no = models.CharField(db_column='InvNo', max_length=50, blank=True, null=True)
    inv_date = models.DateTimeField(db_column='InvDate', blank=True, null=True)
    due_date = models.DateTimeField(db_column='DueDate', blank=True, null=True)
    dc_exists = models.BooleanField(db_column='DCExists', default=False)
    dc_no = models.CharField(db_column='DCno', max_length=50, blank=True, null=True)
    dc_date = models.DateTimeField(db_column='DCDate', blank=True, null=True)
    agent_code = models.IntegerField(db_column='AgentCode', default=0)
    agent_comm_per = models.DecimalField(db_column='AgentCommPer', max_digits=10, decimal_places=5, default=0)
    allow_row_discount = models.BooleanField(db_column='AllowRowDiscount', default=False)
    group_bill_exists = models.BooleanField(db_column='GroupBillExists', default=False)
    margin_per = models.DecimalField(db_column='MarginPer', max_digits=10, decimal_places=5, default=0)
    item_value = models.DecimalField(db_column='ItemValue', max_digits=18, decimal_places=5, default=0)
    invoice_value = models.DecimalField(db_column='InvoiceValue', max_digits=18, decimal_places=5, default=0)
    bill_value = models.DecimalField(db_column='BillValue', max_digits=18, decimal_places=5, default=0)
    invoice_amt = models.DecimalField(db_column='InvoiceAmt', max_digits=18, decimal_places=5, default=0)
    additional_per = models.DecimalField(db_column='AdditionalPer', max_digits=18, decimal_places=5, default=0)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=1)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', auto_now_add=True)
    update_user_id = models.IntegerField(db_column='UpdateUserID', default=1)
    update_user_entry_date_time = models.DateTimeField(db_column='UpdateUserEntryDateTime', blank=True, null=True)
    cancel = models.IntegerField(db_column='Cancel', default=0)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_Purchase_Mas'

    def __str__(self):
        return f"Purchase {self.entry_no} ({self.entry_id})"


class TransPurchaseDet(models.Model):
    """
    Purchase Line Items
    Maps to Trans_Purchase_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    product_code = models.IntegerField(db_column='ProductCode', default=1)
    item_code = models.IntegerField(db_column='ItemCode', default=1)
    particulars = models.CharField(db_column='Particulars', max_length=250, blank=True, null=True)
    design_no = models.CharField(db_column='Designno', max_length=50, blank=True, null=True)
    qty = models.DecimalField(db_column='Qty', max_digits=18, decimal_places=5, default=1)
    mtrs = models.DecimalField(db_column='Mtrs', max_digits=18, decimal_places=5, default=0)
    rate = models.DecimalField(db_column='Rate', max_digits=18, decimal_places=5, default=0)
    discount_per = models.DecimalField(db_column='DiscountPer', max_digits=10, decimal_places=5, default=0)
    discount = models.DecimalField(db_column='Discount', max_digits=18, decimal_places=5, default=0)
    landed_cost = models.DecimalField(db_column='LandedCost', max_digits=18, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    sales_rate = models.DecimalField(db_column='SalesRate', max_digits=18, decimal_places=5, default=0)
    mrp = models.DecimalField(db_column='Mrp', max_digits=18, decimal_places=5, default=0)
    barcode = models.CharField(db_column='FixedCode', max_length=50, blank=True, null=True)
    size_type = models.CharField(db_column='SizeType', max_length=10, default='CL')
    location_code = models.IntegerField(db_column='LocationCode', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_Purchase_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransPurchaseLRDet(models.Model):
    """
    Purchase Transport / LR Lines
    Maps to Trans_PurchaseLR_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    lr_entry_id = models.CharField(db_column='LREntryID', max_length=30, default='')
    bundles_open = models.IntegerField(db_column='BundlesOpen', default=0)
    cancel = models.IntegerField(db_column='Cancel', default=0)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)
    location_code = models.IntegerField(db_column='LocationCode', default=0)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_PurchaseLR_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransPurchaseTaxDet(models.Model):
    """
    Purchase Taxes & Add/Less
    Maps to Trans_PurchaseTax_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    entry_type = models.CharField(db_column='EntryType', max_length=35, default='PURCHASE')
    tax_code = models.IntegerField(db_column='TaxTypeCode', default=0)
    add_less_type = models.BooleanField(db_column='AddorLessType', default=True)
    tax_on_amount = models.DecimalField(db_column='TaxonAmount', max_digits=18, decimal_places=5, default=0)
    tax_percent = models.DecimalField(db_column='TaxPercent', max_digits=10, decimal_places=5, default=0)
    tax_amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    round_off = models.DecimalField(db_column='RoundOff', max_digits=18, decimal_places=5, default=0, blank=True, null=True)
    net_amount = models.DecimalField(db_column='NetAmount', max_digits=18, decimal_places=5, default=0, blank=True, null=True)
    include = models.BooleanField(db_column='Include', default=False)
    invoice = models.BooleanField(db_column='Invoice', default=True)
    cancel = models.IntegerField(db_column='Cancel', default=0)
    location_code = models.IntegerField(db_column='LocationCode', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_PurchaseTax_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransPurchaseDiscountDet(models.Model):
    """
    Purchase Cash Discount Terms
    Maps to Trans_PurchaseDiscount_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    days = models.IntegerField(db_column='Days', default=0)
    percent = models.DecimalField(db_column='DiscountPer', max_digits=10, decimal_places=5, default=0)
    include = models.BooleanField(db_column='isApply', default=False)
    cancel = models.IntegerField(db_column='Cancel', default=0)
    location_code = models.IntegerField(db_column='LocationCode', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_PurchaseDiscount_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


# ==============================================================================
# 2. Purchase Return & PurchaseReturn Dc Models
# ==============================================================================
class TransPurchaseReturnMas(models.Model):
    """
    Purchase Return Master
    Maps to Trans_PurchaseReturn_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode')
    company_code = models.IntegerField(db_column='CompanyCode', default=1)
    supplier_code = models.IntegerField(db_column='SupplierCode')
    purchase_id = models.CharField(db_column='PurchaseID', max_length=30, blank=True, null=True)
    dc_purchase_id = models.CharField(db_column='DCPurchaseId', max_length=30, blank=True, null=True)
    delivery_note_no = models.CharField(db_column='DeliveryNoteNo', max_length=50, blank=True, null=True)
    delivery_note_date = models.DateTimeField(db_column='DeliveryNoteDate', blank=True, null=True)
    invoice_amount = models.DecimalField(db_column='InvoiceAmount', max_digits=18, decimal_places=5, default=0)
    tax_amount = models.DecimalField(db_column='TaxAmount', max_digits=18, decimal_places=5, default=0)
    ret_bill_value = models.DecimalField(db_column='RetBillValue', max_digits=18, decimal_places=5, default=0)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    cancel = models.IntegerField(db_column='Cancel', default=0)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_PurchaseReturn_Mas'

    def __str__(self):
        return f"PR {self.entry_no} ({self.entry_id})"


class TransPurchaseReturnDet(models.Model):
    """
    Purchase Return Detail
    Maps to Trans_PurchaseReturn_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    barcode = models.CharField(db_column='Barcode', max_length=50, blank=True, null=True)
    particulars = models.CharField(db_column='Particulars', max_length=250, blank=True, null=True)
    product_code = models.IntegerField(db_column='ProductCode', default=1)
    qty = models.DecimalField(db_column='Qty', max_digits=18, decimal_places=5, default=1)
    meters = models.DecimalField(db_column='Meters', max_digits=18, decimal_places=5, default=0)
    rate = models.DecimalField(db_column='Rate', max_digits=18, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    discount = models.DecimalField(db_column='Discount', max_digits=18, decimal_places=5, default=0)
    stock_qty = models.DecimalField(db_column='StockQty', max_digits=18, decimal_places=5, default=0)
    reason_code = models.IntegerField(db_column='ReasonCode', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_PurchaseReturn_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransPurchaseReturnAddLessDet(models.Model):
    """
    Purchase Return Add/Less
    Maps to Trans_PurchaseReturnAddLess_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    particulars = models.CharField(db_column='Particulars', max_length=100, blank=True, null=True)
    add_or_less_type = models.BooleanField(db_column='AddorLessType', default=True)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    net_amount = models.DecimalField(db_column='NetAmount', max_digits=18, decimal_places=5, default=0)

    class Meta:
        managed = False
        db_table = 'Trans_PurchaseReturnAddLess_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


# ==============================================================================
# 3. Credit/Debit/Rate Difference Models
# ==============================================================================
class TransCreditDebitNoteMas(models.Model):
    """
    Credit / Debit / Rate Difference Note Master
    Maps to Trans_CreditDebitNote_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode')
    company_code = models.IntegerField(db_column='CompanyCode', default=1)
    entry_type = models.CharField(db_column='EntryType', max_length=10, default='DEBIT')
    supplier_code = models.IntegerField(db_column='SupplierCode')
    account_head_code = models.IntegerField(db_column='AccountHeadCode', default=0)
    sub_total = models.DecimalField(db_column='SubTotal', max_digits=18, decimal_places=5, default=0)
    tax_amount = models.DecimalField(db_column='TaxAmount', max_digits=18, decimal_places=5, default=0)
    bill_amount = models.DecimalField(db_column='BillAmount', max_digits=18, decimal_places=5, default=0)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=1)
    cancel = models.IntegerField(db_column='Cancel', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_CreditDebitNote_Mas'

    def __str__(self):
        return f"{self.entry_type} Note {self.entry_no} ({self.entry_id})"


class TransCreditDebitNoteDet(models.Model):
    """
    Credit / Debit Note Detail
    Maps to Trans_CreditDebitNote_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    particulars = models.CharField(db_column='Particulars', max_length=250, blank=True, null=True)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)

    class Meta:
        managed = False
        db_table = 'Trans_CreditDebitNote_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransCreditDebitNoteAddLessDet(models.Model):
    """
    Credit / Debit Note Add/Less & Tax
    Maps to Trans_CreditDebitNoteAddLess_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    tax_type_code = models.IntegerField(db_column='TaxTypeCode', default=0)
    add_or_less_type = models.BooleanField(db_column='AddorLessType', default=True)
    tax_percent = models.DecimalField(db_column='TaxPercent', max_digits=10, decimal_places=5, default=0)
    tax_on_amount = models.DecimalField(db_column='TaxonAmount', max_digits=18, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    round_off = models.DecimalField(db_column='RoundOff', max_digits=18, decimal_places=5, default=0)
    net_amount = models.DecimalField(db_column='NetAmount', max_digits=18, decimal_places=5, default=0)

    class Meta:
        managed = False
        db_table = 'Trans_CreditDebitNoteAddLess_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


# ==============================================================================
# 4. Festival Offer & Bit Conversion Models
# ==============================================================================
class TransFestivalDiscountMas(models.Model):
    """
    Festival Discount & Bit Conversion Master
    Maps to Trans_FestivalDiscount_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode')
    company_code = models.IntegerField(db_column='CompanyCode', default=1)
    season_from_date = models.DateTimeField(db_column='SeasonFromDate', blank=True, null=True)
    season_to_date = models.DateTimeField(db_column='SeasonToDate', blank=True, null=True)
    remarks = models.CharField(db_column='Remarks', max_length=200, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=1)
    cancel = models.BooleanField(db_column='Cancel', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_FestivalDiscount_Mas'

    def __str__(self):
        return f"Festival Entry {self.entry_no} ({self.entry_id})"


class TransFestivalDiscountDet(models.Model):
    """
    Festival Discount & Bit Conversion Detail
    Maps to Trans_FestivalDiscount_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    barcode = models.CharField(db_column='Barcode', max_length=50, blank=True, null=True)
    product_code = models.IntegerField(db_column='ProductCode', default=1)
    landed_cost = models.DecimalField(db_column='LandedCost', max_digits=18, decimal_places=5, default=0)
    sale_rate = models.DecimalField(db_column='SaleRate', max_digits=18, decimal_places=5, default=0)
    profit_percent = models.DecimalField(db_column='Profitpercent', max_digits=18, decimal_places=5, default=0)
    sales_discount_percent = models.DecimalField(db_column='SalesDicountPercent', max_digits=10, decimal_places=5, default=0)
    sales_discount_rate = models.DecimalField(db_column='SalesDiscountRate', max_digits=18, decimal_places=5, default=0)
    stock_qty = models.DecimalField(db_column='StockQty', max_digits=18, decimal_places=5, default=0)
    qty = models.DecimalField(db_column='Qty', max_digits=18, decimal_places=5, default=1)
    star_item = models.CharField(db_column='StarItem', max_length=25, default='NO')
    particulars = models.CharField(db_column='Particulars', max_length=50, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'Trans_FestivalDiscount_Det'
        unique_together = (('entry_id', 'entry_order_id'),)
