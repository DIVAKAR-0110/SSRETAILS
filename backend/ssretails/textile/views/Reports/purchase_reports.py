import csv
import datetime
import io
from decimal import Decimal
from django.db import connections
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.purchase_reports import (
    PurchaseFilterSerializer,
    PurchaseReturnFilterSerializer,
    PurchaseTaxwiseFilterSerializer,
    CreditDebitRateDiffFilterSerializer,
    CreditDebitRateDiffSummaryFilterSerializer,
    PurchaseSummaryFilterSerializer,
    PurchaseAnalysisFilterSerializer,
    PurchaseStatementFilterSerializer,
    BillPassFilterSerializer,
    PurchaseDueDateSummaryFilterSerializer,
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

def get_companies():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM CompanyMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return [{"id": 1, "name": "SRI GANESHAA SILKS"}]

def get_locations():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM LocationMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return [{"id": 1, "name": "KOLLEGAL"}]

def get_suppliers():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT TOP 250 Code, Name FROM SupplierMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []

def get_taxes():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM TaxTypeMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []

def get_agents():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM AgentMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []

def get_purchase_types():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM PurchaseTypeMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []

def get_cities():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM CityMas WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []

def get_item_categories():
    try:
        with connections['default'].cursor() as cur:
            cur.execute("SELECT Code, Name FROM ItemCategoryMas7 WHERE Active = 1 ORDER BY Name")
            return [{"id": r[0], "name": r[1]} for r in cur.fetchall()]
    except Exception:
        return []


# ==============================================================================
# 1. Purchase Report ViewSet (Image 1)
# ==============================================================================
class PurchaseReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies(),
            "locations": get_locations(),
            "suppliers": get_suppliers(),
            "taxes": get_taxes(),
            "purchase_types": get_purchase_types(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = PurchaseFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        f_date = parse_date_dmy(d.get('from_date'))
        t_date = parse_date_dmy(d.get('to_date'))
        location = d.get('location', '')
        supplier = d.get('supplier', '')
        company = d.get('company', '')
        type_opt = d.get('type', 'active')

        sql = """
            SELECT 
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS Company,
                ISNULL(SUP.Name, '') AS Supplier,
                ISNULL(CITY.Name, '') AS City,
                PM.Entryno AS PurchaseNo,
                PM.EntryDate AS PurchaseDate,
                ISNULL(PM.InvNo, '') AS InvNo,
                PM.InvDate,
                ISNULL(PM.InvoiceAmt, 0.00) AS InvAmt,
                0.00 AS TaxAmt,
                ISNULL(SUP.DUEDAYS, 0) AS DueDays,
                ISNULL(AG.Name, '') AS Agent,
                ISNULL(PM.AgentCommPer, 0.00) AS AgentComm,
                0.00 AS CashDisc,
                ISNULL(PM.DCno, '') AS DCNo,
                PM.DCDate,
                PM.UserID AS Userid,
                PM.PostedBy,
                ISNULL(SUP.BillDiscount, 0.00) AS BillDiscount
            FROM Trans_Purchase_Mas PM (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = PM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..SupplierMas SUP (NOLOCK) ON SUP.Code = PM.SupplierCode
            LEFT JOIN GANESHSSRETAIL..CityMas CITY (NOLOCK) ON CITY.Code = SUP.CityCode
            LEFT JOIN GANESHSSRETAIL..AgentMas AG (NOLOCK) ON AG.Code = PM.AgentCode
            WHERE CONVERT(date, PM.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if type_opt == 'active':
            sql += " AND PM.Cancel = 0"
        elif type_opt == 'canceled':
            sql += " AND PM.Cancel = 1"

        if location:
            sql += " AND PM.LocationCode = ?"
            params.append(location)
        if supplier:
            sql += " AND PM.SupplierCode = ?"
            params.append(supplier)
        if company:
            sql += " AND PM.CompanyCode = ?"
            params.append(company)

        sql += " ORDER BY PM.EntryDate DESC, PM.Entryno DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Company": sanitize_val(r[0]),
                        "Supplier": sanitize_val(r[1]),
                        "City": sanitize_val(r[2]),
                        "Purchase No": sanitize_val(r[3]),
                        "Purchase Date": sanitize_val(r[4]),
                        "Inv No": sanitize_val(r[5]),
                        "Inv Date": sanitize_val(r[6]),
                        "Inv Amt": float(r[7]),
                        "Tax Amt": float(r[8]),
                        "Due Days": int(r[9]),
                        "Agent": sanitize_val(r[10]),
                        "Agent Comm": float(r[11]),
                        "Cash Disc": float(r[12]),
                        "DC No": sanitize_val(r[13]),
                        "DC Date": sanitize_val(r[14]),
                        "Userid": sanitize_val(r[15]),
                        "PostedBy": sanitize_val(r[16]),
                        "BillDiscount": float(r[17]),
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
        headers = ["Company", "Supplier", "City", "Purchase No", "Purchase Date", "Inv No", "Inv Date", "Inv Amt", "Tax Amt", "Due Days", "Agent", "Agent Comm", "Cash Disc", "DC No", "DC Date", "Userid", "PostedBy", "BillDiscount"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Purchase_Report.csv'
        return resp


# ==============================================================================
# 2. Purchase Return Report ViewSet (Image 2)
# ==============================================================================
class PurchaseReturnReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies(),
            "locations": get_locations(),
            "suppliers": get_suppliers(),
            "agents": get_agents(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = PurchaseReturnFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        f_date = parse_date_dmy(d.get('from_date'))
        t_date = parse_date_dmy(d.get('to_date'))
        location = d.get('location', '')
        supplier = d.get('supplier', '')
        company = d.get('company', '')
        type_opt = d.get('type', 'active')

        sql = """
            SELECT 
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS Company,
                ISNULL(SUP.Name, '') AS Supplier,
                ISNULL(CITY.Name, '') AS City,
                PRM.Entryno AS ReturnNo,
                PRM.EntryDate AS ReturnDate,
                ISNULL(PRM.LRNo, '') AS LRNo,
                PRM.LRDate,
                ISNULL(PRM.InvoiceAmount, 0.00) AS InvAmt,
                ISNULL(PRM.TaxAmount, 0.00) AS TaxAmt,
                ISNULL(PRM.DeliveryNoteNo, '') AS DeliveryNoteNo,
                PRM.DeliveryNoteDate,
                PRM.UserID,
                ISNULL(PRM.RetBillValue, 0.00) AS BillValue
            FROM Trans_PurchaseReturn_Mas PRM (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = PRM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..SupplierMas SUP (NOLOCK) ON SUP.Code = PRM.SupplierCode
            LEFT JOIN GANESHSSRETAIL..CityMas CITY (NOLOCK) ON CITY.Code = SUP.CityCode
            WHERE CONVERT(date, PRM.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if type_opt == 'active':
            sql += " AND PRM.Cancel = 0"
        elif type_opt == 'canceled':
            sql += " AND PRM.Cancel = 1"

        if location:
            sql += " AND PRM.LocationCode = ?"
            params.append(location)
        if supplier:
            sql += " AND PRM.SupplierCode = ?"
            params.append(supplier)
        if company:
            sql += " AND PRM.CompanyCode = ?"
            params.append(company)

        sql += " ORDER BY PRM.EntryDate DESC, PRM.Entryno DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Company": sanitize_val(r[0]),
                        "Supplier": sanitize_val(r[1]),
                        "City": sanitize_val(r[2]),
                        "Return No": sanitize_val(r[3]),
                        "Return Date": sanitize_val(r[4]),
                        "LR No": sanitize_val(r[5]),
                        "LR Date": sanitize_val(r[6]),
                        "Inv Amt": float(r[7]),
                        "Tax Amt": float(r[8]),
                        "Delivery Note No": sanitize_val(r[9]),
                        "Delivery Note Date": sanitize_val(r[10]),
                        "UserID": sanitize_val(r[11]),
                        "Bill Value": float(r[12]),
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
        headers = ["Company", "Supplier", "City", "Return No", "Return Date", "LR No", "LR Date", "Inv Amt", "Tax Amt", "Delivery Note No", "Delivery Note Date", "UserID", "Bill Value"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Purchase_Return_Report.csv'
        return resp


# ==============================================================================
# 3. Purchase/Purchase Return Taxwise Report ViewSet (Image 3)
# ==============================================================================
class PurchaseTaxwiseReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies(),
            "locations": get_locations(),
            "suppliers": get_suppliers(),
            "taxes": get_taxes(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = PurchaseTaxwiseFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        f_date = parse_date_dmy(d.get('from_date'))
        t_date = parse_date_dmy(d.get('to_date'))
        location = d.get('location', '')
        company = d.get('company', '')
        supplier = d.get('supplier', '')

        sql = """
            SELECT 
                ISNULL(PM.InvNo, PM.Entryno) AS InvNo,
                PM.EntryDate AS InvDate,
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS Company,
                ISNULL(SUP.Name, '') AS Supplier,
                ISNULL(CITY.Name, '') AS City,
                ISNULL(PM.InvoiceAmt, 0.00) AS InvAmount,
                ISNULL(PT.Amount, 0.00) AS TaxAmount,
                0.00 AS RetAmount,
                0.00 AS RetTaxAmount
            FROM Trans_Purchase_Mas PM (NOLOCK)
            LEFT JOIN Trans_PurchaseTax_Det PT (NOLOCK) ON PT.EntryID = PM.EntryID
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = PM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..SupplierMas SUP (NOLOCK) ON SUP.Code = PM.SupplierCode
            LEFT JOIN GANESHSSRETAIL..CityMas CITY (NOLOCK) ON CITY.Code = SUP.CityCode
            WHERE PM.Cancel = 0
              AND CONVERT(date, PM.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND PM.LocationCode = ?"
            params.append(location)
        if company:
            sql += " AND PM.CompanyCode = ?"
            params.append(company)
        if supplier:
            sql += " AND PM.SupplierCode = ?"
            params.append(supplier)

        sql += " ORDER BY PM.EntryDate DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Inv No": sanitize_val(r[0]),
                        "Inv Date": sanitize_val(r[1]),
                        "Company": sanitize_val(r[2]),
                        "Supplier": sanitize_val(r[3]),
                        "City": sanitize_val(r[4]),
                        "Inv Amount": float(r[5]),
                        "Tax Amount": float(r[6]),
                        "Ret Amount": float(r[7]),
                        "Ret Tax Amount": float(r[8]),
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
        headers = ["Inv No", "Inv Date", "Company", "Supplier", "City", "Inv Amount", "Tax Amount", "Ret Amount", "Ret Tax Amount"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Purchase_Taxwise_Report.csv'
        return resp


# ==============================================================================
# 4. Credit/Debit/RateDiff Report ViewSet (Image 4)
# ==============================================================================
class CreditDebitRateDiffReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies(),
            "locations": get_locations(),
            "suppliers": get_suppliers(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = CreditDebitRateDiffFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        f_date = parse_date_dmy(d.get('from_date'))
        t_date = parse_date_dmy(d.get('to_date'))
        location = d.get('location', '')
        company = d.get('company', '')
        supplier = d.get('supplier', '')
        entry_no = d.get('entry_no', '')

        sql = """
            SELECT 
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS Company,
                ISNULL(SUP.Name, '') AS Supplier,
                CD.Entryno AS EntryNo,
                CD.EntryDate,
                ISNULL(CD.PurchaseID, '') AS PurchaseNo,
                ISNULL(CD.SupRefNo, '') AS InvoiceNo,
                CD.SupRefDate AS InvoiceDate,
                ISNULL(CD.InvoiceValue, 0.00) AS InvoiceAmount,
                ISNULL(CD.AddLessAmount, 0.00) AS TaxAmount,
                ISNULL(CD.Total, 0.00) AS TotalAmount
            FROM Trans_CreditDebitNote_Mas CD (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = CD.CompanyCode
            LEFT JOIN GANESHSSRETAIL..SupplierMas SUP (NOLOCK) ON SUP.Code = CD.SupplierCode
            WHERE CD.Cancel = 0
              AND CONVERT(date, CD.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND CD.LocationCode = ?"
            params.append(location)
        if company:
            sql += " AND CD.CompanyCode = ?"
            params.append(company)
        if supplier:
            sql += " AND CD.SupplierCode = ?"
            params.append(supplier)
        if entry_no:
            sql += " AND CD.Entryno LIKE ?"
            params.append(f"%{entry_no}%")

        sql += " ORDER BY CD.EntryDate DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Company": sanitize_val(r[0]),
                        "Supplier": sanitize_val(r[1]),
                        "EntryNo": sanitize_val(r[2]),
                        "EntryDate": sanitize_val(r[3]),
                        "PurchaseNo": sanitize_val(r[4]),
                        "InvoiceNo": sanitize_val(r[5]),
                        "InvoiceDate": sanitize_val(r[6]),
                        "InvoiceAmount": float(r[7]),
                        "TaxAmount": float(r[8]),
                        "TotalAmount": float(r[9]),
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
        headers = ["Company", "Supplier", "EntryNo", "EntryDate", "PurchaseNo", "InvoiceNo", "InvoiceDate", "InvoiceAmount", "TaxAmount", "TotalAmount"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Credit_Debit_RateDiff_Report.csv'
        return resp


# ==============================================================================
# 5. Credit/Debit/RateDiff Summary Report ViewSet (Image 5)
# ==============================================================================
class CreditDebitRateDiffSummaryReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies(),
            "locations": get_locations(),
            "suppliers": get_suppliers(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = CreditDebitRateDiffSummaryFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        f_date = parse_date_dmy(d.get('from_date'))
        t_date = parse_date_dmy(d.get('to_date'))
        location = d.get('location', '')
        company = d.get('company', '')
        supplier = d.get('supplier', '')

        sql = """
            SELECT 
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS Company,
                ISNULL(SUP.Name, '') AS Supplier,
                CD.Entryno AS EntryNo,
                CD.EntryDate,
                ISNULL(CD.PurchaseID, '') AS PurchaseNo,
                ISNULL(CD.SupRefNo, '') AS InvoiceNo,
                CD.SupRefDate AS InVoiceDate,
                ISNULL(CD.InvoiceValue, 0.00) AS InvoiceAmount,
                ISNULL(CD.AddLessAmount, 0.00) AS TaxAmount,
                ISNULL(CD.Total, 0.00) AS TotalAmount
            FROM Trans_CreditDebitNote_Mas CD (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = CD.CompanyCode
            LEFT JOIN GANESHSSRETAIL..SupplierMas SUP (NOLOCK) ON SUP.Code = CD.SupplierCode
            WHERE CD.Cancel = 0
              AND CONVERT(date, CD.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND CD.LocationCode = ?"
            params.append(location)
        if company:
            sql += " AND CD.CompanyCode = ?"
            params.append(company)
        if supplier:
            sql += " AND CD.SupplierCode = ?"
            params.append(supplier)

        sql += " ORDER BY CD.EntryDate DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Company": sanitize_val(r[0]),
                        "Supplier": sanitize_val(r[1]),
                        "Entry No": sanitize_val(r[2]),
                        "Entry Date": sanitize_val(r[3]),
                        "Purchase No": sanitize_val(r[4]),
                        "Invoice No": sanitize_val(r[5]),
                        "InVoice Date": sanitize_val(r[6]),
                        "Invoice Amount": float(r[7]),
                        "Tax Amount": float(r[8]),
                        "Total Amount": float(r[9]),
                        "Select": False,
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
        headers = ["Company", "Supplier", "Entry No", "Entry Date", "Purchase No", "Invoice No", "InVoice Date", "Invoice Amount", "Tax Amount", "Total Amount"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Credit_Debit_RateDiff_Summary_Report.csv'
        return resp


# ==============================================================================
# 6. Purchase Summary Report ViewSet (Image 6)
# ==============================================================================
class PurchaseSummaryReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies(),
            "locations": get_locations(),
            "suppliers": get_suppliers(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = PurchaseSummaryFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        f_date = parse_date_dmy(d.get('from_date'))
        t_date = parse_date_dmy(d.get('to_date'))
        location = d.get('location', '')
        company = d.get('company', '')
        supplier = d.get('supplier', '')
        cancel = d.get('cancel', False)

        sql = """
            SELECT 
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS Company,
                ISNULL(SUP.Name, '') AS Supplier,
                ISNULL(CITY.Name, '') AS City,
                PM.Entryno AS PurchaseNo,
                PM.EntryDate AS PurchaseDate,
                ISNULL(PM.InvNo, '') AS InvNo,
                PM.InvDate,
                ISNULL(PM.InvoiceAmt, 0.00) AS InvAmt,
                ISNULL(PM.BillValue, 0.00) AS BillValue,
                ISNULL(PM.AllowPartial, 0) AS AllowPartial
            FROM Trans_Purchase_Mas PM (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = PM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..SupplierMas SUP (NOLOCK) ON SUP.Code = PM.SupplierCode
            LEFT JOIN GANESHSSRETAIL..CityMas CITY (NOLOCK) ON CITY.Code = SUP.CityCode
            WHERE CONVERT(date, PM.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if not cancel:
            sql += " AND PM.Cancel = 0"
        if location:
            sql += " AND PM.LocationCode = ?"
            params.append(location)
        if company:
            sql += " AND PM.CompanyCode = ?"
            params.append(company)
        if supplier:
            sql += " AND PM.SupplierCode = ?"
            params.append(supplier)

        sql += " ORDER BY PM.EntryDate DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Company": sanitize_val(r[0]),
                        "Supplier": sanitize_val(r[1]),
                        "City": sanitize_val(r[2]),
                        "Purchase No": sanitize_val(r[3]),
                        "Purchase Date": sanitize_val(r[4]),
                        "Inv No": sanitize_val(r[5]),
                        "Inv Date": sanitize_val(r[6]),
                        "Inv Amt": float(r[7]),
                        "Bill Value": float(r[8]),
                        "AllowPartial": bool(r[9]),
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
        headers = ["Company", "Supplier", "City", "Purchase No", "Purchase Date", "Inv No", "Inv Date", "Inv Amt", "Bill Value", "AllowPartial"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Purchase_Summary.csv'
        return resp


# ==============================================================================
# 7. Purchase Analysis Report ViewSet (Image 7)
# ==============================================================================
class PurchaseAnalysisReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        templates = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute("SELECT DISTINCT Name FROM Trans_PurchaseAnalysis_Mas (NOLOCK) WHERE Name IS NOT NULL")
                templates = [{"name": r[0]} for r in cur.fetchall()]
        except Exception:
            pass
        return Response({
            "templates": templates
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = PurchaseAnalysisFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        tpl = d.get('template_name', '')

        sql = """
            SELECT 
                ISNULL(PAM.Name, '') AS TemplateName,
                ISNULL(CM.Name, '') AS Company,
                ISNULL(SUP.Name, '') AS Supplier,
                ISNULL(PAM.BaseStock, 0.0) AS BaseStock,
                ISNULL(PAM.PeriodSalesQty, 0.0) AS PeriodSalesQty,
                ISNULL(PAM.RequiredQty, 0.0) AS RequiredQty,
                ISNULL(PAM.CurrentStock, 0.0) AS CurrentStock,
                ISNULL(PAM.Suggessted, 0.0) AS Suggested
            FROM Trans_PurchaseAnalysis_Mas PAM (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = PAM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..SupplierMas SUP (NOLOCK) ON SUP.Code = PAM.SupplierCode
            WHERE PAM.Cancel = 0
        """
        params = []
        if tpl:
            sql += " AND PAM.Name = ?"
            params.append(tpl)

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Template Name": sanitize_val(r[0]),
                        "Company": sanitize_val(r[1]),
                        "Supplier": sanitize_val(r[2]),
                        "BaseStock": float(r[3]),
                        "PeriodSalesQty": float(r[4]),
                        "RequiredQty": float(r[5]),
                        "CurrentStock": float(r[6]),
                        "Suggested": float(r[7]),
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
        headers = ["Template Name", "Company", "Supplier", "BaseStock", "PeriodSalesQty", "RequiredQty", "CurrentStock", "Suggested"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Purchase_Analysis.csv'
        return resp


# ==============================================================================
# 8. Purchase Statement Report ViewSet (Image 8)
# ==============================================================================
class PurchaseStatementReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies(),
            "locations": get_locations(),
            "suppliers": get_suppliers(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = PurchaseStatementFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        f_date = parse_date_dmy(d.get('from_date'))
        t_date = parse_date_dmy(d.get('to_date'))
        location = d.get('location', '')

        sql = """
            SELECT 
                ISNULL(PD.FixedCode, '') AS Barcode,
                ISNULL(PM.PrintName, '') AS Product,
                ISNULL(BM.Name, '') AS Brand,
                ISNULL(SEC.Name, '') AS Section,
                SUM(ISNULL(PD.Qty, 0)) AS PurQty,
                SUM(ISNULL(PD.Amount, 0)) AS PurAmount,
                0.00 AS RetQty,
                0.00 AS RetAmount,
                SUM(ISNULL(PD.Qty, 0)) AS NetQty,
                SUM(ISNULL(PD.Amount, 0)) AS NetAmount
            FROM Trans_Purchase_Det PD (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..ProductMas PM (NOLOCK) ON PM.Code = PD.ProductCode
            LEFT JOIN GANESHSSRETAIL..BrandMas BM (NOLOCK) ON BM.Code = PM.BrandCode
            LEFT JOIN GANESHSSRETAIL..SectionMas SEC (NOLOCK) ON SEC.Code = PM.SectionCode
            WHERE PD.Cancel = 0
              AND CONVERT(date, PD.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND PD.LocationCode = ?"
            params.append(location)

        sql += " GROUP BY PD.FixedCode, PM.PrintName, BM.Name, SEC.Name ORDER BY PM.PrintName"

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
                        "PurQty": float(r[4]),
                        "PurAmount": float(r[5]),
                        "RetQty": float(r[6]),
                        "RetAmount": float(r[7]),
                        "NetQty": float(r[8]),
                        "NetAmount": float(r[9]),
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
        headers = ["Barcode", "Product", "Brand", "Section", "PurQty", "PurAmount", "RetQty", "RetAmount", "NetQty", "NetAmount"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Purchase_Statement.csv'
        return resp


# ==============================================================================
# 9. Bill Pass Report ViewSet (Image 9)
# ==============================================================================
class BillPassReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies(),
            "locations": get_locations(),
            "suppliers": get_suppliers(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = BillPassFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        f_date = parse_date_dmy(d.get('from_date'))
        t_date = parse_date_dmy(d.get('to_date'))
        location = d.get('location', '')
        company = d.get('company', '')
        supplier = d.get('supplier', '')

        sql = """
            SELECT 
                PM.Entryno AS PurchaseNo,
                ISNULL(SUP.Name, '') AS Supplier,
                ISNULL(CITY.Name, '') AS City,
                ISNULL(PM.InvNo, '') AS InvNo,
                PM.InvDate,
                PM.EntryDate AS PurchaseDate,
                0 AS PurchaseQty,
                0 AS StockQty,
                DATEDIFF(day, PM.EntryDate, GETDATE()) AS Days,
                0.00 AS LiqidatnPer,
                0.00 AS AccumPer
            FROM Trans_Purchase_Mas PM (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = PM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..SupplierMas SUP (NOLOCK) ON SUP.Code = PM.SupplierCode
            LEFT JOIN GANESHSSRETAIL..CityMas CITY (NOLOCK) ON CITY.Code = SUP.CityCode
            WHERE PM.Cancel = 0
              AND CONVERT(date, PM.EntryDate) BETWEEN ? AND ?
        """
        params = [f_date, t_date]
        if location:
            sql += " AND PM.LocationCode = ?"
            params.append(location)
        if company:
            sql += " AND PM.CompanyCode = ?"
            params.append(company)
        if supplier:
            sql += " AND PM.SupplierCode = ?"
            params.append(supplier)

        sql += " ORDER BY PM.EntryDate DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Purchase No": sanitize_val(r[0]),
                        "Supplier": sanitize_val(r[1]),
                        "City": sanitize_val(r[2]),
                        "Inv No": sanitize_val(r[3]),
                        "Inv Date": sanitize_val(r[4]),
                        "Purchase Date": sanitize_val(r[5]),
                        "PurchaseQty": int(r[6]),
                        "StockQty": int(r[7]),
                        "Days": int(r[8]),
                        "Liqidatn%": float(r[9]),
                        "Accum%": float(r[10]),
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
        headers = ["Purchase No", "Supplier", "City", "Inv No", "Inv Date", "Purchase Date", "PurchaseQty", "StockQty", "Days", "Liqidatn%", "Accum%"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Bill_Pass_Report.csv'
        return resp


# ==============================================================================
# 10. Purchase Due Date Summary Report ViewSet (Image 10)
# ==============================================================================
class PurchaseDueDateSummaryReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def lookups(self, request):
        return Response({
            "companies": get_companies(),
            "locations": get_locations(),
            "suppliers": get_suppliers(),
            "cities": get_cities(),
            "categories": get_item_categories(),
        })

    @action(detail=False, methods=['post'])
    def filter(self, request):
        serializer = PurchaseDueDateSummaryFilterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        location = d.get('location', '')
        company = d.get('company', '')
        supplier = d.get('supplier', '')
        sup_city = d.get('sup_city', '')
        days_from = d.get('due_days_from', 0)
        days_to = d.get('due_days_to', 0)

        sql = """
            SELECT 
                ISNULL(CM.Name, 'SRI GANESHAA SILKS') AS Company,
                ISNULL(SUP.Name, '') AS Supplier,
                ISNULL(CITY.Name, '') AS SupCity,
                PM.Entryno AS PurchaseNo,
                PM.EntryDate AS PurchaseDate,
                PM.DueDate,
                ISNULL(PM.InvoiceAmt, 0.00) AS InvoiceAmount,
                DATEDIFF(day, GETDATE(), ISNULL(PM.DueDate, PM.EntryDate)) AS DueDays
            FROM Trans_Purchase_Mas PM (NOLOCK)
            LEFT JOIN GANESHSSRETAIL..CompanyMas CM (NOLOCK) ON CM.Code = PM.CompanyCode
            LEFT JOIN GANESHSSRETAIL..SupplierMas SUP (NOLOCK) ON SUP.Code = PM.SupplierCode
            LEFT JOIN GANESHSSRETAIL..CityMas CITY (NOLOCK) ON CITY.Code = SUP.CityCode
            WHERE PM.Cancel = 0
        """
        params = []
        if location:
            sql += " AND PM.LocationCode = ?"
            params.append(location)
        if company:
            sql += " AND PM.CompanyCode = ?"
            params.append(company)
        if supplier:
            sql += " AND PM.SupplierCode = ?"
            params.append(supplier)
        if sup_city:
            sql += " AND SUP.CityCode = ?"
            params.append(sup_city)
        if days_to > 0:
            sql += " AND DATEDIFF(day, GETDATE(), ISNULL(PM.DueDate, PM.EntryDate)) BETWEEN ? AND ?"
            params.extend([days_from, days_to])

        sql += " ORDER BY PM.EntryDate DESC"

        rows = []
        try:
            with connections['transaction'].cursor() as cur:
                cur.execute(sql, params)
                for r in cur.fetchall():
                    rows.append({
                        "Company": sanitize_val(r[0]),
                        "Supplier": sanitize_val(r[1]),
                        "Sup City": sanitize_val(r[2]),
                        "Purchase No": sanitize_val(r[3]),
                        "Purchase Date": sanitize_val(r[4]),
                        "DueDate": sanitize_val(r[5]),
                        "InvoiceAmount": float(r[6]),
                        "DueDays": int(r[7]),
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
        headers = ["Company", "Supplier", "Sup City", "Purchase No", "Purchase Date", "DueDate", "InvoiceAmount", "DueDays"]
        writer.writerow(headers)
        for r in data:
            writer.writerow([r.get(h, "") for h in headers])
        resp = HttpResponse(out.getvalue(), content_type='text/csv')
        resp['Content-Disposition'] = 'attachment; filename=Purchase_Due_Date_Summary.csv'
        return resp
