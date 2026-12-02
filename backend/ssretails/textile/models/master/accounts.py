# textile/models/master/accounts.py
from django.db import models


class GroupHead(models.Model):
    """
    Accounts Group Head model mapped to table [GroupHead] in GANESHSSRETAIL.
    Used by stored procedure spGroupHead.
    """
    id = models.AutoField(primary_key=True, db_column='Code')
    location_code = models.IntegerField(null=True, blank=True, default=0, db_column='LocationCode')
    name = models.CharField(max_length=50, null=True, blank=True, db_column='Name')
    shortname = models.CharField(max_length=25, null=True, blank=True, db_column='ShortName')
    group_head_code = models.IntegerField(null=True, blank=True, default=0, db_column='GroupHeadCode')
    ac_type = models.CharField(max_length=10, null=True, blank=True, db_column='AC_Type')
    head_type = models.IntegerField(null=True, blank=True, default=0, db_column='HeadType')
    sort_by = models.DecimalField(max_digits=18, decimal_places=2, default=0, db_column='SortBy')
    need_detail_report = models.BooleanField(default=False, db_column='NeedDetailReport')
    account_side = models.IntegerField(null=True, blank=True, default=0, db_column='AccountSide')
    active = models.BooleanField(default=True, db_column='Active')
    admin_id = models.IntegerField(null=True, blank=True, default=0, db_column='UserID')
    created_at = models.DateTimeField(auto_now_add=True, db_column='CreatedDateTime')
    update_user_id = models.IntegerField(null=True, blank=True, default=0, db_column='UpdateUserID')
    update_date_time = models.DateTimeField(null=True, blank=True, db_column='UpdateUserEntryDateTime')
    cancel_user_id = models.IntegerField(null=True, blank=True, default=0, db_column='CancelUserID')
    cancel_date_time = models.DateTimeField(null=True, blank=True, db_column='CancelUserEntryDateTime')

    class Meta:
        app_label = 'textile'
        db_table = 'GroupHead'
        managed = False

    def __str__(self):
        return self.name or f"GroupHead #{self.id}"


class Naration(models.Model):
    """
    Naration Master model mapped to table [Naration] in GANESHSSRETAIL.
    Used by stored procedure spNaration.
    """
    id = models.AutoField(primary_key=True, db_column='Code')
    location_code = models.IntegerField(null=True, blank=True, default=0, db_column='LocationCode')
    naration = models.CharField(max_length=200, db_column='Naration')
    active = models.BooleanField(default=True, db_column='Active')
    admin_id = models.IntegerField(null=True, blank=True, default=0, db_column='UserID')
    created_at = models.DateTimeField(auto_now_add=True, db_column='CreatedDateTime')
    update_user_id = models.IntegerField(null=True, blank=True, default=0, db_column='UpdateUserID')
    update_date_time = models.DateTimeField(null=True, blank=True, db_column='UpdateUserEntryDateTime')
    cancel_user_id = models.IntegerField(null=True, blank=True, default=0, db_column='CancelUserID')
    cancel_date_time = models.DateTimeField(null=True, blank=True, db_column='CancelUserEntryDateTime')

    class Meta:
        app_label = 'textile'
        db_table = 'Naration'
        managed = False

    def __str__(self):
        return self.naration


class TransactionHead(models.Model):
    """
    Transaction Head model mapped to table [TransactionHead] in GANESHSSRETAIL.
    Used by stored procedure SPTRANSACTIONHEAD.
    """
    id = models.AutoField(primary_key=True, db_column='Code')
    location_code = models.IntegerField(null=True, blank=True, default=0, db_column='LocationCode')
    name = models.CharField(max_length=50, null=True, blank=True, db_column='Name')
    shortname = models.CharField(max_length=25, null=True, blank=True, db_column='ShortName')
    group_head_code = models.IntegerField(null=True, blank=True, default=0, db_column='GroupHeadCode')
    ac_type = models.CharField(max_length=10, null=True, blank=True, db_column='AC_Type')
    head_type = models.IntegerField(null=True, blank=True, default=0, db_column='HeadType')
    cancel = models.BooleanField(default=False, db_column='Cancel')
    ssretail_code = models.IntegerField(null=True, blank=True, default=0, db_column='SSretailCode')
    admin_id = models.IntegerField(null=True, blank=True, default=0, db_column='UserID')
    created_at = models.DateTimeField(auto_now_add=True, db_column='CreatedDateTime')
    update_user_id = models.IntegerField(null=True, blank=True, default=0, db_column='UpdateUserID')
    update_date_time = models.DateTimeField(null=True, blank=True, db_column='UpdateUserEntryDateTime')
    cancel_user_id = models.IntegerField(null=True, blank=True, default=0, db_column='CancelUserID')
    cancel_date_time = models.DateTimeField(null=True, blank=True, db_column='CancelUserEntryDateTime')

    class Meta:
        app_label = 'textile'
        db_table = 'TransactionHead'
        managed = False

    def __str__(self):
        return self.name or f"TransactionHead #{self.id}"


class AccountSide(models.Model):
    """
    AccountSide lookup model mapped to table [AccountSide] in GANESHSSRETAIL.
    """
    id = models.AutoField(primary_key=True, db_column='Code')
    side = models.CharField(max_length=50, null=True, blank=True, db_column='Side')

    class Meta:
        app_label = 'textile'
        db_table = 'AccountSide'
        managed = False

    def __str__(self):
        return self.side or f"Side #{self.id}"


class CFormSetup(models.Model):
    """
    CFormSetup model mapped to table [CFormSetup] in GANESHSSRETAIL.
    """
    authority = models.CharField(max_length=50, blank=True, db_column='Authority', primary_key=True)
    place = models.CharField(max_length=50, null=True, blank=True, db_column='Place')
    book_no = models.CharField(max_length=50, null=True, blank=True, db_column='BookNo')
    book_s_no = models.CharField(max_length=50, null=True, blank=True, db_column='BookSNo')

    class Meta:
        app_label = 'textile'
        db_table = 'CFormSetup'
        managed = False

    def __str__(self):
        return f"{self.authority} - {self.book_no}"


class SeasonHead(models.Model):
    """
    SeasonHead model mapped to table [SeasonHead] in GANESHSSRETAIL.
    """
    id = models.AutoField(primary_key=True, db_column='Code')
    location_code = models.IntegerField(default=0, db_column='LocationCode')
    name = models.CharField(max_length=50, db_column='Name')
    shortname = models.CharField(max_length=25, db_column='ShortName')
    cancel = models.BooleanField(default=False, db_column='Cancel')
    admin_id = models.IntegerField(null=True, blank=True, default=0, db_column='UserID')
    created_at = models.DateTimeField(auto_now_add=True, db_column='CreatedDateTime')
    update_user_id = models.IntegerField(null=True, blank=True, default=0, db_column='UpdateUserID')
    update_date_time = models.DateTimeField(null=True, blank=True, db_column='UpdateUserEntryDateTime')
    cancel_user_id = models.IntegerField(null=True, blank=True, default=0, db_column='CancelUserID')
    cancel_date_time = models.DateTimeField(null=True, blank=True, db_column='CancelUserEntryDateTime')

    class Meta:
        app_label = 'textile'
        db_table = 'SeasonHead'
        managed = False

    def __str__(self):
        return self.name or f"SeasonHead #{self.id}"


class DayBookSetupMas(models.Model):
    """
    DayBookSetupMas model mapped to table [DayBookSetupMas] in GANESHSSRETAIL.
    """
    id = models.AutoField(primary_key=True, db_column='Code')
    location_code = models.IntegerField(default=0, db_column='LocationCode')
    income_expense_code = models.SmallIntegerField(default=0, db_column='IncomeExpenseCode')
    particulars = models.CharField(max_length=25, db_column='Particulars')
    default_load = models.SmallIntegerField(default=0, db_column='DefaultLoad')
    admin_id = models.IntegerField(default=0, db_column='UserID')
    created_at = models.DateTimeField(null=True, blank=True, db_column='CreatedDateTime')
    visible_order = models.IntegerField(null=True, blank=True, db_column='VisibleOrder')

    class Meta:
        app_label = 'textile'
        db_table = 'DayBookSetupMas'
        managed = False

    def __str__(self):
        return self.particulars or f"DayBookSetup #{self.id}"


class GeneralChequePrint(models.Model):
    """
    GeneralChequePrint model mapped to table [GeneralChequePrint] in GANESHSSRETAIL.
    Used by stored procedure SPGENERALCHQUEPRINT.
    """
    name = models.CharField(max_length=100, blank=True, db_column='Name', primary_key=True)
    amount = models.DecimalField(max_digits=18, decimal_places=2, null=True, blank=True, db_column='Amount')
    cheque_date = models.DateTimeField(null=True, blank=True, db_column='ChequeDate')
    admin_id = models.IntegerField(default=0, db_column='UserID')
    created_at = models.DateTimeField(null=True, blank=True, db_column='CreatedDateTime')

    class Meta:
        app_label = 'textile'
        db_table = 'GeneralChequePrint'
        managed = False

    def __str__(self):
        return f"{self.name} ({self.amount})"


class ChequeDesignPath(models.Model):
    """
    ChequeDesignPath model mapped to table [ChequeDesignPath] in GANESHSSRETAIL.
    """
    filename1 = models.CharField(max_length=50, blank=True, db_column='FILENAME1', primary_key=True)
    filepath = models.CharField(max_length=500, null=True, blank=True, db_column='FILEPATH')
    filecontent = models.TextField(null=True, blank=True, db_column='FILECONTENT')

    class Meta:
        app_label = 'textile'
        db_table = 'ChequeDesignPath'
        managed = False

    def __str__(self):
        return self.filename1 or self.filepath or "ChequeDesignPath"


class CompanyWisePending(models.Model):
    """
    CompanyWisePending model mapped to table [CompanyWisePending] in GANESHSSRETAIL.
    """
    company_code = models.CharField(max_length=100, blank=True, db_column='CompanyCode', primary_key=True)
    ac_wise = models.DecimalField(max_digits=18, decimal_places=2, default=0, db_column='ACWise')
    bill_wise = models.DecimalField(max_digits=18, decimal_places=2, default=0, db_column='BillWise')
    type = models.BooleanField(null=True, blank=True, db_column='type')

    class Meta:
        app_label = 'textile'
        db_table = 'CompanyWisePending'
        managed = False

    def __str__(self):
        return f"CompanyWisePending {self.company_code} (type={self.type})"




