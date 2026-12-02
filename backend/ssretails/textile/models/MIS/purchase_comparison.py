# textile/models/MIS/purchase_comparison.py
from django.db import models


class StockAttach(models.Model):
    """
    Purchase-to-Barcode mapping table [StockAttach] in GANESHSSRETAILTRAN.
    Used to link purchase transactions to stock barcodes and categories.
    """

    barcode = models.CharField(db_column="BarCode", max_length=50, primary_key=True)
    location_code = models.IntegerField(db_column="LocationCode", default=0)
    company_code = models.IntegerField(db_column="CompanyCode", default=0)
    entry_id = models.CharField(db_column="EntryID", max_length=30)
    pur_size_det_code = models.IntegerField(db_column="PurSizeDetCode", default=0)
    verified = models.BooleanField(db_column="Verified", default=False)
    edited = models.BooleanField(db_column="Edited", default=False)
    uploaded = models.PositiveSmallIntegerField(db_column="Uploaded", default=0)
    entry_date = models.DateTimeField(db_column="EntryDate", blank=True, null=True)

    class Meta:
        app_label = "textile"
        db_table = "StockAttach"
        managed = False

    def __str__(self):
        return f"StockAttach({self.barcode} <- {self.entry_id})"
