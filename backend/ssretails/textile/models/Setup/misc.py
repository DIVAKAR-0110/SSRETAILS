from django.db import models


class ProductDatewiseIncentiveSetup(models.Model):
    """MS SQL MAS.ProductDatewiseIncentiveSetup for Setup -> Sales -> Product Incentive Setup."""

    product_code = models.IntegerField(primary_key=True, db_column="ProductCode", default=0)
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    old_from_date = models.DateTimeField(db_column="OldFromDate", null=True, blank=True)
    old_to_date = models.DateTimeField(db_column="OldToDate", null=True, blank=True)
    new_from_date = models.DateTimeField(db_column="NewFromDate", null=True, blank=True)
    new_to_date = models.DateTimeField(db_column="NewToDate", null=True, blank=True)
    old_com_per = models.DecimalField(max_digits=18, decimal_places=5, db_column="OldComPer", default=0)
    old_com_amt = models.DecimalField(max_digits=18, decimal_places=5, db_column="OldComAmt", default=0)
    new_com_per = models.DecimalField(max_digits=18, decimal_places=5, db_column="NewComPer", default=0)
    new_com_amt = models.DecimalField(max_digits=18, decimal_places=5, db_column="NewComAmt", default=0)

    class Meta:
        app_label = "textile"
        db_table = "ProductDatewiseIncentiveSetup"
        managed = False


class EmployeeMappingSetup(models.Model):
    """MS SQL MAS.EmployeeMappingSetup for Setup -> Sales -> Employee Mapping Setup."""

    employee_code = models.IntegerField(primary_key=True, db_column="EmployeeCode", default=0)
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    employee_code1 = models.IntegerField(db_column="EmployeeCode1", default=0)
    commission_amount = models.DecimalField(
        max_digits=18, decimal_places=2, db_column="CommissionAmount", default=0
    )

    class Meta:
        app_label = "textile"
        db_table = "EmployeeMappingSetup"
        managed = False


class PaymentSetupMas(models.Model):
    """MS SQL MAS.PaymentSetupMas for Setup -> Payment -> Payment Setup."""

    code = models.AutoField(primary_key=True, db_column="Code")
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    allow_supplier_advance = models.IntegerField(db_column="AllowSupplierAdvance", default=0)

    class Meta:
        app_label = "textile"
        db_table = "PaymentSetupMas"
        managed = False


class ExportSetupDocument(models.Model):
    """MS SQL MAS.ExportSetupDocument for Accounts Export numbering."""

    company_code = models.IntegerField(primary_key=True, db_column="CompanyCode", default=1)
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    entry_name = models.CharField(max_length=50, db_column="EntryName", null=True, blank=True)
    table_name = models.CharField(max_length=50, db_column="TableName", null=True, blank=True)
    prefix = models.CharField(max_length=20, db_column="Prefix", null=True, blank=True)
    last_number = models.IntegerField(db_column="LastNumber", default=0)

    class Meta:
        app_label = "textile"
        db_table = "ExportSetupDocument"
        managed = False


class TransAccountPostingDet(models.Model):
    """MS SQL TRAN.Trans_AccountPosting_Det for Accounts Posting status."""

    entry_id = models.CharField(max_length=30, primary_key=True, db_column="EntryID")
    entry_no = models.CharField(max_length=15, db_column="Entryno")
    entry_date = models.DateTimeField(db_column="EntryDate")
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    entry_type = models.CharField(max_length=50, db_column="EntryType")
    acc_entry_id = models.CharField(max_length=50, db_column="AccEntryID")
    acc_entry_no = models.CharField(max_length=30, db_column="AccEntryno")
    acc_cash_entry_id = models.CharField(max_length=50, db_column="AccCashEntryID")
    acc_cash_entry_no = models.CharField(max_length=30, db_column="AccCashEntryno")
    verified = models.BooleanField(db_column="Verified", default=False)
    edited = models.BooleanField(db_column="Edited", default=False)

    class Meta:
        app_label = "textile"
        db_table = "Trans_AccountPosting_Det"
        managed = False
