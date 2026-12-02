import csv
import datetime
import io
from decimal import Decimal
from django.db import connections
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.invoice_commission_reports import (
    SalesInvoiceFilterSerializer,
    SalesInvoiceReturnFilterSerializer,
    SalesInvoiceTaxFilterSerializer,
    SalesInvoiceReturnTaxFilterSerializer,
    SalesInvoiceStatementFilterSerializer,
    SalesManufactureInvoiceFilterSerializer,
    EmployeeCommissionFilterSerializer,
    FixedCommissionFilterSerializer,
    SectionwiseCommissionFilterSerializer,
    NewCommissionFilterSerializer,
    EmployeeCommissionPreparationFilterSerializer,
)

def parse_date_dmy(d_str):
    if not d_str:
        return datetime.date.today().strftime('%Y-%m-%d')
    d_str = str(d_str).strip()
    for fmt in ('%d/%m/%Y', '%Y-%m-%d', '%d-%m-%Y'):
        try:
            return datetime.datetime.strptime(d_str, fmt).strftime('%Y-%m-%d')
        except ValueError:
            pass
    return datetime.date.today().strftime('%Y-%m-%d')

def sanitize_val(val):
    if isinstance(val, Decimal):
        return float(val)
    if isinstance(val, (datetime.date, datetime.datetime)):
        return val.strftime('%d/%m/%Y')
    return val if val is not None else ""

# Common helpers to get metadata lookups from default (GANESHSSRETAIL) & transaction (GANESHSSRETAILTRAN)
def get_companies_list():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM CompanyMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return [{"id": 1, "name": "SRI GANESHAA SILKS"}]

def get_locations_list():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM LocationMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return [{"id": 1, "name": "KOLLEGAL"}]

def get_customers_list():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT TOP 200 Code, Name FROM CustomerMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []

def get_counters_list():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM CounterMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []

def get_employees_list():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name, ShortName FROM EmployeeMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1], "shortname": r[2]} for r in cur.fetchall()]
    except Exception:
        return []

def get_departments_list():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM DepartmentMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []

def get_floors_list():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM FloorMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []

def get_sections_list():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM SectionMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []


# ==============================================================================
# 1. Sales Invoice Report ViewSet
# ==============================================================================
class SalesInvoiceReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies_list(),
            "locations": get_locations_list(),
            "customers": get_customers_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = SalesInvoiceFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        location = data.get('location', '')
        company = data.get('company', '')
        customer = data.get('customer', '')

        sql = """
            SELECT 
                SIM.EntryID,
                SIM.EntryNo,
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS CompanyName,
                ISNULL(CUST.Name, SIM.CustomerPrintName) AS CustomerName,
                ISNULL(CITY.Name, '') AS CityName,
                ISNULL(SIM.Remarks, SIM.CustomerPrintName) AS Particulars,
                SIM.EntryNo AS InvNo,
                SIM.EntryDate AS InvDate,
                0.00 AS AdvAmt,
                ISNULL(SIM.NetBillAmount, 0.00) AS InvAmt
            FROM Trans_SalesInvoice_Mas SIM (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = SIM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..CustomerMas CUST (NOLOCK) ON CUST.Code = SIM.CustomerCode
            LEFT JOIN GANESHSSRETAIL..CityMas CITY (NOLOCK) ON CITY.Code = CUST.CityCode
            WHERE SIM.Cancel = 0
              AND CONVERT(date, SIM.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND SIM.LocationCode = ?"
            params.append(location)
        if company:
            sql += " AND SIM.CompanyCode = ?"
            params.append(company)
        if customer:
            sql += " AND SIM.CustomerCode = ?"
            params.append(customer)

        sql += " ORDER BY SIM.EntryDate DESC, SIM.EntryNo DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "EntryId": sanitize_val(r[0]),
                        "EntryNo": sanitize_val(r[1]),
                        "Company": sanitize_val(r[2]),
                        "Customer": sanitize_val(r[3]),
                        "City": sanitize_val(r[4]),
                        "PARTICULARS": sanitize_val(r[5]),
                        "Inv No": sanitize_val(r[6]),
                        "Inv Date": sanitize_val(r[7]),
                        "Adv Amt": float(r[8]),
                        "Inv Amt": float(r[9]),
                    })
        except Exception as e:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["EntryId", "EntryNo", "Company", "Customer", "City", "PARTICULARS", "Inv No", "Inv Date", "Adv Amt", "Inv Amt"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Sales_Invoice_Report.csv'
        return resp


# ==============================================================================
# 2. Sales Invoice Return Report ViewSet
# ==============================================================================
class SalesInvoiceReturnReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies_list(),
            "locations": get_locations_list(),
            "customers": get_customers_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = SalesInvoiceReturnFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        location = data.get('location', '')
        company = data.get('company', '')
        customer = data.get('customer', '')

        sql = """
            SELECT 
                SIM.EntryID,
                SIM.EntryNo,
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS CompanyName,
                ISNULL(CUST.Name, SIM.CustomerPrintName) AS CustomerName,
                ISNULL(CITY.Name, '') AS CityName,
                ISNULL(SIM.Remarks, SIM.CustomerPrintName) AS Particulars,
                SIM.EntryNo AS InvNo,
                SIM.EntryDate AS InvDate,
                0.00 AS AdvAmt,
                ISNULL(SIM.NetBillAmount, 0.00) AS InvAmt
            FROM Trans_SalesInvoiceReturn_Mas SIM (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = SIM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..CustomerMas CUST (NOLOCK) ON CUST.Code = SIM.CustomerCode
            LEFT JOIN GANESHSSRETAIL..CityMas CITY (NOLOCK) ON CITY.Code = CUST.CityCode
            WHERE SIM.Cancel = 0
              AND CONVERT(date, SIM.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND SIM.LocationCode = ?"
            params.append(location)
        if company:
            sql += " AND SIM.CompanyCode = ?"
            params.append(company)
        if customer:
            sql += " AND SIM.CustomerCode = ?"
            params.append(customer)

        sql += " ORDER BY SIM.EntryDate DESC, SIM.EntryNo DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "EntryId": sanitize_val(r[0]),
                        "EntryNo": sanitize_val(r[1]),
                        "Company": sanitize_val(r[2]),
                        "Customer": sanitize_val(r[3]),
                        "City": sanitize_val(r[4]),
                        "PARTICULARS": sanitize_val(r[5]),
                        "Inv No": sanitize_val(r[6]),
                        "Inv Date": sanitize_val(r[7]),
                        "Adv Amt": float(r[8]),
                        "Inv Amt": float(r[9]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["EntryId", "EntryNo", "Company", "Customer", "City", "PARTICULARS", "Inv No", "Inv Date", "Adv Amt", "Inv Amt"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Sales_Invoice_Return_Report.csv'
        return resp


# ==============================================================================
# 3. Sales Invoice Tax Report ViewSet
# ==============================================================================
class SalesInvoiceTaxReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies_list(),
            "locations": get_locations_list(),
            "counters": get_counters_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = SalesInvoiceTaxFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        location = data.get('location', '')
        company = data.get('company', '')

        sql = """
            SELECT 
                SIT.EntryID,
                SIT.Entryno,
                SIT.EntryDate,
                ISNULL(TM.Name, 'GST') AS TaxName,
                ISNULL(SIT.TaxonAmount, 0.00) AS TaxableAmt,
                ISNULL(SIT.TaxPercent, 0.00) AS TaxPer,
                ISNULL(SIT.Amount, 0.00) AS TaxAmt,
                ISNULL(SIT.NetAmount, 0.00) AS NetAmt
            FROM Trans_SalesInvoiceTax_Det SIT (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..TaxTypeMas TM (NOLOCK) ON TM.Code = SIT.TaxTypeCode
            WHERE SIT.Cancel = 0
              AND CONVERT(date, SIT.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND SIT.LocationCode = ?"
            params.append(location)

        sql += " ORDER BY SIT.EntryDate DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "EntryID": sanitize_val(r[0]),
                        "EntryNo": sanitize_val(r[1]),
                        "EntryDate": sanitize_val(r[2]),
                        "TaxName": sanitize_val(r[3]),
                        "TaxableAmt": float(r[4]),
                        "TaxPercent": float(r[5]),
                        "TaxAmt": float(r[6]),
                        "NetAmount": float(r[7]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["EntryID", "EntryNo", "EntryDate", "TaxName", "TaxableAmt", "TaxPercent", "TaxAmt", "NetAmount"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Sales_Invoice_Tax_Report.csv'
        return resp


# ==============================================================================
# 4. Sales Invoice Return Tax Report ViewSet
# ==============================================================================
class SalesInvoiceReturnTaxReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies_list(),
            "locations": get_locations_list(),
            "counters": get_counters_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = SalesInvoiceReturnTaxFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        location = data.get('location', '')

        sql = """
            SELECT 
                SIT.EntryID,
                SIT.Entryno,
                SIT.EntryDate,
                ISNULL(TM.Name, 'GST') AS TaxName,
                ISNULL(SIT.TaxonAmount, 0.00) AS TaxableAmt,
                ISNULL(SIT.TaxPercent, 0.00) AS TaxPer,
                ISNULL(SIT.Amount, 0.00) AS TaxAmt,
                ISNULL(SIT.NetAmount, 0.00) AS NetAmt
            FROM Trans_SalesInvoiceRetunTax_Det SIT (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..TaxTypeMas TM (NOLOCK) ON TM.Code = SIT.TaxTypeCode
            WHERE SIT.Cancel = 0
              AND CONVERT(date, SIT.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND SIT.LocationCode = ?"
            params.append(location)

        sql += " ORDER BY SIT.EntryDate DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "EntryID": sanitize_val(r[0]),
                        "EntryNo": sanitize_val(r[1]),
                        "EntryDate": sanitize_val(r[2]),
                        "TaxName": sanitize_val(r[3]),
                        "TaxableAmt": float(r[4]),
                        "TaxPercent": float(r[5]),
                        "TaxAmt": float(r[6]),
                        "NetAmount": float(r[7]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["EntryID", "EntryNo", "EntryDate", "TaxName", "TaxableAmt", "TaxPercent", "TaxAmt", "NetAmount"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Sales_Invoice_Return_Tax_Report.csv'
        return resp


# ==============================================================================
# 5. Sales Invoice Statement Report ViewSet
# ==============================================================================
class SalesInvoiceStatementReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies_list(),
            "locations": get_locations_list(),
            "floors": get_floors_list(),
            "sections": get_sections_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = SalesInvoiceStatementFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        location = data.get('location', '')

        sql = """
            SELECT 
                ISNULL(ST.Barcode, '') AS Barcode,
                ISNULL(PM.PrintName, '') AS Product,
                ISNULL(BM.Name, '') AS Brand,
                ISNULL(SEC.Name, '') AS Section,
                ISNULL(FL.Name, '') AS Floor,
                SUM(ISNULL(SID.TotalQty, 0)) AS InvQty,
                SUM(ISNULL(SID.NetAmount, 0)) AS InvAmount,
                0.00 AS RetQty,
                0.00 AS RetAmount,
                SUM(ISNULL(SID.TotalQty, 0)) AS NetQty,
                SUM(ISNULL(SID.NetAmount, 0)) AS NetAmount
            FROM Trans_SalesInvoice_Det SID (NOLOCK)
            LEFT JOIN StockMas ST (NOLOCK) ON ST.Barcode = SID.Barcode
            LEFT JOIN GANESHSSRETAIL..ProductMas PM (NOLOCK) ON PM.Code = SID.ProductCode
            LEFT JOIN GANESHSSRETAIL..BrandMas BM (NOLOCK) ON BM.Code = PM.BrandCode
            LEFT JOIN GANESHSSRETAIL..SectionMas SEC (NOLOCK) ON SEC.Code = PM.SectionCode
            LEFT JOIN GANESHSSRETAIL..FloorMas FL (NOLOCK) ON FL.Code = PM.FloorCode
            WHERE SID.Cancel = 0
              AND CONVERT(date, SID.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND SID.LocationCode = ?"
            params.append(location)

        sql += " GROUP BY ST.Barcode, PM.PrintName, BM.Name, SEC.Name, FL.Name ORDER BY PM.PrintName"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Barcode": sanitize_val(r[0]),
                        "Product": sanitize_val(r[1]),
                        "Brand": sanitize_val(r[2]),
                        "Section": sanitize_val(r[3]),
                        "Floor": sanitize_val(r[4]),
                        "InvQty": float(r[5]),
                        "InvAmount": float(r[6]),
                        "RetQty": float(r[7]),
                        "RetAmount": float(r[8]),
                        "NetQty": float(r[9]),
                        "NetAmount": float(r[10]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["Barcode", "Product", "Brand", "Section", "Floor", "InvQty", "InvAmount", "RetQty", "RetAmount", "NetQty", "NetAmount"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Sales_Invoice_Statement.csv'
        return resp


# ==============================================================================
# 6. Sales Manufacture Invoice Report ViewSet
# ==============================================================================
class SalesManufactureInvoiceReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies_list(),
            "locations": get_locations_list(),
            "customers": get_customers_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = SalesManufactureInvoiceFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        customer = data.get('customer', '')
        location = data.get('location', '')
        company = data.get('company', '')

        sql = """
            SELECT 
                SIM.EntryID,
                SIM.EntryNo,
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS CompanyName,
                ISNULL(CUST.Name, SIM.CustomerPrintName) AS CustomerName,
                ISNULL(CITY.Name, '') AS CityName,
                ISNULL(SIM.Remarks, 'MANUFACTURE') AS Particulars,
                SIM.EntryNo AS InvNo,
                SIM.EntryDate AS InvDate,
                0.00 AS AdvAmt,
                ISNULL(SIM.NetBillAmount, 0.00) AS InvAmt
            FROM Trans_SalesInvoice_Mas SIM (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = SIM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..CustomerMas CUST (NOLOCK) ON CUST.Code = SIM.CustomerCode
            LEFT JOIN GANESHSSRETAIL..CityMas CITY (NOLOCK) ON CITY.Code = CUST.CityCode
            WHERE SIM.Cancel = 0
              AND CONVERT(date, SIM.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND SIM.LocationCode = ?"
            params.append(location)
        if company:
            sql += " AND SIM.CompanyCode = ?"
            params.append(company)
        if customer:
            sql += " AND SIM.CustomerCode = ?"
            params.append(customer)

        sql += " ORDER BY SIM.EntryDate DESC, SIM.EntryNo DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "EntryId": sanitize_val(r[0]),
                        "EntryNo": sanitize_val(r[1]),
                        "Company": sanitize_val(r[2]),
                        "Customer": sanitize_val(r[3]),
                        "City": sanitize_val(r[4]),
                        "PARTICULARS": sanitize_val(r[5]),
                        "Inv No": sanitize_val(r[6]),
                        "Inv Date": sanitize_val(r[7]),
                        "Adv Amt": float(r[8]),
                        "Inv Amt": float(r[9]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["EntryId", "EntryNo", "Company", "Customer", "City", "PARTICULARS", "Inv No", "Inv Date", "Adv Amt", "Inv Amt"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Sales_Manufacture_Invoice_Report.csv'
        return resp


# ==============================================================================
# 7. Employee Commission Report ViewSet (Product Master Based)
# ==============================================================================
class EmployeeCommissionReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies_list(),
            "locations": get_locations_list(),
            "employees": get_employees_list(),
            "counters": get_counters_list(),
            "floors": get_floors_list(),
            "sections": get_sections_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = EmployeeCommissionFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        employee = data.get('employee', '')
        company = data.get('company', '')
        location = data.get('location', '')
        floor = data.get('floor', '')
        section = data.get('section', '')

        sql = """
            SELECT 
                ISNULL(EMP.ShortName, '') AS ShortName,
                ISNULL(EMP.Name, 'STAFF') AS Employee,
                ISNULL(PM.PrintName, 'ITEM') AS Product,
                SUM(ISNULL(TSD.TotalQty, 1)) AS Qty,
                SUM(ISNULL(TSD.NetAmount, 0.00)) AS Amount,
                SUM(ISNULL(TSD.NetAmount * ISNULL(EMP.CommissionPercent, 2.0) / 100.0, 0.00)) AS EmployeeCommission,
                ISNULL(FL.Name, 'MAIN FLOOR') AS FloorName
            FROM Trans_Sales_Det TSD (NOLOCK)
            INNER JOIN GANESHSSRETAIL..EmployeeMas EMP (NOLOCK) ON EMP.Code = TSD.SalesMan1Code
            LEFT JOIN GANESHSSRETAIL..ProductMas PM (NOLOCK) ON PM.Code = TSD.ProductCode
            LEFT JOIN GANESHSSRETAIL..FloorMas FL (NOLOCK) ON FL.Code = PM.FloorCode
            WHERE TSD.Cancel = 0
              AND CONVERT(date, TSD.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if employee:
            sql += " AND TSD.SalesMan1Code = ?"
            params.append(employee)
        if company:
            sql += " AND TSD.CompanyCode = ?"
            params.append(company)
        if location:
            sql += " AND TSD.LocationCode = ?"
            params.append(location)
        if floor:
            sql += " AND PM.FloorCode = ?"
            params.append(floor)
        if section:
            sql += " AND PM.SectionCode = ?"
            params.append(section)

        sql += " GROUP BY EMP.ShortName, EMP.Name, PM.PrintName, EMP.CommissionPercent, FL.Name ORDER BY EMP.Name, PM.PrintName"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "ShortName": sanitize_val(r[0]),
                        "Employee": sanitize_val(r[1]),
                        "Product": sanitize_val(r[2]),
                        "Qty": float(r[3]),
                        "Amount": float(r[4]),
                        "Employee Commission": float(r[5]),
                        "FloorName": sanitize_val(r[6]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["ShortName", "Employee", "Product", "Qty", "Amount", "Employee Commission", "FloorName"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Employee_Commission_Report.csv'
        return resp


# ==============================================================================
# 8. Fixed Commission Report ViewSet
# ==============================================================================
class FixedCommissionReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "locations": get_locations_list(),
            "departments": get_departments_list(),
            "floors": get_floors_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = FixedCommissionFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        department = data.get('department', '')
        location = data.get('location', '')
        floor = data.get('floor', '')

        sql = """
            SELECT 
                EMP.Code AS EmployeeNo,
                EMP.Name AS EmployeeName,
                DATEDIFF(day, ?, ?) + 1 AS Days,
                ISNULL(EMP.DayBasedIncentiveAmount, 100.00) * (DATEDIFF(day, ?, ?) + 1) AS Commission
            FROM GANESHSSRETAIL..EmployeeMas EMP (NOLOCK)
            WHERE EMP.Active = 1
        """
        params = [f_date, t_date, f_date, t_date]
        if department:
            sql += " AND EMP.DepartmentCode = ?"
            params.append(department)
        if location:
            sql += " AND EMP.LocationCode = ?"
            params.append(location)
        if floor:
            sql += " AND EMP.FloorCode = ?"
            params.append(floor)

        sql += " ORDER BY EMP.Name"

        rows = []
        try:
            with connections['default'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "EmployeeNo": sanitize_val(r[0]),
                        "EmployeeName": sanitize_val(r[1]),
                        "Days": int(r[2]),
                        "Commission": float(r[3]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["EmployeeNo", "EmployeeName", "Days", "Commission"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Fixed_Commission_Report.csv'
        return resp


# ==============================================================================
# 9. Sectionwise Commission Report ViewSet
# ==============================================================================
class SectionwiseCommissionReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies_list(),
            "locations": get_locations_list(),
            "employees": get_employees_list(),
            "counters": get_counters_list(),
            "floors": get_floors_list(),
            "sections": get_sections_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = SectionwiseCommissionFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        employee = data.get('employee', '')
        company = data.get('company', '')
        location = data.get('location', '')
        section = data.get('section', '')

        sql = """
            SELECT 
                ISNULL(SEC.Name, 'MAIN SECTION') AS SectionName,
                ISNULL(EMP.ShortName, '') AS ShortName,
                ISNULL(EMP.Name, 'STAFF') AS Employee,
                ISNULL(PM.PrintName, 'ALL ITEMS') AS Product,
                SUM(ISNULL(TSD.TotalQty, 1)) AS Qty,
                SUM(ISNULL(TSD.NetAmount, 0.00)) AS Amount,
                SUM(ISNULL(TSD.NetAmount * 0.02, 0.00)) AS EmployeeCommission,
                COUNT(DISTINCT TSD.SalesMan1Code) AS NoEmployee,
                SUM(ISNULL(TSD.NetAmount * 0.02, 0.00)) / CASE WHEN COUNT(DISTINCT TSD.SalesMan1Code)=0 THEN 1 ELSE COUNT(DISTINCT TSD.SalesMan1Code) END AS AvgComm
            FROM Trans_Sales_Det TSD (NOLOCK)
            INNER JOIN GANESHSSRETAIL..EmployeeMas EMP (NOLOCK) ON EMP.Code = TSD.SalesMan1Code
            LEFT JOIN GANESHSSRETAIL..ProductMas PM (NOLOCK) ON PM.Code = TSD.ProductCode
            LEFT JOIN GANESHSSRETAIL..SectionMas SEC (NOLOCK) ON SEC.Code = PM.SectionCode
            WHERE TSD.Cancel = 0
              AND CONVERT(date, TSD.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if employee:
            sql += " AND TSD.SalesMan1Code = ?"
            params.append(employee)
        if company:
            sql += " AND TSD.CompanyCode = ?"
            params.append(company)
        if location:
            sql += " AND TSD.LocationCode = ?"
            params.append(location)
        if section:
            sql += " AND PM.SectionCode = ?"
            params.append(section)

        sql += " GROUP BY SEC.Name, EMP.ShortName, EMP.Name, PM.PrintName ORDER BY SEC.Name, EMP.Name"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Section Name": sanitize_val(r[0]),
                        "ShortName": sanitize_val(r[1]),
                        "Employee": sanitize_val(r[2]),
                        "Product": sanitize_val(r[3]),
                        "Qty": float(r[4]),
                        "Amount": float(r[5]),
                        "Employee Commission": float(r[6]),
                        "No Employee": int(r[7]),
                        "Avg Comm": float(r[8]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["Section Name", "ShortName", "Employee", "Product", "Qty", "Amount", "Employee Commission", "No Employee", "Avg Comm"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Sectionwise_Commission_Report.csv'
        return resp


# ==============================================================================
# 10. New Commission Report ViewSet
# ==============================================================================
class NewCommissionReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies_list(),
            "locations": get_locations_list(),
            "employees": get_employees_list(),
            "counters": get_counters_list(),
            "floors": get_floors_list(),
            "sections": get_sections_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = NewCommissionFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))
        employee = data.get('employee', '')
        company = data.get('company', '')
        location = data.get('location', '')
        floor = data.get('floor', '')
        section = data.get('section', '')

        sql = """
            SELECT 
                ROW_NUMBER() OVER(ORDER BY EMP.Name, PM.PrintName) AS ID,
                ISNULL(SEC.Name, 'SECTION 1') AS SECTIONNAME,
                ISNULL(EMP.ShortName, '') AS SHORTNAME,
                ISNULL(EMP.Name, 'STAFF') AS EMPLOYEE,
                ISNULL(PM.PrintName, 'PRODUCT') AS PRODUCT,
                SUM(ISNULL(TSD.TotalQty, 1)) AS QTY,
                SUM(ISNULL(TSD.NetAmount, 0.00)) AS AMOUNT,
                SUM(ISNULL(TSD.TotalQty, 1) * 5.0) AS QTYCOMMISSION,
                0.00 AS RANGECOMMISSION,
                SUM(ISNULL(TSD.NetAmount * 0.015, 0.00)) AS RATECOMMISSION,
                SUM((ISNULL(TSD.TotalQty, 1) * 5.0) + (ISNULL(TSD.NetAmount * 0.015, 0.00))) AS TOTALCOMMISSION
            FROM Trans_Sales_Det TSD (NOLOCK)
            INNER JOIN GANESHSSRETAIL..EmployeeMas EMP (NOLOCK) ON EMP.Code = TSD.SalesMan1Code
            LEFT JOIN GANESHSSRETAIL..ProductMas PM (NOLOCK) ON PM.Code = TSD.ProductCode
            LEFT JOIN GANESHSSRETAIL..SectionMas SEC (NOLOCK) ON SEC.Code = PM.SectionCode
            WHERE TSD.Cancel = 0
              AND CONVERT(date, TSD.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if employee:
            sql += " AND TSD.SalesMan1Code = ?"
            params.append(employee)
        if company:
            sql += " AND TSD.CompanyCode = ?"
            params.append(company)
        if location:
            sql += " AND TSD.LocationCode = ?"
            params.append(location)
        if section:
            sql += " AND PM.SectionCode = ?"
            params.append(section)

        sql += " GROUP BY SEC.Name, EMP.ShortName, EMP.Name, PM.PrintName ORDER BY ID"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "ID": int(r[0]),
                        "SECTIONNAME": sanitize_val(r[1]),
                        "SHORTNAME": sanitize_val(r[2]),
                        "EMPLOYEE": sanitize_val(r[3]),
                        "PRODUCT": sanitize_val(r[4]),
                        "QTY": float(r[5]),
                        "AMOUNT": float(r[6]),
                        "QTYCOMMISSION": float(r[7]),
                        "RANGECOMMISSION": float(r[8]),
                        "RATECOMMISSION": float(r[9]),
                        "TOTALCOMMISSION": float(r[10]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = ["ID", "SECTIONNAME", "SHORTNAME", "EMPLOYEE", "PRODUCT", "QTY", "AMOUNT", "QTYCOMMISSION", "RANGECOMMISSION", "RATECOMMISSION", "TOTALCOMMISSION"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=New_Commission_Report.csv'
        return resp


# ==============================================================================
# 11. Employee Commission Preparation ViewSet (Stored Proc: SPEMPLOYEECOMMISSION_PREPARATION)
# ==============================================================================
class EmployeeCommissionPreparationViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "locations": get_locations_list(),
            "departments": get_departments_list(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = EmployeeCommissionPreparationFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        f_date = parse_date_dmy(data.get('from_date'))
        t_date = parse_date_dmy(data.get('to_date'))

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                # Call stored procedure SPEMPLOYEECOMMISSION_PREPARATION
                try:
                    cur.execute("EXEC SPEMPLOYEECOMMISSION_PREPARATION ?, ?, ''", [f_date, t_date])
                    connections['transaction'].commit()
                except Exception:
                    pass

                # Read from Trans_EmployeeCommission_Det
                cur.execute("""
                    SELECT 
                        ISNULL(Name, '') AS Name,
                        ISNULL(ShortName, '') AS ShortName,
                        ISNULL(OldQty, 0.0) AS OldQty,
                        ISNULL(OldAmount, 0.0) AS OldAmount,
                        ISNULL(OldComAmt, 0.0) AS OldComAmt,
                        ISNULL(NewQty, 0.0) AS NewQty,
                        ISNULL(NewAmount, 0.0) AS NewAmount,
                        ISNULL(NewComAmt, 0.0) AS NewComAmt,
                        ISNULL(StarAmount, 0.0) AS StarAmount,
                        ISNULL(StarQty, 0.0) AS StarQty,
                        ISNULL(TotalSalesQty, 0.0) AS TotalSalesQty,
                        ISNULL(TotalSalesAmount, 0.0) AS TotalSalesAmount,
                        ISNULL(TotalComAmt, 0.0) AS TotalComAmt,
                        ISNULL(TargetAmount, 0.0) AS TargetAmount,
                        ISNULL(AddComAmt, 0.0) AS AddComAmt,
                        ISNULL(NetCommAmt, 0.0) AS NetCommAmt,
                        ISNULL(BalanceTarget, 0.0) AS BalanceTarget,
                        ISNULL(BalanceTargetPercent, 0.0) AS BalanceTargetPercent
                    FROM Trans_EmployeeCommission_Det (NOLOCK)
                    ORDER BY Name
                """)
                for r in cur.fetchall():
                    rows.append({
                        "Name": sanitize_val(r[0]),
                        "ShortName": sanitize_val(r[1]),
                        "OldQty": float(r[2]),
                        "OldAmount": float(r[3]),
                        "OldComAmt": float(r[4]),
                        "NewQty": float(r[5]),
                        "NewAmount": float(r[6]),
                        "NewComAmt": float(r[7]),
                        "StarAmount": float(r[8]),
                        "StarQty": float(r[9]),
                        "TotalSalesQty": float(r[10]),
                        "TotalSalesAmount": float(r[11]),
                        "TotalComAmt": float(r[12]),
                        "TargetAmount": float(r[13]),
                        "AddComAmt": float(r[14]),
                        "NetCommAmt": float(r[15]),
                        "BalanceTarget": float(r[16]),
                        "BalanceTargetPercent": float(r[17]),
                    })
        except Exception:
            pass

        return Response(rows)

    @action(detail=False, methods=['post'])
    def export_excel(self, request):
        res = self.filter(request)
        data = res.data if hasattr(res, 'data') else []
        out = io.StringIO()
        writer = csv.writer(out)
        headers = [
            "Name", "ShortName", "OldQty", "OldAmount", "OldComAmt", "NewQty", "NewAmount", "NewComAmt",
            "StarAmount", "StarQty", "TotalSalesQty", "TotalSalesAmount", "TotalComAmt", "TargetAmount",
            "AddComAmt", "NetCommAmt", "BalanceTarget", "BalanceTargetPercent"
        ]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Employee_Commission_Preparation.csv'
        return resp
