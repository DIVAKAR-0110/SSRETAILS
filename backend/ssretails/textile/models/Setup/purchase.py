from django.db import models


class PurchaseSetupMas(models.Model):
    """MS SQL MAS.PurchaseSetupMas (65 columns) for Setup -> Purchase -> Purchase."""

    code = models.AutoField(primary_key=True, db_column="Code")
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    size_method = models.CharField(max_length=2, db_column="SizeMethod", default="CL")
    encrypt_cost_price = models.BooleanField(db_column="EncryptCostPrice", default=False)
    encrypt_profit_percent = models.BooleanField(db_column="EncryptProfitPercent", default=False)
    encrypt_landing_cost = models.BooleanField(db_column="EncryptLandingCost", default=False)
    encrypt_mrp = models.BooleanField(db_column="EncryptMRP", default=False)
    visible_cost_price = models.BooleanField(db_column="VisibleCostPrice", default=False)
    visible_profit_percent = models.BooleanField(db_column="VisibleProfitPercent", default=False)
    visible_landing_cost = models.BooleanField(db_column="VisibleLandingCost", default=False)
    visible_mrp = models.BooleanField(db_column="VisibleMRP", default=False)
    group_bill = models.BooleanField(db_column="GroupBill", default=False)
    row_discount = models.BooleanField(db_column="RowDiscount", default=False)
    purchase_tax2 = models.BooleanField(db_column="PurchaseTax2", default=False)
    purchase_tax3 = models.BooleanField(db_column="PurchaseTax3", default=False)
    sales_tax2 = models.BooleanField(db_column="SalesTax2", default=False)
    sales_tax3 = models.BooleanField(db_column="SalesTax3", default=False)
    sales_discount = models.BooleanField(db_column="SalesDiscount", default=True)
    sales_fixed_discount = models.BooleanField(db_column="SalesFixedDiscount", default=False)
    whole_sale = models.BooleanField(db_column="WholeSale", default=False)
    allow_double_from_size = models.BooleanField(db_column="AllowDoubleFromSize", default=False)
    allow_size_method = models.BooleanField(db_column="AllowSizeMethod", default=True)
    allow_image_display = models.BooleanField(db_column="AllowImageDisplay", default=False)
    allow_matrix_display = models.BooleanField(db_column="AllowMatrixDisplay", default=False)
    apply_discount_on = models.BooleanField(db_column="ApplyDiscounton", default=False)
    apply_roundoff_on = models.BooleanField(db_column="ApplyRoundoffon", default=False)
    roundoff_option = models.SmallIntegerField(db_column="RoundoffOption", default=1)
    allow_edit_of_add_percent = models.BooleanField(db_column="AllowEditOfAddPercent", default=False)
    consider_row_disc_for_accepted_rate = models.BooleanField(
        db_column="ConsiderRowDiscForAcceptedRate", default=False
    )
    crd_dbt_note_for_zero_qty_diff = models.BooleanField(
        db_column="CrdDbtNoteForZeroQtyDiff", default=True
    )
    default_profit_percent_from = models.BooleanField(db_column="DefaultProfitPercentFrom", default=False)
    lr_details = models.BooleanField(db_column="LrDetails", default=False)
    agent_details = models.BooleanField(db_column="AgentDetails", default=True)
    cash_discount = models.BooleanField(db_column="CashDiscount", default=False)
    margin_details = models.BooleanField(db_column="MarginDetails", default=True)
    change_product_in_festival = models.BooleanField(db_column="ChangeProductInFestival", default=False)
    allow_size_diff_refresh = models.BooleanField(db_column="AllowSizeDiffRefresh", default=True)
    row_discount2 = models.BooleanField(db_column="RowDiscount2", default=False)
    margin_setup_mas = models.BooleanField(db_column="MarginSetupMas", default=False)
    edit_sales_rate = models.BooleanField(db_column="EditSalesRate", default=True)
    edit_sd_rate = models.BooleanField(db_column="EditSDRate", default=True)
    edit_fd_rate = models.BooleanField(db_column="EditFDRate", default=False)
    edit_whole_sale_rate = models.BooleanField(db_column="EditWholeSaleRate", default=False)
    edit_mrp = models.BooleanField(db_column="EditMRP", default=True)
    guarentee = models.BooleanField(db_column="Guarentee", default=False)
    dry_wash = models.BooleanField(db_column="DryWash", default=False)
    product_selection = models.BooleanField(db_column="ProductSelection", default=False)
    duedate_option = models.CharField(max_length=50, db_column="DuedateOption", default="InvoiceDate")
    star_encription = models.BooleanField(db_column="StarEncription", default=False)
    default_tax_type_code = models.IntegerField(db_column="DefaultTaxTypeCode", default=1)
    lr_inv_no_and_date = models.BooleanField(db_column="LRINVNOANDDATE", default=False)
    size_det_focus = models.BooleanField(db_column="SIZEDETFOCUS", default=False)
    save_confirmation = models.BooleanField(db_column="SAVECONFIRMATION", default=True)
    item_category_based_on_product = models.BooleanField(
        db_column="ItemCategoryBasedonProduct", default=True
    )
    allow_season_discount = models.BooleanField(db_column="AllowSeasonDiscount", default=True)
    festival_stock_check = models.BooleanField(db_column="FestivalStockCheck", default=False)
    lr_auto_num_generation = models.IntegerField(db_column="LRAutoNumGeneration", default=0)
    discount_markup = models.BooleanField(db_column="DiscountMarkup", default=False)
    discount_margin = models.BooleanField(db_column="DiscountMargin", default=False)
    cash_inv_no_auto_gen = models.BooleanField(db_column="CashInvNoAutoGen", default=False)
    inv_no_prefix = models.CharField(max_length=10, db_column="InvNoPrefix", null=True, blank=True, default="")
    generation_type = models.CharField(
        max_length=15, db_column="GenerationType", null=True, blank=True, default=""
    )
    last_inv_no = models.IntegerField(db_column="LastInvNo", default=0)
    allow_edit_cost_in_fest = models.BooleanField(db_column="AllowEditCostInFest", default=False)
    cost_line_prefix = models.CharField(
        max_length=10, db_column="CostLinePrefix", null=True, blank=True, default=""
    )

    class Meta:
        app_label = "textile"
        db_table = "PurchaseSetupMas"
        managed = False


class PurchaseColorSetup(models.Model):
    """MS SQL MAS.PurchaseColorSetup for Purchase Setup Coloring Option."""

    code = models.AutoField(primary_key=True, db_column="Code")
    value1 = models.IntegerField(db_column="Value1", default=0)
    value2 = models.IntegerField(db_column="Value2", default=0)
    condition = models.CharField(max_length=10, db_column="Condition", default="")
    color = models.IntegerField(db_column="Color", default=0)
    location_code = models.IntegerField(db_column="LOCATIONCODE", default=4)
    setup_code = models.IntegerField(db_column="SetupCode", default=0)

    class Meta:
        app_label = "textile"
        db_table = "PurchaseColorSetup"
        managed = False


class ColumnOrderSetup(models.Model):
    """MS SQL MAS.ColumnOrderSetup for Detail 2 Item Details (PID) and Size Details (PSD)."""

    code = models.AutoField(primary_key=True, db_column="Code")
    column_name = models.CharField(max_length=50, db_column="ColumnName")
    visible = models.BooleanField(db_column="Visible", default=True)
    column_order = models.IntegerField(db_column="ColumnOrder", default=0)
    focus_column = models.CharField(max_length=50, db_column="FocusColumn", null=True, blank=True)
    entry_type = models.CharField(max_length=50, db_column="EntryType")
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    setup_code = models.IntegerField(db_column="SetupCode", default=0)

    class Meta:
        app_label = "textile"
        db_table = "ColumnOrderSetup"
        managed = False


class PurchaseTypeDocumentMas(models.Model):
    """MS SQL MAS.PurchaseTypeDocumentMas for Purchase Entry No & Purchase Group Entry No."""

    entry_order_id = models.IntegerField(primary_key=True, db_column="EntryOrderID")
    purchase_type_code = models.IntegerField(db_column="PurchaseTypeCode", default=1)
    company_code = models.IntegerField(db_column="CompanyCode", default=1)
    document_type = models.CharField(max_length=50, db_column="DocumentType", null=True, blank=True)
    prefix = models.CharField(max_length=15, db_column="Prefix", null=True, blank=True)
    no_length = models.SmallIntegerField(db_column="NoLength", default=6)
    seperator = models.CharField(max_length=10, db_column="Seperator", default="/")
    no_generation_type = models.CharField(
        max_length=15, db_column="NoGenerationType", null=True, blank=True
    )
    last_no = models.BigIntegerField(db_column="Lastno", default=0)
    direct_print = models.BooleanField(db_column="DirectPrint", default=False)
    last_entry_no = models.CharField(max_length=25, db_column="LastEntryno", null=True, blank=True)
    last_entry_date = models.DateTimeField(db_column="LastEntryDate", null=True, blank=True)
    active = models.BooleanField(db_column="Active", default=True)
    location_code = models.IntegerField(db_column="LocationCode", default=4)

    class Meta:
        app_label = "textile"
        db_table = "PurchaseTypeDocumentMas"
        managed = False


class PurchaseTypeDocumentDet(models.Model):
    """MS SQL MAS.PurchaseTypeDocumentDet for yearly/monthly/daily entry number tracking."""

    entry_order_id = models.IntegerField(primary_key=True, db_column="EntryOrderID")
    purchase_type_code = models.IntegerField(db_column="PurchaseTypeCode", default=1)
    mas_entry_order_id = models.IntegerField(db_column="MasEntryOrderID", default=0)
    company_code = models.IntegerField(db_column="CompanyCode", default=1)
    document_type = models.CharField(max_length=50, db_column="DocumentType", null=True, blank=True)
    no_generation_type = models.CharField(
        max_length=50, db_column="NoGenerationType", null=True, blank=True
    )
    entry_date = models.DateTimeField(db_column="EntryDate", null=True, blank=True)
    last_no = models.BigIntegerField(db_column="Lastno", default=0)
    last_entry_no = models.CharField(max_length=50, db_column="LastEntryno", null=True, blank=True)
    last_entry_date = models.DateTimeField(db_column="LastEntryDate", null=True, blank=True)
    active = models.BooleanField(db_column="Active", default=True)
    location_code = models.IntegerField(db_column="LocationCode", default=4)

    class Meta:
        app_label = "textile"
        db_table = "PurchaseTypeDocumentDet"
        managed = False


class NumberEncrypt(models.Model):
    """MS SQL MAS.NumberEncrypt for Setup -> Purchase -> Cost Encryption."""

    code = models.AutoField(primary_key=True, db_column="Code")
    location_code = models.IntegerField(db_column="LocationCode", default=4)
    number = models.CharField(max_length=1, db_column="Number")
    string = models.CharField(max_length=1, db_column="String", default="")
    display_char = models.CharField(max_length=1, db_column="DisplayChar", default="")
    cancel = models.BooleanField(db_column="Cancel", default=False)

    class Meta:
        app_label = "textile"
        db_table = "NumberEncrypt"
        managed = False


class BarCodeSetupMas(models.Model):
    """MS SQL MAS.BarCodeSetupMas for Setup -> Purchase -> Barcode."""

    code = models.AutoField(primary_key=True, db_column="Code")
    company_code = models.IntegerField(db_column="CompanyCode", default=1)
    valid_from = models.DateTimeField(db_column="ValidFrom")
    valid_to = models.DateTimeField(db_column="ValidTo")
    is_date_wise = models.BooleanField(db_column="isDateWise", default=False)
    is_month_wise = models.BooleanField(db_column="isMonthWise", default=False)
    increment_type = models.BooleanField(db_column="IncrementType", default=False)
    fixed_length = models.SmallIntegerField(db_column="FixedLength", default=9)
    location_code = models.IntegerField(db_column="LocationCode", default=4)

    class Meta:
        app_label = "textile"
        db_table = "BarCodeSetupMas"
        managed = False


class BarCodeSetupDet(models.Model):
    """MS SQL MAS.BarCodeSetupDet for Barcode segments (PREFIX, CODE, etc.)."""

    entry_order_id = models.AutoField(primary_key=True, db_column="EntryOrderID")
    setup_code = models.IntegerField(db_column="SetupCode")
    particulars = models.CharField(max_length=35, db_column="Particulars")
    char_length = models.SmallIntegerField(db_column="CharLength", default=0)
    char_type = models.CharField(max_length=20, db_column="CharType", default="0")
    prefix = models.CharField(max_length=25, db_column="Prefix", null=True, blank=True, default="")

    class Meta:
        app_label = "textile"
        db_table = "BarCodeSetupDet"
        managed = False


class BarCodeDatePartSetup(models.Model):
    """MS SQL MAS.BarCodeDatePartSetup for Barcode Date/Month prefix mapping."""

    setup_code = models.IntegerField(primary_key=True, db_column="SetupCode")
    prefix = models.CharField(max_length=25, db_column="Prefix")
    date_part_type = models.CharField(max_length=15, db_column="DatePartType")
    date_part = models.IntegerField(db_column="DatePart")

    class Meta:
        app_label = "textile"
        db_table = "BarCodeDatePartSetup"
        managed = False


class BarcodePrintSetupMas(models.Model):
    """MS SQL MAS.BarcodePrintSetupMas for Barcode Print and Barcode Print Old."""

    code = models.AutoField(primary_key=True, db_column="Code")
    name = models.CharField(max_length=50, db_column="Name")
    print_type = models.BooleanField(db_column="PrintType", default=False)
    no_of_copies = models.SmallIntegerField(db_column="NoofCopies", default=1)
    across = models.SmallIntegerField(db_column="Across", default=2)
    seperator = models.CharField(max_length=5, db_column="Seperator", null=True, blank=True, default="")
    header_content = models.TextField(db_column="HeaderContent", null=True, blank=True, default="")
    footer_content = models.TextField(db_column="FooterContent", null=True, blank=True, default="")
    active = models.BooleanField(db_column="Active", default=True)
    user_id = models.IntegerField(db_column="UserID", default=1)
    created_datetime = models.DateTimeField(db_column="CreatedDateTime", null=True, blank=True)
    header_content1 = models.TextField(db_column="HeaderContent1", null=True, blank=True, default="")
    footer_content1 = models.TextField(db_column="FooterContent1", null=True, blank=True, default="")
    qty_prefix = models.CharField(max_length=50, db_column="QtyPrefix", null=True, blank=True, default="")
    qty_suffix = models.CharField(max_length=50, db_column="QtySuffix", null=True, blank=True, default="")
    qty_length = models.IntegerField(db_column="QtyLength", default=0)

    class Meta:
        app_label = "textile"
        db_table = "BarcodePrintSetupMas"
        managed = False


class BarcodePrintSetupDet(models.Model):
    """MS SQL MAS.BarcodePrintSetupDet for Barcode Print field layout rows."""

    entry_order_id = models.AutoField(primary_key=True, db_column="EntryOrderID")
    setup_code = models.IntegerField(db_column="SetupCode")
    across_code = models.SmallIntegerField(db_column="AcrossCode", default=1)
    prefix_content = models.TextField(db_column="PrefixContent", null=True, blank=True, default="")
    particulars = models.CharField(max_length=50, db_column="Particulars", null=True, blank=True, default="")
    suffix_content = models.TextField(db_column="SuffixContent", null=True, blank=True, default="")
    encrypt = models.BooleanField(db_column="Encrypt", default=False)
    decimal_place = models.BooleanField(db_column="DecimalPlace", default=True)
    max_length = models.IntegerField(db_column="MaxLength", default=20)
    round_off = models.CharField(max_length=1, db_column="RoundOff", null=True, blank=True, default="")

    class Meta:
        app_label = "textile"
        db_table = "BarcodePrintSetupDet"
        managed = False


class BarcodePrintSetupFieldAppendDet(models.Model):
    """MS SQL MAS.BarcodePrintSetupFieldAppendDet for appended barcode print sub-fields."""

    entry_order_id = models.AutoField(primary_key=True, db_column="EntryOrderID")
    setup_code = models.IntegerField(db_column="SetupCode")
    setup_det_id = models.IntegerField(db_column="SetupDetID", default=0)
    particulars = models.CharField(max_length=50, db_column="Particulars", null=True, blank=True, default="")
    content_length = models.IntegerField(db_column="ContentLength", default=10)
    alignment = models.CharField(max_length=20, db_column="Alignment", null=True, blank=True, default="LEFT")
    encrypt = models.BooleanField(db_column="Encrypt", default=False)
    decimal_place = models.BooleanField(db_column="DecimalPlace", default=True)
    round_off = models.CharField(max_length=1, db_column="RoundOff", null=True, blank=True, default="")
    suffix = models.CharField(max_length=50, db_column="Suffix", null=True, blank=True, default="")

    class Meta:
        app_label = "textile"
        db_table = "BarcodePrintSetupFieldAppendDet"
        managed = False


class MarginMas(models.Model):
    """MS SQL MAS.MarginMas for Setup -> Purchase -> Margin."""

    code = models.AutoField(primary_key=True, db_column="Code")
    name = models.CharField(max_length=50, db_column="Name")
    short_name = models.CharField(max_length=25, db_column="ShortName")
    profit_percent = models.DecimalField(
        max_digits=10, decimal_places=5, db_column="ProfitPercent", default=0
    )
    sales_discount_percent = models.DecimalField(
        max_digits=10, decimal_places=5, db_column="SalesDiscountPercent", default=0
    )
    fixed_discount_percent = models.DecimalField(
        max_digits=10, decimal_places=5, db_column="FixedDiscountPercent", default=0
    )
    sales_discount_include = models.BooleanField(db_column="SalesDiscountInclude", default=False)
    whole_sale_percent = models.DecimalField(
        max_digits=10, decimal_places=5, db_column="WholeSalePercent", default=0
    )
    active = models.BooleanField(db_column="Active", default=True)
    user_id = models.IntegerField(db_column="UserID", null=True, blank=True, default=1)
    created_datetime = models.DateTimeField(db_column="CreatedDateTime", null=True, blank=True)
    mrp_percent = models.DecimalField(
        max_digits=18, decimal_places=5, db_column="MRPPercent", default=0
    )
    allow_sale_disc_per = models.DecimalField(
        max_digits=18, decimal_places=5, db_column="AllowSaleDiscPer", default=0
    )

    class Meta:
        app_label = "textile"
        db_table = "MarginMas"
        managed = False
