"""
textile/models/transaction/accounts.py
Models for Accounts transactions:
- Trans_TransactionTable
Database: GANESHSSRETAILTRAN
"""
from django.db import models


class TransTransactionTable(models.Model):
    entry_id = models.CharField(db_column='EntryID', max_length=30, primary_key=True)
    location_name = models.CharField(db_column='LocationName', max_length=50, blank=True, null=True)
    company_name = models.CharField(db_column='CompanyName', max_length=50, blank=True, null=True)
    entry_type = models.CharField(db_column='EntryType', max_length=5, blank=True, null=True)
    entry_no = models.CharField(db_column='EntryNo', max_length=15, blank=True, null=True)
    entry_date = models.DateTimeField(db_column='EntryDate', blank=True, null=True)
    acc_head_name = models.CharField(db_column='AccHeadName', max_length=50, blank=True, null=True)
    naration = models.CharField(db_column='Naration', max_length=200, blank=True, null=True)
    debit = models.DecimalField(db_column='Debit', max_digits=18, decimal_places=5, default=0)
    credit = models.DecimalField(db_column='Credit', max_digits=18, decimal_places=5, default=0)
    tax_type = models.IntegerField(db_column='TaxType', default=0)
    ref_no = models.CharField(db_column='RefNo', max_length=50, blank=True, null=True)
    ref_date = models.DateTimeField(db_column='RefDate', blank=True, null=True)
    lr_no = models.CharField(db_column='LRNo', max_length=50, blank=True, null=True)
    lr_date = models.DateTimeField(db_column='LRDate', blank=True, null=True)
    transport = models.CharField(db_column='Transport', max_length=50, blank=True, null=True)
    cheque_no = models.CharField(db_column='ChequeNo', max_length=50, blank=True, null=True)
    passed_date = models.DateTimeField(db_column='PassedDate', blank=True, null=True)
    saved_order = models.IntegerField(db_column='SavedOrder', default=0)
    acc_entry_id = models.CharField(db_column='AccEntryID', max_length=30, blank=True, null=True)
    acc_entry_no = models.CharField(db_column='AccEntryNo', max_length=15, blank=True, null=True)
    tax_head_name = models.CharField(db_column='TaxHeadName', max_length=100, blank=True, null=True)
    tax_on_amount = models.DecimalField(db_column='TaxonAmount', max_digits=18, decimal_places=5, default=0)
    cancel = models.BooleanField(db_column='Cancel', default=False)
    due_date = models.DateTimeField(db_column='DueDate', blank=True, null=True)
    acc_head_code = models.IntegerField(db_column='AccHeadCode', default=0)
    tax_head_code = models.IntegerField(db_column='TaxHeadCode', default=0)

    class Meta:
        managed = False
        db_table = 'Trans_TransactionTable'

    def __str__(self):
        return f"{self.entry_no} - {self.acc_head_name} (Dr: {self.debit}, Cr: {self.credit})"
