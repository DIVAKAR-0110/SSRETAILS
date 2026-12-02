# backend/ssretails/textile/models/transaction/stock_options.py
"""
Models Layer: Stock Options Suite
Direct schema mapping to SQL Server tables in GANESHSSRETAILTRAN and GANESHSSRETAIL.
Covers:
1. Stock Check Clear & Stock Check (Trans_StockCheck_Mas, Trans_StockCheck_Det)
2. Year Stock Check (SPTRANS_YEARSTOCKCHECK_MAS)
3. Stock Item Change (Trans_StockItemChange_Mas, Trans_StockItemChange_Det)
4. Stock Merge (StockMergeMas, StockMergeDet)
5. Apply Discount (Trans_ApplyDiscount_Mas)
"""
from django.db import models


class TransStockCheckMas(models.Model):
    """
    Stock Check Master
    Maps to Trans_StockCheck_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode')
    company_code = models.IntegerField(db_column='CompanyCode', default=1)
    total_qty = models.DecimalField(db_column='TotalQty', max_digits=18, decimal_places=5, default=0)
    remarks = models.CharField(db_column='Remarks', max_length=500, blank=True, null=True)
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=1)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', auto_now_add=True)
    update_user_id = models.IntegerField(db_column='UpdateUserID', default=1)
    update_user_entry_date_time = models.DateTimeField(db_column='UpdateUserEntryDateTime', blank=True, null=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTime', blank=True, null=True)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_StockCheck_Mas'

    def __str__(self):
        return f"StockCheck {self.entry_no} ({self.entry_id})"


class TransStockCheckDet(models.Model):
    """
    Stock Check Detail Lines
    Maps to Trans_StockCheck_Det in GANESHSSRETAILTRAN.
    """
    location_code = models.IntegerField(db_column='LocationCode')
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='Entryno', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    entry_order_id = models.IntegerField(db_column='EntryOrderID')
    barcode = models.CharField(db_column='BarCode', max_length=50, blank=True, null=True)
    stock_qty = models.DecimalField(db_column='StockQty', max_digits=18, decimal_places=5, default=0)
    qty = models.DecimalField(db_column='Qty', max_digits=18, decimal_places=5, default=0)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)
    adjustment_code = models.CharField(db_column='AdjustmentCode', max_length=30, blank=True, null=True)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_StockCheck_Det'
        unique_together = (('entry_id', 'entry_order_id'),)


class TransStockItemChangeMas(models.Model):
    """
    Stock Item Change Master
    Maps to Trans_StockItemChange_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='Entryid', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=20, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate', blank=True, null=True)
    location_code = models.IntegerField(db_column='LocationCode')
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=1)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', auto_now_add=True, null=True)
    update_user_id = models.IntegerField(db_column='UpdateUserID', default=1)
    update_user_entry_date_time = models.DateTimeField(db_column='UpdateUserEntryDateTime', blank=True, null=True)
    cancel = models.IntegerField(db_column='Cancel', default=0)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTme', blank=True, null=True)
    edited = models.BooleanField(db_column='Edited', default=False)
    verified = models.BooleanField(db_column='Verified', default=False)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_StockItemChange_Mas'

    def __str__(self):
        return f"StockItemChange {self.entry_no} ({self.entry_id})"


class TransStockItemChangeDet(models.Model):
    """
    Stock Item Change Detail Lines
    Maps to Trans_StockItemChange_Det in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='Entryid', max_length=30, primary_key=True)
    entry_order_id = models.CharField(db_column='EntryOrderid', max_length=30, blank=True, null=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=20, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate', blank=True, null=True)
    location_code = models.IntegerField(db_column='LocationCode')
    barcode = models.CharField(db_column='Barcode', max_length=20, blank=True, null=True)
    product_code = models.IntegerField(db_column='ProductCode', default=1)
    item_code = models.IntegerField(db_column='ItemCode', default=1)
    item_category_code1 = models.IntegerField(db_column='ItemCategoryCode1', default=0)
    item_category_code2 = models.IntegerField(db_column='ItemCategoryCode2', default=0)
    item_category_code3 = models.IntegerField(db_column='ItemCategoryCode3', default=0)
    item_category_code4 = models.IntegerField(db_column='ItemCategoryCode4', default=0)
    item_category_code5 = models.IntegerField(db_column='ItemCategoryCode5', default=0)
    item_category_code6 = models.IntegerField(db_column='ItemCategoryCode6', default=0)
    item_category_code7 = models.IntegerField(db_column='ItemCategoryCode7', default=0)
    item_category_code8 = models.IntegerField(db_column='ItemCategoryCode8', default=0)
    item_category_code9 = models.IntegerField(db_column='ItemCategoryCode9', default=0)
    item_category_code10 = models.IntegerField(db_column='ItemCategoryCode10', default=0)
    design_no = models.CharField(db_column='DesignNo', max_length=50, blank=True, null=True)
    cost_rate = models.DecimalField(db_column='CostRate', max_digits=12, decimal_places=2, default=0)
    sales_rate = models.DecimalField(db_column='SalesRate', max_digits=12, decimal_places=2, default=0)
    wholesale_rate = models.DecimalField(db_column='WholeSaleRate', max_digits=12, decimal_places=2, default=0)
    data_from = models.CharField(db_column='DataFrom', max_length=50, blank=True, null=True)
    old_value_changed = models.IntegerField(db_column='OldValueChanged', default=0)
    edited = models.BooleanField(db_column='Edited', default=False)
    verified = models.IntegerField(db_column='Verified', default=0)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_StockItemChange_Det'


class TransApplyDiscountMas(models.Model):
    """
    Apply Discount & Star Items
    Maps to Trans_ApplyDiscount_Mas in GANESHSSRETAILTRAN.
    """
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=15)
    entry_date = models.DateTimeField(db_column='EntryDate')
    location_code = models.IntegerField(db_column='LocationCode')
    company_code = models.IntegerField(db_column='CompanyCode', default=1)
    supplier_code = models.IntegerField(db_column='SupplierCode', default=1)
    apply_option = models.BooleanField(db_column='ApplyOption', default=False) # 0=Discount, 1=Star Item
    apply_type = models.BooleanField(db_column='ApplyType', default=False)     # 0=Item Code, 1=Others
    item_code = models.CharField(db_column='ItemCode', max_length=50, default='')
    product_code = models.IntegerField(db_column='ProductCode', default=0)
    item_type_code = models.IntegerField(db_column='ItemTypeCode', default=0)
    item_category1_code = models.IntegerField(db_column='ItemCategory1Code', default=0)
    item_category2_code = models.IntegerField(db_column='ItemCategory2Code', default=0)
    item_category3_code = models.IntegerField(db_column='ItemCategory3Code', default=0)
    item_category4_code = models.IntegerField(db_column='ItemCategory4Code', default=0)
    item_category5_code = models.IntegerField(db_column='ItemCategory5Code', default=0)
    item_category6_code = models.IntegerField(db_column='ItemCategory6Code', default=0)
    item_category7_code = models.IntegerField(db_column='ItemCategory7Code', default=0)
    item_category8_code = models.IntegerField(db_column='ItemCategory8Code', default=0)
    item_category9_code = models.IntegerField(db_column='ItemCategory9Code', default=0)
    item_category10_code = models.IntegerField(db_column='ItemCategory10Code', default=0)
    include_pur_date = models.BooleanField(db_column='IncludePurDate', default=False)
    pur_date_from = models.DateTimeField(db_column='PurDateFrom', blank=True, null=True)
    pur_date_to = models.DateTimeField(db_column='PurDateTo', blank=True, null=True)
    sales_range_from = models.DecimalField(db_column='SalesRangeFrom', max_digits=18, decimal_places=5, default=0)
    sales_range_to = models.DecimalField(db_column='SalesRangeTo', max_digits=18, decimal_places=5, default=0)
    disc_perc_from = models.DecimalField(db_column='DiscPercFrom', max_digits=18, decimal_places=2, default=0)
    disc_perc_to = models.DecimalField(db_column='DiscPercTo', max_digits=18, decimal_places=2, default=0)
    star_value_from = models.CharField(db_column='StarValueFrom', max_length=50, blank=True, null=True)
    star_value_to = models.CharField(db_column='StarValueTo', max_length=50, blank=True, null=True)
    design_no = models.CharField(db_column='DesignNo', max_length=50, blank=True, null=True)
    star = models.CharField(db_column='Star', max_length=50, blank=True, null=True)
    disc_perc = models.DecimalField(db_column='DiscPerc', max_digits=18, decimal_places=2, default=0)
    disc_amt = models.DecimalField(db_column='DiscAmt', max_digits=18, decimal_places=5, default=0)
    include_purchase = models.BooleanField(db_column='IncludePurchase', default=False)
    fixed_disc_perc = models.DecimalField(db_column='FixedDiscPerc', max_digits=18, decimal_places=2, default=0)
    fixed_disc_amt = models.DecimalField(db_column='FixedDiscAmt', max_digits=18, decimal_places=5, default=0)
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=1)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', auto_now_add=True)
    update_user_id = models.IntegerField(db_column='UpdateUserID', default=1)
    update_user_entry_date_time = models.DateTimeField(db_column='UpdateUserEntryDateTime', blank=True, null=True)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    cancel_user_id = models.IntegerField(db_column='CancelUserID', default=0)
    cancel_user_entry_date_time = models.DateTimeField(db_column='CancelUserEntryDateTime', blank=True, null=True)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)
    verified = models.BooleanField(db_column='Verified', default=False)
    edited = models.BooleanField(db_column='Edited', default=False)

    class Meta:
        managed = False
        db_table = 'Trans_ApplyDiscount_Mas'

    def __str__(self):
        return f"ApplyDiscount {self.entry_no} ({self.entry_id})"


class StockMergeMas(models.Model):
    """
    Stock Merge Master Definition
    Maps to StockMergeMas in GANESHSSRETAIL (default DB).
    """
    code = models.IntegerField(db_column='CODE', primary_key=True)
    table_name = models.CharField(db_column='TableName', max_length=100, blank=True, null=True)
    actual_col = models.CharField(db_column='ActualCol', max_length=1000, blank=True, null=True)
    mapped_col = models.CharField(db_column='MappedCol', max_length=1000, blank=True, null=True)
    date_based = models.IntegerField(db_column='DateBased', default=0)
    having_det_table = models.IntegerField(db_column='HavingDetTable', default=0)
    condition = models.CharField(db_column='Condition', max_length=500, blank=True, null=True)
    location_code = models.IntegerField(db_column='LocationCode', default=1)

    class Meta:
        managed = False
        db_table = 'StockMergeMas'


class StockMergeDet(models.Model):
    """
    Stock Merge Detail Mapping
    Maps to StockMergeDet in GANESHSSRETAIL (default DB).
    """
    code = models.IntegerField(db_column='MasCODE', primary_key=True)
    table_name = models.CharField(db_column='TableName', max_length=100, blank=True, null=True)
    saved_order = models.IntegerField(db_column='SavedOrder', default=0)
    condi_table = models.CharField(db_column='CondiTable', max_length=100, blank=True, null=True)
    join_table = models.CharField(db_column='JoinTable', max_length=100, blank=True, null=True)
    condi_col = models.CharField(db_column='CondiCol', max_length=100, blank=True, null=True)
    join_col = models.CharField(db_column='JoinCol', max_length=100, blank=True, null=True)
    join_tab_condition = models.CharField(db_column='JoinTabCondition', max_length=500, blank=True, null=True)
    location_code = models.IntegerField(db_column='LocationCode', default=1)

    class Meta:
        managed = False
        db_table = 'StockMergeDet'
