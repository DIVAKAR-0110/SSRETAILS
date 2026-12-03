from xml.sax.saxutils import escape

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Setup.sales import (
    DenominationDayBookSaveSerializer,
    LocationIncentiveSaveSerializer,
    SchemeSaveSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection, to_dec

DEFAULT_DENOMINATIONS = [1000, 500, 100, 50, 20, 10, 5, 2, 1, 0.50, 0.25]


class SchemeDefinitionViewSet(viewsets.ViewSet):
    """Setup -> Sales -> Scheme Definition (SchemeMas / SPSCHEMEMAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM StateMas WITH (NOLOCK) WHERE Active = 1 ORDER BY Name")
                states = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
                products = fetch_active_master_rows(cur, "ProductMas")
                cur.execute("SELECT Code, Name FROM PaymentModeMas WITH (NOLOCK) WHERE Active = 1 ORDER BY Name")
                payment_modes = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response(
                {
                    "states": states,
                    "products": products,
                    "payment_modes": payment_modes,
                    "applied_types": ["State", "City", "Location"],
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def list(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPSCHEMEMAS @MODE=3")
                rows = [
                    {
                        "id": r[0],
                        "code": r[0],
                        "name": r[1] or "",
                        "short_name": r[2] or "",
                        "valid_from": r[3].strftime("%Y-%m-%d") if r[3] else "",
                        "valid_to": r[4].strftime("%Y-%m-%d") if r[4] else "",
                    }
                    for r in cur.fetchall()
                ]
            return Response(rows)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def retrieve(self, request, pk=None):
        code = int(pk)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPSCHEMEMAS @CODE=?, @MODE=4", [code])
                row = cur.fetchone()
                if not row:
                    return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
                header = {
                    "id": row[0],
                    "code": row[0],
                    "name": row[1] or "",
                    "short_name": row[2] or "",
                    "valid_from": row[3].strftime("%Y-%m-%d") if row[3] else "",
                    "valid_to": row[4].strftime("%Y-%m-%d") if row[4] else "",
                    "scheme_type": int(row[5] or 1),
                    "qty_base_type": int(row[6] or 1),
                    "happy_hours_type": int(row[7] or 1),
                    "from_time": row[8].strftime("%H:%M") if row[8] else "00:00",
                    "to_time": row[9].strftime("%H:%M") if row[9] else "23:59",
                    "allowed_days": row[10] or "",
                    "applied_type": row[11] or "State",
                    "allow_impose_discount": bool(row[12]),
                }
                cur.execute(
                    "SELECT EntryType, EntryTypeCode FROM SchemeAllowedArea WITH (NOLOCK) WHERE SchemeCode=? ORDER BY EntryOrderID",
                    [code],
                )
                areas = [{"entry_type": r[0] or "STATE", "entry_type_code": int(r[1] or 0)} for r in cur.fetchall()]

                cur.execute(
                    "SELECT PaymentModeCode FROM SchemePaymentMode WITH (NOLOCK) WHERE SchemeCode=? ORDER BY EntryOrderID",
                    [code],
                )
                payment_mode_codes = [int(r[0]) for r in cur.fetchall()]

                cur.execute(
                    "SELECT RangeFrom, RangeTo, DiscountType, DiscountPer, DiscountAmt, GiftVoucherCode, ProductCode, ItemCategoryCode1 "
                    "FROM SchemeDiscountDet WITH (NOLOCK) WHERE SchemeCode=? ORDER BY EntryOrderID",
                    [code],
                )
                discount_details = [
                    {
                        "range_from": float(to_dec(r[0])),
                        "range_to": float(to_dec(r[1])),
                        "discount_type": bool(r[2]),
                        "discount_per": float(to_dec(r[3])),
                        "discount_amt": float(to_dec(r[4])),
                        "gift_voucher_code": int(r[5] or 0),
                        "product_code": int(r[6] or 0),
                        "item_category_code1": int(r[7] or 0),
                    }
                    for r in cur.fetchall()
                ]

                cur.execute(
                    "SELECT BuyItemQty, OfferItemQty, AllowDiscountItem, LastItemDiscountPer, ProductCode, ItemCategoryCode1, "
                    "DiscountPer, DiscountAmount, SalesRate, RangeFrom, RangeTo, AboveQty "
                    "FROM SchemeQtyBase WITH (NOLOCK) WHERE SchemeCode=? ORDER BY EntryOrderID",
                    [code],
                )
                qty_base_details = [
                    {
                        "buy_item_qty": float(to_dec(r[0])),
                        "offer_item_qty": float(to_dec(r[1])),
                        "allow_discount_item": bool(r[2]),
                        "last_item_discount_per": float(to_dec(r[3])),
                        "product_code": int(r[4] or 0),
                        "item_category_code1": int(r[5] or 0),
                        "discount_per": float(to_dec(r[6])),
                        "discount_amount": float(to_dec(r[7])),
                        "sales_rate": float(to_dec(r[8])),
                        "range_from": float(to_dec(r[9])),
                        "range_to": float(to_dec(r[10])),
                        "above_qty": int(r[11] or 0),
                    }
                    for r in cur.fetchall()
                ]
            return Response(
                {
                    **header,
                    "areas": areas,
                    "payment_mode_codes": payment_mode_codes,
                    "discount_details": discount_details,
                    "qty_base_details": qty_base_details,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _save_record(self, request, pk=None):
        ser = SchemeSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        mode = 1 if pk is not None else 0
        code = int(pk) if pk is not None else 0
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    """
                    DECLARE @CODE INT = ?, @ERR INT = 0;
                    EXEC SPSCHEMEMAS
                        @CODE=@CODE OUTPUT, @MODE=?, @NAME=?, @SHORTNAME=?,
                        @VALIDFROM=?, @VALIDTO=?, @SCHEMETYPE=?, @QTYBASETYPE=?,
                        @HAPPYHOURSTYPE=?, @FROMTIME=?, @TOTIME=?, @ALLOWEDDAYS=?,
                        @APPLIEDTYPE=?, @ERR=@ERR OUT, @USERID=?, @ALLOWIMPOSEDISCOUNT=?, @ACTIVE=?;
                    SELECT @CODE, @ERR;
                    """,
                    [
                        code,
                        mode,
                        d["name"][:50],
                        d["short_name"][:25],
                        f"{d['valid_from']} 00:00:00",
                        f"{d['valid_to']} 00:00:00",
                        int(d.get("scheme_type", 1)),
                        int(d.get("qty_base_type", 1)),
                        int(d.get("happy_hours_type", 1)),
                        f"1900-01-01 {d.get('from_time') or '00:00'}:00",
                        f"1900-01-01 {d.get('to_time') or '23:59'}:00",
                        (d.get("allowed_days") or "")[:30],
                        (d.get("applied_type") or "State")[:10],
                        int(d.get("user_id") or 1),
                        int(d.get("allow_impose_discount", False)),
                        int(d.get("active", True)),
                    ],
                )
                row = cur.fetchone()
                if row and row[0]:
                    code = int(row[0])

                for idx, a in enumerate(d.get("areas", []), start=1):
                    cur.execute(
                        "DECLARE @M INT=0; EXEC SPSCHEMEALLOWEDAREA @MODE=@M OUTPUT, @SCHEMECODE=?, "
                        "@ENTRYORDERID=?, @ENTRYTYPE=?, @ENTRYTYPECODE=?;",
                        [code, idx, a.get("entry_type", "STATE"), int(a.get("entry_type_code") or 0)],
                    )

                for idx, pm in enumerate(d.get("payment_mode_codes", []), start=1):
                    cur.execute(
                        "DECLARE @M INT=0; EXEC SPSCHEMEPAYMENTMODE @MODE=@M OUTPUT, @SCHEMECODE=?, @ENTRYORDERID=?, @PAYMENTMODECODE=?;",
                        [code, idx, int(pm)],
                    )

                for idx, dd in enumerate(d.get("discount_details", []), start=1):
                    cur.execute(
                        "EXEC SPSCHEMEDISCOUNTDET @MODE=0, @SCHEMECODE=?, @ENTRYORDERID=?, @RANGEFROM=?, @RANGETO=?, "
                        "@DISCOUNTTYPE=?, @DISCOUNTPER=?, @DISCOUNTAMT=?, @GIFTVOUCHERCODE=?, @PRODUCTCODE=?, @ITEMCATEGORYCODE1=?;",
                        [
                            code,
                            idx,
                            float(dd.get("range_from") or 0),
                            float(dd.get("range_to") or 0),
                            int(dd.get("discount_type", False)),
                            float(dd.get("discount_per") or 0),
                            float(dd.get("discount_amt") or 0),
                            int(dd.get("gift_voucher_code") or 0),
                            int(dd.get("product_code") or 0),
                            int(dd.get("item_category_code1") or 0),
                        ],
                    )

                for idx, qb in enumerate(d.get("qty_base_details", []), start=1):
                    cur.execute(
                        "DECLARE @M INT=0; EXEC SPSCHEMEQTYBASE @MODE=@M OUTPUT, @SCHEMECODE=?, @ENTRYORDERID=?, "
                        "@BUYITEMQTY=?, @OFFERITEMQTY=?, @ALLOWDISCOUNTITEM=?, @LASTITEMDISCOUNTPER=?, "
                        "@PRODUCTCODE=?, @ITEMCATEGORYCODE1=?, @DISCOUNTPER=?, @DISCOUNTAMOUNT=?, @SALESRATE=?, "
                        "@RANGEFROM=?, @RANGETO=?, @ABOVEQTY=?;",
                        [
                            code,
                            idx,
                            float(qb.get("buy_item_qty") or 0),
                            float(qb.get("offer_item_qty") or 0),
                            int(qb.get("allow_discount_item", False)),
                            float(qb.get("last_item_discount_per") or 0),
                            int(qb.get("product_code") or 0),
                            int(qb.get("item_category_code1") or 0),
                            float(qb.get("discount_per") or 0),
                            float(qb.get("discount_amount") or 0),
                            float(qb.get("sales_rate") or 0),
                            float(qb.get("range_from") or 0),
                            float(qb.get("range_to") or 0),
                            int(qb.get("above_qty") or 0),
                        ],
                    )
                conn.commit()
            return Response({"status": "saved", "id": code, "code": code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def create(self, request):
        return self._save_record(request)

    def update(self, request, pk=None):
        return self._save_record(request, pk=pk)

    def destroy(self, request, pk=None):
        code = int(pk)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPSCHEMEMAS @CODE=?, @MODE=2", [code])
                conn.commit()
            return Response({"status": "deleted", "id": code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DenominationSetupViewSet(viewsets.ViewSet):
    """Setup -> Sales -> Denomination Setup (DenominationSetupMas & DayBookSetupMas / SPDENOMINATIONSETUPMAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                cur.execute("SELECT Code, Name FROM IncomeAndExpenseMas WITH (NOLOCK) WHERE Active = 1 ORDER BY Name")
                heads = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response({"locations": locations, "income_expense_heads": heads})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="by_location")
    def by_location(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        counter_type = int(request.query_params.get("counter_type") or 0)
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT Particulars, Selected, EntryOrderID FROM DenominationSetupMas WITH (NOLOCK) "
                    "WHERE LocationCode=? AND CounterType=? ORDER BY Particulars DESC",
                    [loc_code, counter_type],
                )
                saved_denoms = {float(to_dec(r[0])): {"selected": bool(r[1]), "entry_order_id": int(r[2])} for r in cur.fetchall()}
                denominations = []
                for p in DEFAULT_DENOMINATIONS:
                    hit = saved_denoms.get(float(p))
                    denominations.append(
                        {
                            "particulars": p,
                            "selected": hit["selected"] if hit else False,
                            "entry_order_id": hit["entry_order_id"] if hit else -1,
                        }
                    )

                cur.execute(
                    "SELECT ie.Code, ie.Name, ISNULL(db.DefaultLoad, 0), ISNULL(db.Particulars, ''), ISNULL(db.VisibleOrder, 0) "
                    "FROM IncomeAndExpenseMas ie WITH (NOLOCK) "
                    "LEFT JOIN DayBookSetupMas db WITH (NOLOCK) ON db.IncomeExpenseCode = ie.Code AND db.LocationCode = ? "
                    "WHERE ie.Active = 1 ORDER BY ie.Name",
                    [loc_code],
                )
                daybook_rows = [
                    {
                        "income_expense_code": int(r[0]),
                        "head_name": r[1] or "",
                        "default_load": bool(r[2]),
                        "particulars": r[3] or "",
                        "visible_order": int(r[4] or 0),
                    }
                    for r in cur.fetchall()
                ]
            return Response(
                {
                    "location_code": loc_code,
                    "counter_type": counter_type,
                    "denominations": denominations,
                    "daybook_rows": daybook_rows,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = DenominationDayBookSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        det_xml = "".join(
            f'<SETUPDET COUNTERTYPE="{int(d["counter_type"])}" '
            f'PARTICULARS="{float(r["particulars"])}" '
            f'ISSELECT="{1 if r.get("selected") else 0}" '
            f'ENTRYORDERID="{int(r.get("entry_order_id", -1))}" />'
            for r in d.get("denominations", [])
        )
        db_xml = "".join(
            f'<DAYBOOKSETUPDET INCOMEEXPENSECODE="{int(r.get("income_expense_code", 0))}" '
            f'PARTICULARS="{escape(r.get("particulars") or "")}" '
            f'DEFAULTLOAD="{1 if r.get("default_load") else 0}" '
            f'VISIBLEORDER="{int(r.get("visible_order", 0))}" />'
            for r in d.get("daybook_rows", [])
        )
        xml_payload = f"<ROOT>{det_xml}{db_xml}</ROOT>"
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "DECLARE @ERR INT=0; EXEC SPDENOMINATIONSETUPMAS @LOCATIONCODE=?, @ERR=@ERR OUT, "
                    "@DETAILS=?, @MODE=0, @COUNTERTYPE=?, @USERID=?;",
                    [d["location_code"], xml_payload, d["counter_type"], int(d.get("user_id") or 1)],
                )
                conn.commit()
            return Response({"status": "saved"})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class LocationIncentiveViewSet(viewsets.ViewSet):
    """Setup -> Sales -> Location Based Incentive (LocationBasedIncentiveMas / SPLOCATIONBASEDINCENTIVEMAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
                products = fetch_active_master_rows(cur, "ProductMas")
            return Response(
                {
                    "locations": locations,
                    "products": products,
                    "entry_types": [
                        {"Code": "P", "Name": "Product"},
                        {"Code": "E", "Name": "Employee"},
                        {"Code": "C", "Name": "Category"},
                    ],
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="fetch")
    def fetch(self, request):
        loc_code = int(request.query_params.get("location_code") or 4)
        entry_type = (request.query_params.get("entry_type") or "P")[:5]
        qty_based = 1 if request.query_params.get("qty_based", "").lower() in ("1", "true") else 0
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT DISTINCT lbi.ProductCode, ISNULL(pm.Name, '') AS ProdName, ISNULL(pm.Shortname, '') "
                    "FROM LocationBasedIncentiveMas lbi WITH (NOLOCK) "
                    "LEFT JOIN ProductMas pm WITH (NOLOCK) ON pm.Code = lbi.ProductCode "
                    "WHERE lbi.LocationCode=? AND lbi.EntryType=? AND lbi.IncentiveQtyBased=? ORDER BY ProdName",
                    [loc_code, entry_type, qty_based],
                )
                products = [{"product_code": int(r[0]), "name": r[1] or "", "short_name": r[2] or ""} for r in cur.fetchall()]

                cur.execute(
                    "SELECT DISTINCT TOP 50 RangeFrom, RangeTo, IncentivePercentage, IncentiveAmount, IncentiveRateBased "
                    "FROM LocationBasedIncentiveMas WITH (NOLOCK) "
                    "WHERE LocationCode=? AND EntryType=? AND IncentiveQtyBased=? ORDER BY RangeFrom",
                    [loc_code, entry_type, qty_based],
                )
                raw_slabs = cur.fetchall()
                slabs = [
                    {
                        "range_from": float(to_dec(r[0])),
                        "range_to": float(to_dec(r[1])),
                        "incentive_percentage": float(to_dec(r[2])),
                        "incentive_amount": float(to_dec(r[3])),
                    }
                    for r in raw_slabs
                ]
                rate_based = bool(raw_slabs[0][4]) if raw_slabs else True
            return Response(
                {
                    "location_code": loc_code,
                    "entry_type": entry_type,
                    "incentive_qty_based": bool(qty_based),
                    "incentive_rate_based": rate_based,
                    "products": products,
                    "slabs": slabs,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = LocationIncentiveSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        prod_codes = d.get("product_codes") or [0]
        nodes = []
        for p_code in prod_codes:
            for slab in d["slabs"]:
                nodes.append(
                    f'<INCENTIVEDET PRODUCTCODE="{int(p_code)}" LOCATIONCODE="{int(d["location_code"])}" '
                    f'EMPLOYEECODE="0" ITEMCATEGORYCODE1="0" ITEMCATEGORYCODE2="0" ITEMCATEGORYCODE3="0" '
                    f'ITEMCATEGORYCODE4="0" ITEMCATEGORYCODE5="0" ITEMCATEGORYCODE6="0" ITEMCATEGORYCODE7="0" '
                    f'ITEMCATEGORYCODE8="0" ITEMCATEGORYCODE9="0" ITEMCATEGORYCODE10="0" '
                    f'RANGEFROM="{float(slab["range_from"])}" RANGETO="{float(slab["range_to"])}" '
                    f'INCENTIVEPERCENTAGE="{float(slab["incentive_percentage"])}" INCENTIVEAMOUNT="{float(slab["incentive_amount"])}" />'
                )
        xml_payload = f"<ROOT>{''.join(nodes)}</ROOT>"
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "DECLARE @ERR INT=0; EXEC SPLOCATIONBASEDINCENTIVEMAS @MODE=0, @ERR=@ERR OUT, "
                    "@LOCATIONCODE=?, @ENTRYTYPE=?, @INCENTIVEQTYBASED=?, @INCENTIVERATEBASED=?, @DETAILS=?;",
                    [
                        d["location_code"],
                        (d.get("entry_type") or "P")[:5],
                        int(d.get("incentive_qty_based", False)),
                        int(d.get("incentive_rate_based", True)),
                        xml_payload,
                    ],
                )
                conn.commit()
            return Response({"status": "saved", "count": len(nodes)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
