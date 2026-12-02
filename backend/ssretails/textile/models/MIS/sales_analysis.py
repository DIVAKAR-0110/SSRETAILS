# textile/models/MIS/sales_analysis.py
from django.db import models


class StockMas(models.Model):
    """
    Stock Master model mapped to table [StockMas] in GANESHSSRETAILTRAN.
    Used across MIS Sales & Stock Analysis / Statement reports.
    """

    barcode = models.CharField(db_column="Barcode", max_length=50, primary_key=True)
    location_code = models.IntegerField(db_column="LocationCode", default=0)
    company_code = models.IntegerField(db_column="CompanyCode", default=0)
    supplier_code = models.IntegerField(db_column="SupplierCode", default=0)
    inv_no = models.CharField(db_column="Invno", max_length=50, blank=True, null=True)
    inv_date = models.DateTimeField(db_column="InvDate", blank=True, null=True)
    pur_entry_date = models.DateTimeField(db_column="PurEntryDate", blank=True, null=True)
    pb_rate = models.DecimalField(db_column="PBRate", max_digits=18, decimal_places=5, default=0)
    particulars = models.CharField(db_column="Particulars", max_length=250, blank=True, null=True)
    barcode_type = models.CharField(db_column="BarcodeType", max_length=25, blank=True, null=True)
    product_code = models.IntegerField(db_column="ProductCode", default=0)
    item_code = models.IntegerField(db_column="ItemCode", default=0)
    design_no = models.CharField(db_column="Designno", max_length=50, blank=True, null=True)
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
    sales_tax1_code = models.IntegerField(db_column="SalesTax1Code", default=0)
    stock_qty = models.DecimalField(db_column="StockQty", max_digits=18, decimal_places=5, default=0)
    opening_qty = models.DecimalField(db_column="OpeningQty", max_digits=18, decimal_places=5, default=0)
    pur_qty = models.DecimalField(db_column="PurQty", max_digits=18, decimal_places=5, default=0)
    accepted_qty = models.DecimalField(db_column="AcceptedQty", max_digits=18, decimal_places=5, default=0)
    offer_qty = models.DecimalField(db_column="OfferQty", max_digits=18, decimal_places=5, default=0)
    pur_ret_qty = models.DecimalField(db_column="PurRetQty", max_digits=18, decimal_places=5, default=0)
    sal_qty = models.DecimalField(db_column="SalQty", max_digits=18, decimal_places=5, default=0)
    sal_ret_qty = models.DecimalField(db_column="SalRetQty", max_digits=18, decimal_places=5, default=0)
    sal_inv_qty = models.DecimalField(db_column="SalInvQty", max_digits=18, decimal_places=5, default=0)
    sal_inv_ret_qty = models.DecimalField(db_column="SalInvRetQty", max_digits=18, decimal_places=5, default=0)
    san_add_qty = models.DecimalField(db_column="SanAddQty", max_digits=18, decimal_places=5, default=0)
    san_less_qty = models.DecimalField(db_column="SanLessQty", max_digits=18, decimal_places=5, default=0)
    inward_qty = models.DecimalField(db_column="InwardQty", max_digits=18, decimal_places=5, default=0)
    outward_qty = models.DecimalField(db_column="OutWardQty", max_digits=18, decimal_places=5, default=0)
    fest_inward_qty = models.DecimalField(db_column="FestInwardQty", max_digits=18, decimal_places=5, default=0)
    fest_outward_qty = models.DecimalField(db_column="FestOutWardQty", max_digits=18, decimal_places=5, default=0)
    approval_qty = models.DecimalField(db_column="ApprovalQty", max_digits=18, decimal_places=5, default=0)
    pur_rate = models.DecimalField(db_column="PurRate", max_digits=18, decimal_places=5, default=0)
    landed_cost = models.DecimalField(db_column="LandedCost", max_digits=18, decimal_places=5, default=0)
    mrp = models.DecimalField(db_column="MRP", max_digits=18, decimal_places=5, default=0)
    sale_rate = models.DecimalField(db_column="SaleRate", max_digits=18, decimal_places=5, default=0)
    wholesale_rate = models.DecimalField(db_column="WholeSaleRate", max_digits=18, decimal_places=5, default=0)
    sales_discount_rate = models.DecimalField(db_column="SalesDiscountRate", max_digits=18, decimal_places=5, default=0)
    fixed_sale_discount_rate = models.DecimalField(db_column="FixedSaleDiscountRate", max_digits=18, decimal_places=5, default=0)
    star_item_code = models.CharField(db_column="StarItemCode", max_length=25, blank=True, null=True)

    class Meta:
        app_label = "textile"
        db_table = "StockMas"
        managed = False

    def __str__(self):
        return f"{self.barcode} (StockQty: {self.stock_qty})"
