# backend/ssretails/textile/models/transaction/sales_approval.py
"""
Models Layer: Sales Approval & Sales Approval Return
Maps directly to GANESHSSRETAILTRAN tables:
1. Trans_SalesApproval_Mas
2. Trans_SalesApproval_Det
3. Trans_SalesApprovalReturn_Mas
4. Trans_SalesApprovalReturn_Det
"""
from django.db import models


class TransSalesApprovalMas(models.Model):
    """
    Sales Approval Master
    Maps to Trans_SalesApproval_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=15, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode', default=0)
    company_code = models.IntegerField(db_column='CompanyCode', default=0)
    counter_code = models.IntegerField(db_column='CounterCode', default=0)
    system_code = models.IntegerField(db_column='SystemCode', default=0)
    group_bill_no = models.CharField(db_column='GroupBillNo', max_length=30, blank=True, null=True)
    customer_code = models.IntegerField(db_column='CustomerCode', default=0)
    customer_print_name = models.CharField(db_column='CustomerPrintName', max_length=50, blank=True, null=True)
    total_amount = models.DecimalField(db_column='TotalAmount', max_digits=18, decimal_places=5, default=0)
    final_disc_per = models.DecimalField(db_column='FinalDiscPer', max_digits=10, decimal_places=5, default=0)
    final_disc_amt = models.DecimalField(db_column='FinalDiscAmt', max_digits=18, decimal_places=5, default=0)
    final_disc_code = models.IntegerField(db_column='FinalDiscCode', default=0)
    row_disc_total = models.DecimalField(db_column='RowDiscTotal', max_digits=18, decimal_places=5, default=0)
    net_bill_amount = models.DecimalField(db_column='NetBillAmount', max_digits=18, decimal_places=5, default=0)
    sales_return_id = models.CharField(db_column='SalesReturnID', max_length=30, blank=True, null=True)
    sales_return_no = models.CharField(db_column='SalesReturnNo', max_length=30, blank=True, null=True)
    sales_return_date = models.DateTimeField(db_column='SalesReturnDate', blank=True, null=True)
    settlement_id = models.CharField(db_column='SettlementID', max_length=30, blank=True, null=True)
    pay_mode_type = models.IntegerField(db_column='PayModeType', default=0)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    entry_time = models.DateTimeField(db_column='EntryTime', blank=True, null=True)
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=0)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', blank=True, null=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTime', blank=True, null=True)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_SalesApproval_Mas'


class TransSalesApprovalDet(models.Model):
    """
    Sales Approval Detail
    Maps to Trans_SalesApproval_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate')
    counter_code = models.IntegerField(db_column='CounterCode', default=0)
    system_code = models.IntegerField(db_column='SystemCode', default=0)
    entry_order_id = models.IntegerField(db_column='EntryOrderID', default=0)
    barcode = models.CharField(db_column='Barcode', max_length=50, blank=True, null=True)
    description = models.CharField(db_column='Description', max_length=100, blank=True, null=True)
    barcode_type = models.CharField(db_column='BarcodeType', max_length=25, default='BATCH')
    salesman1_code = models.IntegerField(db_column='SalesMan1Code', default=0)
    salesman2_code = models.IntegerField(db_column='SalesMan2Code', default=0)
    sale_disc_per = models.DecimalField(db_column='SaleDiscPer', max_digits=10, decimal_places=5, default=0)
    sale_disc_amt = models.DecimalField(db_column='SaleDiscAmt', max_digits=18, decimal_places=5, default=0)
    qty = models.IntegerField(db_column='Qty', default=0)
    total_qty = models.DecimalField(db_column='TotalQty', max_digits=18, decimal_places=5, default=0)
    rate = models.DecimalField(db_column='Rate', max_digits=18, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    net_amount = models.DecimalField(db_column='NetAmount', max_digits=18, decimal_places=5, default=0)
    company_code = models.IntegerField(db_column='CompanyCode', default=0)
    tot_ret_qty = models.DecimalField(db_column='TotRetQty', max_digits=18, decimal_places=5, default=0)
    sales_tax2_code = models.IntegerField(db_column='SalesTax2Code', default=0)
    sales_tax2_per = models.DecimalField(db_column='SalesTax2Per', max_digits=10, decimal_places=5, default=0)
    sales_tax2_amt = models.DecimalField(db_column='SalesTax2Amt', max_digits=18, decimal_places=5, default=0)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)
    location_code = models.IntegerField(db_column='LocationCode', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_SalesApproval_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransSalesApprovalReturnMas(models.Model):
    """
    Sales Approval Return Master
    Maps to Trans_SalesApprovalReturn_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=15, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode', default=0)
    company_code = models.IntegerField(db_column='CompanyCode', default=0)
    counter_code = models.IntegerField(db_column='CounterCode', default=0)
    customer_code = models.IntegerField(db_column='CustomerCode', default=0)
    customer_print_name = models.CharField(db_column='CustomerPrintName', max_length=50, blank=True, null=True)
    total_amount = models.DecimalField(db_column='TotalAmount', max_digits=18, decimal_places=5, default=0)
    final_disc_per = models.DecimalField(db_column='FinalDiscPer', max_digits=10, decimal_places=5, default=0)
    final_disc_amt = models.DecimalField(db_column='FinalDiscAmt', max_digits=18, decimal_places=5, default=0)
    net_bill_amount = models.DecimalField(db_column='NetBillAmount', max_digits=18, decimal_places=5, default=0)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTime', blank=True, null=True)
    edited = models.BooleanField(db_column='Edited', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_SalesApprovalReturn_Mas'


class TransSalesApprovalReturnDet(models.Model):
    """
    Sales Approval Return Detail
    Maps to Trans_SalesApprovalReturn_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15, blank=True, null=True)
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
    sales_approval_id = models.CharField(db_column='SalesApprovalID', max_length=30, blank=True, null=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_SalesApprovalReturn_Det'
        unique_together = (('entry_id', 'entry_order_id'),)
