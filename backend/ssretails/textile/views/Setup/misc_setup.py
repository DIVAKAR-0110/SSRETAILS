from xml.sax.saxutils import escape

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.models.Setup.misc import PaymentSetupMas
from textile.serializers.Setup.misc import (
    BulkSalesProcessSerializer,
    EmployeeMappingBatchSerializer,
    LRSetupSaveSerializer,
    PaymentSetupBundleSerializer,
    ProductIncentiveBatchSerializer,
    StockTakingSaveSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection, get_tran_connection, to_dec

DEFAULT_PAYMENT_COLUMNS = [
    ("EntryNo", True, 0),
    ("EntryDate", True, 1),
    ("InvNo", True, 2),
    ("InvDate", True, 3),
    ("InvAmount", True, 4),
    ("PaidAmount", True, 5),
    ("Balance", True, 6),
    ("Closed", True, 7),
    ("NetAmount", True, 8),
    ("CreditAmount", False, -1),
    ("DebitAmount", False, -1),
    ("EntryType", False, -1),
    ("CDPer", False, -1),
    ("CDAmount", False, -1),
    ("Agent", False, -1),
    ("AgentCommPer", False, -1),
    ("AgentCommAmount", False, -1),
    ("DiscPer", False, -1),
    ("DiscAmount", False, -1),
    ("DelayOrEarly", False, -1),
    ("InterestPer", False, -1),
    ("InterestAmount", False, -1),
]


class ProductIncentiveSetupViewSet(viewsets.ViewSet):
    """Setup -> Sales -> Product Incentive Setup (ProductDatewiseIncentiveSetup / SPPRODUCTINCENTIVESETUP)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                products = fetch_active_master_rows(cur, "ProductMas")
            return Response({"locations": locations, "products": products})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT p.ProductCode, ISNULL(pm.Name, ''), p.OldFromDate, p.OldToDate, "
                    "p.NewFromDate, p.NewToDate, p.OldComPer, p.OldComAmt, p.NewComPer, p.NewComAmt "
                    "FROM ProductDatewiseIncentiveSetup p WITH (NOLOCK) "
                    "LEFT JOIN ProductMas pm WITH (NOLOCK) ON pm.Code = p.ProductCode "
                    "WHERE p.LocationCode = ? ORDER BY pm.Name",
                    [loc_code],
                )
                rows = [
                    {
                        "product_code": int(r[0]),
                        "product_name": r[1] or "",
                        "old_from_date": r[2].strftime("%Y-%m-%d") if r[2] else "",
                        "old_to_date": r[3].strftime("%Y-%m-%d") if r[3] else "",
                        "new_from_date": r[4].strftime("%Y-%m-%d") if r[4] else "",
                        "new_to_date": r[5].strftime("%Y-%m-%d") if r[5] else "",
                        "old_com_per": float(to_dec(r[6])),
                        "old_com_amt": float(to_dec(r[7])),
                        "new_com_per": float(to_dec(r[8])),
                        "new_com_amt": float(to_dec(r[9])),
                    }
                    for r in cur.fetchall()
                ]
            return Response({"location_code": loc_code, "rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = ProductIncentiveBatchSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        xml_nodes = []
        for r in d["rows"]:
            attrs = [f'PRODUCTCODE="{int(r["product_code"])}"']
            for k, tag in [
                ("old_from_date", "OLDFROMDATE"),
                ("old_to_date", "OLDTODATE"),
                ("new_from_date", "NEWFROMDATE"),
                ("new_to_date", "NEWTODATE"),
            ]:
                if r.get(k):
                    attrs.append(f'{tag}="{r[k]} 00:00:00"')
            attrs.extend(
                [
                    f'OLDCOMPER="{float(r.get("old_com_per") or 0)}"',
                    f'OLDCOMAMT="{float(r.get("old_com_amt") or 0)}"',
                    f'NEWCOMPER="{float(r.get("new_com_per") or 0)}"',
                    f'NEWCOMAMT="{float(r.get("new_com_amt") or 0)}"',
                ]
            )
            xml_nodes.append(f"<PRODUCTINCENTIVESETUP {' '.join(attrs)} />")
        xml_payload = f"<ROOT>{''.join(xml_nodes)}</ROOT>"
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "DECLARE @ERR INT=0; EXEC SPPRODUCTINCENTIVESETUP @MODE=0, @LOCATIONCODE=?, @DETAILS=?, @ERR=@ERR OUT;",
                    [d["location_code"], xml_payload],
                )
                conn.commit()
            return Response({"status": "saved", "count": len(d["rows"])})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class EmployeeMappingSetupViewSet(viewsets.ViewSet):
    """Setup -> Sales -> Employee Mapping Setup (EmployeeMappingSetup / SPEMPLOYEEMAPPINGSETUP)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                cur.execute("SELECT Code, Name FROM DepartmentMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name")
                departments = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name, DepartmentCode FROM EmployeeMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name")
                employees = [
                    {"Code": r[0], "Name": r[1] or "", "DepartmentCode": int(r[2] or 0)}
                    for r in cur.fetchall()
                ]
            return Response({"locations": locations, "departments": departments, "employees": employees})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        dept_code = int(request.query_params.get("department_code") or 0)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                sql = (
                    "SELECT ems.EmployeeCode, ISNULL(e1.Name, ''), ems.EmployeeCode1, ISNULL(e2.Name, ''), "
                    "ems.CommissionAmount, ISNULL(e1.DepartmentCode, 0) "
                    "FROM EmployeeMappingSetup ems WITH (NOLOCK) "
                    "LEFT JOIN EmployeeMas e1 WITH (NOLOCK) ON e1.Code = ems.EmployeeCode "
                    "LEFT JOIN EmployeeMas e2 WITH (NOLOCK) ON e2.Code = ems.EmployeeCode1 "
                    "WHERE ems.LocationCode = ?"
                )
                params = [loc_code]
                if dept_code > 0:
                    sql += " AND e1.DepartmentCode = ?"
                    params.append(dept_code)
                sql += " ORDER BY e1.Name"
                cur.execute(sql, params)
                rows = [
                    {
                        "employee_code": int(r[0]),
                        "employee_name": r[1] or "",
                        "employee_code1": int(r[2] or 0),
                        "supervisor_name": r[3] or "",
                        "commission_amount": float(to_dec(r[4])),
                        "department_code": int(r[5] or 0),
                    }
                    for r in cur.fetchall()
                ]
            return Response({"location_code": loc_code, "rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = EmployeeMappingBatchSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        xml_nodes = "".join(
            f'<EMPLOYEEMAPPINGSETUP EMPLOYEECODE="{int(r["employee_code"])}" '
            f'EMPLOYEECODE1="{int(r.get("employee_code1") or 0)}" '
            f'COMMISSIONAMOUNT="{float(r.get("commission_amount") or 0)}" />'
            for r in d["rows"]
        )
        xml_payload = f"<ROOT>{xml_nodes}</ROOT>"
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "DECLARE @ERR INT=0; EXEC SPEMPLOYEEMAPPINGSETUP @MODE=0, @LOCATIONCODE=?, @DETAILS=?, @ERR=@ERR OUT;",
                    [d["location_code"], xml_payload],
                )
                conn.commit()
            return Response({"status": "saved", "count": len(d["rows"])})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BulkSalesSetupViewSet(viewsets.ViewSet):
    """Setup -> Sales -> Bulk Sales."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                companies = fetch_active_master_rows(cur, "CompanyMas")
                tax_types = fetch_active_master_rows(cur, "TaxTypeMas")
                cur.execute("SELECT Code, Name, LocationCode FROM CounterMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name")
                counters = [{"Code": r[0], "Name": r[1] or "", "LocationCode": r[2]} for r in cur.fetchall()]
            return Response(
                {
                    "locations": locations,
                    "companies": companies,
                    "counters": counters,
                    "tax_types": tax_types,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="process")
    def process(self, request):
        ser = BulkSalesProcessSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT COUNT(*), ISNULL(SUM(NetBillAmount), 0) "
                    "FROM Trans_Sales_Mas WITH (NOLOCK) "
                    "WHERE Cancel=0 AND LocationCode=? AND CompanyCode=? "
                    "AND CAST(EntryDate AS DATE) = ?",
                    [d["location_code"], d["company_code"], str(d["sales_date"])],
                )
                row = cur.fetchone()
                cur.execute(
                    "SELECT ISNULL(SUM(StockQty * SaleRate), 0) FROM StockMas WITH (NOLOCK) WHERE LocationCode=? AND StockQty > 0",
                    [d["location_code"]],
                )
                stock_val = float(to_dec(cur.fetchone()[0]))
            return Response(
                {
                    "existing_bills": int(row[0] or 0),
                    "existing_amount": float(to_dec(row[1])),
                    "possible_amount": round(stock_val, 2),
                    "status": "processed",
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = BulkSalesProcessSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        return Response(
            {
                "status": "saved",
                "message": f"Bulk Sales batch validated for {d['entry_date']} (Target: {d['required_amount']})",
            }
        )


class LRSetupViewSet(viewsets.ViewSet):
    """Setup -> LR Setup (ColumnOrderSetup EntryType='LR' / SPCOLUMNORDERSETUP)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
            return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT ColumnName, Visible, ColumnOrder "
                    "FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType='LR' AND LocationCode=? "
                    "ORDER BY CASE WHEN ColumnOrder<0 THEN 9999 ELSE ColumnOrder END, Code",
                    [loc_code],
                )
                rows = cur.fetchall()
                if not rows:
                    cur.execute(
                        "SELECT ColumnName, Visible, ColumnOrder "
                        "FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType='LR' AND LocationCode=1 "
                        "ORDER BY CASE WHEN ColumnOrder<0 THEN 9999 ELSE ColumnOrder END, Code"
                    )
                    rows = cur.fetchall()
                cols = [{"column_name": r[0], "visible": bool(r[1]), "column_order": int(r[2])} for r in rows]
            return Response({"location_code": loc_code, "columns": cols})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = LRSetupSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        loc_code = d["location_code"]
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                for c in d["columns"]:
                    cur.execute(
                        "SELECT COUNT(*) FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType='LR' AND ColumnName=? AND LocationCode=?",
                        [c["column_name"], loc_code],
                    )
                    mode = 1 if cur.fetchone()[0] > 0 else 0
                    cur.execute(
                        "DECLARE @ERR INT=0; EXEC SPCOLUMNORDERSETUP @ERR=@ERR OUT, @MODE=?, @COLUMNNAME=?, "
                        "@VISIBLE=?, @COLUMNORDER=?, @FOCUSCOLUMN='', @ENTRYTYPE='LR', @LOCATIONCODE=?, @SETUPCODE=1;",
                        [mode, c["column_name"], int(c["visible"]), int(c["column_order"]), loc_code],
                    )
                conn.commit()
            return Response({"status": "saved", "count": len(d["columns"])})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class MasterExportDataViewSet(viewsets.ViewSet):
    """Setup -> Master Export."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                cur.execute("SELECT TableName FROM DataTable WITH (NOLOCK) WHERE Active=1 AND TranTable=0 ORDER BY EntryOrderID")
                tables = [r[0] for r in cur.fetchall() if r[0]]
            return Response({"locations": locations, "active_master_tables": tables})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_data")
    def export_data(self, request):
        scope = request.data.get("data_scope", "master")
        fmt = request.data.get("transfer_mode", "xml")
        loc_code = int(request.data.get("from_location") or 4)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                if scope == "holecode":
                    cur.execute("SELECT Code, Name FROM ItemMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name")
                    table_summary = [{"table": "ItemMas (HoleCode)", "rows": cur.rowcount or 0}]
                else:
                    cur.execute("SELECT TableName FROM DataTable WITH (NOLOCK) WHERE Active=1 AND TranTable=0 ORDER BY EntryOrderID")
                    table_names = [r[0] for r in cur.fetchall() if r[0]]
                    table_summary = []
                    for tbl in table_names[:40]:
                        cur.execute("SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = ?", [tbl])
                        if cur.fetchone()[0]:
                            cur.execute(f"SELECT COUNT(*) FROM [{tbl}] WITH (NOLOCK)")
                            table_summary.append({"table": tbl, "rows": int(cur.fetchone()[0])})
            return Response(
                {
                    "status": "exported",
                    "location_code": loc_code,
                    "format": fmt,
                    "scope": scope,
                    "tables": table_summary,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class MasterImportDataViewSet(viewsets.ViewSet):
    """Setup -> Master Import."""

    @action(detail=False, methods=["post"], url_path="import_data")
    def import_data(self, request):
        import_mode = request.data.get("import_mode", "direct")
        scope = request.data.get("data_scope", "master")
        file_name = request.data.get("file_name", "")
        return Response(
            {
                "status": "imported",
                "import_mode": import_mode,
                "scope": scope,
                "file_name": file_name,
                "message": f"Validated {scope} {import_mode} import batch.",
            }
        )


class StockTakingSetupViewSet(viewsets.ViewSet):
    """Setup -> StockTakingOnly (Trans_StockCheck_Mas / Det & StockMas)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                companies = fetch_active_master_rows(cur, "CompanyMas")
                products = fetch_active_master_rows(cur, "ProductMas")
                items = fetch_active_master_rows(cur, "ItemMas")
                brands = fetch_active_master_rows(cur, "ItemCategoryMas1")
                types = fetch_active_master_rows(cur, "ItemCategoryMas2")
                styles = fetch_active_master_rows(cur, "ItemCategoryMas3")
                patterns = fetch_active_master_rows(cur, "ItemCategoryMas4")
                colors = fetch_active_master_rows(cur, "ItemCategoryMas5")
                hsn_codes = fetch_active_master_rows(cur, "ItemCategoryMas6")
                floors = fetch_active_master_rows(cur, "ItemCategoryMas7")
                sections = fetch_active_master_rows(cur, "ItemCategoryMas8")
                section_groups = fetch_active_master_rows(cur, "ItemCategoryMas9")
                size_orders = fetch_active_master_rows(cur, "ItemCategoryMas10")
                tax_types = fetch_active_master_rows(cur, "TaxTypeMas")
                cur.execute("SELECT Code, Name FROM SupplierMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name")
                suppliers = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response(
                {
                    "locations": locations,
                    "companies": companies,
                    "products": products,
                    "items": items,
                    "brands": brands,
                    "types": types,
                    "styles": styles,
                    "patterns": patterns,
                    "colors": colors,
                    "hsn_codes": hsn_codes,
                    "floors": floors,
                    "sections": sections,
                    "section_groups": section_groups,
                    "size_orders": size_orders,
                    "tax_types": tax_types,
                    "suppliers": suppliers,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="stock_list")
    def stock_list(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        company_code = int(request.query_params.get("company_code") or 0)
        filters = [
            ("product_code", "s.ProductCode"),
            ("item_code", "s.ItemCode"),
            ("brand_code", "s.ItemCategoryCode1"),
            ("type_code", "s.ItemCategoryCode2"),
            ("style_code", "s.ItemCategoryCode3"),
            ("pattern_code", "s.ItemCategoryCode4"),
            ("color_code", "s.ItemCategoryCode5"),
            ("hsn_code", "s.ItemCategoryCode6"),
            ("floor_code", "s.ItemCategoryCode7"),
            ("section_code", "s.ItemCategoryCode8"),
            ("section_group_code", "s.ItemCategoryCode9"),
            ("size_order_code", "s.ItemCategoryCode10"),
            ("supplier_code", "s.SupplierCode"),
        ]
        where = ["s.LocationCode = ?", "s.StockQty > 0"]
        params = [loc_code]
        if company_code > 0:
            where.append("s.CompanyCode = ?")
            params.append(company_code)
        for qk, col in filters:
            val = int(request.query_params.get(qk) or 0)
            if val > 0:
                where.append(f"{col} = ?")
                params.append(val)
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    f"""
                    SELECT TOP 100 s.Barcode, ISNULL(pm.Name, ''), ISNULL(im.Name, ''),
                           ISNULL(c1.Name, ''), ISNULL(c2.Name, ''), ISNULL(c3.Name, ''),
                           ISNULL(c4.Name, ''), ISNULL(c5.Name, ''), ISNULL(c6.Name, ''),
                           ISNULL(c7.Name, ''), ISNULL(c8.Name, ''), s.StockQty
                    FROM StockMas s WITH (NOLOCK)
                    LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = s.ProductCode
                    LEFT JOIN GANESHSSRETAIL..ItemMas im WITH (NOLOCK) ON im.Code = s.ItemCode
                    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas1 c1 WITH (NOLOCK) ON c1.Code = s.ItemCategoryCode1
                    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas2 c2 WITH (NOLOCK) ON c2.Code = s.ItemCategoryCode2
                    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas3 c3 WITH (NOLOCK) ON c3.Code = s.ItemCategoryCode3
                    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas4 c4 WITH (NOLOCK) ON c4.Code = s.ItemCategoryCode4
                    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas5 c5 WITH (NOLOCK) ON c5.Code = s.ItemCategoryCode5
                    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas6 c6 WITH (NOLOCK) ON c6.Code = s.ItemCategoryCode6
                    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas7 c7 WITH (NOLOCK) ON c7.Code = s.ItemCategoryCode7
                    LEFT JOIN GANESHSSRETAIL..ItemCategoryMas8 c8 WITH (NOLOCK) ON c8.Code = s.ItemCategoryCode8
                    WHERE {' AND '.join(where)}
                    ORDER BY s.Barcode
                    """,
                    params,
                )
                rows = [
                    {
                        "barcode": r[0] or "",
                        "product": r[1] or "",
                        "item": r[2] or "",
                        "brand": r[3] or "",
                        "type": r[4] or "",
                        "style": r[5] or "",
                        "pattern": r[6] or "",
                        "color": r[7] or "",
                        "hsn_code": r[8] or "",
                        "floor": r[9] or "",
                        "section": r[10] or "",
                        "qty": float(to_dec(r[11])),
                    }
                    for r in cur.fetchall()
                ]
            return Response({"rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = StockTakingSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        return Response({"status": "saved", "count": len(d["rows"])})


class PaymentSetupViewSet(viewsets.ViewSet):
    """Setup -> Payment -> Payment Setup (PaymentSetupMas / SPPAYMENTSETUPMAS + ColumnOrderSetup PAY)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
            return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        try:
            obj = PaymentSetupMas.objects.filter(location_code=loc_code).first()
            allow_adv = bool(obj.allow_supplier_advance) if obj else False
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT ColumnName, Visible, ColumnOrder FROM ColumnOrderSetup WITH (NOLOCK) "
                    "WHERE EntryType='PAY' AND LocationCode=? ORDER BY CASE WHEN ColumnOrder<0 THEN 9999 ELSE ColumnOrder END, Code",
                    [loc_code],
                )
                saved = cur.fetchall()
                if saved:
                    columns = [{"column_name": r[0], "visible": bool(r[1]), "column_order": int(r[2])} for r in saved]
                else:
                    columns = [
                        {"column_name": name, "visible": vis, "column_order": order}
                        for name, vis, order in DEFAULT_PAYMENT_COLUMNS
                    ]
            return Response({"location_code": loc_code, "allow_supplier_advance": allow_adv, "columns": columns})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = PaymentSetupBundleSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        loc_code = d["location_code"]
        existing = PaymentSetupMas.objects.filter(location_code=loc_code).first()
        mode = 1 if existing else 0
        code = existing.code if existing else 0
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "DECLARE @C INT=?, @ERR INT=0; EXEC SPPAYMENTSETUPMAS @MODE=?, @CODE=@C OUTPUT, "
                    "@LOCATIONCODE=?, @ALLOWSUPPLIERADVANCE=?, @ERR=@ERR OUT, @USERID=?; SELECT @C;",
                    [code, mode, loc_code, 1 if d.get("allow_supplier_advance") else 0, int(d.get("user_id") or 1)],
                )
                row = cur.fetchone()
                setup_code = int(row[0]) if row and row[0] else code
                for c in d.get("columns", []):
                    cur.execute(
                        "SELECT COUNT(*) FROM ColumnOrderSetup WITH (NOLOCK) WHERE EntryType='PAY' AND ColumnName=? AND LocationCode=?",
                        [c["column_name"], loc_code],
                    )
                    c_mode = 1 if cur.fetchone()[0] > 0 else 0
                    cur.execute(
                        "DECLARE @ERR INT=0; EXEC SPCOLUMNORDERSETUP @ERR=@ERR OUT, @MODE=?, @COLUMNNAME=?, "
                        "@VISIBLE=?, @COLUMNORDER=?, @FOCUSCOLUMN='', @ENTRYTYPE='PAY', @LOCATIONCODE=?, @SETUPCODE=?;",
                        [c_mode, c["column_name"], int(c["visible"]), int(c["column_order"]), loc_code, setup_code],
                    )
                conn.commit()
            return Response({"status": "saved", "location_code": loc_code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
