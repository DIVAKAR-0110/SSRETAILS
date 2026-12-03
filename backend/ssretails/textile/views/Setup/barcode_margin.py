from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.models.Setup.purchase import MarginMas
from textile.serializers.Setup.purchase import (
    BarCodeSetupSaveSerializer,
    BarcodePrintSaveSerializer,
    MarginMasSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations, fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection


class BarcodeSetupViewSet(viewsets.ViewSet):
    """Setup -> Purchase -> Barcode (BarCodeSetupMas / SPBARCODESETUPMAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                companies = fetch_active_master_rows(cur, "CompanyMas")
                locations = fetch_active_locations(cur)
            return Response(
                {
                    "companies": companies,
                    "locations": locations,
                    "date_part_types": ["DAY", "MONTH", "YEAR"],
                    "char_types": ["0", "ALPHA", "NUMERIC"],
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def list(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("DECLARE @MODE INT = 3; EXEC SPBARCODESETUPMAS @MODE=@MODE OUTPUT;")
                rows = [
                    {
                        "id": r[0],
                        "code": r[0],
                        "company_name": r[1] or "",
                        "valid_from": r[2].strftime("%Y-%m-%d") if r[2] else "",
                        "valid_to": r[3].strftime("%Y-%m-%d") if r[3] else "",
                        "fixed_length": int(r[4] or 0),
                        "location_name": r[5] or "",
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
                cur.execute(
                    "DECLARE @MODE INT = 4, @C INT = ?; EXEC SPBARCODESETUPMAS @MODE=@MODE OUTPUT, @CODE=@C OUTPUT;",
                    [code],
                )
                row = cur.fetchone()
                if not row:
                    return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
                header = {
                    "code": row[0],
                    "valid_from": row[1].strftime("%Y-%m-%d") if row[1] else "",
                    "valid_to": row[2].strftime("%Y-%m-%d") if row[2] else "",
                    "is_date_wise": bool(row[3]),
                    "is_month_wise": bool(row[4]),
                    "increment_type": bool(row[5]),
                    "fixed_length": int(row[6] or 9),
                    "company_code": int(row[7] or 1),
                    "location_code": int(row[8] or 4),
                }
                cur.execute("DECLARE @MODE INT = 1; EXEC SPBARCODESETUPDET @SETUPCODE=?, @MODE=@MODE OUTPUT;", [code])
                details = [
                    {
                        "particulars": r[1] or "",
                        "char_length": int(r[2] or 0),
                        "char_type": r[3] or "0",
                        "prefix": r[4] or "",
                    }
                    for r in cur.fetchall()
                ]
                cur.execute("DECLARE @MODE INT = 1; EXEC SPBARCODEDATEPARTSETUP @SETUPCODE=?, @MODE=@MODE OUTPUT;", [code])
                date_parts = [
                    {
                        "prefix": r[1] or "",
                        "date_part_type": r[2] or "MONTH",
                        "date_part": int(r[3] or 1),
                    }
                    for r in cur.fetchall()
                ]
            return Response({**header, "details": details, "date_parts": date_parts})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _save_record(self, request, pk=None):
        ser = BarCodeSetupSaveSerializer(data=request.data)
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
                    DECLARE @CODE INT = ?, @MODE INT = ?;
                    EXEC SPBARCODESETUPMAS
                        @VALIDFROM=?, @VALIDTO=?, @ISDATEWISE=?, @ISMONTHWISE=?,
                        @INCREMENTTYPE=?, @FIXEDLENGTH=?, @CODE=@CODE OUTPUT, @MODE=@MODE OUTPUT,
                        @USERID=?, @COMPANYCODE=?, @LOCATIONCODE=?;
                    SELECT @CODE;
                    """,
                    [
                        code,
                        mode,
                        f"{d['valid_from']} 00:00:00",
                        f"{d['valid_to']} 00:00:00",
                        int(d.get("is_date_wise", False)),
                        int(d.get("is_month_wise", False)),
                        int(d.get("increment_type", False)),
                        int(d.get("fixed_length") or 9),
                        int(d.get("user_id") or 1),
                        int(d["company_code"]),
                        int(d["location_code"]),
                    ],
                )
                row = cur.fetchone()
                if row and row[0]:
                    code = int(row[0])

                for det in d.get("details", []):
                    cur.execute(
                        "DECLARE @MODE INT = 0; EXEC SPBARCODESETUPDET @SETUPCODE=?, @PARTICULARS=?, "
                        "@CHARLENGTH=?, @CHARTYPE=?, @PREFIX=?, @MODE=@MODE OUTPUT;",
                        [
                            code,
                            det["particulars"],
                            int(det.get("char_length") or 0),
                            det.get("char_type") or "0",
                            det.get("prefix") or "",
                        ],
                    )

                for dp in d.get("date_parts", []):
                    cur.execute(
                        "DECLARE @MODE INT = 0; EXEC SPBARCODEDATEPARTSETUP @SETUPCODE=?, @PREFIX=?, "
                        "@DATEPARTTYPE=?, @DATEPART=?, @MODE=@MODE OUTPUT;",
                        [
                            code,
                            dp.get("prefix") or "",
                            dp["date_part_type"],
                            int(dp["date_part"]),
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
                cur.execute(
                    "DECLARE @MODE INT = 2, @CODE INT = ?; EXEC SPBARCODESETUPMAS @MODE=@MODE OUTPUT, @CODE=@CODE OUTPUT;",
                    [code],
                )
                conn.commit()
            return Response({"status": "deleted", "id": code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BaseBarcodePrintViewSet(viewsets.ViewSet):
    """Shared ViewSet for Barcode Print and Barcode Print Old using configurable SP names."""

    mas_sp = "SPBARCODEPRINTSETUPMAS"
    det_sp = "SPBARCODEPRINTSETUPDET"

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS "
                    "WHERE TABLE_NAME='BarcodeMas' ORDER BY COLUMN_NAME"
                )
                fields = [r[0] for r in cur.fetchall()]
            return Response(
                {
                    "fields": fields,
                    "alignments": ["LEFT", "CENTER", "RIGHT"],
                    "round_off_options": ["", "N", "U", "L"],
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def list(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(f"EXEC {self.mas_sp} @MODE=3")
                rows = [
                    {
                        "id": r[0],
                        "code": r[0],
                        "name": r[1] or "",
                        "print_type": bool(r[2]),
                        "no_of_copies": int(r[3] or 1),
                        "across": int(r[4] or 1),
                        "seperator": (r[5] or "").strip(),
                        "active": bool(r[6]),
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
                cur.execute(f"DECLARE @C INT = ?; EXEC {self.mas_sp} @MODE=4, @CODE=@C OUTPUT;", [code])
                row = cur.fetchone()
                if not row:
                    return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
                header = {
                    "id": row[0],
                    "code": row[0],
                    "name": row[1] or "",
                    "print_type": bool(row[2]),
                    "no_of_copies": int(row[3] or 1),
                    "across": int(row[4] or 1),
                    "seperator": (row[5] or "").rstrip(),
                    "header_content1": row[6] or "",
                    "header_content": row[7] or "",
                    "footer_content1": row[8] or "",
                    "footer_content": row[9] or "",
                    "active": bool(row[10]),
                    "user_id": int(row[11] or 1),
                    "qty_prefix": row[12] or "",
                    "qty_suffix": row[13] or "",
                    "qty_length": int(row[14] or 0),
                }
                cur.execute(f"EXEC {self.det_sp} @MODE=1, @CODE=?", [code])
                details = [
                    {
                        "across_code": int(r[0] or 1),
                        "prefix_content": r[1] or "",
                        "particulars": r[2] or "",
                        "suffix_content": r[3] or "",
                        "entry_order_id": int(r[4] or 0),
                        "encrypt": bool(r[5]),
                        "round_off": (r[7] or "").strip(),
                        "decimal_place": bool(r[8]),
                        "max_length": int(r[9] or 20),
                    }
                    for r in cur.fetchall()
                ]
                cur.execute("EXEC SPBARCODEPRINTSETUPFIELDAPPENDDET @MODE=1, @CODE=?", [code])
                append_details = [
                    {
                        "setup_det_id": int(r[0] or 0),
                        "particulars": r[1] or "",
                        "content_length": int(r[2] or 0),
                        "alignment": r[3] or "LEFT",
                        "encrypt": bool(r[4]),
                        "suffix": r[6] or "",
                        "round_off": (r[7] or "").strip(),
                        "decimal_place": bool(r[8]),
                    }
                    for r in cur.fetchall()
                ]
            return Response({**header, "details": details, "append_details": append_details})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _save_record(self, request, pk=None):
        ser = BarcodePrintSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        mode = 1 if pk is not None else 0
        code = int(pk) if pk is not None else 0
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    f"""
                    DECLARE @CODE INT = ?, @ERR INT = 0;
                    EXEC {self.mas_sp}
                        @MODE=?, @NAME=?, @PRINTTYPE=?, @NOOFCOPIES=?, @ACROSS=?,
                        @SEPERATOR=?, @HEADERCONTENT=?, @FOOTERCONTENT=?, @HEADERCONTENT1=?,
                        @FOOTERCONTENT1=?, @QTYPREFIX=?, @QTYSUFFIX=?, @QTYLENGTH=?,
                        @CODE=@CODE OUTPUT, @USERID=?, @ACTIVE=?, @ERR=@ERR OUT;
                    SELECT @CODE, @ERR;
                    """,
                    [
                        code,
                        mode,
                        d["name"][:50],
                        int(d.get("print_type", False)),
                        int(d.get("no_of_copies") or 1),
                        int(d.get("across") or 1),
                        (d.get("seperator") or "")[:5],
                        (d.get("header_content") or "")[:1500],
                        (d.get("footer_content") or "")[:500],
                        (d.get("header_content1") or "")[:1500],
                        (d.get("footer_content1") or "")[:500],
                        (d.get("qty_prefix") or "")[:50],
                        (d.get("qty_suffix") or "")[:50],
                        int(d.get("qty_length") or 0),
                        int(d.get("user_id") or 1),
                        int(d.get("active", True)),
                    ],
                )
                row = cur.fetchone()
                if row and row[0]:
                    code = int(row[0])

                det_ids = []
                for det in d.get("details", []):
                    cur.execute(
                        f"""
                        DECLARE @ERR INT = 0, @DETID INT = 0;
                        EXEC {self.det_sp}
                            @MODE=0, @PREFIX=?, @PARTICULARS=?, @SUFFIX=?, @ACROSSCODE=?,
                            @CODE=?, @ERR=@ERR OUT, @ENTRYORDERCODE=@DETID OUTPUT,
                            @ENCRYPT=?, @ROUNDOFF=?, @DECIMALPLACE=?, @MAXLENGTH=?;
                        SELECT @DETID;
                        """,
                        [
                            (det.get("prefix_content") or "")[:500],
                            (det.get("particulars") or "")[:50],
                            (det.get("suffix_content") or "")[:500],
                            int(det.get("across_code") or 1),
                            code,
                            int(det.get("encrypt", False)),
                            (det.get("round_off") or "")[:1],
                            int(det.get("decimal_place", True)),
                            int(det.get("max_length") or 20),
                        ],
                    )
                    det_row = cur.fetchone()
                    det_ids.append(int(det_row[0]) if det_row and det_row[0] else 0)

                default_det_id = det_ids[0] if det_ids else 0
                for ap in d.get("append_details", []):
                    cur.execute(
                        "DECLARE @ERR INT = 0; EXEC SPBARCODEPRINTSETUPFIELDAPPENDDET @MODE=0, "
                        "@PARTICULARS=?, @CONTENTLENGTH=?, @ALIGNMENT=?, @CODE=?, @SETUPDETID=?, "
                        "@ERR=@ERR OUT, @ENCRYPT=?, @SUFFIX=?, @ROUNDOFF=?, @DECIMALPLACE=?;",
                        [
                            (ap.get("particulars") or "")[:50],
                            int(ap.get("content_length") or 10),
                            (ap.get("alignment") or "LEFT")[:20],
                            code,
                            int(ap.get("setup_det_id") or default_det_id),
                            int(ap.get("encrypt", False)),
                            (ap.get("suffix") or "")[:50],
                            (ap.get("round_off") or "")[:1],
                            int(ap.get("decimal_place", True)),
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
                cur.execute(
                    f"DECLARE @CODE INT = ?, @ERR INT = 0; EXEC {self.mas_sp} @MODE=2, @CODE=@CODE OUTPUT, @ERR=@ERR OUT;",
                    [code],
                )
                conn.commit()
            return Response({"status": "deleted", "id": code})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BarcodePrintSetupViewSet(BaseBarcodePrintViewSet):
    mas_sp = "SPBARCODEPRINTSETUPMAS"
    det_sp = "SPBARCODEPRINTSETUPDET"


class BarcodePrintOldSetupViewSet(BaseBarcodePrintViewSet):
    mas_sp = "SPBARCODEPRINTSETUPMASOLD"
    det_sp = "SPBARCODEPRINTSETUPDETOLD"


class MarginSetupViewSet(viewsets.ModelViewSet):
    """Setup -> Purchase -> Margin (MarginMas / SPMARGINMAS)."""

    queryset = MarginMas.objects.all().order_by("name")
    serializer_class = MarginMasSerializer

    def _exec_sp(self, mode, d=None, code=0):
        with get_mas_connection() as conn:
            cur = conn.cursor()
            if mode == 2:
                cur.execute(
                    "DECLARE @CODE INT = ?, @ERR INT = 0; EXEC SPMARGINMAS @MODE=2, @CODE=@CODE OUTPUT, @ERR=@ERR OUT;",
                    [code],
                )
            else:
                cur.execute(
                    """
                    DECLARE @CODE INT = ?, @ERR INT = 0;
                    EXEC SPMARGINMAS
                        @MODE=?, @NAME=?, @SHORTNAME=?, @PROFITPERCENT=?, @SALESDISCOUNTPERCENT=?,
                        @FIXEDDISCOUNTPERCENT=?, @SALESDISCOUNTINCLUDE=?, @WHOLESALEPERCENT=?,
                        @ACTIVE=?, @USERID=?, @CODE=@CODE OUTPUT, @ERR=@ERR OUT,
                        @MRPPercent=?, @ALLOWSALEDISCPER=?;
                    SELECT @CODE, @ERR;
                    """,
                    [
                        code,
                        mode,
                        d["name"][:50],
                        d["short_name"][:25],
                        float(d.get("profit_percent") or 0),
                        float(d.get("sales_discount_percent") or 0),
                        float(d.get("fixed_discount_percent") or 0),
                        1 if d.get("sales_discount_include", False) else 0,
                        float(d.get("whole_sale_percent") or 0),
                        int(d.get("active", True)),
                        int(d.get("user_id") or 1),
                        float(d.get("mrp_percent") or 0),
                        float(d.get("allow_sale_disc_per") or 0),
                    ],
                )
                row = cur.fetchone()
                if row and row[0]:
                    code = int(row[0])
            conn.commit()
        return code

    def create(self, request, *args, **kwargs):
        ser = self.get_serializer(data=request.data)
        ser.is_valid(raise_exception=True)
        code = self._exec_sp(0, ser.validated_data)
        obj = MarginMas.objects.get(code=code)
        return Response(self.get_serializer(obj).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        ser = self.get_serializer(instance, data=request.data, partial=kwargs.get("partial", False))
        ser.is_valid(raise_exception=True)
        self._exec_sp(1, ser.validated_data, code=instance.code)
        obj = MarginMas.objects.get(code=instance.code)
        return Response(self.get_serializer(obj).data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        self._exec_sp(2, code=instance.code)
        return Response(status=status.HTTP_204_NO_CONTENT)
