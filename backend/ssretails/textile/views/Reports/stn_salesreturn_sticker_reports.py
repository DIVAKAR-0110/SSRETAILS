import csv
import io
import pyodbc
from django.db import connections
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.stn_salesreturn_sticker_reports import (
    StockTransferFilterSerializer,
    STNDocumentFilterSerializer,
    StockInwardVerificationFilterSerializer,
    ManualStockTransferFilterSerializer,
    ReturnBillCopyFilterSerializer,
    SalesReturnBillWiseFilterSerializer,
    SalesReturnRegisterFilterSerializer,
    SalesReturnVerificationFilterSerializer,
    StickerPrintingFilterSerializer,
    EmployeeStickerFilterSerializer,
)

TRAN_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;"
MAS_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAIL;Trusted_Connection=yes;"

def get_tran_connection():
    return pyodbc.connect(TRAN_CONN)

def get_mas_connection():
    return pyodbc.connect(MAS_CONN)


# 1. Stock Transfer Report
class StockTransferReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = StockTransferFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(fl.LocationName, '') AS FromLocation,
                ISNULL(tl.LocationName, '') AS ToLocation,
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(SUM(d.Qty), 0) AS Qty,
                ISNULL(SUM(d.Qty * CASE WHEN ? = 1 THEN d.SaleRate ELSE d.PurRate END), 0) AS Amount,
                ISNULL(u.ShortName, '') AS PostedBy,
                m.Cancel
            FROM GANESHSSRETAILTRAN.dbo.Trans_Stn_Mas m
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_Stn_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas fl ON m.FromLocationCode = fl.LocationCode
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas tl ON m.ToLocationCode = tl.LocationCode
            LEFT JOIN GANESHSSRETAIL.dbo.UserMas u ON m.UserID = u.Code
            WHERE 1=1
        """
        sales_rate_flag = 1 if d.get("sales_rate") else 0
        params = [sales_rate_flag]

        if d.get("status_type") == "Active":
            query += " AND (m.Cancel = 0 OR m.Cancel IS NULL)"
        elif d.get("status_type") == "Canceled":
            query += " AND m.Cancel = 1"

        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("from_location_code") and d["from_location_code"] > 0:
            query += " AND m.FromLocationCode = ?"
            params.append(d["from_location_code"])
        if d.get("to_location_code") and d["to_location_code"] > 0:
            query += " AND m.ToLocationCode = ?"
            params.append(d["to_location_code"])

        query += """
            GROUP BY fl.LocationName, tl.LocationName, m.Entryno, m.EntryDate, u.ShortName, m.Cancel
            ORDER BY m.EntryDate DESC, m.Entryno DESC
        """

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["Qty"] or 0) for r in rows)
                tot_amt = sum(float(r["Amount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_qty": tot_qty, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM LocationMas WHERE ISNULL(Active, 1)=1 ORDER BY Name")
                locations = [{"LocationCode": int(r[0]), "LocationName": (r[1] or "").strip()} for r in cur.fetchall()]
                return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["From Location", "To Location", "Entry No", "Entry Date", "Qty", "Amount", "Posted By"])
        for r in rows:
            writer.writerow([r.get("FromLocation"), r.get("ToLocation"), r.get("EntryNo"), r.get("EntryDate"), r.get("Qty"), r.get("Amount"), r.get("PostedBy")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="StockTransferReport.csv"'
        return response


# 2. STN Document Report
class STNDocumentReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = STNDocumentFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                d.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), d.EntryDate, 120) AS EntryDate,
                ISNULL(fl.LocationName, '') AS FromLocation,
                ISNULL(tl.LocationName, '') AS ToLocation,
                ISNULL(d.Barcode, '') AS Barcode,
                ISNULL(d.Particulars, '') AS Particulars,
                ISNULL(d.Qty, 0) AS Qty,
                ISNULL(d.PurRate, 0) AS Rate,
                ISNULL(d.Qty * d.PurRate, 0) AS Amount
            FROM GANESHSSRETAILTRAN.dbo.Trans_Stn_Det d
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas fl ON d.FromLocationCode = fl.LocationCode
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas tl ON d.ToLocationCode = tl.LocationCode
            WHERE 1=1
        """
        params = []
        if d.get("from_date"):
            query += " AND d.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND d.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("from_location_code") and d["from_location_code"] > 0:
            query += " AND d.FromLocationCode = ?"
            params.append(d["from_location_code"])
        if d.get("to_location_code") and d["to_location_code"] > 0:
            query += " AND d.ToLocationCode = ?"
            params.append(d["to_location_code"])
        if d.get("purchase_no"):
            query += " AND d.PurchaseCode LIKE ?"
            params.append(f"%{d['purchase_no']}%")

        query += " ORDER BY d.EntryDate DESC, d.Entryno DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["Qty"] or 0) for r in rows)
                tot_amt = sum(float(r["Amount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_qty": tot_qty, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM LocationMas WHERE ISNULL(Active, 1)=1 ORDER BY Name")
                locations = [{"LocationCode": int(r[0]), "LocationName": (r[1] or "").strip()} for r in cur.fetchall()]
                return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Entry No", "Entry Date", "From Location", "To Location", "Barcode", "Particulars", "Qty", "Rate", "Amount"])
        for r in rows:
            writer.writerow([r.get("EntryNo"), r.get("EntryDate"), r.get("FromLocation"), r.get("ToLocation"), r.get("Barcode"), r.get("Particulars"), r.get("Qty"), r.get("Rate"), r.get("Amount")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="STNDocumentReport.csv"'
        return response


# 3. Stock Inward Verification Report
class StockInwardVerificationReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = StockInwardVerificationFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(m.EntryID, '') AS MASENTRYID,
                ISNULL(m.InwardEntryID, '') AS STNENTRYID,
                ISNULL(m.EntryNO, '') AS ENTRYNO,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS ENTRYDATE,
                ISNULL(inw.Entryno, '') AS INWARDNO,
                CONVERT(VARCHAR(10), inw.EntryDate, 120) AS INWARDDATE,
                ISNULL(inw.TotalQty, 0) AS RECEIVEDQTY,
                ISNULL(m.TotalQty, 0) AS SCANEDQTY,
                CASE WHEN inw.TotalQty > m.TotalQty THEN inw.TotalQty - m.TotalQty ELSE 0 END AS MISSINGQTY,
                CASE WHEN m.TotalQty > inw.TotalQty THEN m.TotalQty - inw.TotalQty ELSE 0 END AS EXTRAQTY,
                ISNULL(m.Cancel, 0) AS CANCEL
            FROM GANESHSSRETAILTRAN.dbo.Trans_StkInwrd_Verification_Mas m
            LEFT JOIN (
                SELECT EntryID, Entryno, EntryDate, SUM(Qty) AS TotalQty
                FROM GANESHSSRETAILTRAN.dbo.Trans_Stn_Det
                GROUP BY EntryID, Entryno, EntryDate
            ) inw ON m.InwardEntryID = inw.EntryID
            WHERE 1=1
        """
        params = []
        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("from_location_code") and d["from_location_code"] > 0:
            query += " AND m.FromLocationCode = ?"
            params.append(d["from_location_code"])
        if d.get("stock_inward_no"):
            query += " AND (m.EntryNO LIKE ? OR inw.Entryno LIKE ?)"
            params.extend([f"%{d['stock_inward_no']}%", f"%{d['stock_inward_no']}%"])

        query += " ORDER BY m.EntryDate DESC, m.EntryNO DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_rec = sum(float(r["RECEIVEDQTY"] or 0) for r in rows)
                tot_scan = sum(float(r["SCANEDQTY"] or 0) for r in rows)
                tot_miss = sum(float(r["MISSINGQTY"] or 0) for r in rows)
                tot_extra = sum(float(r["EXTRAQTY"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "received": tot_rec, "scanned": tot_scan, "missing": tot_miss, "extra": tot_extra}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM LocationMas WHERE ISNULL(Active, 1)=1 ORDER BY Name")
                locations = [{"LocationCode": int(r[0]), "LocationName": (r[1] or "").strip()} for r in cur.fetchall()]
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT DISTINCT TOP 50 EntryNO FROM Trans_StkInwrd_Verification_Mas ORDER BY EntryNO DESC")
                inward_nos = [r[0] for r in cur.fetchall()]
                return Response({"locations": locations, "inward_nos": inward_nos})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["MASENTRYID", "STNENTRYID", "ENTRYNO", "ENTRYDATE", "INWARDNO", "INWARDDATE", "RECEIVEDQTY", "SCANEDQTY", "MISSINGQTY", "EXTRAQTY", "CANCEL"])
        for r in rows:
            writer.writerow([r.get("MASENTRYID"), r.get("STNENTRYID"), r.get("ENTRYNO"), r.get("ENTRYDATE"), r.get("INWARDNO"), r.get("INWARDDATE"), r.get("RECEIVEDQTY"), r.get("SCANEDQTY"), r.get("MISSINGQTY"), r.get("EXTRAQTY"), r.get("CANCEL")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="StockInwardVerificationReports.csv"'
        return response


# 4. Manual Stock Transfer Report
class ManualStockTransferReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = ManualStockTransferFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(fl.LocationName, '') AS FROMLOCATIONNAME,
                ISNULL(tl.LocationName, '') AS TOLOCATIONNAME,
                d.EntryNo AS ENTRYNO,
                CONVERT(VARCHAR(10), d.EntryDate, 120) AS ENTRYDATE,
                ISNULL(d.Mtrs, 0) AS MTRS,
                ISNULL(d.Qty, 0) AS QTY,
                ISNULL(d.Rate, 0) AS RATE,
                ISNULL(d.Qty * d.Rate, 0) AS AMOUNT
            FROM GANESHSSRETAILTRAN.dbo.Trans_ManualSTN_Det d
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas fl ON d.FromLocationCode = fl.LocationCode
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas tl ON d.ToLocationCode = tl.LocationCode
            WHERE 1=1
        """
        params = []
        if not d.get("cancel"):
            query += " AND (d.Cancel = 0 OR d.Cancel IS NULL)"
        else:
            query += " AND d.Cancel = 1"

        if d.get("from_date"):
            query += " AND d.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND d.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("from_location_code") and d["from_location_code"] > 0:
            query += " AND d.FromLocationCode = ?"
            params.append(d["from_location_code"])
        if d.get("to_location_code") and d["to_location_code"] > 0:
            query += " AND d.ToLocationCode = ?"
            params.append(d["to_location_code"])
        if d.get("entry_no"):
            query += " AND d.EntryNo LIKE ?"
            params.append(f"%{d['entry_no']}%")

        query += " ORDER BY d.EntryDate DESC, d.EntryNo DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["QTY"] or 0) for r in rows)
                tot_mtrs = sum(float(r["MTRS"] or 0) for r in rows)
                tot_amt = sum(float(r["AMOUNT"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_qty": tot_qty, "total_mtrs": tot_mtrs, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM LocationMas WHERE ISNULL(Active, 1)=1 ORDER BY Name")
                locations = [{"LocationCode": int(r[0]), "LocationName": (r[1] or "").strip()} for r in cur.fetchall()]
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT DISTINCT TOP 50 EntryNo FROM Trans_ManualSTN_Det ORDER BY EntryNo DESC")
                entry_nos = [r[0] for r in cur.fetchall()]
                return Response({"locations": locations, "entry_nos": entry_nos})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["FROMLOCATIONNAME", "TOLOCATIONNAME", "ENTRYNO", "ENTRYDATE", "MTRS", "QTY", "RATE", "AMOUNT"])
        for r in rows:
            writer.writerow([r.get("FROMLOCATIONNAME"), r.get("TOLOCATIONNAME"), r.get("ENTRYNO"), r.get("ENTRYDATE"), r.get("MTRS"), r.get("QTY"), r.get("RATE"), r.get("AMOUNT")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="ManualStockTransferReport.csv"'
        return response


# 5. Return Bill Copy (Duplicate Bill)
class ReturnBillCopyReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = ReturnBillCopyFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                d.EntryID,
                d.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), d.EntryDate, 120) AS EntryDate,
                ISNULL(d.Barcode, '') AS Barcode,
                ISNULL(d.Description, '') AS Description,
                ISNULL(d.Qty, 0) AS Qty,
                ISNULL(d.Rate, 0) AS Rate,
                ISNULL(d.Amount, 0) AS Amount,
                ISNULL(e.ShortName, '') AS Salesman,
                ISNULL(cnt.ShortName, '') AS Counter,
                ISNULL(u.ShortName, '') AS UserName
            FROM GANESHSSRETAILTRAN.dbo.Trans_SalesReturn_Det d
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_SalesReturn_Mas m ON d.EntryID = m.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.EmployeeMas e ON d.SalesMan1Code = e.Code
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas cnt ON d.CounterCode = cnt.Code
            LEFT JOIN GANESHSSRETAIL.dbo.UserMas u ON m.UserID = u.Code
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
        """
        params = []
        if d.get("bill_date"):
            query += " AND d.EntryDate = ?"
            params.append(d["bill_date"])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("counter_code") and d["counter_code"] > 0:
            query += " AND d.CounterCode = ?"
            params.append(d["counter_code"])
        if d.get("bill_no"):
            query += " AND d.Entryno = ?"
            params.append(d["bill_no"])

        query += " ORDER BY d.EntryOrderID ASC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["Qty"] or 0) for r in rows)
                tot_amt = sum(float(r["Amount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_qty": tot_qty, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM LocationMas WHERE ISNULL(Active, 1)=1 ORDER BY Name")
                locations = [{"LocationCode": int(r[0]), "LocationName": (r[1] or "").strip()} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM CounterMas WHERE Active=1 ORDER BY Name")
                counters = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, SystemName FROM SystemMas WHERE Active=1 ORDER BY SystemName")
                systems = [{"Code": r[0], "SystemName": r[1]} for r in cur.fetchall()]
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT DISTINCT TOP 50 EntryNo FROM Trans_SalesReturn_Mas ORDER BY EntryNo DESC")
                bills = [r[0] for r in cur.fetchall()]
                return Response({"locations": locations, "counters": counters, "systems": systems, "bills": bills})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# 6. Sales Return Bill Wise Report
class SalesReturnBillWiseReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SalesReturnBillWiseFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                m.EntryNo,
                ISNULL(m.NetBillAmount, m.TotalAmount) AS Amount,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(m.Cancel, 0) AS IsCancel
            FROM GANESHSSRETAILTRAN.dbo.Trans_SalesReturn_Mas m
            WHERE 1=1
        """
        params = []
        opt = d.get("view_option", "Multi Column")
        if opt == "Only Cancel":
            query += " AND m.Cancel = 1"
        elif opt != "WithCancel":
            query += " AND (m.Cancel = 0 OR m.Cancel IS NULL)"

        if d.get("return_option") == "Return to Sales":
            query += " AND (m.SalesNo IS NOT NULL AND m.SalesNo <> '')"
        elif d.get("return_option") == "Return not to Sale":
            query += " AND (m.SalesNo IS NULL OR m.SalesNo = '')"

        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])

        query += " ORDER BY m.EntryDate DESC, m.EntryNo DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_amt = sum(float(r["Amount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM LocationMas WHERE ISNULL(Active, 1)=1 ORDER BY Name")
                locations = [{"LocationCode": int(r[0]), "LocationName": (r[1] or "").strip()} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "companies": companies})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["EntryNo", "Amount", "EntryDate", "IsCancel"])
        for r in rows:
            writer.writerow([r.get("EntryNo"), r.get("Amount"), r.get("EntryDate"), r.get("IsCancel")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="SalesReturnBillWiseReport.csv"'
        return response


# 7. Sales Return Register Report
class SalesReturnRegisterReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SalesReturnRegisterFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                d.Entryno AS R_BillNo,
                ISNULL(d.Description, '') AS Particulars,
                ISNULL(d.Qty, 0) AS Qty,
                ISNULL(d.Rate, 0) AS Rate,
                ISNULL(e.ShortName, '') AS EmployeeName,
                ISNULL(d.SalesTax1Amt, 0) AS TaxAmt,
                ISNULL(m.Cancel, 0) AS IsCancel
            FROM GANESHSSRETAILTRAN.dbo.Trans_SalesReturn_Det d
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_SalesReturn_Mas m ON d.EntryID = m.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.EmployeeMas e ON d.SalesMan1Code = e.Code
            WHERE 1=1
        """
        params = []
        opt = d.get("report_option", "All Sales Return")
        if opt == "Return Cancel Only":
            query += " AND m.Cancel = 1"
        elif opt == "Return WithOut Cancel On":
            query += " AND (m.Cancel = 0 OR m.Cancel IS NULL)"

        if d.get("from_date"):
            query += " AND d.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND d.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("from_range"):
            query += " AND d.Entryno >= ?"
            params.append(d["from_range"])
        if d.get("to_range"):
            query += " AND d.Entryno <= ?"
            params.append(d["to_range"])

        query += " ORDER BY d.EntryDate DESC, d.Entryno DESC, d.EntryOrderID ASC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["Qty"] or 0) for r in rows)
                tot_amt = sum(float(r["Qty"] or 0) * float(r["Rate"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_qty": tot_qty, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM LocationMas WHERE ISNULL(Active, 1)=1 ORDER BY Name")
                locations = [{"LocationCode": int(r[0]), "LocationName": (r[1] or "").strip()} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "companies": companies})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["R.BillNo", "Particulars", "Qty", "Rate", "Employee Name", "Tax Amount"])
        for r in rows:
            writer.writerow([r.get("R_BillNo"), r.get("Particulars"), r.get("Qty"), r.get("Rate"), r.get("EmployeeName"), r.get("TaxAmt")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="SalesReturnRegisterReport.csv"'
        return response


# 8. Sales Return Verification Report
class SalesReturnVerificationReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SalesReturnVerificationFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(r.Barcode, v.Barcode) AS Barcode,
                ISNULL(r.Description, '') AS Particulars,
                ISNULL(r.TotalQty, 0) AS ReturnQty,
                ISNULL(v.TotalQty, 0) AS VerifiedQty,
                ISNULL(r.TotalQty, 0) - ISNULL(v.TotalQty, 0) AS DifferenceQty,
                CONVERT(VARCHAR(10), r.EntryDate, 120) AS ReturnDate,
                CONVERT(VARCHAR(10), v.EntryDate, 120) AS VerifiedDate,
                CASE 
                    WHEN r.Barcode IS NOT NULL AND v.Barcode IS NOT NULL AND r.TotalQty = v.TotalQty THEN 'Verified'
                    WHEN r.Barcode IS NOT NULL AND v.Barcode IS NULL THEN 'Returned but not Verified'
                    WHEN r.Barcode IS NULL AND v.Barcode IS NOT NULL THEN 'Verified but not Returned'
                    ELSE 'Difference'
                END AS Status
            FROM (
                SELECT Barcode, MAX(Description) AS Description, SUM(Qty) AS TotalQty, MAX(EntryDate) AS EntryDate, MAX(LocationCode) AS LocationCode
                FROM GANESHSSRETAILTRAN.dbo.Trans_SalesReturn_Det
                WHERE (Cancel = 0 OR Cancel IS NULL)
                GROUP BY Barcode
            ) r
            FULL OUTER JOIN (
                SELECT Barcode, SUM(Qty) AS TotalQty, MAX(EntryDate) AS EntryDate, MAX(LocationCode) AS LocationCode
                FROM GANESHSSRETAILTRAN.dbo.SALESRETURNVERIFICATION
                WHERE (Cancel = 0 OR Cancel IS NULL)
                GROUP BY Barcode
            ) v ON r.Barcode = v.Barcode
            WHERE 1=1
        """
        params = []
        if d.get("from_date"):
            query += " AND (r.EntryDate >= ? OR v.EntryDate >= ?)"
            params.extend([d["from_date"], d["from_date"]])
        if d.get("to_date"):
            query += " AND (r.EntryDate <= ? OR v.EntryDate <= ?)"
            params.extend([d["to_date"], d["to_date"]])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND (r.LocationCode = ? OR v.LocationCode = ?)"
            params.extend([d["location_code"], d["location_code"]])

        v_type = d.get("verification_type", "All")
        if v_type == "Verified":
            query += " AND r.Barcode IS NOT NULL AND v.Barcode IS NOT NULL"
        elif v_type == "Verified but not Returned":
            query += " AND r.Barcode IS NULL AND v.Barcode IS NOT NULL"
        elif v_type == "Returned but not Verified":
            query += " AND r.Barcode IS NOT NULL AND v.Barcode IS NULL"
        elif v_type == "Difference Only":
            query += " AND (ISNULL(r.TotalQty, 0) <> ISNULL(v.TotalQty, 0))"

        query += " ORDER BY Barcode ASC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_ret = sum(float(r["ReturnQty"] or 0) for r in rows)
                tot_ver = sum(float(r["VerifiedQty"] or 0) for r in rows)
                tot_diff = sum(float(r["DifferenceQty"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "return_qty": tot_ret, "verified_qty": tot_ver, "diff_qty": tot_diff}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM LocationMas WHERE ISNULL(Active, 1)=1 ORDER BY Name")
                locations = [{"LocationCode": int(r[0]), "LocationName": (r[1] or "").strip()} for r in cur.fetchall()]
                return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Barcode", "Particulars", "Return Qty", "Verified Qty", "Difference Qty", "Return Date", "Verified Date", "Status"])
        for r in rows:
            writer.writerow([r.get("Barcode"), r.get("Particulars"), r.get("ReturnQty"), r.get("VerifiedQty"), r.get("DifferenceQty"), r.get("ReturnDate"), r.get("VerifiedDate"), r.get("Status")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="SalesReturnVerificationReport.csv"'
        return response


# 9. Sticker Printing Report
class StickerPrintingReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = StickerPrintingFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT TOP 100
                ROW_NUMBER() OVER(ORDER BY s.Barcode) AS id,
                s.Barcode,
                ISNULL(p.PrintName, '') AS Product,
                ISNULL(i.Name, '') AS Item,
                ISNULL(s.LandedCost, 0) AS Cost,
                ISNULL(s.SaleRate, 0) AS Rate,
                ISNULL(s.SalesDiscountPer, 0) AS SDPercent,
                ISNULL(s.SalesDiscountRate, 0) AS SDRate,
                ISNULL(s.Designno, '') AS DesignNo,
                CAST(ISNULL(s.StockQty, 1) AS INT) AS NoOfStickers,
                CAST(1 AS BIT) AS [Print],
                ISNULL(ic1.Name, '') AS ItemCategory1,
                ISNULL(ic2.Name, '') AS ItemCategory2,
                ISNULL(ic3.Name, '') AS ItemCategory3,
                ISNULL(ic4.Name, '') AS ItemCategory4,
                ISNULL(ic6.Name, '') AS ItemCategory6
            FROM GANESHSSRETAILTRAN.dbo.StockMas s
            LEFT JOIN GANESHSSRETAIL.dbo.ProductMas p ON s.ProductCode = p.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemMas i ON s.ItemCode = i.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas1 ic1 ON s.ItemCategoryCode1 = ic1.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas2 ic2 ON s.ItemCategoryCode2 = ic2.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas3 ic3 ON s.ItemCategoryCode3 = ic3.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas4 ic4 ON s.ItemCategoryCode4 = ic4.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas6 ic6 ON s.ItemCategoryCode6 = ic6.Code
            WHERE 1 = 1
        """
        params = []
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND s.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("from_barcode"):
            query += " AND s.Barcode >= ?"
            params.append(d["from_barcode"])
        if d.get("to_barcode"):
            query += " AND s.Barcode <= ?"
            params.append(d["to_barcode"])

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_stickers = sum(int(r["NoOfStickers"] or 0) for r in rows)
                tot_amt = sum(float(r["Rate"] or 0) * int(r["NoOfStickers"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_stickers": tot_stickers, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM LocationMas WHERE ISNULL(Active, 1)=1 ORDER BY Name")
                locations = [{"LocationCode": int(r[0]), "LocationName": (r[1] or "").strip()} for r in cur.fetchall()]
                entries = []
                try:
                    cur.execute("SELECT DISTINCT EntryType FROM TransactionTypeMas ORDER BY EntryType")
                    entries = [{"Entry": r[0]} for r in cur.fetchall()]
                except Exception:
                    entries = []
                printers = ["LPT1", "LPT2", "COM1", "COM2", "USB001", "Default"]
                return Response({"locations": locations, "entries": entries, "printers": printers})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# 10. Employee Sticker Report
class EmployeeStickerReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = EmployeeStickerFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        stype = d.get("sticker_type", "Employee")
        if stype == "Customer":
            query = """
                SELECT 
                    ISNULL(c.Name, '') AS EntityName,
                    CAST(c.Code AS VARCHAR(20)) AS EntityNo,
                    ISNULL(c.Address1, '') AS Address1,
                    ISNULL(c.Address2, '') AS Address2,
                    ISNULL(ct.Name, '') AS City,
                    ISNULL(st.Name, '') AS State,
                    ISNULL(c.PhoneNo, '') AS PhoneNo,
                    ISNULL(c.Mobile, '') AS Mobile,
                    ISNULL(c.Pincode, '') AS Pincode,
                    CAST(1 AS INT) AS Qty,
                    CAST(1 AS BIT) AS [Print]
                FROM GANESHSSRETAIL.dbo.CustomerMas c
                LEFT JOIN GANESHSSRETAIL.dbo.CityMas ct ON c.CityCode = ct.Code
                LEFT JOIN GANESHSSRETAIL.dbo.StateMas st ON c.StateCode = st.Code
                WHERE (c.Active = 1 OR c.Active IS NULL)
            """
        elif stype == "Supplier":
            query = """
                SELECT 
                    ISNULL(s.Name, '') AS EntityName,
                    CAST(s.Code AS VARCHAR(20)) AS EntityNo,
                    ISNULL(s.Address, '') AS Address1,
                    '' AS Address2,
                    ISNULL(ct.Name, '') AS City,
                    ISNULL(st.Name, '') AS State,
                    ISNULL(s.PhoneNo, '') AS PhoneNo,
                    ISNULL(s.Mobile, '') AS Mobile,
                    ISNULL(s.Pincode, '') AS Pincode,
                    CAST(1 AS INT) AS Qty,
                    CAST(1 AS BIT) AS [Print]
                FROM GANESHSSRETAIL.dbo.SupplierMas s
                LEFT JOIN GANESHSSRETAIL.dbo.CityMas ct ON s.CityCode = ct.Code
                LEFT JOIN GANESHSSRETAIL.dbo.StateMas st ON s.StateCode = st.Code
                WHERE (s.Active = 1 OR s.Active IS NULL)
            """
        elif stype == "Agent":
            query = """
                SELECT 
                    ISNULL(a.Name, '') AS EntityName,
                    CAST(a.Code AS VARCHAR(20)) AS EntityNo,
                    ISNULL(a.Address, '') AS Address1,
                    '' AS Address2,
                    ISNULL(ct.Name, '') AS City,
                    '' AS State,
                    ISNULL(a.PhoneNo, '') AS PhoneNo,
                    ISNULL(a.Mobile, '') AS Mobile,
                    ISNULL(a.Pincode, '') AS Pincode,
                    CAST(1 AS INT) AS Qty,
                    CAST(1 AS BIT) AS [Print]
                FROM GANESHSSRETAIL.dbo.AgentMas a
                LEFT JOIN GANESHSSRETAIL.dbo.CityMas ct ON a.CityCode = ct.Code
                WHERE (a.Active = 1 OR a.Active IS NULL)
            """
        else:  # Employee
            query = """
                SELECT 
                    ISNULL(e.Name, '') AS EntityName,
                    CAST(e.Code AS VARCHAR(20)) AS EntityNo,
                    ISNULL(e.Address1, '') AS Address1,
                    ISNULL(e.Address2, '') AS Address2,
                    ISNULL(ct.Name, '') AS City,
                    ISNULL(st.Name, '') AS State,
                    ISNULL(e.PhoneNo, '') AS PhoneNo,
                    ISNULL(e.Mobile, '') AS Mobile,
                    ISNULL(e.Pincode, '') AS Pincode,
                    CAST(1 AS INT) AS Qty,
                    CAST(1 AS BIT) AS [Print]
                FROM GANESHSSRETAIL.dbo.EmployeeMas e
                LEFT JOIN GANESHSSRETAIL.dbo.CityMas ct ON e.CityCode = ct.Code
                LEFT JOIN GANESHSSRETAIL.dbo.StateMas st ON e.StateCode = st.Code
                WHERE (e.Active = 1 OR e.Active IS NULL)
            """

        params = []
        if d.get("entity_code") and d["entity_code"] > 0:
            query += " AND Code = ?"
            params.append(d["entity_code"])

        query += " ORDER BY EntityName ASC"

        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(int(r["Qty"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_qty": tot_qty}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM DepartmentMas WHERE Active=1 ORDER BY Name")
                departments = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM EmployeeMas WHERE Active=1 ORDER BY Name")
                employees = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"departments": departments, "employees": employees})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
