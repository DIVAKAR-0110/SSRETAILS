# textile/models/Setup/general.py
from django.db import models


class DateChange(models.Model):
    """Maps to [DateChange] in GANESHSSRETAIL (SPDATECHANGE)."""

    last_date = models.DateTimeField(db_column="LastDate", primary_key=True)
    user_id = models.IntegerField(db_column="UserID", default=0)
    user_entry_date_time = models.DateTimeField(db_column="UserEntryDateTime")
    purchase_last_no = models.IntegerField(db_column="PurchaseLastNo", default=0)

    class Meta:
        app_label = "textile"
        db_table = "DateChange"
        managed = False


class GeneralSetupMas(models.Model):
    """Maps to [GeneralSetupMas] in GANESHSSRETAIL (53 columns, SPGENERALSETUPMAS)."""

    code = models.IntegerField(db_column="Code", primary_key=True)
    accounts = models.BooleanField(db_column="Accounts", default=False)
    accounts_type = models.PositiveSmallIntegerField(db_column="AccountsType", default=0)
    company_based_barcode = models.BooleanField(db_column="CompanyBasedBarcode", default=False)
    link_item_with_lr = models.BooleanField(db_column="LinkItemWithLr", default=False)
    location_code = models.IntegerField(db_column="LocationCode", default=0)
    company_code = models.IntegerField(db_column="CompanyCode", default=0)
    allow_edit_tax_in_pur_ret = models.BooleanField(db_column="AllowEditTaxinPurRet", default=False)
    image_save_location = models.CharField(db_column="ImageSaveLocation", max_length=500, blank=True, null=True)
    product_img_save_location = models.CharField(db_column="ProductImgSaveLocation", max_length=500, blank=True, null=True)
    version = models.CharField(db_column="Version", max_length=50, blank=True, null=True)
    purchase_tax_compulsory = models.BooleanField(db_column="PurchaseTaxCompulsory", default=False)
    company_based = models.BooleanField(db_column="CompanyBased", default=False)
    allow_edit_entry_date = models.BooleanField(db_column="AllowEditEntryDate", default=False)
    bspin = models.BooleanField(db_column="Bspin", default=False)
    counter_based_petty_cash = models.BooleanField(db_column="CounterBasedPettyCash", default=False)
    short_date_format = models.CharField(db_column="ShortDateFormat", max_length=35, blank=True, null=True)
    date_seperator = models.CharField(db_column="DateSeperator", max_length=5, blank=True, null=True)
    long_date_format = models.CharField(db_column="LongDateFormat", max_length=35, blank=True, null=True)
    message_status = models.BooleanField(db_column="MessageStatus", default=False)
    tray_icon_option = models.PositiveSmallIntegerField(db_column="TrayIconOption", default=0)
    enable_email = models.BooleanField(db_column="EnableEmail", null=True, default=False)
    email_id = models.CharField(db_column="EmailId", max_length=50, blank=True, null=True)
    password = models.CharField(db_column="Password", max_length=50, blank=True, null=True)
    port_no = models.IntegerField(db_column="PortNo", null=True, default=0)
    smtp_provider = models.CharField(db_column="SmtpProvider", max_length=50, blank=True, null=True)
    petty_cash_direct_print = models.BooleanField(db_column="PettyCashDirectPrint", default=False)
    date_change_verification = models.BooleanField(db_column="DATECHANGEVERFICATION", default=False)
    allow_date_change = models.BooleanField(db_column="AllowDateChange", default=False)
    allow_sales_cancel = models.BooleanField(db_column="AllowSalesCancel", default=False)
    petty_cash_setup_based = models.BooleanField(db_column="PettyCashSetupBased", default=False)
    tailor_group_code = models.IntegerField(db_column="TailorGroupCode", default=0)
    xml_export = models.BooleanField(db_column="XMLExport", default=False)
    allow_loyalty_card = models.BooleanField(db_column="ALLOWLOYALTYCARD", default=False)
    allow_scheme = models.BooleanField(db_column="ALLOWSCHEME", null=True, default=False)
    direct_account_post = models.BooleanField(db_column="DirectAccountPost", default=False)
    set_only_in_temp_sales = models.BooleanField(db_column="SetOnlyInTempSales", default=False)
    delete_temp_sales_days = models.IntegerField(db_column="DeleteTempsalesDays", default=0)
    delete_return_bill_cancel_days = models.IntegerField(db_column="DeleteReturnBillCancelDays", default=0)
    unsettlement_verify = models.BooleanField(db_column="UnsettlementVerify", default=False)
    petty_cash_company_based = models.BooleanField(db_column="PettyCashCompanyBased", default=False)
    petty_cash_user_based = models.BooleanField(db_column="PettyCashUserBased", default=False)
    default_mail_id = models.BooleanField(db_column="DefaultMailID", default=False)
    to_mail_id = models.CharField(db_column="ToMailID", max_length=50, blank=True, null=True)
    display_cancel_records = models.BooleanField(db_column="DisplayCancelRecords", default=False)
    grid_font = models.CharField(db_column="GridFont", max_length=300, blank=True, null=True)
    rowwise_contra_generation = models.BooleanField(db_column="RowwiseContraGeneration", default=False)
    detection_return_head = models.CharField(db_column="DetectionReturnHead", max_length=50, blank=True, null=True)
    round_hidden_head = models.CharField(db_column="RoundHiddenHead", max_length=50, blank=True, null=True)
    bank_commision = models.CharField(db_column="BankCommision", max_length=50, blank=True, null=True)
    mdi_header_name = models.CharField(db_column="MDIHeaderName", max_length=50, blank=True, null=True)
    reference_recall_type = models.CharField(db_column="ReferenceRecallType", max_length=1, default="A")
    loyalty_card_type = models.IntegerField(db_column="LoyaltycardType", default=0)

    class Meta:
        app_label = "textile"
        db_table = "GeneralSetupMas"
        managed = False


class CommonSetupMas(models.Model):
    """Maps to [CommonSetupMas] in GANESHSSRETAIL (18 columns, SPCOMMONSETUPMAS)."""

    code = models.IntegerField(db_column="Code", primary_key=True)
    location_code = models.IntegerField(db_column="LocationCode", default=0)
    auto_increment_qty = models.BooleanField(db_column="AutoIncrementQty", default=False)
    return_against_single_purchase = models.BooleanField(db_column="ReturnAgainstSinglePurchase", default=False)
    lr_service_amount = models.DecimalField(db_column="LRServiceAmount", max_digits=18, decimal_places=5, default=0)
    no_of_print_in_purchase_return = models.IntegerField(db_column="NoOfPrintInPurchaseReturn", default=0)
    sticker_print_method = models.CharField(db_column="StickerPrintMethod", max_length=10, blank=True, null=True)
    approval_max_allowed = models.IntegerField(db_column="ApprovalMaxAllowed", default=0)
    discount_code = models.IntegerField(db_column="DiscountCode", default=0)
    sales_print_based = models.CharField(db_column="SalesPrintBased", max_length=1, default="N")
    allow_spl_discount = models.BooleanField(db_column="AllowSPLDiscount", default=False)
    lock_all_discount = models.BooleanField(db_column="LockAllDiscount", default=False)
    barcode_star_prefix = models.CharField(db_column="BarcodeStarPrefix", max_length=10, blank=True, null=True)
    allow_loyalty_scan_type = models.BooleanField(db_column="AllowLoyaltyScanType", default=False)
    allow_salesman_scan_barcode = models.BooleanField(db_column="AllowSalesManScanBarcode", default=False)
    check_user_access_time = models.BooleanField(db_column="CheckUserAccessTime", default=False)
    calc_loyalty_for_disc_zero = models.BooleanField(db_column="CalcLoyaltyForDiscZero", default=False)
    allow_fes_autoincrement = models.BooleanField(db_column="AllowFesAutoincrement", default=False)

    class Meta:
        app_label = "textile"
        db_table = "CommonSetupMas"
        managed = False


class DailyOpeningBalance(models.Model):
    """Maps to [DailyOpeningBalance] in GANESHSSRETAILTRAN (SPDAILYOPENINGBALANCE)."""

    location_code = models.IntegerField(db_column="LocationCode", default=0)
    entry_date = models.DateTimeField(db_column="EntryDate", primary_key=True)
    company_code = models.IntegerField(db_column="CompanyCode", default=0)
    counter_code = models.IntegerField(db_column="CounterCode", default=0)
    opening_balance = models.DecimalField(db_column="OpeningBalance", max_digits=18, decimal_places=5, default=0)
    uploaded = models.PositiveSmallIntegerField(db_column="Uploaded", default=0)
    user_entry_date_time = models.DateTimeField(db_column="UserEntryDateTime", blank=True, null=True)
    user_id = models.IntegerField(db_column="UserID", default=0)

    class Meta:
        app_label = "textile"
        db_table = "DailyOpeningBalance"
        managed = False


class UserRightsDet(models.Model):
    """Maps to [UserRightsDet] in GANESHSSRETAIL (SPUSERRIGHTSDET)."""

    code = models.IntegerField(db_column="Code", primary_key=True)
    user_code = models.IntegerField(db_column="UserCode", default=0)
    location_code = models.IntegerField(db_column="LocationCode", default=0)
    menu_name = models.CharField(db_column="MenuName", max_length=50, blank=True, null=True)
    rights = models.CharField(db_column="Rights", max_length=50, blank=True, null=True)
    user_id = models.IntegerField(db_column="UserID", default=0)
    created_date_time = models.DateTimeField(db_column="CreatedDateTime")
    is_edit = models.BooleanField(db_column="isEdit", default=False)

    class Meta:
        app_label = "textile"
        db_table = "UserRightsDet"
        managed = False


class UserRightsCompanyDet(models.Model):
    """Maps to [UserRightsCompanyDet] in GANESHSSRETAIL."""

    user_group_code = models.IntegerField(db_column="UserGroupCode", primary_key=True)
    location_code = models.IntegerField(db_column="LocationCode", default=0)
    user_code = models.IntegerField(db_column="UserCode", default=0)
    company_code = models.IntegerField(db_column="CompanyCode", default=0)

    class Meta:
        app_label = "textile"
        db_table = "UserRightsCompanyDet"
        managed = False


class ItemCategoryMasSetup(models.Model):
    """Maps to [ItemCategoryMasSetup] in GANESHSSRETAIL (SPITEMCATEGORYMASSETUP)."""

    item_category = models.CharField(db_column="ITEMCATEGORY", max_length=50, primary_key=True)
    item_category_name = models.CharField(db_column="ITEMCATEGORYNAME", max_length=50, blank=True, null=True)
    default_value = models.IntegerField(db_column="DEFAULTVALUE", null=True, default=0)
    allow_incentive = models.BooleanField(db_column="ALLOWINCENTIVE", default=False)
    hide_category = models.BooleanField(db_column="HideCategory", default=False)

    class Meta:
        app_label = "textile"
        db_table = "ItemCategoryMasSetup"
        managed = False


class SetupDocumentMas(models.Model):
    """Maps to [SetupDocumentMas] in GANESHSSRETAIL (SPSETUPDOCUMENTMAS)."""

    company_code = models.IntegerField(db_column="CompanyCode", default=0)
    document_type = models.CharField(db_column="DocumentType", max_length=50, blank=True, null=True)
    prefix = models.CharField(db_column="Prefix", max_length=15, blank=True, null=True)
    no_length = models.PositiveSmallIntegerField(db_column="NoLength", default=6)
    seperator = models.CharField(db_column="Seperator", max_length=10, default="/")
    no_generation_type = models.CharField(db_column="NoGenerationType", max_length=15, blank=True, null=True)
    last_no = models.BigIntegerField(db_column="Lastno", default=0)
    direct_print = models.BooleanField(db_column="DirectPrint", default=False)
    last_entry_no = models.CharField(db_column="LastEntryno", max_length=25, blank=True, null=True)
    last_entry_date = models.DateTimeField(db_column="LastEntryDate", blank=True, null=True)
    location_code = models.IntegerField(db_column="LocationCode", default=0)
    document_code = models.IntegerField(db_column="DocumentCode", primary_key=True)

    class Meta:
        app_label = "textile"
        db_table = "SetupDocumentMas"
        managed = False


class SetupDocumentDet(models.Model):
    """Maps to [SetupDocumentDet] in GANESHSSRETAIL."""

    company_code = models.IntegerField(db_column="CompanyCode", default=0)
    document_type = models.CharField(db_column="DocumentType", max_length=50, blank=True, null=True)
    no_generation_type = models.CharField(db_column="NoGenerationType", max_length=50, blank=True, null=True)
    entry_date = models.DateTimeField(db_column="EntryDate", blank=True, null=True)
    last_no = models.BigIntegerField(db_column="Lastno", default=0)
    last_entry_no = models.CharField(db_column="LastEntryno", max_length=50, blank=True, null=True)
    last_entry_date = models.DateTimeField(db_column="LastEntryDate", blank=True, null=True)
    location_code = models.IntegerField(db_column="LocationCode", default=0)
    document_code = models.IntegerField(db_column="DocumentCode", primary_key=True)

    class Meta:
        app_label = "textile"
        db_table = "SetupDocumentDet"
        managed = False


class DataTable(models.Model):
    """Maps to [DataTable] in GANESHSSRETAIL (Master Export Setup, SPDATATABLE)."""

    entry_order_id = models.IntegerField(db_column="EntryOrderID", primary_key=True)
    table_name = models.CharField(db_column="TableName", max_length=50, blank=True, null=True)
    client_system = models.CharField(db_column="ClientSystem", max_length=50, blank=True, null=True)
    server_system = models.CharField(db_column="ServerSystem", max_length=50, blank=True, null=True)
    active = models.BooleanField(db_column="Active", default=False)
    tran_table = models.BooleanField(db_column="TranTable", default=False)

    class Meta:
        app_label = "textile"
        db_table = "DataTable"
        managed = False
