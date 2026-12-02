# textile/models/MIS/purchase_analysis.py
from django.db import models


class TransPurchaseAnalysisMas(models.Model):
    """
    Purchase Analysis Master preset mapped to [Trans_PurchaseAnalysis_Mas] in GANESHSSRETAILTRAN.
    """

    location_code = models.IntegerField(db_column="LocationCode", default=0)
    name = models.CharField(db_column="Name", max_length=50, primary_key=True)
    item_code = models.IntegerField(db_column="ItemCode", default=0)
    company_code = models.IntegerField(db_column="CompanyCode", default=0)
    supplier_code = models.IntegerField(db_column="SupplierCode", default=0)
    item_category_code1 = models.IntegerField(db_column="ItemCategoryCode1", default=0)
    item_category_code2 = models.IntegerField(db_column="ItemCategoryCode2", default=0)
    item_category_code3 = models.IntegerField(db_column="ItemCategoryCode3", default=0)
    item_category_code4 = models.IntegerField(db_column="ItemCategoryCode4", default=0)
    item_category_code5 = models.IntegerField(db_column="ItemCategoryCode5", default=0)
    item_category_code6 = models.IntegerField(db_column="ItemCategoryCode6", default=0)
    item_category_code7 = models.IntegerField(db_column="ItemCategoryCode7", default=0)
    item_category_code8 = models.IntegerField(db_column="ItemCategoryCode8", default=0)
    item_category_code9 = models.IntegerField(db_column="ItemCategoryCode9", default=0)
    item_category_code10 = models.IntegerField(db_column="ItemCategoryCode10", default=0)
    sales_period_from = models.DateTimeField(db_column="SalesPeriodFrom", blank=True, null=True)
    sales_period_to = models.DateTimeField(db_column="SalesPeriodTo", blank=True, null=True)
    base_stock = models.DecimalField(db_column="BaseStock", max_digits=18, decimal_places=5, default=0)
    period_sales_qty = models.DecimalField(db_column="PeriodSalesQty", max_digits=18, decimal_places=5, default=0)
    required_qty = models.DecimalField(db_column="RequiredQty", max_digits=18, decimal_places=5, default=0)
    current_stock = models.DecimalField(db_column="CurrentStock", max_digits=18, decimal_places=5, default=0)
    suggessted = models.DecimalField(db_column="Suggessted", max_digits=18, decimal_places=5, default=0)
    incr_percent = models.DecimalField(db_column="IncrPercent", max_digits=10, decimal_places=5, default=0)
    range_selection = models.BooleanField(db_column="RangeSelection", default=False)
    range_from = models.DecimalField(db_column="RangeFrom", max_digits=18, decimal_places=5, default=0)
    range_to = models.DecimalField(db_column="RangeTo", max_digits=18, decimal_places=5, default=0)
    multiples_of = models.DecimalField(db_column="MultiplesOf", max_digits=18, decimal_places=5, default=0)
    column_selected = models.CharField(db_column="ColumnSelected", max_length=50, blank=True, null=True)
    display_negative = models.BooleanField(db_column="DisplayNegative", default=False)
    remarks = models.CharField(db_column="Remarks", max_length=500, blank=True, null=True)
    system_name = models.CharField(db_column="SystemName", max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column="UserID", default=0)
    user_entry_date_time = models.DateTimeField(db_column="UserEntryDateTime")
    update_user_id = models.IntegerField(db_column="UpdateUserID", default=0)
    update_user_entry_date_time = models.DateTimeField(db_column="UpdateUserEntryDateTime", blank=True, null=True)
    cancel = models.PositiveSmallIntegerField(db_column="Cancel", default=0)
    verified = models.BooleanField(db_column="Verified", default=False)
    edited = models.BooleanField(db_column="Edited", default=False)
    uploaded = models.PositiveSmallIntegerField(db_column="Uploaded", default=0)

    class Meta:
        app_label = "textile"
        db_table = "Trans_PurchaseAnalysis_Mas"
        managed = False


class TransPurchaseAnalysisDet(models.Model):
    """
    Purchase Analysis row priority detail mapped to [Trans_PurchaseAnalysis_Det].
    """

    location_code = models.IntegerField(db_column="LocationCode", default=0)
    name = models.CharField(db_column="Name", max_length=50, blank=True, null=True)
    entry_order_id = models.IntegerField(db_column="EntryOrderID", primary_key=True)
    item_code = models.IntegerField(db_column="ItemCode", default=0)
    company_code = models.IntegerField(db_column="CompanyCode", default=0)
    supplier_code = models.IntegerField(db_column="SupplierCode", default=0)
    item_category_code1 = models.IntegerField(db_column="ItemCategoryCode1", default=0)
    item_category_code2 = models.IntegerField(db_column="ItemCategoryCode2", default=0)
    item_category_code3 = models.IntegerField(db_column="ItemCategoryCode3", default=0)
    item_category_code4 = models.IntegerField(db_column="ItemCategoryCode4", default=0)
    item_category_code5 = models.IntegerField(db_column="ItemCategoryCode5", default=0)
    item_category_code6 = models.IntegerField(db_column="ItemCategoryCode6", default=0)
    item_category_code7 = models.IntegerField(db_column="ItemCategoryCode7", default=0)
    item_category_code8 = models.IntegerField(db_column="ItemCategoryCode8", default=0)
    item_category_code9 = models.IntegerField(db_column="ItemCategoryCode9", default=0)
    item_category_code10 = models.IntegerField(db_column="ItemCategoryCode10", default=0)
    range = models.CharField(db_column="Range", max_length=25, blank=True, null=True)
    priority = models.DecimalField(db_column="Priority", max_digits=18, decimal_places=5, blank=True, null=True)
    except_qty = models.DecimalField(db_column="ExceptQty", max_digits=18, decimal_places=5, default=0)
    current_qty = models.DecimalField(db_column="CurrentQty", max_digits=18, decimal_places=5, default=0)
    purchase_qty = models.DecimalField(db_column="PurchaseQty", max_digits=18, decimal_places=5, default=0)
    cancel = models.BooleanField(db_column="Cancel", default=False)
    verified = models.BooleanField(db_column="Verified", default=False)
    edited = models.BooleanField(db_column="Edited", default=False)
    uploaded = models.PositiveSmallIntegerField(db_column="Uploaded", default=0)

    class Meta:
        app_label = "textile"
        db_table = "Trans_PurchaseAnalysis_Det"
        managed = False


class TransPurchaseAnalysisColDet(models.Model):
    """
    Purchase Analysis column ratio setting mapped to [Trans_PurchaseAnalysisCol_Det].
    """

    location_code = models.IntegerField(db_column="LocationCode", default=0)
    name = models.CharField(db_column="Name", max_length=50, blank=True, null=True)
    entry_order_id = models.IntegerField(db_column="EntryOrderID", primary_key=True)
    item_code = models.IntegerField(db_column="ItemCode", default=0)
    item_category_code = models.IntegerField(db_column="ItemCategoryCode", default=0)
    ratio = models.DecimalField(db_column="Ratio", max_digits=18, decimal_places=5, blank=True, null=True)
    cancel = models.BooleanField(db_column="Cancel", default=False)
    verified = models.BooleanField(db_column="Verified", default=False)
    edited = models.BooleanField(db_column="Edited", default=False)
    uploaded = models.PositiveSmallIntegerField(db_column="Uploaded", default=0)

    class Meta:
        app_label = "textile"
        db_table = "Trans_PurchaseAnalysisCol_Det"
        managed = False


class TransPurchaseAnalysisSizeDet(models.Model):
    """
    Purchase Analysis size detail mapped to [Trans_PurchaseAnalysisSize_Det].
    """

    location_code = models.IntegerField(db_column="LocationCode", default=0)
    name = models.CharField(db_column="Name", max_length=50, blank=True, null=True)
    det_entry_order_id = models.IntegerField(db_column="DetEntryOrderID", default=0)
    entry_order_id = models.IntegerField(db_column="EntryOrderID", primary_key=True)
    item_code = models.IntegerField(db_column="ItemCode", default=0)
    item_category_code = models.IntegerField(db_column="ItemCategoryCode", default=0)
    except_qty = models.DecimalField(db_column="ExceptQty", max_digits=18, decimal_places=5, default=0)
    current_qty = models.DecimalField(db_column="CurrentQty", max_digits=18, decimal_places=5, default=0)
    purchase_qty = models.DecimalField(db_column="PurchaseQty", max_digits=18, decimal_places=5, default=0)
    cancel = models.BooleanField(db_column="Cancel", default=False)
    verified = models.BooleanField(db_column="Verified", default=False)
    edited = models.BooleanField(db_column="Edited", default=False)
    uploaded = models.PositiveSmallIntegerField(db_column="Uploaded", default=0)

    class Meta:
        app_label = "textile"
        db_table = "Trans_PurchaseAnalysisSize_Det"
        managed = False


class TempSalesLiquidation(models.Model):
    """
    Sales Liquidation temp summary mapped to [TEMPSALESLIQUIDATION] in GANESHSSRETAILTRAN.
    """

    location_code = models.IntegerField(db_column="LOCATIONCODE", default=0)
    barcode = models.CharField(db_column="BARCODE", max_length=50, primary_key=True)
    pur_entry_date = models.DateTimeField(db_column="PURENTRYDATE", blank=True, null=True)
    sales_product = models.IntegerField(db_column="SALESPRODUCT", default=0)
    entry_no = models.CharField(db_column="ENTRYNO", max_length=30, blank=True, null=True)
    sales_date = models.DateTimeField(db_column="SALESDATE")
    total_qty = models.DecimalField(db_column="TOTALQTY", max_digits=18, decimal_places=5, default=0)
    rate = models.DecimalField(db_column="RATE", max_digits=18, decimal_places=5, default=0)
    amount = models.DecimalField(db_column="AMOUNT", max_digits=18, decimal_places=5, default=0)
    net_amount = models.DecimalField(db_column="NETAMOUNT", max_digits=18, decimal_places=5, default=0)
    supplier_code = models.IntegerField(db_column="SUPPLIERCODE", default=0)

    class Meta:
        app_label = "textile"
        db_table = "TEMPSALESLIQUIDATION"
        managed = False
