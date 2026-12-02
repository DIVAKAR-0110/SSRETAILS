import csv
import io
import pyodbc
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.payment_stock_festival_reports import (
    SupplierPaymentFilterSerializer,
    PaymentPendingFilterSerializer,
    ChequePrintingFilterSerializer,
    YearStockFilterSerializer,
    StockCheckReportFilterSerializer,
    FestivalSummaryFilterSerializer,
    FestivalProfitLossFilterSerializer,
    FestivalStatementFilterSerializer,
)

TRAN_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;"
MAS_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAIL;Trusted_Connection=yes;"

def get_tran_connection():
    return pyodbc.connect(TRAN_CONN)

def get_mas_connection():
    return pyodbc.connect(MAS_CONN)


# 1. Supplier Payment Report
class SupplierPaymentReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = SupplierPaymentFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(l.LocationName, '') AS Location,
                ISNULL(s.Name, '') AS Supplier,
                m.EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(m.AdvanceAmount, 0) AS AdvanceAmount,
                ISNULL(m.AddLessAmount, 0) AS AddLessAmount,
                ISNULL(m.TaxAmount, 0) AS TaxAmount,
                ISNULL(m.PaidAmount, 0) AS PaidAmount
            FROM GANESHSSRETAILTRAN.dbo.Trans_Payment_Mas m
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas l ON m.LocationCode = l.LocationCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON m.SupplierCode = s.Code
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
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

        query += " ORDER BY m.EntryDate DESC, m.EntryNo DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_paid = sum(float(r["PaidAmount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_paid": tot_paid}})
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
        writer.writerow(["Company", "Location", "Supplier", "EntryNo", "EntryDate", "AdvanceAmount", "AddLessAmount", "TaxAmount", "PaidAmount"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("Location"), r.get("Supplier"), r.get("EntryNo"), r.get("EntryDate"), r.get("AdvanceAmount"), r.get("AddLessAmount"), r.get("TaxAmount"), r.get("PaidAmount")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="SupplierPaymentReport.csv"'
        return response


# 2. Payment Pending Report
class PaymentPendingReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = PaymentPendingFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(s.Name, '') AS Supplier,
                ISNULL(c.CompanyName, '') AS Company,
                m.PurchaseNo,
                CONVERT(VARCHAR(10), m.PurchaseDate, 120) AS PurchaseDate,
                ISNULL(m.InvNo, '') AS InvNo,
                ISNULL(CONVERT(VARCHAR(10), m.InvDate, 120), '') AS InvDate,
                ISNULL(m.NetAmt, 0) AS InvAmount,
                ISNULL(m.NetAmt - ISNULL(bal.Balance, 0), 0) AS PaidAmount,
                ISNULL(bal.Balance, m.NetAmt) AS BalanceAmount
            FROM GANESHSSRETAILTRAN.dbo.Trans_Purchase_Mas m
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON m.SupplierCode = s.Code
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_Balance_Det bal ON m.EntryID = bal.EntryID
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
        """
        params = []
        if d.get("location_code"):
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])
        if d.get("supplier_code") and d["supplier_code"] > 0:
            query += " AND m.SupplierCode = ?"
            params.append(d["supplier_code"])

        query += " ORDER BY m.PurchaseDate DESC, m.PurchaseNo DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_bal = sum(float(r["BalanceAmount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_balance": tot_bal}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return SupplierPaymentReportViewSet().lookups(request)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Supplier", "Company", "PurchaseNo", "PurchaseDate", "InvNo", "InvDate", "InvAmount", "PaidAmount", "BalanceAmount"])
        for r in rows:
            writer.writerow([r.get("Supplier"), r.get("Company"), r.get("PurchaseNo"), r.get("PurchaseDate"), r.get("InvNo"), r.get("InvDate"), r.get("InvAmount"), r.get("PaidAmount"), r.get("BalanceAmount")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="PaymentPendingReport.csv"'
        return response


# 3. Cheque Printing Report
class ChequePrintingReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = ChequePrintingFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                m.EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(pm.DDorChequeNo, '') AS ChequeNo,
                ISNULL(s.Name, '') AS Supplier,
                ISNULL(CONVERT(VARCHAR(10), pm.DDorChequeDate, 120), '') AS ChequeDate,
                ISNULL(pm.Amount, 0) AS Amount,
                0 AS [Select]
            FROM GANESHSSRETAILTRAN.dbo.Trans_PaymentMode_det pm
            INNER JOIN GANESHSSRETAILTRAN.dbo.Trans_Payment_Mas m ON pm.EntryID = m.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON m.SupplierCode = s.Code
            WHERE pm.PayModeType IN ('CQ', 'CH', 'DD')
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
        if d.get("entry_no"):
            query += " AND m.EntryNo LIKE ?"
            params.append(f"%{d['entry_no']}%")

        query += " ORDER BY m.EntryDate DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_amt = sum(float(r["Amount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return SupplierPaymentReportViewSet().lookups(request)


# 4. Year End Stock Report
class YearStockReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = YearStockFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(m.TotalQty, 0) AS TotalQty
            FROM GANESHSSRETAILTRAN.dbo.Trans_StockCheck_Mas m
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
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

        query += " ORDER BY m.EntryDate DESC"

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
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM ItemMas WHERE Active=1 ORDER BY Name")
                items = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM BrandMas WHERE Active=1 ORDER BY Name")
                brands = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "companies": companies, "items": items, "brands": brands})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# 5. Stock Check Report
class StockCheckReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = StockCheckReportFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(d.BarCode, '') AS Barcode,
                ISNULL(d.StockQty, 0) AS StockQty,
                ISNULL(d.Qty, 0) AS Qty,
                ISNULL(d.Qty - d.StockQty, 0) AS DiffQty
            FROM GANESHSSRETAILTRAN.dbo.Trans_StockCheck_Mas m
            INNER JOIN GANESHSSRETAILTRAN.dbo.Trans_StockCheck_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
        """
        params = []
        if d.get("location_code"):
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])

        query += " ORDER BY m.EntryDate DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["Qty"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_qty": tot_qty}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return YearStockReportViewSet().lookups(request)


# 6. Festival Summary Report
class FestivalReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = FestivalSummaryFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(l.LocationName, '') AS Location,
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(CONVERT(VARCHAR(10), m.SeasonFromDate, 120), '') AS SeasonFromDate,
                ISNULL(CONVERT(VARCHAR(10), m.SeasonToDate, 120), '') AS SeasonToDate,
                ISNULL(m.Remarks, '') AS Remarks
            FROM GANESHSSRETAILTRAN.dbo.Trans_FestivalDiscount_Mas m
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas l ON m.LocationCode = l.LocationCode
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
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

        query += " ORDER BY m.EntryDate DESC"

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
        return SupplierPaymentReportViewSet().lookups(request)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Company", "Location", "EntryNo", "EntryDate", "SeasonFromDate", "SeasonToDate", "Remarks"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("Location"), r.get("EntryNo"), r.get("EntryDate"), r.get("SeasonFromDate"), r.get("SeasonToDate"), r.get("Remarks")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="FestivalReport.csv"'
        return response


# 7. Festival Profit Loss Report
class FestivalProfitLossReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = FestivalProfitLossFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                CONVERT(VARCHAR(7), m.EntryDate, 120) AS EntryMonth,
                CONVERT(VARCHAR(7), m.EntryDate, 120) AS SaleMonth,
                m.Entryno AS FesEntryNo,
                '' AS SalesEntryNo,
                '' AS BillNo,
                '' AS SupplierName,
                '' AS ProductName,
                d.Barcode,
                ISNULL(d.LandedCost, 0) AS CostAmount,
                ISNULL(d.FixedDiscountRate, 0) AS FixedAmount,
                ISNULL(d.SaleRate, 0) AS SoldAmount,
                ISNULL(d.SaleRate - d.LandedCost, 0) AS FixedProfit,
                ISNULL(d.SaleRate - d.LandedCost, 0) AS SoldProfit,
                ISNULL(d.Profitpercent, 0) AS PLPer,
                ISNULL(d.SaleRate - d.LandedCost, 0) AS PLAmt,
                ISNULL(d.StockQty, 0) AS StockQty,
                0 AS StockLoss,
                ISNULL(d.Qty, 0) AS Qty
            FROM GANESHSSRETAILTRAN.dbo.Trans_FestivalDiscount_Mas m
            INNER JOIN GANESHSSRETAILTRAN.dbo.Trans_FestivalDiscount_Det d ON m.EntryID = d.EntryID
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
        """
        params = []
        if d.get("from_fest_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_fest_date"])
        if d.get("to_fest_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_fest_date"])
        if d.get("location_code"):
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])

        query += " ORDER BY m.EntryDate DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_sold = sum(float(r["SoldAmount"] or 0) for r in rows)
                tot_pl = sum(float(r["PLAmt"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_sold": tot_sold, "total_pl": tot_pl}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return SupplierPaymentReportViewSet().lookups(request)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["EntryMonth", "SaleMonth", "FesEntryNo", "SalesEntryNo", "BillNo", "Barcode", "CostAmount", "SoldAmount", "PLAmount", "Qty"])
        for r in rows:
            writer.writerow([r.get("EntryMonth"), r.get("SaleMonth"), r.get("FesEntryNo"), r.get("SalesEntryNo"), r.get("BillNo"), r.get("Barcode"), r.get("CostAmount"), r.get("SoldAmount"), r.get("PLAmt"), r.get("Qty")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="FestivalProfitLossReport.csv"'
        return response


# 8. Festival Statement Stock Report
class FestivalStatementReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = FestivalStatementFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(d.Barcode, '') AS Barcode,
                ISNULL(d.SaleRate, 0) AS SaleRate,
                ISNULL(d.Profitpercent, 0) AS ProfitPercent,
                ISNULL(d.StockQty, 0) AS StockQty,
                ISNULL(d.Qty, 0) AS Qty,
                ISNULL(d.MRP, 0) AS MRP
            FROM GANESHSSRETAILTRAN.dbo.Trans_FestivalDiscount_Mas m
            INNER JOIN GANESHSSRETAILTRAN.dbo.Trans_FestivalDiscount_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
        """
        params = []
        if d.get("location_code"):
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])

        query += " ORDER BY m.EntryDate DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["Qty"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_qty": tot_qty}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        return YearStockReportViewSet().lookups(request)
