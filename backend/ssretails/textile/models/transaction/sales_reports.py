# backend/ssretails/textile/models/transaction/sales_reports.py
"""
Models Layer: Sales Reports Suite
Maps directly to GANESHSSRETAILTRAN tables:
1. Trans_BillCopy_det
And leverages:
- Trans_SalesApproval_Mas, Trans_SalesApproval_Det
- Trans_SalesApprovalReturn_Mas, Trans_SalesApprovalReturn_Det
- Trans_Loyalty_Redemption_Mas, Trans_LoyaltyCard_Mas, Trans_LoyaltyCard_Det
- Trans_LoyaltyPoints_Mas, Trans_LoyaltyPoints_Det
"""
from django.db import models


class TransBillCopyDet(models.Model):
    """
    Audit log table for printed / viewed duplicate bill copies.
    Maps to Trans_BillCopy_det in GANESHSSRETAILTRAN.
    """
    location_code = models.IntegerField(db_column='LocationCode')
    group_bill_no = models.BooleanField(db_column='GroupBillno', default=False)
    entry_no = models.CharField(db_column='EntryNo', max_length=25, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate', blank=True, null=True)
    mode = models.BooleanField(db_column='Mode', default=False)
    entry_type = models.CharField(db_column='Entrytype', max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID')
    system_name = models.CharField(db_column='SystemName', max_length=50, blank=True, null=True)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', auto_now_add=True)

    class Meta:
        managed = False
        db_table = 'Trans_BillCopy_det'

    def __str__(self):
        return f"BillCopy: {self.entry_no} ({self.location_code}) on {self.entry_date}"
