# textile/models/MIS/sales_graph.py
from django.db import models


class DlyGraphSaleSettings(models.Model):
    """
    Daywise Sales Graph user settings mapped to table [DlyGraphSaleSettings] in GANESHSSRETAIL.
    Matches exact SQL Server schema (20 columns).
    """

    user_code = models.IntegerField(db_column="UserCode", primary_key=True)
    time_from = models.DateTimeField(db_column="TimeFrom", blank=True, null=True)
    time_to = models.DateTimeField(db_column="TimeTo", blank=True, null=True)
    interval = models.PositiveSmallIntegerField(db_column="Interval", default=1)
    group_by = models.CharField(db_column="GroupBy", max_length=50, blank=True, null=True)
    chart_type = models.IntegerField(db_column="ChartType", blank=True, null=True)
    location_code = models.IntegerField(db_column="LocationCode", blank=True, null=True)
    company_code = models.IntegerField(db_column="CompanyCode", blank=True, null=True)
    product_code = models.IntegerField(db_column="ProductCode", blank=True, null=True)
    item_code = models.IntegerField(db_column="ItemCode", blank=True, null=True)
    item_category_code1 = models.IntegerField(db_column="ItemCategoryCode1", blank=True, null=True)
    item_category_code2 = models.IntegerField(db_column="ItemCategoryCode2", blank=True, null=True)
    item_category_code3 = models.IntegerField(db_column="ItemCategoryCode3", blank=True, null=True)
    item_category_code4 = models.IntegerField(db_column="ItemCategoryCode4", blank=True, null=True)
    item_category_code5 = models.IntegerField(db_column="ItemCategoryCode5", blank=True, null=True)
    item_category_code6 = models.IntegerField(db_column="ItemCategoryCode6", blank=True, null=True)
    item_category_code7 = models.IntegerField(db_column="ItemCategoryCode7", blank=True, null=True)
    item_category_code8 = models.IntegerField(db_column="ItemCategoryCode8", blank=True, null=True)
    item_category_code9 = models.IntegerField(db_column="ItemCategoryCode9", blank=True, null=True)
    item_category_code10 = models.IntegerField(db_column="ItemCategoryCode10", blank=True, null=True)

    class Meta:
        app_label = "textile"
        db_table = "DlyGraphSaleSettings"
        managed = False

    def __str__(self):
        return f"DlyGraphSaleSettings(User={self.user_code}, GroupBy={self.group_by})"
