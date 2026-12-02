import csv
import io
import pyodbc
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.inventory_other_reports import (
    PurchaseOrderFilterSerializer,
    PurchaseOrderPendingFilterSerializer,
    PurchaseInwardFilterSerializer,
    StockAdjustmentFilterSerializer,
    JobWorkIssueFilterSerializer,
    CashBalanceFilterSerializer,
    CourierReportFilterSerializer,
    CashCounterSummaryFilterSerializer,
    DailyExpenseFilterSerializer,
    ProductROLFilterSerializer,
    CustomerSupplierReportFilterSerializer,
)

TRAN_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;"
MAS_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAIL;Trusted_Connection=yes;"

def get_tran_connection():
    return pyodbc.connect(TRAN_CONN)

def get_mas_connection():
    return pyodbc.connect(MAS_CONN)


# 1. Purchase Order Summary / Document Report
class PurchaseOrderReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = PurchaseOrderFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        
        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(s.Name, '') AS Supplier,
                m.Entryno AS PurchaseOrderNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS PurchaseOrderDate,
                ISNULL(SUM(d.Qty), 0) AS Qty,
                ISNULL(m.Amount, 0) AS Amount,
                ISNULL(m.OrderNo, '') AS ManualOrderNo,
                ISNULL(CONVERT(VARCHAR(10), m.OrderDate, 120), '') AS ManualOrderDate
            FROM GANESHSSRETAILTRAN.dbo.Trans_PurchaseOrder_Mas m
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_PurchaseOrder_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON m.SupplierCode = s.Code
            WHERE 1=1
        """
        params = []
        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code"):
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])
        if d.get("supplier_code") and d["supplier_code"] > 0:
            query += " AND m.SupplierCode = ?"
            params.append(d["supplier_code"])
        if d.get("type") == "Active":
            query += " AND (m.Cancel = 0 OR m.Cancel IS NULL)"
        elif d.get("type") == "Canceled":
            query += " AND m.Cancel = 1"

        query += """
            GROUP BY c.CompanyName, s.Name, m.Entryno, m.EntryDate, m.Amount, m.OrderNo, m.OrderDate
            ORDER BY m.EntryDate DESC, m.Entryno DESC
        """

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [c[0] for c in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                total_qty = sum(float(r["Qty"] or 0) for r in rows)
                total_amt = sum(float(r["Amount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_qty": total_qty, "total_amount": total_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM SupplierMas WHERE Active=1 ORDER BY Name")
                suppliers = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"companies": companies, "locations": locations, "suppliers": suppliers})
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
        writer.writerow(["Company", "Supplier", "PurchaseOrder No", "PurchaseOrder Date", "Qty", "Amount", "ManualOrderNo", "ManualOrder Date"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("Supplier"), r.get("PurchaseOrderNo"), r.get("PurchaseOrderDate"), r.get("Qty"), r.get("Amount"), r.get("ManualOrderNo"), r.get("ManualOrderDate")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="PurchaseOrderReport.csv"'
        return response


# 2. Purchase Order Pending Report
class PurchaseOrderPendingReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = PurchaseOrderPendingFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        
        query = """
            SELECT 
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                m.Entryno AS EntryNo,
                ISNULL(s.Name, '') AS Supplier,
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(m.Amount, 0) AS Amount,
                ISNULL(SUM(d.Qty), 0) AS OrderQty,
                ISNULL(SUM(d.RecvdQty), 0) AS ReceivedQty,
                ISNULL(SUM(d.Qty - d.RecvdQty - ISNULL(d.CancelQty,0)), 0) AS BalanceQty
            FROM GANESHSSRETAILTRAN.dbo.Trans_PurchaseOrder_Mas m
            INNER JOIN GANESHSSRETAILTRAN.dbo.Trans_PurchaseOrder_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON m.SupplierCode = s.Code
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
              AND (d.Cancel = 0 OR d.Cancel IS NULL)
        """
        params = []
        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code"):
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])
        if d.get("supplier_code") and d["supplier_code"] > 0:
            query += " AND m.SupplierCode = ?"
            params.append(d["supplier_code"])

        query += """
            GROUP BY m.EntryDate, m.Entryno, s.Name, c.CompanyName, m.Amount
            HAVING SUM(d.Qty - d.RecvdQty - ISNULL(d.CancelQty,0)) > 0
            ORDER BY m.EntryDate DESC, m.Entryno DESC
        """

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_order = sum(float(r["OrderQty"] or 0) for r in rows)
                tot_rcvd = sum(float(r["ReceivedQty"] or 0) for r in rows)
                tot_bal = sum(float(r["BalanceQty"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_order_qty": tot_order, "total_received_qty": tot_rcvd, "total_balance_qty": tot_bal}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return PurchaseOrderReportViewSet().lookups(request)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Entry Date", "Entry No", "Supplier", "Company", "Amount", "Order Qty", "Received Qty", "Balance Qty"])
        for r in rows:
            writer.writerow([r.get("EntryDate"), r.get("EntryNo"), r.get("Supplier"), r.get("Company"), r.get("Amount"), r.get("OrderQty"), r.get("ReceivedQty"), r.get("BalanceQty")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="PurchaseOrderPendingReport.csv"'
        return response


# 3. Purchase Inward Report
class PurchaseInwardReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = PurchaseInwardFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(s.Name, '') AS SUPPLIER,
                m.Entryno AS ENTRYNO,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS ENTRYDATE,
                ISNULL(m.RefNo, '') AS REFNO,
                ISNULL(SUM(d.RcvdQty), 0) AS RECEIVEDQTY,
                ISNULL(SUM(d.PendingQty), 0) AS PENDINGQTY,
                ISNULL(SUM(d.Qty), 0) AS QTY,
                ISNULL(m.NetAmt, 0) AS AMOUNT
            FROM GANESHSSRETAILTRAN.dbo.Trans_PurchaseInward_Mas m
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_PurchaseInward_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON m.SupplierCode = s.Code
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
        if d.get("supplier_code") and d["supplier_code"] > 0:
            query += " AND m.SupplierCode = ?"
            params.append(d["supplier_code"])
        if d.get("cancel"):
            query += " AND m.Cancel = 1"
        else:
            query += " AND (m.Cancel = 0 OR m.Cancel IS NULL)"

        query += """
            GROUP BY s.Name, m.Entryno, m.EntryDate, m.RefNo, m.NetAmt
            ORDER BY m.EntryDate DESC, m.Entryno DESC
        """

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [c[0] for c in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["QTY"] or 0) for r in rows)
                tot_amt = sum(float(r["AMOUNT"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_qty": tot_qty, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return PurchaseOrderReportViewSet().lookups(request)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["SUPPLIER", "ENTRYNO", "ENTRYDATE", "REFNO", "RECEIVEDQTY", "PENDINGQTY", "QTY", "AMOUNT"])
        for r in rows:
            writer.writerow([r.get("SUPPLIER"), r.get("ENTRYNO"), r.get("ENTRYDATE"), r.get("REFNO"), r.get("RECEIVEDQTY"), r.get("PENDINGQTY"), r.get("QTY"), r.get("AMOUNT")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="PurchaseInwardReport.csv"'
        return response


# 4. Stock Adjustment Note Report
class StockAdjustmentReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = StockAdjustmentFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(m.TotalAddQty, 0) AS AddQty,
                ISNULL(m.TotalLessQty, 0) AS LessQty
            FROM GANESHSSRETAILTRAN.dbo.Trans_San_Mas m
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            WHERE 1=1
        """
        params = []
        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code"):
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])
        if d.get("type") == "Active":
            query += " AND (m.Cancel = 0 OR m.Cancel IS NULL)"
        elif d.get("type") == "Canceled":
            query += " AND m.Cancel = 1"

        query += " ORDER BY m.EntryDate DESC, m.Entryno DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_add = sum(float(r["AddQty"] or 0) for r in rows)
                tot_less = sum(float(r["LessQty"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_add_qty": tot_add, "total_less_qty": tot_less}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return PurchaseOrderReportViewSet().lookups(request)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Company", "Entry No", "Entry Date", "Add Qty", "Less Qty"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("EntryNo"), r.get("EntryDate"), r.get("AddQty"), r.get("LessQty")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="StockAdjustmentReport.csv"'
        return response


# 5. Job Work Issue Report
class JobWorkIssueReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = JobWorkIssueFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(s.Name, '') AS JobWorker,
                ISNULL(t.Name, '') AS Tailor,
                ISNULL(CONVERT(VARCHAR(10), m.DeliveryDate, 120), '') AS DeliveryDate,
                ISNULL(SUM(d.Qty), 0) AS TotalQty,
                ISNULL(m.Remarks, '') AS Remarks
            FROM GANESHSSRETAILTRAN.dbo.Trans_JobWorkIssue_Mas m
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_JobWorkIssue_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON m.SupplierCode = s.Code
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas t ON m.TailorCode = t.Code
            WHERE 1=1
        """
        params = []
        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code"):
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])
        if d.get("supplier_code") and d["supplier_code"] > 0:
            query += " AND m.SupplierCode = ?"
            params.append(d["supplier_code"])
        if d.get("tailor_code") and d["tailor_code"] > 0:
            query += " AND m.TailorCode = ?"
            params.append(d["tailor_code"])
        if d.get("type") == "Active":
            query += " AND (m.Cancel = 0 OR m.Cancel IS NULL)"
        elif d.get("type") == "Canceled":
            query += " AND m.Cancel = 1"

        query += """
            GROUP BY c.CompanyName, m.Entryno, m.EntryDate, s.Name, t.Name, m.DeliveryDate, m.Remarks
            ORDER BY m.EntryDate DESC, m.Entryno DESC
        """

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["TotalQty"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_qty": tot_qty}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return PurchaseOrderReportViewSet().lookups(request)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Company", "Entry No", "Entry Date", "Job Worker", "Tailor", "Delivery Date", "Total Qty", "Remarks"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("EntryNo"), r.get("EntryDate"), r.get("JobWorker"), r.get("Tailor"), r.get("DeliveryDate"), r.get("TotalQty"), r.get("Remarks")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="JobWorkIssueReport.csv"'
        return response


# 6. Cash Balance Report
class CashBalanceReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CashBalanceFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                CONVERT(VARCHAR(10), e.EntryDate, 120) AS EntryDate,
                ISNULL(l.LocationName, '') AS Location,
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(cnt.CounterName, '') AS Counter,
                ISNULL(h.Name, '') AS ExpenseHead,
                ISNULL(e.Particulars, '') AS Particulars,
                ISNULL(e.Credit, 0) AS Credit,
                ISNULL(e.Debit, 0) AS Debit
            FROM GANESHSSRETAILTRAN.dbo.DailyExpenses e
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas l ON e.LocationCode = l.LocationCode
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON e.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas cnt ON e.CounterCode = cnt.CounterCode
            LEFT JOIN GANESHSSRETAIL.dbo.IncomeAndExpenseMas h ON e.ExpenseCode = h.Code
            WHERE 1=1
        """
        params = []
        if d.get("from_date"):
            query += " AND e.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND e.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code"):
            query += " AND e.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("counter_code") and d["counter_code"] > 0:
            query += " AND e.CounterCode = ?"
            params.append(d["counter_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND e.CompanyCode = ?"
            params.append(d["company_code"])

        query += " ORDER BY e.EntryDate DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_cr = sum(float(r["Credit"] or 0) for r in rows)
                tot_db = sum(float(r["Debit"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_credit": tot_cr, "total_debit": tot_db}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CounterCode, CounterName FROM CounterMas WHERE Active=1")
                counters = [{"CounterCode": r[0], "CounterName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM IncomeAndExpenseMas WHERE Active=1 ORDER BY Name")
                heads = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"companies": companies, "locations": locations, "counters": counters, "expense_heads": heads})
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
        writer.writerow(["Entry Date", "Location", "Company", "Counter", "Expence Head", "Particulars", "Credit", "Debit"])
        for r in rows:
            writer.writerow([r.get("EntryDate"), r.get("Location"), r.get("Company"), r.get("Counter"), r.get("ExpenseHead"), r.get("Particulars"), r.get("Credit"), r.get("Debit")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="CashBalanceReport.csv"'
        return response


# 7. Courier Report
class CourierReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CourierReportFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        is_outward = (d.get("type") == "Outward")
        table = "Trans_CourierOutward_Mas" if is_outward else "Trans_CourierInward_Mas"

        query = f"""
            SELECT 
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                '{d.get("type")}' AS Type,
                CASE WHEN m.Verified = 1 THEN 'Verified' ELSE 'Not Verified' END AS VerifyStatus,
                ISNULL(m.Remarks, '') AS Remarks
            FROM GANESHSSRETAILTRAN.dbo.{table} m
            WHERE 1=1
        """
        params = []
        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("verify_status") == "Verify":
            query += " AND m.Verified = 1"
        elif d.get("verify_status") == "Not Verify":
            query += " AND (m.Verified = 0 OR m.Verified IS NULL)"
        if d.get("entry_no"):
            query += " AND m.Entryno LIKE ?"
            params.append(f"%{d['entry_no']}%")

        query += " ORDER BY m.EntryDate DESC, m.Entryno DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                return Response({"rows": rows, "summary": {"total_count": len(rows)}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT Code, Name FROM CourierMas WHERE Active=1 ORDER BY Name")
                couriers = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"couriers": couriers})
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
        writer.writerow(["Entry No", "Entry Date", "Type", "Verify Status", "Remarks"])
        for r in rows:
            writer.writerow([r.get("EntryNo"), r.get("EntryDate"), r.get("Type"), r.get("VerifyStatus"), r.get("Remarks")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="CourierReport.csv"'
        return response


# 8. Cash Counter Summary Report
class CashCounterSummaryReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CashCounterSummaryFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                CONVERT(VARCHAR(10), e.EntryDate, 120) AS EntryDate,
                ISNULL(cnt.CounterName, '') AS Counter,
                ISNULL(h.Name, '') AS Head,
                ISNULL(e.Particulars, '') AS Particulars,
                ISNULL(SUM(e.Credit), 0) AS TotalCredit,
                ISNULL(SUM(e.Debit), 0) AS TotalDebit
            FROM GANESHSSRETAILTRAN.dbo.DailyExpenses e
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas cnt ON e.CounterCode = cnt.CounterCode
            LEFT JOIN GANESHSSRETAIL.dbo.IncomeAndExpenseMas h ON e.ExpenseCode = h.Code
            WHERE 1=1
        """
        params = []
        if d.get("entry_date"):
            query += " AND e.EntryDate = ?"
            params.append(d["entry_date"])
        if d.get("location_code"):
            query += " AND e.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("counter_code") and d["counter_code"] > 0:
            query += " AND e.CounterCode = ?"
            params.append(d["counter_code"])
        if d.get("user_id") and d["user_id"] > 0:
            query += " AND e.UserID = ?"
            params.append(d["user_id"])
        if d.get("head_code") and d["head_code"] > 0:
            query += " AND e.ExpenseCode = ?"
            params.append(d["head_code"])

        query += """
            GROUP BY e.EntryDate, cnt.CounterName, h.Name, e.Particulars
            ORDER BY cnt.CounterName
        """

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_cr = sum(float(r["TotalCredit"] or 0) for r in rows)
                tot_db = sum(float(r["TotalDebit"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_credit": tot_cr, "total_debit": tot_db}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return CashBalanceReportViewSet().lookups(request)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Entry Date", "Counter", "Head", "Particulars", "Total Credit", "Total Debit"])
        for r in rows:
            writer.writerow([r.get("EntryDate"), r.get("Counter"), r.get("Head"), r.get("Particulars"), r.get("TotalCredit"), r.get("TotalDebit")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="CashCounterSummaryReport.csv"'
        return response


# 9. Daily Expense / Day Book Report
class DailyExpenseReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = DailyExpenseFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                CONVERT(VARCHAR(10), e.EntryDate, 120) AS EntryDate,
                ISNULL(h.Name, '') AS ExpenseHead,
                ISNULL(emp.Name, '') AS Employee,
                ISNULL(e.Particulars, '') AS Particulars,
                ISNULL(e.Credit, 0) AS Credit,
                ISNULL(e.Debit, 0) AS Debit
            FROM GANESHSSRETAILTRAN.dbo.DailyExpenses e
            LEFT JOIN GANESHSSRETAIL.dbo.IncomeAndExpenseMas h ON e.ExpenseCode = h.Code
            LEFT JOIN GANESHSSRETAIL.dbo.EmployeeMas emp ON e.EmployeeCode = emp.Code
            WHERE 1=1
        """
        params = []
        if d.get("from_date"):
            query += " AND e.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND e.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code"):
            query += " AND e.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("expense_head_code") and d["expense_head_code"] > 0:
            query += " AND e.ExpenseCode = ?"
            params.append(d["expense_head_code"])
        if d.get("employee_code") and d["employee_code"] > 0:
            query += " AND e.EmployeeCode = ?"
            params.append(d["employee_code"])

        query += " ORDER BY e.EntryDate DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_cr = sum(float(r["Credit"] or 0) for r in rows)
                tot_db = sum(float(r["Debit"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_credit": tot_cr, "total_debit": tot_db, "net": tot_cr - tot_db}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM IncomeAndExpenseMas WHERE Active=1 ORDER BY Name")
                heads = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM EmployeeMas WHERE Active=1 ORDER BY Name")
                employees = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "expense_heads": heads, "employees": employees})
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
        writer.writerow(["Entry Date", "Expense Head", "Employee", "Particulars", "Credit", "Debit"])
        for r in rows:
            writer.writerow([r.get("EntryDate"), r.get("ExpenseHead"), r.get("Employee"), r.get("Particulars"), r.get("Credit"), r.get("Debit")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="DayBookReport.csv"'
        return response


# 10. Product ROL Report
class ProductROLReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = ProductROLFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(i.Name, '') AS Item,
                ISNULL(p.Name, '') AS Product,
                ISNULL(b.Name, '') AS Brand,
                ISNULL(s.Name, '') AS Supplier,
                ISNULL(r.RateFrom, 0) AS RateFrom,
                ISNULL(r.RateTo, 0) AS RateTo,
                ISNULL(r.MinStk, 0) AS MinRolQty,
                ISNULL(r.MaxStk, 0) AS MaxRolQty,
                ISNULL(r.RolQty, 0) AS ROLQty
            FROM GANESHSSRETAIL.dbo.ProductRolMas r
            LEFT JOIN GANESHSSRETAIL.dbo.ItemMas i ON r.ItemCode = i.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ProductMas p ON r.ProductCode = p.Code
            LEFT JOIN GANESHSSRETAIL.dbo.BrandMas b ON r.ItemCategory1Code = b.Code
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON r.SupplierCode = s.Code
            WHERE 1=1
        """
        params = []
        if d.get("location_code"):
            query += " AND r.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("supplier_code") and d["supplier_code"] > 0:
            query += " AND r.SupplierCode = ?"
            params.append(d["supplier_code"])
        if d.get("item_code") and d["item_code"] > 0:
            query += " AND r.ItemCode = ?"
            params.append(d["item_code"])
        if d.get("product_code") and d["product_code"] > 0:
            query += " AND r.ProductCode = ?"
            params.append(d["product_code"])

        query += " ORDER BY i.Name, p.Name"

        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                return Response({"rows": rows, "summary": {"total_items": len(rows)}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM SupplierMas WHERE Active=1 ORDER BY Name")
                suppliers = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM ItemMas WHERE Active=1 ORDER BY Name")
                items = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM ProductMas WHERE Active=1 ORDER BY Name")
                products = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM BrandMas WHERE Active=1 ORDER BY Name")
                brands = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "suppliers": suppliers, "items": items, "products": products, "brands": brands})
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
        writer.writerow(["Item", "Product", "Brand", "Supplier", "Rate From", "Rate To", "Min ROL Qty", "Max ROL Qty", "ROL Qty"])
        for r in rows:
            writer.writerow([r.get("Item"), r.get("Product"), r.get("Brand"), r.get("Supplier"), r.get("RateFrom"), r.get("RateTo"), r.get("MinRolQty"), r.get("MaxRolQty"), r.get("ROLQty")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="ProductROLReport.csv"'
        return response


# 11. Customer / Supplier Report
class CustomerSupplierReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = CustomerSupplierReportFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        is_supplier = (d.get("criteria") == "Supplier")
        table = "SupplierMas" if is_supplier else "CustomerMas"

        query = f"""
            SELECT 
                m.Code,
                m.Name,
                ISNULL(m.Address, '') AS Address,
                ISNULL(c.CityName, '') AS City,
                ISNULL(m.Phoneno, '') AS Phone,
                ISNULL(m.Mobile, '') AS Mobile,
                ISNULL(m.TinNo, '') AS TinNo,
                ISNULL(m.Panno, '') AS PanNo,
                ISNULL(m.DiscountPercent, 0) AS DiscountPercent
            FROM GANESHSSRETAIL.dbo.{table} m
            LEFT JOIN GANESHSSRETAIL.dbo.CityMas c ON m.CityCode = c.CityCode
            WHERE m.Active = 1
        """
        params = []
        if d.get("name"):
            query += " AND m.Name = ?"
            params.append(d["name"])
        if d.get("name_like"):
            query += " AND m.Name LIKE ?"
            params.append(f"%{d['name_like']}%")
        if d.get("tin_no"):
            query += " AND m.TinNo LIKE ?"
            params.append(f"%{d['tin_no']}%")
        if d.get("pan_no"):
            query += " AND m.Panno LIKE ?"
            params.append(f"%{d['pan_no']}%")
        if d.get("city_code") and d["city_code"] > 0:
            query += " AND m.CityCode = ?"
            params.append(d["city_code"])

        query += " ORDER BY m.Name"

        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                return Response({"rows": rows, "summary": {"total_count": len(rows)}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT CityCode, CityName FROM CityMas WHERE Active=1 ORDER BY CityName")
                cities = [{"CityCode": r[0], "CityName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT StateCode, StateName FROM StateMas WHERE Active=1 ORDER BY StateName")
                states = [{"StateCode": r[0], "StateName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CountryCode, CountryName FROM CountryMas WHERE Active=1 ORDER BY CountryName")
                countries = [{"CountryCode": r[0], "CountryName": r[1]} for r in cur.fetchall()]
                return Response({"cities": cities, "states": states, "countries": countries})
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
        writer.writerow(["Code", "Name", "Address", "City", "Phone", "Mobile", "TinNo", "PanNo", "Discount %"])
        for r in rows:
            writer.writerow([r.get("Code"), r.get("Name"), r.get("Address"), r.get("City"), r.get("Phone"), r.get("Mobile"), r.get("TinNo"), r.get("PanNo"), r.get("DiscountPercent")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="CustomerSupplierReport.csv"'
        return response
