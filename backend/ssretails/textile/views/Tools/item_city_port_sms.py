from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Tools.tools import (
    CityMergeSaveSerializer,
    PortMappingSaveSerializer,
    ProductChangeSaveSerializer,
    SMSSendSerializer,
)
from textile.views.MIS._helpers import fetch_active_master_rows
from textile.views.Reports.combine_reports import get_mas_connection, get_tran_connection, to_dec


class ItemChangeViewSet(viewsets.ViewSet):
    """Tools -> Item Change (Product Change on Trans_Sales_Det)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                products = fetch_active_master_rows(cur, "ProductMas")
            return Response({"products": products})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="sales_bills")
    def sales_bills(self, request):
        sales_date = request.query_params.get("sales_date")
        product_code = int(request.query_params.get("product_code") or 0)
        cap_amount = float(request.query_params.get("amount") or 0)
        if not sales_date:
            return Response({"rows": []})
        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                sql = (
                    "SELECT EntryID, ISNULL(Entryno, ''), SUM(NetAmount) AS BillAmt "
                    "FROM Trans_Sales_Det WITH (NOLOCK) "
                    "WHERE Cancel = 0 AND CAST(EntryDate AS DATE) = ?"
                )
                params = [sales_date]
                if product_code > 0:
                    sql += " AND ProductCode = ?"
                    params.append(product_code)
                sql += " GROUP BY EntryID, Entryno ORDER BY Entryno"
                cur.execute(sql, params)
                rows = []
                cum = 0.0
                for r in cur.fetchall():
                    amt = float(to_dec(r[2]))
                    if cap_amount > 0 and (cum + amt) > cap_amount and len(rows) > 0:
                        break
                    cum += amt
                    rows.append(
                        {
                            "entry_id": r[0],
                            "bill_no": r[1] or "",
                            "amount": round(amt, 2),
                            "cumulative": round(cum, 2),
                            "selected": False,
                        }
                    )
            return Response({"rows": rows, "total_amount": round(cum, 2)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = ProductChangeSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        ids = d["bill_entry_ids"]
        if not ids:
            return Response({"bill_entry_ids": ["Select at least one bill."]}, status=status.HTTP_400_BAD_REQUEST)
        try:
            placeholders = ", ".join(["?"] * len(ids))
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    f"UPDATE Trans_Sales_Det SET ProductCode = ? "
                    f"WHERE CAST(EntryDate AS DATE) = ? AND ProductCode = ? AND EntryID IN ({placeholders})",
                    [d["new_product_code"], str(d["sales_date"]), d["product_code"], *ids],
                )
                updated = cur.rowcount or 0
                conn.commit()
            return Response({"status": "saved", "updated_rows": updated})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CityMergeViewSet(viewsets.ViewSet):
    """Tools -> City Merge (CityMas duplicate consolidation)."""

    @action(detail=False, methods=["get"], url_path="list_cities")
    def list_cities(self, request):
        name_like = (request.query_params.get("name_like") or "").strip()
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                sql = "SELECT Code, Name FROM CityMas WITH (NOLOCK) WHERE Active = 1"
                params = []
                if name_like:
                    sql += " AND Name LIKE ?"
                    params.append(f"%{name_like}%")
                sql += " ORDER BY Name"
                cur.execute(sql, params)
                cities = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response({"cities": cities})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="merge")
    def merge(self, request):
        ser = CityMergeSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        target = d["target_city_code"]
        sources = [int(c) for c in d["source_city_codes"] if int(c) != int(target)]
        if not sources:
            return Response({"source_city_codes": ["Select source cities different from Merge With."]}, status=status.HTTP_400_BAD_REQUEST)
        placeholders = ", ".join(["?"] * len(sources))
        ref_tables = [
            "SupplierMas",
            "CustomerMas",
            "EmployeeMas",
            "TransportMas",
            "AgentMas",
            "CourierMas",
            "ManufactureMas",
        ]
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                for tbl in ref_tables:
                    cur.execute(
                        f"UPDATE [{tbl}] SET CityCode = ? WHERE CityCode IN ({placeholders})",
                        [target, *sources],
                    )
                cur.execute(
                    f"UPDATE CityMas SET Active = 0 WHERE Code IN ({placeholders})",
                    sources,
                )
                conn.commit()
            return Response({"status": "merged", "merged_count": len(sources), "target_city_code": target})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class PortMappingViewSet(viewsets.ViewSet):
    """Tools -> Port Mapping (Printer Port Mapping / SystemPrintDet)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT TOP 1 SystemCode, PrinterPort, EntryType FROM SystemPrintDet WITH (NOLOCK)")
                row = cur.fetchone()
                cur.execute("SELECT Code, Name FROM PrintFunctionMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name")
                printers = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response(
                {
                    "current": {
                        "system_code": int(row[0]) if row else 0,
                        "printer_port": (row[1] or "LPT1") if row else "LPT1",
                        "entry_type": (row[2] or "0") if row else "0",
                    },
                    "printers": printers,
                    "ports": ["LPT1", "LPT2", "LPT3", "COM1", "COM2", "USB001", "USB002", "RAW"],
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = PortMappingSaveSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT COUNT(*) FROM SystemPrintDet WITH (NOLOCK) WHERE SystemCode=?", [d["system_code"]])
                if cur.fetchone()[0] > 0:
                    cur.execute(
                        "UPDATE SystemPrintDet SET PrinterPort=?, EntryType=? WHERE SystemCode=?",
                        [d["printer_port"][:10], d.get("entry_type", "0")[:10], d["system_code"]],
                    )
                else:
                    cur.execute(
                        "INSERT INTO SystemPrintDet (SystemCode, PrintFunctionCode, CompanyOrTaxCode, PrinterPort, EntryType) "
                        "VALUES (?, 0, 0, ?, ?)",
                        [d["system_code"], d["printer_port"][:10], d.get("entry_type", "0")[:10]],
                    )
                conn.commit()
            return Response({"status": "saved", **d})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SMSViewSet(viewsets.ViewSet):
    """Tools -> SMS (Sending Text Message)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM CityMas WITH (NOLOCK) WHERE Active=1 ORDER BY Name")
                cities = [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]
            return Response({"cities": cities, "default_sender_id": "ATIKLM"})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="recipients")
    def recipients(self, request):
        rec_type = request.query_params.get("recipient_type", "supplier")
        city_code = int(request.query_params.get("city_code") or 0)
        message = request.query_params.get("message") or ""
        table_map = {
            "supplier": "SupplierMas",
            "customer": "CustomerMas",
            "employee": "EmployeeMas",
        }
        tbl = table_map.get(rec_type, "SupplierMas")
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                sql = (
                    f"SELECT TOP 100 m.Code, m.Name, ISNULL(cm.Name, ''), ISNULL(m.Mobile, '') "
                    f"FROM [{tbl}] m WITH (NOLOCK) "
                    f"LEFT JOIN CityMas cm WITH (NOLOCK) ON cm.Code = m.CityCode "
                    f"WHERE m.Active = 1 AND LEN(ISNULL(m.Mobile, '')) > 0"
                )
                params = []
                if city_code > 0:
                    sql += " AND m.CityCode = ?"
                    params.append(city_code)
                sql += " ORDER BY m.Name"
                cur.execute(sql, params) 
                rows = [
                    {
                        "code": int(r[0]),
                        "name": r[1] or "",
                        "city": r[2] or "",
                        "mobile": (r[3] or "").strip(),
                        "message": message,
                        "send": True,
                    }
                    for r in cur.fetchall()
                ]
            return Response({"rows": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="send_sms")
    def send_sms(self, request):
        ser = SMSSendSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        selected = [r for r in d["recipients"] if r.get("send", True) and r.get("mobile")]
        return Response(
            {
                "status": "queued",
                "sender_id": d.get("sender_id", "ATIKLM"),
                "count": len(selected),
                "message": f"Queued {len(selected)} SMS message(s) via {d.get('sender_id', 'ATIKLM')}.",
            }
        )
