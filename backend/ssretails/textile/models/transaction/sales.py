# backend/ssretails/textile/models/transaction/sales.py
"""
Models Layer: Sales Suite
Direct schema mapping to SQL Server tables in GANESHSSRETAILTRAN.
Covers:
1. Sales Cancel & Sales Check / Billing (Trans_Sales_Mas, Trans_Sales_Det, SalesCancelDet)
2. Sales Return Cancel (Trans_SalesReturn_Mas, Trans_SalesReturn_Det)
3. Sales Discount Less (Trans_Sales_Mas, Trans_Sales_Det)
"""
from django.db import models


class TransSalesMas(models.Model):
    """
    Sales Master
    Maps to Trans_Sales_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=15, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode')
    company_code = models.IntegerField(db_column='CompanyCode', default=1)
    counter_code = models.IntegerField(db_column='CounterCode', default=1)
    system_code = models.IntegerField(db_column='SystemCode', default=1)
    group_bill_no = models.CharField(db_column='GroupBillNo', max_length=30, blank=True, null=True)
    customer_code = models.IntegerField(db_column='CustomerCode', default=1)
    customer_print_name = models.CharField(db_column='CustomerPrintName', max_length=50, blank=True, null=True)
    total_amount = models.DecimalField(db_column='TotalAmount', max_digits=18, decimal_places=5, default=0)
    final_disc_per = models.DecimalField(db_column='FinalDiscPer', max_digits=10, decimal_places=5, default=0)
    final_disc_amt = models.DecimalField(db_column='FinalDiscAmt', max_digits=18, decimal_places=5, default=0)
    final_disc_code = models.IntegerField(db_column='FinalDiscCode', default=0)
    row_disc_total = models.DecimalField(db_column='RowDiscTotal', max_digits=18, decimal_places=5, default=0)
    net_bill_amount = models.DecimalField(db_column='NetBillAmount', max_digits=18, decimal_places=5, default=0)
    sales_return_id = models.CharField(db_column='SalesReturnID', max_length=30, blank=True, null=True)
    sales_return_no = models.CharField(db_column='SalesReturnNo', max_length=15, blank=True, null=True)
    sales_return_date = models.DateTimeField(db_column='SalesReturnDate', blank=True, null=True)
    pay_mode_type = models.IntegerField(db_column='PayModeType', default=1)
    offer_qty = models.DecimalField(db_column='OfferQty', max_digits=18, decimal_places=5, default=0)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    first_item_code = models.IntegerField(db_column='FirstItemCode', default=0)
    first_item_description = models.CharField(db_column='FirstItemDescription', max_length=100, blank=True, null=True)
    entry_time = models.DateTimeField(db_column='EntryTime', blank=True, null=True)
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=1)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', auto_now_add=True, null=True)
    update_user_id = models.IntegerField(db_column='UpdateUserID', default=1)
    update_user_entry_date_time = models.DateTimeField(db_column='UpdateUserEntryDateTime', blank=True, null=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTime', blank=True, null=True)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)
    updated_cnt = models.BooleanField(db_column='UpdatedCnt', default=False)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)
    agent_code = models.IntegerField(db_column='AgentCode', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_Sales_Mas'

    def __str__(self):
        return f"Sales {self.entry_no} ({self.entry_id})"


class TransSalesDet(models.Model):
    """
    Sales Line Items
    Maps to Trans_Sales_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate')
    counter_code = models.IntegerField(db_column='CounterCode', default=1)
    system_code = models.IntegerField(db_column='SystemCode', default=1)
    group_bill_no = models.CharField(db_column='GroupBillNo', max_length=30, blank=True, null=True)
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    barcode = models.CharField(db_column='Barcode', max_length=50, blank=True, null=True)
    description = models.CharField(db_column='Description', max_length=100, blank=True, null=True)
    description_edit = models.BooleanField(db_column='DescriptionEdit', default=False)
    salesman1_code = models.IntegerField(db_column='SalesMan1Code', default=0)
    salesman2_code = models.IntegerField(db_column='SalesMan2Code', default=0)
    sale_disc_per = models.DecimalField(db_column='SaleDiscPer', max_digits=10, decimal_places=5, default=0)
    sale_disc_amt = models.DecimalField(db_column='SaleDiscAmt', max_digits=18, decimal_places=5, default=0)
    fixed_disc_per = models.DecimalField(db_column='FixedDiscPer', max_digits=10, decimal_places=5, default=0)
    fixed_disc_amt = models.DecimalField(db_column='FixedDiscAmt', max_digits=18, decimal_places=5, default=0)
    mcm = models.DecimalField(db_column='Mcm', max_digits=18, decimal_places=5, default=0)
    qty = models.IntegerField(db_column='Qty', default=1)
    total_qty = models.DecimalField(db_column='TotalQty', max_digits=18, decimal_places=5, default=1)
    rate = models.DecimalField(db_column='Rate', max_digits=18, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    net_amount = models.DecimalField(db_column='NetAmount', max_digits=18, decimal_places=5, default=0)
    company_code = models.IntegerField(db_column='CompanyCode', default=1)
    sales_tax1_code = models.IntegerField(db_column='SalesTax1Code', default=0)
    sales_tax1_per = models.DecimalField(db_column='SalesTax1Per', max_digits=10, decimal_places=5, default=0)
    sales_tax1_amt = models.DecimalField(db_column='SalesTax1Amt', max_digits=18, decimal_places=5, default=0)
    sales_tax2_code = models.IntegerField(db_column='SalesTax2Code', default=0)
    sales_tax2_on = models.IntegerField(db_column='SalesTax2On', default=0)
    sales_tax2_per = models.DecimalField(db_column='SalesTax2Per', max_digits=10, decimal_places=5, default=0)
    sales_tax2_amt = models.DecimalField(db_column='SalesTax2Amt', max_digits=18, decimal_places=5, default=0)
    sales_tax3_code = models.IntegerField(db_column='SalesTax3Code', default=0)
    sales_tax3_on = models.IntegerField(db_column='SalesTax3On', default=0)
    sales_tax3_per = models.DecimalField(db_column='SalesTax3Per', max_digits=10, decimal_places=5, default=0)
    sales_tax3_amt = models.DecimalField(db_column='SalesTax3Amt', max_digits=18, decimal_places=5, default=0)
    product_code = models.IntegerField(db_column='ProductCode', default=1)
    barcode_type = models.CharField(db_column='BarcodeType', max_length=20, default='BATCH')
    star_item = models.IntegerField(db_column='StarItem', default=0)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)
    location_code = models.IntegerField(db_column='LocationCode', default=1)

    class Meta:
        managed = False
        db_table = 'Trans_Sales_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransSalesReturnMas(models.Model):
    """
    Sales Return Master
    Maps to Trans_SalesReturn_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode')
    counter_code = models.IntegerField(db_column='CounterCode', default=1)
    system_code = models.IntegerField(db_column='SystemCode', default=1)
    customer_code = models.IntegerField(db_column='CustomerCode', default=1)
    customer_print_name = models.CharField(db_column='CustomerPrintName', max_length=50, blank=True, null=True)
    total_amount = models.DecimalField(db_column='TotalAmount', max_digits=18, decimal_places=5, default=0)
    final_disc_per = models.DecimalField(db_column='FinalDiscPer', max_digits=10, decimal_places=5, default=0)
    final_disc_amt = models.DecimalField(db_column='FinalDiscAmt', max_digits=18, decimal_places=5, default=0)
    net_bill_amount = models.DecimalField(db_column='NetBillAmount', max_digits=18, decimal_places=5, default=0)
    sales_id = models.CharField(db_column='SalesID', max_length=30, blank=True, null=True)
    sales_no = models.CharField(db_column='SalesNo', max_length=15, blank=True, null=True)
    sales_date = models.DateTimeField(db_column='SalesDate', blank=True, null=True)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=1)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTime', blank=True, null=True)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_SalesReturn_Mas'


class TransSalesReturnDet(models.Model):
    """
    Sales Return Lines
    Maps to Trans_SalesReturn_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    barcode = models.CharField(db_column='Barcode', max_length=50, blank=True, null=True)
    description = models.CharField(db_column='Description', max_length=100, blank=True, null=True)
    qty = models.IntegerField(db_column='Qty', default=1)
    total_qty = models.DecimalField(db_column='TotalQty', max_digits=18, decimal_places=5, default=1)
    rate = models.DecimalField(db_column='Rate', max_digits=18, decimal_places=5, default=0)
    amount = models.DecimalField(db_column='Amount', max_digits=18, decimal_places=5, default=0)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    location_code = models.IntegerField(db_column='LocationCode', default=1)

    class Meta:
        managed = False
        db_table = 'Trans_SalesReturn_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class SalesCancelDet(models.Model):
    """
    Sales & Return Cancellation Log
    Maps to SalesCancelDet in GANESHSSRETAILTRAN.
    """
    sale_entry_id = models.CharField(db_column='SaleEntryID', max_length=50, primary_key=True)
    sale_entry_no = models.CharField(db_column='SaleEntryno', max_length=15)
    sale_entry_date = models.DateTimeField(db_column='SaleEntryDate')
    entry_date = models.DateTimeField(db_column='EntryDate')
    company_code = models.IntegerField(db_column='CompanyCode', default=1)
    location_code = models.IntegerField(db_column='LocationCode', default=1)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    entry_type = models.CharField(db_column='EntryType', max_length=25, default='SALES')
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=1)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', auto_now_add=True)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)

    class Meta:
        managed = False
        db_table = 'SalesCancelDet'

    def __str__(self):
        return f"Cancel {self.entry_type} {self.sale_entry_no}"


class SalesReturnVerification(models.Model):
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode', default=0)
    barcode = models.CharField(db_column='Barcode', max_length=50)
    mcm = models.DecimalField(db_column='Mcm', max_digits=18, decimal_places=5, default=0)
    qty = models.DecimalField(db_column='Qty', max_digits=18, decimal_places=5, default=0)
    remarks = models.CharField(db_column='Remarks', max_length=50, blank=True, null=True)
    entry_order_id = models.IntegerField(db_column='EntryOrderID', default=0)
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=0)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', auto_now_add=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTime', blank=True, null=True)
    sales_disc_per = models.DecimalField(db_column='SalesDiscPer', max_digits=18, decimal_places=2, default=0)
    sales_rate = models.DecimalField(db_column='SalesRate', max_digits=18, decimal_places=5, default=0)
    sales_amt = models.DecimalField(db_column='SalesAmt', max_digits=18, decimal_places=5, default=0)

    class Meta:
        managed = False
        db_table = 'SALESRETURNVERIFICATION'

    def __str__(self):
        return f"SRVer {self.entry_no} - {self.barcode}"

