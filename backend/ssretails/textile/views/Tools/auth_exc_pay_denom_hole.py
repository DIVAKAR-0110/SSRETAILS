from xml.sax.saxutils import escape

from django.conf import settings
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Tools.tools import (
    DenominationSaveSerializer,
    ExceptionsUpdateSerializer,
    HoleCodeSaveSerializer,
    PasswordChangeSerializer,
    PayModeChangeSaveSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection, get_tran_connection, to_dec

EXCEPTION_COL_MAP = {
    "Company": ("CompanyCode", "CompanyMas"),
    "Supplier": ("SupplierCode", "SupplierMas"),
    "Product": ("ProductCode", "ProductMas"),
    "Item": ("ItemCode", "ItemMas"),
    "Category1": ("ItemCategoryCode1", "ItemCategoryMas1"),
    "Category2": ("ItemCategoryCode2", "ItemCategoryMas2"),
    "Category3": ("ItemCategoryCode3", "ItemCategoryMas3"),
    "Category4": ("ItemCategoryCode4", "ItemCategoryMas4"),
    "Category5": ("ItemCategoryCode5", "ItemCategoryMas5"),
    "Category6": ("ItemCategoryCode6", "ItemCategoryMas6"),
    "Category7": ("ItemCategoryCode7", "ItemCategoryMas7"),
    "Category8": ("ItemCategoryCode8", "ItemCategoryMas8"),
    "Category9": ("ItemCategoryCode9", "ItemCategoryMas9"),
    "Size": ("ItemCategoryCode10", "ItemCategoryMas10"),
}


class PasswordChangeViewSet(viewsets.ViewSet):
    """Tools -> User Password Change (EmployeeMas.Password)."""

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = PasswordChangeSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        uid = int(d.get("user_id") or 1)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT ISNULL(Password, '') FROM EmployeeMas WITH (NOLOCK) WHERE Code = ?", [uid])
                row = cur.fetchone()
                if not row:
                    return Response({"error": "Employee/User not found"}, status=status.HTTP_404_NOT_FOUND)
                current_pw = row[0] or ""
                if d.get("old_password") and current_pw and d["old_password"] != current_pw:
                    return Response({"old_password": ["Old Password does not match."]}, status=status.HTTP_400_BAD_REQUEST)
                cur.execute("UPDATE EmployeeMas SET Password = ? WHERE Code = ?", [d["new_password"][:50], uid])
                conn.commit()
            return Response({"status": "saved", "message": "Password changed successfully."})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ExceptionsViewSet(viewsets.ViewSet):
    """Tools -> Exceptions (bulk StockMas attribute view and update)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                data = {
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "products": fetch_active_master_rows(cur, "ProductMas"),
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                    "suppliers": [{"Code": r[0], "Name": r[1] or ""} for r in cur.execute("SELECT Code, Name FROM SupplierMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name").fetchall()],
                }
                for i in range(1, 11):
                    data[f"category{i}"] = fetch_active_master_rows(cur, f"ItemCategoryMas{i}")
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="view_stock")
    def view_stock(self, request):
        where = ["s.StockQty > 0"]
        params = []
        filter_keys = [
            ("company_code", "s.CompanyCode"),
            ("supplier_code", "s.SupplierCode"),
            ("product_code", "s.ProductCode"),
            ("item_code", "s.ItemCode"),
            *[("category" + str(i) + "_code", f"s.ItemCategoryCode{i}") for i in range(1, 11)],
        ]
        for qk, col in filter_keys:
            val = int(request.data.get(qk) or 0)
            if val > 0:
                where.append(f"{col} = ?")
                params.append(val)
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    f"SELECT TOP 100 s.Barcode, ISNULL(pm.Name, ''), ISNULL(cm.Name, ''), s.StockQty "
                    f"FROM StockMas s WITH (NOLOCK) "
                    f"LEFT JOIN GANESHSSRETAIL..ProductMas pm WITH (NOLOCK) ON pm.Code = s.ProductCode "
                    f"LEFT JOIN GANESHSSRETAIL..CompanyMas cm WITH (NOLOCK) ON cm.Code = s.CompanyCode "
                    f"WHERE {' AND '.join(where)} ORDER BY s.Barcode",
                    params,
                )
                rows = [
                    {"barcode": r[0] or "", "product": r[1] or "", "company": r[2] or "", "stock_qty": float(to_dec(r[3]))}
                    for r in cur.fetchall()
                ]
            return Response({"rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="update_stock")
    def update_stock(self, request):
        ser = ExceptionsUpdateSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        col_info = EXCEPTION_COL_MAP.get(d["option"])
        if not col_info:
            return Response({"option": ["Invalid exception option."]}, status=status.HTTP_400_BAD_REQUEST)
        col_name = col_info[0]
        barcodes = d["barcodes"]
        if not barcodes:
            return Response({"barcodes": ["Select at least one barcode."]}, status=status.HTTP_400_BAD_REQUEST)
        placeholders = ", ".join(["?"] * len(barcodes))
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    f"UPDATE StockMas SET [{col_name}] = ? WHERE Barcode IN ({placeholders})",
                    [d["target_value"], *barcodes],
                )
                updated = cur.rowcount or 0
                conn.commit()
            return Response({"status": "updated", "updated_rows": updated})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class PayModeChangeViewSet(viewsets.ViewSet):
    """Tools -> Pay Mode Change (TRAN.SalesPaymentModeChange / SPSALESPAYMENTMODECHANGE)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
            return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="bills")
    def bills(self, request):
        from_date = request.query_params.get("from_date")
        to_date = request.query_params.get("to_date")
        loc_code = int(request.query_params.get("location_code") or 4)
        pay_mode_type = int(request.query_params.get("pay_mode_type") or 0)  # 0=Cash, 1=Card
        if not from_date or not to_date:
            return Response({"rows": []})
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT TOP 150 EntryID, EntryNo, EntryDate, NetBillAmount "
                    "FROM Trans_Sales_Mas WITH (NOLOCK) "
                    "WHERE Cancel = 0 AND LocationCode = ? AND PayModeType = ? "
                    "AND CAST(EntryDate AS DATE) BETWEEN ? AND ? ORDER BY EntryDate, EntryNo",
                    [loc_code, pay_mode_type, from_date, to_date],
                )
                rows = [
                    {
                        "bill_entry_id": r[0],
                        "prefix": "",
                        "bill_no": r[1] or "",
                        "bill_entry_date": r[2].strftime("%Y-%m-%d") if r[2] else "",
                        "bill_amount": float(to_dec(r[3])),
                        "selected": False,
                    }
                    for r in cur.fetchall()
                ]
            return Response({"rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = PayModeChangeSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                for r in d["rows"]:
                    cur.execute(
                        """
                        DECLARE @ERR INT = 0;
                        EXEC SPSALESPAYMENTMODECHANGE
                            @MODE=0, @ENTRYDATE=?, @BILLENTRYID=?, @BILLENTRYNO=?, @BILLENTRYDATE=?,
                            @FROMMODE=?, @TOMODE=?, @USERID=?, @LOCATIONCODE=?, @ERR=@ERR OUT;
                        """,
                        [
                            f"{d['entry_date']} 00:00:00",
                            r["bill_entry_id"],
                            r["bill_entry_no"],
                            f"{r['bill_entry_date']} 00:00:00",
                            r["from_mode"],
                            d["to_mode"],
                            int(d.get("user_id") or 1),
                            d["location_code"],
                        ],
                    )
                conn.commit()
            return Response({"status": "saved", "count": len(d["rows"])})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DenominationToolViewSet(viewsets.ViewSet):
    """Tools -> Denomination (TRAN.Denomination / TRAN.SPDENOMINATION)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                cur.execute(
                    "SELECT e.Code, e.Name, ISNULL(e.Address, ''), ISNULL(c.Name, '') "
                    "FROM EmployeeMas e WITH (NOLOCK) LEFT JOIN CityMas c WITH (NOLOCK) ON c.Code = e.CityCode "
                    "WHERE e.Active = 1 ORDER BY e.Name"
                )
                employees = [
                    {"Code": r[0], "Name": r[1] or "", "Address": r[2] or "", "City": r[3] or ""}
                    for r in cur.fetchall()
                ]
            return Response({"locations": locations, "employees": employees})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="load")
    def load(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        entry_date = request.query_params.get("entry_date") or "2025-08-02"
        based_on = request.query_params.get("based_on", "Counter")
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                if based_on == "Counter":
                    cur.execute("SELECT Code, Name FROM CounterMas WITH (NOLOCK) WHERE Active=1 AND LocationCode=? ORDER BY Name", [loc_code])
                else:
                    cur.execute("SELECT Code, Name FROM SystemMas WITH (NOLOCK) WHERE Active=1 AND LocationCode=? ORDER BY Name", [loc_code])
                columns = [{"code": r[0], "name": r[1] or ""} for r in cur.fetchall()]

            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT Code, Particulars, Amount, AmtCount, Confirmed "
                    "FROM Denomination WITH (NOLOCK) WHERE LocationCode=? AND CAST(EntryDate AS DATE)=?",
                    [loc_code, entry_date],
                )
                saved = cur.fetchall()
                confirmed = any(bool(r[4]) for r in saved)
                cell_map = {(r[1], int(r[0])): float(to_dec(r[2])) for r in saved}

            rows = []
            for label in ["1000", "500", "100", "50", "20", "10", "5", "2", "1", "0.50", "0.25", "Net Total", "Expenses"]:
                row_vals = {str(col["code"]): cell_map.get((label, col["code"]), 0.0) for col in columns}
                rows.append({"particulars": label, "values": row_vals})

            return Response({"columns": columns, "rows": rows, "confirmed": confirmed})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = DenominationSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        det_xml = "".join(
            f'<DENOMINATION CODE="{int(r["counter_code"])}" ENTRYTYPE="{escape(r.get("entry_type") or d["based_on"])}" '
            f'AMOUNT="{float(r["amount"])}" AMTCOUNT="{int(r.get("amt_count") or 0)}" '
            f'USERID="{int(d["user_id"])}" PARTICULARS="{escape(r["particulars"])}" />'
            for r in d["rows"]
        )
        xml_payload = f"<ROOT>{det_xml}</ROOT>"
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "DECLARE @ERR INT=0; EXEC SPDENOMINATION @MODE=0, @ENTRYDATE=?, @DETAILS=?, "
                    "@LOCATIONCODE=?, @ERR=@ERR OUT, @USERID=?, @CONFIRMED=?, @DENOMINATIONTYPE=1, @SYSORCOUNTERBASED=?;",
                    [f"{d['entry_date']} 00:00:00", xml_payload, d["location_code"], d["user_id"], int(d["confirmed"]), d["based_on"]],
                )
                conn.commit()
            return Response({"status": "saved"})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DbConversionViewSet(viewsets.ViewSet):
    """Tools -> DB Conversion (Database connection profiles)."""

    @action(detail=False, methods=["get"], url_path="current")
    def current(self, request):
        mas_cfg = settings.DATABASES.get("default", {})
        tran_cfg = settings.DATABASES.get("transaction", {})
        profiles = [
            {
                "particulars": "RETAIL MASTER",
                "server": mas_cfg.get("HOST", ""),
                "database": mas_cfg.get("NAME", ""),
                "authentication": "SQL",
                "protocol": "TCP",
                "user": mas_cfg.get("USER", ""),
                "password": "****",
            },
            {
                "particulars": "RETAIL TRANSACTION",
                "server": tran_cfg.get("HOST", ""),
                "database": tran_cfg.get("NAME", ""),
                "authentication": "SQL",
                "protocol": "TCP",
                "user": tran_cfg.get("USER", ""),
                "password": "****",
            },
            {
                "particulars": "TEXSHOW",
                "server": mas_cfg.get("HOST", ""),
                "database": "",
                "authentication": "SQL",
                "protocol": "TCP",
                "user": mas_cfg.get("USER", ""),
                "password": "",
            },
        ]
        return Response({"profiles": profiles})

    @action(detail=False, methods=["post"], url_path="test_connection")
    def test_connection(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT DB_NAME()")
                mas_db = cur.fetchone()[0]
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT DB_NAME()")
                tran_db = cur.fetchone()[0]
            return Response({"status": "ok", "message": f"Connected: {mas_db} & {tran_db}"})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class HoleCodeUpdateViewSet(viewsets.ViewSet):
    """Tools -> Hole Code Update (TRAN.SPHOLECODE)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                data = {
                    "locations": fetch_active_locations(cur),
                    "companies": fetch_active_master_rows(cur, "CompanyMas"),
                    "suppliers": [
                        {"Code": r[0], "Name": r[1] or ""}
                        for r in cur.execute("SELECT Code, Name FROM SupplierMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name").fetchall()
                    ],
                    "products": fetch_active_master_rows(cur, "ProductMas"),
                    "items": fetch_active_master_rows(cur, "ItemMas"),
                }
                for i in range(1, 11):
                    data[f"category{i}"] = fetch_active_master_rows(cur, f"ItemCategoryMas{i}")
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def list(self, request):
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPHOLECODE @MODE=3")
                rows = [
                    {
                        "id": r[0],
                        "barcode": r[0] or "",
                        "company_name": r[1] or "",
                        "product_name": r[2] or "",
                        "item_category1": r[3] or "",
                        "item_category2": r[4] or "",
                        "item_category3": r[5] or "",
                        "item_category4": r[6] or "",
                        "item_category5": r[7] or "",
                        "item_category6": r[8] or "",
                        "item_category7": r[9] or "",
                        "item_category8": r[10] or "",
                        "item_category9": r[11] or "",
                        "item_category10": r[12] or "",
                        "minimum_rate": float(to_dec(r[13])),
                        "maximum_rate": float(to_dec(r[14])),
                    }
                    for r in cur.fetchall()
                ]
            return Response(rows)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def retrieve(self, request, pk=None):
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT TOP 1 Barcode, CompanyCode, SupplierCode, InvDate, ProductCode, ItemCode, Designno, Particulars, LocationCode, "
                    "ItemCategoryCode1, ItemCategoryCode2, ItemCategoryCode3, ItemCategoryCode4, ItemCategoryCode5, "
                    "ItemCategoryCode6, ItemCategoryCode7, ItemCategoryCode8, ItemCategoryCode9, ItemCategoryCode10, "
                    "LandedCost, MRP, AllowSale, StockMaintain "
                    "FROM StockMas WITH (NOLOCK) WHERE Barcode = ?",
                    [pk],
                )
                r = cur.fetchone()
                if not r:
                    return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
                data = {
                    "id": r[0],
                    "barcode": r[0] or "",
                    "company_code": int(r[1] or 1),
                    "supplier_code": int(r[2] or 0),
                    "entry_date": r[3].strftime("%Y-%m-%d") if r[3] else "",
                    "product_code": int(r[4] or 1),
                    "item_code": int(r[5] or 0),
                    "design_no": r[6] or "",
                    "particulars": r[7] or "",
                    "location_code": int(r[8] or 4),
                    **{f"item_category_code{i}": int(r[8 + i] or 0) for i in range(1, 11)},
                    "minimum_rate": float(to_dec(r[19])),
                    "maximum_rate": float(to_dec(r[20])),
                    "allow_sale": bool(r[21]),
                    "stock_maintain": bool(r[22]),
                }
            return Response(data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _save_holecode(self, request, mode):
        ser = HoleCodeSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        header_date = f"{d['entry_date']} 00:00:00" if d.get("entry_date") else None
        rows = d.get("rows") or [request.data]
        row_xml = []
        first_barcode = ""
        first_prod = 0
        for r in rows:
            bc = str(r.get("barcode") or "").strip()
            pc = int(r.get("product_code") or 0)
            if not first_barcode:
                first_barcode = bc
                first_prod = pc
            cats = " ".join(f'ITEMCATEGORYCODE{i}="{int(r.get(f"item_category_code{i}") or 0)}"' for i in range(1, 11))
            inv_attr = f'INVDATE="{header_date}" ' if header_date else ""
            row_xml.append(
                f'<HOLECODEUPDATE COMPANYCODE="{int(r.get("company_code") or d.get("company_code") or 1)}" '
                f'SUPPLIERCODE="{int(r.get("supplier_code") or d.get("supplier_code") or 0)}" '
                f'{inv_attr}PBRATE="0" BARCODE="{escape(bc)}" BARCODETYPE="Manual" PRODUCTCODE="{pc}" '
                f'ITEMCODE="{int(r.get("item_code") or 0)}" DESIGNNO="{escape(str(r.get("design_no") or ""))}" '
                f'PARTICULARS="{escape(str(r.get("particulars") or ""))}" '
                f'LOCATIONCODE="{int(r.get("location_code") or d.get("location_code") or 4)}" '
                f'{cats} PURCHASETAX1CODE="0" PURCHASETAX2CODE="0" PURCHASETAX3CODE="0" '
                f'PURCHASETAX1PER="0" PURCHASETAX2PER="0" PURCHASETAX3PER="0" '
                f'SALESTAX1CODE="0" SALESTAX2CODE="0" SALESTAX3CODE="0" '
                f'SALESTAX1PER="0" SALESTAX2PER="0" SALESTAX3PER="0" IMAGENAME="" '
                f'ALLOWSALE="{1 if r.get("allow_sale", True) else 0}" '
                f'STOCKMAINTAIN="{1 if r.get("stock_maintain", True) else 0}" '
                f'SALESDISCOUNTINCLUDE="0" SECONDARYQTY="0" '
                f'MINIMUMRATE="{float(r.get("minimum_rate") or 0)}" MAXIMUMRATE="{float(r.get("maximum_rate") or 0)}" />'
            )
        xml_payload = f"<ROOT>{''.join(row_xml)}</ROOT>"
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "DECLARE @B VARCHAR(50)=?, @ERR INT=0; "
                    "EXEC SPHOLECODE @MODE=?, @BARCODE=@B OUTPUT, @BARCODETYPE='Manual', "
                    "@PRODUCTCODE=?, @DETAILS=?, @USERID=?, @ERR=@ERR OUT;",
                    [first_barcode, mode, first_prod, xml_payload, d.get("user_id", 1)],
                )
                conn.commit()
            return Response({"status": "saved", "barcode": first_barcode, "count": len(rows)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def create(self, request):
        return self._save_holecode(request, 0)

    def update(self, request, pk=None):
        return self._save_holecode(request, 1)
