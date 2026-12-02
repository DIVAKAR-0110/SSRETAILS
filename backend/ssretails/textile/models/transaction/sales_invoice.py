# backend/ssretails/textile/models/transaction/sales_invoice.py
"""
Models Layer: Sales Invoice Suite
Direct schema mapping to GANESHSSRETAILTRAN tables:
1. Trans_SalesInvoice_Mas
2. Trans_SalesInvoice_Det
3. Trans_SalesInvoiceTax_Det
4. Trans_SalesInvoiceReturn_Mas
5. Trans_SalesInvoiceReturn_Det
6. Trans_SalesInvoiceRetunTax_Det
"""
from django.db import models


class TransSalesInvoiceMas(models.Model):
    """
    Sales Invoice Master
    Maps to Trans_SalesInvoice_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode', default=0)
    company_code = models.IntegerField(db_column='CompanyCode', default=0)
    system_code = models.IntegerField(db_column='SystemCode', default=0)
    customer_code = models.IntegerField(db_column='CustomerCode', default=0)
    customer_print_name = models.CharField(db_column='CustomerPrintName', max_length=50, blank=True, null=True)
    rate_mode = models.IntegerField(db_column='RateMode', default=0)
    tax_sales_type = models.BooleanField(db_column='TaxSalesType', default=False)
    net_bill_amount = models.DecimalField(db_column='NetBillAmount', max_digits=18, decimal_places=5, default=0)
    lr_no = models.CharField(db_column='LRNo', max_length=15, blank=True, null=True)
    lr_date = models.DateTimeField(db_column='LRDate', blank=True, null=True)
    transport_code = models.IntegerField(db_column='TransportCode', default=0)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    entry_time = models.DateTimeField(db_column='EntryTime', blank=True, null=True)
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=0)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', blank=True, null=True)
    update_user_id = models.IntegerField(db_column='UpdateUserID', default=0)
    update_user_entry_date_time = models.DateTimeField(db_column='UpdateUserEntryDateTime', blank=True, null=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTime', blank=True, null=True)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)
    agent_code = models.IntegerField(db_column='AgentCode', default=0)
    acc_entry_id = models.CharField(db_column='AccEntryID', max_length=30, blank=True, null=True)
    entry_type = models.CharField(db_column='EntryType', max_length=25, default='Credit')

    class Meta:
        managed = False
        db_table = 'Trans_SalesInvoice_Mas'


class TransSalesInvoiceDet(models.Model):
    """
    Sales Invoice Detail
    Maps to Trans_SalesInvoice_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode', default=0)
    entry_order_id = models.IntegerField(db_column='EntryOrderID', default=0)
    barcode = models.CharField(db_column='Barcode', max_length=50, blank=True, null=True)
    description = models.CharField(db_column='Description', max_length=100, blank=True, null=True)
    description_edit = models.BooleanField(db_column='DescriptionEdit', default=False)
    salesman1_code = models.IntegerField(db_column='SalesMan1Code', default=0)
    salesman2_code = models.IntegerField(db_column='SalesMan2Code', default=0)
    sale_disc_per = models.DecimalField(db_column='SaleDiscPer', max_digits=10, decimal_places=5, default=0)
    sale_disc_amt = models.DecimalField(db_column='SaleDiscAmt', max_digits=18, decimal_places=5, default=0)
    mcm = models.DecimalField(db_column='Mcm', max_digits=18, decimal_places=5, default=0)
    qty = models.IntegerField(db_column='Qty', default=0)
    total_qty = models.DecimalField(db_column='TotalQty', max_digits=18, decimal_places=5, default=0)
    rate = models.DecimalField(db_column='Rate', max_digits=18, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    net_amount = models.DecimalField(db_column='NetAmount', max_digits=18, decimal_places=5, default=0)
    last_bit = models.DecimalField(db_column='LastBit', max_digits=18, decimal_places=5, default=0)
    company_code = models.IntegerField(db_column='CompanyCode', default=0)
    barcode_type = models.CharField(db_column='BarcodeType', max_length=25, default='BATCH')
    auto_or_manual = models.BooleanField(db_column='AutoOrManual', default=False)
    tot_ret_qty = models.DecimalField(db_column='TotRetQty', max_digits=18, decimal_places=5, default=0)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_SalesInvoice_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransSalesInvoiceTaxDet(models.Model):
    """
    Sales Invoice Tax & Add/Less Details
    Maps to Trans_SalesInvoiceTax_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID', default=0)
    entry_type = models.CharField(db_column='EntryType', max_length=10, blank=True, null=True)
    tax_type_code = models.IntegerField(db_column='TaxTypeCode', default=0)
    add_or_less_type = models.BooleanField(db_column='AddorLessType', default=False)
    tax_on_amount = models.DecimalField(db_column='TaxonAmount', max_digits=18, decimal_places=5, default=0)
    tax_percent = models.DecimalField(db_column='TaxPercent', max_digits=10, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    round_off = models.DecimalField(db_column='RoundOff', max_digits=10, decimal_places=5, default=0)
    net_amount = models.DecimalField(db_column='NetAmount', max_digits=18, decimal_places=5, default=0)
    include = models.BooleanField(db_column='Include', default=True)
    cancel = models.IntegerField(db_column='Cancel', default=0)
    location_code = models.IntegerField(db_column='LocationCode', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_SalesInvoiceTax_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransSalesInvoiceReturnMas(models.Model):
    """
    Sales Invoice Return Master
    Maps to Trans_SalesInvoiceReturn_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode', default=0)
    company_code = models.IntegerField(db_column='CompanyCode', default=0)
    system_code = models.IntegerField(db_column='SystemCode', default=0)
    customer_code = models.IntegerField(db_column='CustomerCode', default=0)
    customer_print_name = models.CharField(db_column='CustomerPrintName', max_length=50, blank=True, null=True)
    rate_mode = models.IntegerField(db_column='RateMode', default=0)
    tax_sales_type = models.BooleanField(db_column='TaxSalesType', default=False)
    net_bill_amount = models.DecimalField(db_column='NetBillAmount', max_digits=18, decimal_places=5, default=0)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTime', blank=True, null=True)
    edited = models.BooleanField(db_column='Edited', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_SalesInvoiceReturn_Mas'


class TransSalesInvoiceReturnDet(models.Model):
    """
    Sales Invoice Return Detail
    Maps to Trans_SalesInvoiceReturn_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode', default=0)
    entry_order_id = models.IntegerField(db_column='EntryOrderID', default=0)
    barcode = models.CharField(db_column='Barcode', max_length=50, blank=True, null=True)
    description = models.CharField(db_column='Description', max_length=100, blank=True, null=True)
    barcode_type = models.CharField(db_column='BarcodeType', max_length=25, default='BATCH')
    qty = models.IntegerField(db_column='Qty', default=0)
    total_qty = models.DecimalField(db_column='TotalQty', max_digits=18, decimal_places=5, default=0)
    rate = models.DecimalField(db_column='Rate', max_digits=18, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    net_amount = models.DecimalField(db_column='NetAmount', max_digits=18, decimal_places=5, default=0)
    sales_invoice_id = models.CharField(db_column='SalesInvoiceID', max_length=30, blank=True, null=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_SalesInvoiceReturn_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransSalesInvoiceRetunTaxDet(models.Model):
    """
    Sales Invoice Return Tax Detail
    Maps to Trans_SalesInvoiceRetunTax_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID', default=0)
    tax_type_code = models.IntegerField(db_column='TaxTypeCode', default=0)
    add_or_less_type = models.BooleanField(db_column='AddorLessType', default=False)
    tax_on_amount = models.DecimalField(db_column='TaxonAmount', max_digits=18, decimal_places=5, default=0)
    tax_percent = models.DecimalField(db_column='TaxPercent', max_digits=10, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    round_off = models.DecimalField(db_column='RoundOff', max_digits=10, decimal_places=5, default=0)
    net_amount = models.DecimalField(db_column='NetAmount', max_digits=18, decimal_places=5, default=0)
    include = models.BooleanField(db_column='Include', default=True)
    cancel = models.IntegerField(db_column='Cancel', default=0)
    location_code = models.IntegerField(db_column='LocationCode', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_SalesInvoiceRetunTax_Det'
        unique_together = (('entry_id', 'entry_order_id'),)
