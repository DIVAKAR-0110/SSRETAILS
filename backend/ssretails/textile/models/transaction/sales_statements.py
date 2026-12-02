# backend/ssretails/textile/models/transaction/sales_statements.py
"""
Models Layer: Sales Statements Suite
Maps to GANESHSSRETAILTRAN tables:
1. DailyExpenses
And leverages:
- Trans_Sales_Mas, Trans_Sales_Det
- Trans_Settlement_Mas, Trans_SettlementSalesBill_Det
"""
from django.db import models


class DailyExpenses(models.Model):
    """
    Daily expenses table queried by SPMULTIVIEW and daily expense statements.
    Maps to DailyExpenses in GANESHSSRETAILTRAN.
    """
    location_code = models.IntegerField(db_column='LocationCode')
    entry_date = models.DateTimeField(db_column='EntryDate')
    company_code = models.IntegerField(db_column='CompanyCode')
    counter_code = models.IntegerField(db_column='CounterCode')
    expense_code = models.IntegerField(db_column='ExpenseCode')
    particulars = models.CharField(db_column='Particulars', max_length=50, blank=True, null=True)
    credit = models.DecimalField(db_column='Credit', max_digits=18, decimal_places=5, default=0)
    debit = models.DecimalField(db_column='Debit', max_digits=18, decimal_places=5, default=0)
    uploaded = models.IntegerField(db_column='Uploaded', default=0)
    printed = models.IntegerField(db_column='Printed', default=0)
    user_entry_date_time = models.DateTimeField(db_column='UserEntryDateTime', blank=True, null=True)
    user_id = models.IntegerField(db_column='UserID', default=0)
    employee_code = models.IntegerField(db_column='EmployeeCode', default=0)

    class Meta:
        managed = False
        db_table = 'DailyExpenses'

    def __str__(self):
        return f"DailyExpense: {self.particulars} (Debit: {self.debit}) on {self.entry_date}"
