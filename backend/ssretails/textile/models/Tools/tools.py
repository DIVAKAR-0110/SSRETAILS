from django.db import models


class SystemPrintDet(models.Model):
    """MS SQL MAS.SystemPrintDet for Tools -> Port Mapping."""

    system_code = models.IntegerField(primary_key=True, db_column="SystemCode", default=0)
    print_function_code = models.IntegerField(db_column="PrintFunctionCode", default=0)
    company_or_tax_code = models.IntegerField(db_column="CompanyOrTaxCode", default=0)
    printer_port = models.CharField(max_length=10, db_column="PrinterPort", default="0")
    entry_type = models.CharField(max_length=10, db_column="EntryType", default="0")

    class Meta:
        app_label = "textile"
        db_table = "SystemPrintDet"
        managed = False


class SalesPaymentModeChange(models.Model):
    """MS SQL TRAN.SalesPaymentModeChange for Tools -> Pay Mode Change."""

    bill_entry_id = models.CharField(max_length=30, primary_key=True, db_column="BillEntryID")
    entry_date = models.DateTimeField(db_column="EntryDate")
    bill_entry_no = models.CharField(max_length=15, db_column="BillEntryno")
    bill_entry_date = models.DateTimeField(db_column="BillEntryDate")
    from_mode = models.CharField(max_length=15, db_column="FromMode")
    to_mode = models.CharField(max_length=15, db_column="ToMode")
    user_id = models.IntegerField(db_column="UserID", default=1)
    entry_datetime = models.DateTimeField(db_column="EntryDateTime", null=True, blank=True)
    uploaded = models.SmallIntegerField(db_column="Uploaded", default=0)
    location_code = models.IntegerField(db_column="LocationCode", default=4)

    class Meta:
        app_label = "textile"
        db_table = "SalesPaymentModeChange"
        managed = False


class OfflineSystemMas(models.Model):
    """MS SQL MAS.OfflineSystemMas for Tools -> Offline System Master & Offline Creation."""

    code = models.IntegerField(primary_key=True, db_column="Code")
    location_code = models.IntegerField(db_column="LocationCode")
    name = models.CharField(max_length=50, db_column="Name", blank=True, null=True)
    short_name = models.CharField(max_length=25, db_column="ShortName", blank=True, null=True)
    created_date_time = models.DateTimeField(db_column="CreatedDateTime")
    user_id = models.IntegerField(db_column="UserID", default=1)
    server_name = models.CharField(max_length=50, db_column="ServerName", blank=True, null=True)
    server_uid = models.CharField(max_length=50, db_column="ServerUID", blank=True, null=True)
    db_name = models.CharField(max_length=50, db_column="DbName", blank=True, null=True)
    server_pwd = models.CharField(max_length=50, db_column="ServerPwd", blank=True, null=True)
    server_mode = models.CharField(max_length=50, db_column="ServerMode", blank=True, null=True)
    protocol = models.CharField(max_length=50, db_column="Protocol", blank=True, null=True)
    offline_server = models.BooleanField(db_column="OfflineServer", default=False)
    prefix = models.CharField(max_length=1, db_column="Prefix", blank=True, null=True)
    ip_address = models.CharField(max_length=50, db_column="IPAddress", blank=True, null=True)
    last_download_datetime = models.DateTimeField(db_column="LastDownloadDatetime", blank=True, null=True)
    upload_datetime = models.DateTimeField(db_column="UploadloadDatetime", blank=True, null=True)
    schedule_time = models.BigIntegerField(db_column="ScheduleTime", blank=True, null=True)
    active = models.BooleanField(db_column="Active", default=True)
    master_last_download_time = models.DateTimeField(db_column="MasterLastDownloadTime", blank=True, null=True)
    master_schedule_time = models.BigIntegerField(db_column="MasterSchdeuleTime", default=0)

    class Meta:
        app_label = "textile"
        db_table = "OfflineSystemMas"
        managed = False
