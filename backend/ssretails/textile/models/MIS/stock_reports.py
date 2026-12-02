# textile/models/MIS/stock_reports.py
from django.db import models


class StockTran(models.Model):
    """
    Stock Transaction summary model mapped to table [STOCKTRAN] in GANESHSSRETAILTRAN.
    Matches exact 18 SQL Server columns for inward/outward stock movements.
    """

    barcode = models.CharField(db_column="BARCODE", max_length=50, primary_key=True)
    location_code = models.IntegerField(db_column="LOCATIONCODE", default=0)
    pur_qty = models.DecimalField(db_column="PURQTY", max_digits=18, decimal_places=5, default=0)
    accepted_qty = models.DecimalField(db_column="ACCEPTEDQTY", max_digits=18, decimal_places=5, default=0)
    offer_qty = models.DecimalField(db_column="OFFERQTY", max_digits=18, decimal_places=5, default=0)
    pur_ret_qty = models.DecimalField(db_column="PURRETQTY", max_digits=18, decimal_places=5, default=0)
    pur_ret_offer_qty = models.DecimalField(db_column="PURRETOFFERQTY", max_digits=18, decimal_places=5, default=0)
    sal_qty = models.DecimalField(db_column="SALQTY", max_digits=18, decimal_places=5, default=0)
    sal_ret_qty = models.DecimalField(db_column="SALRETQTY", max_digits=18, decimal_places=5, default=0)
    san_add_qty = models.DecimalField(db_column="SANADDQTY", max_digits=18, decimal_places=5, default=0)
    san_less_qty = models.DecimalField(db_column="SANLESSQTY", max_digits=18, decimal_places=5, default=0)
    inward_qty = models.DecimalField(db_column="INWARDQTY", max_digits=18, decimal_places=5, default=0)
    outward_qty = models.DecimalField(db_column="OUTWARDQTY", max_digits=18, decimal_places=5, default=0)
    approval_qty = models.DecimalField(db_column="APPROVALQTY", max_digits=18, decimal_places=5, default=0)
    sal_inv_qty = models.DecimalField(db_column="SALINVQTY", max_digits=18, decimal_places=5, default=0)
    sal_inv_ret_qty = models.DecimalField(db_column="SALINVRETQTY", max_digits=18, decimal_places=5, default=0)
    fest_out = models.DecimalField(db_column="FESTOUT", max_digits=18, decimal_places=5, default=0)
    fest_in = models.DecimalField(db_column="FESTIN", max_digits=18, decimal_places=5, default=0)

    class Meta:
        app_label = "textile"
        db_table = "STOCKTRAN"
        managed = False

    def __str__(self):
        return f"STOCKTRAN({self.barcode}, Loc={self.location_code})"
