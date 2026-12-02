# backend/ssretails/textile/views/Reports/sales_statements.py
"""
Views Layer: Reports — Sales Statements Suite (8 Components)
Direct database integration with GANESHSSRETAILTRAN and GANESHSSRETAIL.
Includes raw SPMULTIVIEW stored procedure execution and statement aggregations.
"""
from decimal import Decimal
from django.db import connections
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.sales_statements import (
    MultiViewFilterSerializer,
    ConsolidateCounterBillFilterSerializer,
    ConsolidateSystemBillFilterSerializer,
    SalesMultiColumnFilterSerializer,
    TotalSalesFilterSerializer,
    DateWiseSalesRegisterFilterSerializer,
    SectionWiseSalesFilterSerializer,
    DailySalesFilterSerializer,
    CounterSectionSalesFilterSerializer,
    DaywiseProfitFilterSerializer,
    FloorWiseSalesFilterSerializer,
    CombinedSummaryFilterSerializer,
    StatusReportFilterSerializer,
    EmployeeTargetFilterSerializer,
    ProfitLossFilterSerializer,
    MonthwiseSalesFilterSerializer,
    BillWiseReferenceFilterSerializer,
)


class MultiViewReportViewSet(viewsets.ViewSet):
    """
    Executes SPMULTIVIEW:
    @MODE TINYINT, @FROMDATE DATETIME, @TODATE DATETIME, @COMPANYCODE INT, @LOCATIONCODE INT
    Returns: ENTRYDATE, COUNTER, TOTAL_SALES, CANCEL_AMT, FINAL_DISCAMT, CARD_AMT, EXPENSES, NETAMT
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = MultiViewFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        company_code = d['company_code']
        location_code = d['location_code']
        mode = d.get('mode', 0)

        rows = []
        tot_sales = 0.0
        tot_cancel = 0.0
        tot_disc = 0.0
        tot_card = 0.0
        tot_expenses = 0.0
        tot_net = 0.0

        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute("""
                    EXEC dbo.SPMULTIVIEW
                        @MODE = ?,
                        @FROMDATE = ?,
                        @TODATE = ?,
                        @COMPANYCODE = ?,
                        @LOCATIONCODE = ?
                """, [mode, from_date, to_date, company_code, location_code])

                for r in cursor.fetchall():
                    edate = r[0].strftime('%d/%m/%Y') if hasattr(r[0], 'strftime') else str(r[0])
                    counter = str(r[1]).strip()
                    ts = float(r[2] or 0)
                    ca = float(r[3] or 0)
                    fd = float(r[4] or 0)
                    card = float(r[5] or 0)
                    exp = float(r[6] or 0)
                    net = float(r[7] or 0)

                    tot_sales += ts
                    tot_cancel += ca
                    tot_disc += fd
                    tot_card += card
                    tot_expenses += exp
                    tot_net += net

                    rows.append({
                        'entry_date': edate,
                        'counter': counter,
                        'total_sales': ts,
                        'cancel_amt': ca,
                        'final_disc_amt': fd,
                        'card_amt': card,
                        'expenses': exp,
                        'net_amount': net,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {
                'total_records': len(rows),
                'total_sales': tot_sales,
                'cancel_amt': tot_cancel,
                'final_disc_amt': tot_disc,
                'card_amt': tot_card,
                'expenses': tot_expenses,
                'net_amount': tot_net,
            }
        })


class ConsolidateCounterBillReportViewSet(viewsets.ViewSet):
    """
    Consolidate Counter Bill Report:
    Columns: Entry Date, Counter, Company, EntryNo(Min), EntryNo(Max), Amount.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = ConsolidateCounterBillFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                CONVERT(VARCHAR(10), TSM.EntryDate, 120) AS EntryDate,
                ISNULL(CNT.Name, 'COUNTER') AS Counter,
                ISNULL(COMP.CompanyName, '') AS Company,
                MIN(TSM.EntryNo) AS MinEntryNo,
                MAX(TSM.EntryNo) AS MaxEntryNo,
                CAST(SUM(ISNULL(TSM.NetBillAmount, 0)) AS NUMERIC(18,2)) AS Amount
            FROM Trans_Sales_Mas TSM
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas CNT ON TSM.CounterCode = CNT.Code
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas COMP ON TSM.CompanyCode = COMP.CompanyCode
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))
        if d.get('counter_code') and int(d['counter_code']) > 0:
            query += " AND TSM.CounterCode = ?"
            params.append(int(d['counter_code']))

        query += """
            GROUP BY CONVERT(VARCHAR(10), TSM.EntryDate, 120), CNT.Name, COMP.CompanyName
            ORDER BY EntryDate, Counter
        """

        rows = []
        tot_amt = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    amt = float(r[5] or 0)
                    tot_amt += amt
                    rows.append({
                        'entry_date': str(r[0]).strip(),
                        'counter': str(r[1]).strip(),
                        'company': str(r[2]).strip(),
                        'entry_no_min': str(r[3]).strip(),
                        'entry_no_max': str(r[4]).strip(),
                        'amount': amt,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows), 'total_amount': tot_amt}
        })


class ConsolidateSystemBillReportViewSet(viewsets.ViewSet):
    """
    Consolidate System Bill Report:
    Supports: System Wise, Counter Wise, User Wise groupings.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = ConsolidateSystemBillFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']
        group_by = d['group_by']
        cancel = 1 if d['cancel'] else 0

        group_col = "TSM.SystemName"
        group_label = "SystemName"
        if group_by == 'Counter Wise':
            group_col = "ISNULL(CNT.Name, 'COUNTER')"
            group_label = "Counter"
        elif group_by == 'User Wise':
            group_col = "ISNULL(USR.UserName, 'USER')"
            group_label = "UserName"

        query = f"""
            SELECT 
                CONVERT(VARCHAR(10), TSM.EntryDate, 120) AS EntryDate,
                {group_col} AS GroupHeader,
                MIN(TSM.EntryNo) AS MinEntryNo,
                MAX(TSM.EntryNo) AS MaxEntryNo,
                COUNT(TSM.EntryID) AS BillsCount,
                CAST(SUM(ISNULL(TSM.NetBillAmount, 0)) AS NUMERIC(18,2)) AS Amount
            FROM Trans_Sales_Mas TSM
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas CNT ON TSM.CounterCode = CNT.Code
            LEFT JOIN GANESHSSRETAIL.dbo.UserMaster USR ON TSM.UserID = USR.UserID
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = ?
        """
        params = [from_date, to_date, location_code, cancel]

        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))
        if d.get('system_name'):
            query += " AND TSM.SystemName = ?"
            params.append(str(d['system_name']).strip())

        query += f"""
            GROUP BY CONVERT(VARCHAR(10), TSM.EntryDate, 120), {group_col}
            ORDER BY EntryDate, GroupHeader
        """

        rows = []
        tot_amt = 0.0
        tot_bills = 0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    bc = int(r[4])
                    amt = float(r[5] or 0)
                    tot_bills += bc
                    tot_amt += amt
                    rows.append({
                        'entry_date': str(r[0]).strip(),
                        'group_header': str(r[1]).strip() or 'N/A',
                        'entry_no_min': str(r[2]).strip(),
                        'entry_no_max': str(r[3]).strip(),
                        'bills_count': bc,
                        'amount': amt,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'group_label': group_label,
            'summary': {'total_records': len(rows), 'total_bills': tot_bills, 'total_amount': tot_amt}
        })


class SalesMultiColumnReportViewSet(viewsets.ViewSet):
    """
    Sales Multi-Column Report:
    Columns: Company, Counter, Bill No, GroupBillNo, Amount, Bill Date, System Name, Sales Man, DiscAmt, SALESRETURNNO, ASALDISAMT.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = SalesMultiColumnFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                ISNULL(COMP.CompanyName, '') AS Company,
                ISNULL(CNT.Name, '') AS Counter,
                ISNULL(TSM.EntryNo, '') AS BillNo,
                ISNULL(TSM.GroupBillNo, '') AS GroupBillNo,
                CAST(ISNULL(TSM.NetBillAmount, 0) AS NUMERIC(18,2)) AS Amount,
                CONVERT(VARCHAR(10), TSM.EntryDate, 120) AS BillDate,
                ISNULL(TSM.SystemName, '') AS SystemName,
                ISNULL(TSM.FirstItemDescription, 'SALESMAN') AS SalesMan,
                CAST(ISNULL(TSM.FinalDiscAmt, 0) AS NUMERIC(18,2)) AS DiscAmt,
                ISNULL(TSM.SalesReturnNo, '') AS SalesReturnNo,
                CAST(ISNULL(TSM.RowDiscTotal, 0) AS NUMERIC(18,2)) AS AsalDisAmt
            FROM Trans_Sales_Mas TSM
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas COMP ON TSM.CompanyCode = COMP.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas CNT ON TSM.CounterCode = CNT.Code
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))
        if d.get('counter_code') and int(d['counter_code']) > 0:
            query += " AND TSM.CounterCode = ?"
            params.append(int(d['counter_code']))
        if d.get('system_name'):
            query += " AND TSM.SystemName = ?"
            params.append(str(d['system_name']).strip())

        query += " ORDER BY TSM.EntryDate, TSM.EntryNo"

        rows = []
        tot_amt = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    amt = float(r[4] or 0)
                    tot_amt += amt
                    rows.append({
                        'company': str(r[0]).strip(),
                        'counter': str(r[1]).strip(),
                        'bill_no': str(r[2]).strip(),
                        'group_bill_no': str(r[3]).strip(),
                        'amount': amt,
                        'bill_date': str(r[5]).strip(),
                        'system_name': str(r[6]).strip(),
                        'salesman': str(r[7]).strip(),
                        'disc_amt': float(r[8] or 0),
                        'sales_return_no': str(r[9]).strip(),
                        'asal_dis_amt': float(r[10] or 0),
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows), 'total_amount': tot_amt}
        })


class TotalSalesReportViewSet(viewsets.ViewSet):
    """
    Total Sales Report:
    Dual summary:
    Box 1: TOTAL SALES (Sales vs Cancelled) -> Net Total
    Box 2: UNSETTLED (Bills count and Amount)
    """

    @action(detail=False, methods=['post'], url_path='summary')
    def summary(self, request):
        serializer = TotalSalesFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        record_date = d['record_date']
        location_code = d['location_code']

        # 1. Total Sales & Cancelled
        sales_bills = 0
        sales_amt = 0.0
        cancel_bills = 0
        cancel_amt = 0.0
        unsettled_bills = 0
        unsettled_amt = 0.0

        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute("""
                    SELECT 
                        ISNULL(Cancel, 0) AS IsCancel,
                        COUNT(EntryID) AS NoOfBills,
                        CAST(ISNULL(SUM(NetBillAmount), 0) AS NUMERIC(18,2)) AS BillAmount
                    FROM Trans_Sales_Mas
                    WHERE CONVERT(VARCHAR(10), EntryDate, 120) = CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                      AND LocationCode = ?
                    GROUP BY Cancel
                """, [record_date, location_code])

                for r in cursor.fetchall():
                    if r[0] == 0:
                        sales_bills = int(r[1])
                        sales_amt = float(r[2] or 0)
                    else:
                        cancel_bills = int(r[1])
                        cancel_amt = float(r[2] or 0)

                # 2. Unsettled Bills
                cursor.execute("""
                    SELECT 
                        COUNT(EntryID) AS NoOfBills,
                        CAST(ISNULL(SUM(NetBillAmount), 0) AS NUMERIC(18,2)) AS BillAmount
                    FROM Trans_Sales_Mas
                    WHERE CONVERT(VARCHAR(10), EntryDate, 120) = CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                      AND LocationCode = ?
                      AND ISNULL(Cancel, 0) = 0
                      AND (SettlementID IS NULL OR SettlementID = '')
                """, [record_date, location_code])

                urow = cursor.fetchone()
                if urow:
                    unsettled_bills = int(urow[0] or 0)
                    unsettled_amt = float(urow[1] or 0)

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        net_bills = sales_bills - cancel_bills
        net_amt = sales_amt - cancel_amt

        return Response({
            'total_sales': [
                {'sno': 1, 'type': 'SALES', 'no_of_bills': sales_bills, 'bill_amount': sales_amt},
                {'sno': 2, 'type': 'CANCELLED', 'no_of_bills': cancel_bills, 'bill_amount': cancel_amt},
            ],
            'net_total': {'no_of_bills': net_bills, 'bill_amount': net_amt},
            'unsettled': [
                {'sno': 1, 'no_of_bills': unsettled_bills, 'bill_amount': unsettled_amt}
            ],
            'unsettled_total': {'no_of_bills': unsettled_bills, 'bill_amount': unsettled_amt}
        })


class DateWiseSalesRegisterViewSet(viewsets.ViewSet):
    """
    DateWise Sales Register Report.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = DateWiseSalesRegisterFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                CONVERT(VARCHAR(10), TSM.EntryDate, 120) AS EntryDate,
                ISNULL(TSM.EntryNo, '') AS BillNo,
                ISNULL(CNT.Name, '') AS Counter,
                ISNULL(COMP.CompanyName, '') AS Company,
                ISNULL(CUST.CustomerName, 'WALK-IN') AS Customer,
                CAST(ISNULL(TSM.TotalAmount, 0) AS NUMERIC(18,2)) AS TotalAmount,
                CAST(ISNULL(TSM.FinalDiscAmt, 0) AS NUMERIC(18,2)) AS DiscAmt,
                CAST(ISNULL(TSM.NetBillAmount, 0) AS NUMERIC(18,2)) AS NetAmount
            FROM Trans_Sales_Mas TSM
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas CNT ON TSM.CounterCode = CNT.Code
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas COMP ON TSM.CompanyCode = COMP.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.CustomerMas CUST ON TSM.CustomerCode = CUST.CustomerCode
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
            ORDER BY TSM.EntryDate, TSM.EntryNo
        """
        rows = []
        tot_net = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, [from_date, to_date, location_code])
                for r in cursor.fetchall():
                    net = float(r[7] or 0)
                    tot_net += net
                    rows.append({
                        'entry_date': str(r[0]).strip(),
                        'bill_no': str(r[1]).strip(),
                        'counter': str(r[2]).strip(),
                        'company': str(r[3]).strip(),
                        'customer': str(r[4]).strip(),
                        'total_amount': float(r[5] or 0),
                        'disc_amt': float(r[6] or 0),
                        'net_amount': net,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows), 'total_net_amount': tot_net}
        })


class SectionWiseSalesReportViewSet(viewsets.ViewSet):
    """
    Section-Wise Sales Report:
    Groups item sales by ItemCategoryMas8 (Section).
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = SectionWiseSalesFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                ISNULL(SEC.Name, 'GENERAL SECTION') AS SectionName,
                SUM(ISNULL(TSD.Qty, 0)) AS TotalQty,
                CAST(SUM(ISNULL(TSD.Amount, 0)) AS NUMERIC(18,2)) AS TotalAmount,
                CAST(SUM(ISNULL(TSD.NetAmount, 0)) AS NUMERIC(18,2)) AS NetAmount
            FROM Trans_Sales_Det TSD
            INNER JOIN Trans_Sales_Mas TSM ON TSD.EntryID = TSM.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas8 SEC ON 1=1 AND SEC.Code = 1
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
            GROUP BY SEC.Name
            ORDER BY SectionName
        """
        rows = []
        tot_qty = 0
        tot_net = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, [from_date, to_date, location_code])
                for r in cursor.fetchall():
                    q = int(r[1])
                    net = float(r[3] or 0)
                    tot_qty += q
                    tot_net += net
                    rows.append({
                        'section_name': str(r[0]).strip(),
                        'total_qty': q,
                        'total_amount': float(r[2] or 0),
                        'net_amount': net,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows), 'total_qty': tot_qty, 'total_net_amount': tot_net}
        })


class DailySalesReportViewSet(viewsets.ViewSet):
    """
    Daily Sales Report.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = DailySalesFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        sales_date = d['sales_date']
        location_code = d['location_code']

        query = """
            SELECT 
                ISNULL(CNT.Name, 'COUNTER') AS Counter,
                COUNT(TSM.EntryID) AS BillsCount,
                CAST(SUM(ISNULL(TSM.TotalAmount, 0)) AS NUMERIC(18,2)) AS TotalAmount,
                CAST(SUM(ISNULL(TSM.FinalDiscAmt, 0)) AS NUMERIC(18,2)) AS DiscAmt,
                CAST(SUM(ISNULL(TSM.NetBillAmount, 0)) AS NUMERIC(18,2)) AS NetAmount
            FROM Trans_Sales_Mas TSM
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas CNT ON TSM.CounterCode = CNT.Code
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) = CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
            GROUP BY CNT.Name
            ORDER BY Counter
        """
        rows = []
        tot_bills = 0
        tot_net = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, [sales_date, location_code])
                for r in cursor.fetchall():
                    bc = int(r[1])
                    net = float(r[4] or 0)
                    tot_bills += bc
                    tot_net += net
                    rows.append({
                        'counter': str(r[0]).strip(),
                        'bills_count': bc,
                        'total_amount': float(r[2] or 0),
                        'disc_amt': float(r[3] or 0),
                        'net_amount': net,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows), 'total_bills': tot_bills, 'total_net_amount': tot_net}
        })



class CounterSectionSalesReportViewSet(viewsets.ViewSet):
    """
    Counter-Section Sales 1 Report.
    Aggregates sales by Counter and Section.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = CounterSectionSalesFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                ISNULL(CNT.Name, 'COUNTER') AS Counter,
                ISNULL(BCM.ItemCategory8, 'GENERAL') AS Section,
                SUM(ISNULL(TSD.Qty, 0)) AS TotalQty,
                CAST(SUM(ISNULL(TSD.Amount, 0)) AS NUMERIC(18,2)) AS TotalAmount,
                CAST(SUM(ISNULL(TSD.NetAmount, 0)) AS NUMERIC(18,2)) AS NetAmount
            FROM Trans_Sales_Det TSD
            INNER JOIN Trans_Sales_Mas TSM ON TSD.EntryID = TSM.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas CNT ON TSM.CounterCode = CNT.Code
            LEFT JOIN GANESHSSRETAIL.dbo.BarCodeMas BCM ON TSD.Barcode = BCM.Barcode
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))
        if d.get('counter_code') and int(d['counter_code']) > 0:
            query += " AND TSM.CounterCode = ?"
            params.append(int(d['counter_code']))

        query += """
            GROUP BY CNT.Name, BCM.ItemCategory8
            ORDER BY Counter, Section
        """

        rows = []
        tot_qty = 0
        tot_amt = 0.0
        tot_net = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    q = int(r[2] or 0)
                    amt = float(r[3] or 0)
                    net = float(r[4] or 0)
                    tot_qty += q
                    tot_amt += amt
                    tot_net += net
                    rows.append({
                        'counter': str(r[0]).strip(),
                        'section': str(r[1]).strip(),
                        'total_qty': q,
                        'total_amount': amt,
                        'net_amount': net,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows), 'total_qty': tot_qty, 'total_amount': tot_amt, 'total_net_amount': tot_net}
        })


class DaywiseProfitReportViewSet(viewsets.ViewSet):
    """
    Daywise Profit Report:
    Compares Sales vs Cost and Expenses to compute Gross and Net Profit.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = DaywiseProfitFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                CONVERT(VARCHAR(10), TSM.EntryDate, 120) AS EntryDate,
                CAST(SUM(ISNULL(TSD.NetAmount, 0)) AS NUMERIC(18,2)) AS SalesAmount,
                CAST(SUM(ISNULL(BCM.LandedCost, 0) * ISNULL(TSD.Qty, 0)) AS NUMERIC(18,2)) AS CostAmount,
                CAST(SUM(ISNULL(TSD.NetAmount, 0) - (ISNULL(BCM.LandedCost, 0) * ISNULL(TSD.Qty, 0))) AS NUMERIC(18,2)) AS GrossProfit
            FROM Trans_Sales_Det TSD
            INNER JOIN Trans_Sales_Mas TSM ON TSD.EntryID = TSM.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.BarCodeMas BCM ON TSD.Barcode = BCM.Barcode
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))

        query += """
            GROUP BY CONVERT(VARCHAR(10), TSM.EntryDate, 120)
            ORDER BY EntryDate
        """

        rows = []
        tot_sales = 0.0
        tot_cost = 0.0
        tot_gross = 0.0
        tot_exp = 0.0
        tot_net = 0.0

        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                sales_by_date = {}
                for r in cursor.fetchall():
                    dt = str(r[0]).strip()
                    s_amt = float(r[1] or 0)
                    c_amt = float(r[2] or 0)
                    gp = float(r[3] or 0)
                    sales_by_date[dt] = {'sales': s_amt, 'cost': c_amt, 'gross_profit': gp}

                # Query expenses for those dates
                exp_query = """
                    SELECT 
                        CONVERT(VARCHAR(10), EntryDate, 120) AS ExpDate,
                        CAST(SUM(ISNULL(Debit, 0)) AS NUMERIC(18,2)) AS Expenses
                    FROM DailyExpenses
                    WHERE CONVERT(VARCHAR(10), EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                                   AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                      AND LocationCode = ?
                    GROUP BY CONVERT(VARCHAR(10), EntryDate, 120)
                """
                cursor.execute(exp_query, [from_date, to_date, location_code])
                exp_by_date = {str(r[0]).strip(): float(r[1] or 0) for r in cursor.fetchall()}

                for dt, s_info in sales_by_date.items():
                    exp = exp_by_date.get(dt, 0.0)
                    net_p = s_info['gross_profit'] - exp
                    tot_sales += s_info['sales']
                    tot_cost += s_info['cost']
                    tot_gross += s_info['gross_profit']
                    tot_exp += exp
                    tot_net += net_p
                    rows.append({
                        'entry_date': dt,
                        'total_sales': s_info['sales'],
                        'cost_amount': s_info['cost'],
                        'gross_profit': s_info['gross_profit'],
                        'expenses': exp,
                        'net_profit': net_p,
                    })

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {
                'total_records': len(rows),
                'total_sales': tot_sales,
                'total_cost': tot_cost,
                'total_gross_profit': tot_gross,
                'total_expenses': tot_exp,
                'total_net_profit': tot_net,
            }
        })


class FloorWiseSalesSummaryReportViewSet(viewsets.ViewSet):
    """
    Floor Wise Sales Summary Report:
    Filters sales by selected Floors (e.g. FIRST, GROUND, SECOND, THIRD).
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = FloorWiseSalesFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']
        selected_floors = d.get('selected_floors', [])

        query = """
            SELECT 
                ISNULL(BCM.ItemCategory9, 'GROUND') AS FloorName,
                ISNULL(CNT.Name, 'COUNTER') AS CounterName,
                SUM(ISNULL(TSD.Qty, 0)) AS TotalQty,
                CAST(SUM(ISNULL(TSD.Amount, 0)) AS NUMERIC(18,2)) AS GrossAmount,
                CAST(SUM(ISNULL(TSD.NetAmount, 0)) AS NUMERIC(18,2)) AS NetAmount
            FROM Trans_Sales_Det TSD
            INNER JOIN Trans_Sales_Mas TSM ON TSD.EntryID = TSM.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.BarCodeMas BCM ON TSD.Barcode = BCM.Barcode
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas CNT ON TSM.CounterCode = CNT.Code
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if selected_floors:
            placeholders = ",".join(["?" for _ in selected_floors])
            query += f" AND (BCM.ItemCategory9 IN ({placeholders}) OR BCM.ItemCategory9 LIKE ?)"
            params.extend(selected_floors)
            params.append(f"%{selected_floors[0]}%")

        query += """
            GROUP BY BCM.ItemCategory9, CNT.Name
            ORDER BY FloorName, CounterName
        """

        rows = []
        tot_qty = 0
        tot_net = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    q = int(r[2] or 0)
                    net = float(r[4] or 0)
                    tot_qty += q
                    tot_net += net
                    rows.append({
                        'floor': str(r[0]).strip(),
                        'counter': str(r[1]).strip(),
                        'total_qty': q,
                        'gross_amount': float(r[3] or 0),
                        'net_amount': net,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows), 'total_qty': tot_qty, 'total_net_amount': tot_net}
        })


class CombinedSummaryReportViewSet(viewsets.ViewSet):
    """
    Combined Summary Report:
    Summarizes Counter, System, and Settlement sales reconciliations.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = CombinedSummaryFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                ISNULL(CNT.Name, 'COUNTER') AS Counter,
                ISNULL(TSM.SystemName, 'SYSTEM') AS SystemName,
                CASE WHEN ISNULL(TSM.SettlementID, '') = '' THEN 'PENDING' ELSE 'SETTLED' END AS SettlementStatus,
                COUNT(TSM.EntryID) AS BillsCount,
                CAST(SUM(ISNULL(TSM.NetBillAmount, 0)) AS NUMERIC(18,2)) AS NetAmount
            FROM Trans_Sales_Mas TSM
            LEFT JOIN GANESHSSRETAIL.dbo.CounterMas CNT ON TSM.CounterCode = CNT.Code
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
            GROUP BY CNT.Name, TSM.SystemName, CASE WHEN ISNULL(TSM.SettlementID, '') = '' THEN 'PENDING' ELSE 'SETTLED' END
            ORDER BY Counter, SystemName
        """

        rows = []
        tot_bills = 0
        tot_net = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, [from_date, to_date, location_code])
                for r in cursor.fetchall():
                    bc = int(r[3] or 0)
                    net = float(r[4] or 0)
                    tot_bills += bc
                    tot_net += net
                    rows.append({
                        'counter': str(r[0]).strip(),
                        'system': str(r[1]).strip(),
                        'settlement_status': str(r[2]).strip(),
                        'bills_count': bc,
                        'net_amount': net,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows), 'total_bills': tot_bills, 'total_net_amount': tot_net}
        })


class StatusReportViewSet(viewsets.ViewSet):
    """
    Status Report:
    Tracks sales audit log, employees, systems, user timestamps, and copy numbers.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = StatusReportFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                ISNULL(TSM.EntryNo, '') AS EntryNo,
                CONVERT(VARCHAR(10), TSM.EntryDate, 120) AS EntryDate,
                'SALES' AS EntryType,
                ISNULL(USR.UserName, 'SUPERUSER') AS Employee,
                ISNULL(TSM.SystemName, '') AS System,
                CONVERT(VARCHAR(19), ISNULL(TSM.UserEntryDateTime, TSM.EntryDate), 120) AS UserEntryDate,
                1 AS NoOfCopy
            FROM Trans_Sales_Mas TSM
            LEFT JOIN GANESHSSRETAIL.dbo.UserMaster USR ON TSM.UserID = USR.UserID
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
            ORDER BY TSM.EntryDate DESC, TSM.EntryNo DESC
        """

        rows = []
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, [from_date, to_date, location_code])
                for r in cursor.fetchall():
                    rows.append({
                        'entry_no': str(r[0]).strip(),
                        'entry_date': str(r[1]).strip(),
                        'entry_type': str(r[2]).strip(),
                        'employee': str(r[3]).strip(),
                        'system': str(r[4]).strip(),
                        'user_entry_date': str(r[5]).strip(),
                        'no_of_copy': int(r[6] or 1),
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows)}
        })


class EmployeeTargetReportViewSet(viewsets.ViewSet):
    """
    Employee Target Report:
    Compares Old Sales, Expected Sales (Old * Ratio), and Current Sales.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = EmployeeTargetFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        old_from = d['old_from_date']
        old_to = d['old_to_date']
        cur_from = d['current_from_date']
        cur_to = d['current_to_date']
        ratio = float(d.get('ratio', 1.0) or 1.0)

        # 1. Fetch Salesmen
        emp_query = "SELECT Code, Name FROM GANESHSSRETAIL.dbo.EmployeeMas WHERE Active=1 ORDER BY Name"
        rows = []
        try:
            with connections['default'].cursor() as def_cursor:
                def_cursor.execute(emp_query)
                employees = def_cursor.fetchall()

            with connections['transaction'].cursor() as tran_cursor:
                # Old sales by salesman
                tran_cursor.execute("""
                    SELECT 
                        TSD.SalesMan1Code,
                        SUM(ISNULL(TSD.Qty, 0)) AS Qty,
                        CAST(SUM(ISNULL(TSD.NetAmount, 0)) AS NUMERIC(18,2)) AS Val
                    FROM Trans_Sales_Det TSD
                    INNER JOIN Trans_Sales_Mas TSM ON TSD.EntryID = TSM.EntryID
                    WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                                       AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                      AND ISNULL(TSM.Cancel, 0) = 0
                    GROUP BY TSD.SalesMan1Code
                """, [old_from, old_to])
                old_sales = {r[0]: {'qty': int(r[1] or 0), 'val': float(r[2] or 0)} for r in tran_cursor.fetchall()}

                # Current sales by salesman
                tran_cursor.execute("""
                    SELECT 
                        TSD.SalesMan1Code,
                        SUM(ISNULL(TSD.Qty, 0)) AS Qty,
                        CAST(SUM(ISNULL(TSD.NetAmount, 0)) AS NUMERIC(18,2)) AS Val
                    FROM Trans_Sales_Det TSD
                    INNER JOIN Trans_Sales_Mas TSM ON TSD.EntryID = TSM.EntryID
                    WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                                       AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                      AND ISNULL(TSM.Cancel, 0) = 0
                    GROUP BY TSD.SalesMan1Code
                """, [cur_from, cur_to])
                cur_sales = {r[0]: {'qty': int(r[1] or 0), 'val': float(r[2] or 0)} for r in tran_cursor.fetchall()}

            for emp in employees:
                code = emp[0]
                name = str(emp[1]).strip()
                o_data = old_sales.get(code, {'qty': 0, 'val': 0.0})
                c_data = cur_sales.get(code, {'qty': 0, 'val': 0.0})
                exp_qty = round(o_data['qty'] * ratio)
                exp_val = round(o_data['val'] * ratio, 2)
                rows.append({
                    'employee_no': code,
                    'employee_name': name,
                    'old_qty': o_data['qty'],
                    'old_value': o_data['val'],
                    'expected_qty': exp_qty,
                    'expected_value': exp_val,
                    'current_qty': c_data['qty'],
                    'current_value': c_data['val'],
                })

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_employees': len(rows)}
        })


class ProfitLossReportViewSet(viewsets.ViewSet):
    """
    Profit Loss Report:
    Detailed line-item profit/loss comparing Landed Cost and Sold Amount.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = ProfitLossFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']
        mode = d.get('mode', 'Both')

        query = """
            SELECT 
                CONVERT(VARCHAR(10), TSM.EntryDate, 120) AS EntryDate,
                ISNULL(TSD.Barcode, '') AS Barcode,
                ISNULL(TSD.Description, '') AS ProductName,
                ISNULL(TSD.Qty, 0) AS TotalQty,
                CAST(ISNULL(BCM.LandedCost, 0) * ISNULL(TSD.Qty, 0) AS NUMERIC(18,2)) AS CostAmount,
                CAST(ISNULL(TSD.Rate, 0) * ISNULL(TSD.Qty, 0) AS NUMERIC(18,2)) AS SalesAmount,
                CAST(ISNULL(TSD.NetAmount, 0) AS NUMERIC(18,2)) AS SoldAmount,
                CAST(ISNULL(TSD.NetAmount, 0) - (ISNULL(BCM.LandedCost, 0) * ISNULL(TSD.Qty, 0)) AS NUMERIC(18,2)) AS SoldProfit,
                CAST((ISNULL(TSD.Rate, 0) * ISNULL(TSD.Qty, 0)) - (ISNULL(BCM.LandedCost, 0) * ISNULL(TSD.Qty, 0)) AS NUMERIC(18,2)) AS SalesProfit,
                CAST(ISNULL(TSD.NetAmount, 0) - (ISNULL(BCM.LandedCost, 0) * ISNULL(TSD.Qty, 0)) AS NUMERIC(18,2)) AS ProfitLoss
            FROM Trans_Sales_Det TSD
            INNER JOIN Trans_Sales_Mas TSM ON TSD.EntryID = TSM.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.BarCodeMas BCM ON TSD.Barcode = BCM.Barcode
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))
        if d.get('product_name'):
            query += " AND TSD.Description LIKE ?"
            params.append(f"%{d['product_name'].strip()}%")

        if mode == 'Cost > Sales':
            query += " AND (ISNULL(BCM.LandedCost, 0) * ISNULL(TSD.Qty, 0)) > ISNULL(TSD.NetAmount, 0)"
        elif mode == 'Sales > Cost':
            query += " AND ISNULL(TSD.NetAmount, 0) >= (ISNULL(BCM.LandedCost, 0) * ISNULL(TSD.Qty, 0))"

        query += " ORDER BY TSM.EntryDate, TSD.Entryno"

        rows = []
        tot_qty = 0
        tot_cost = 0.0
        tot_sales = 0.0
        tot_sold = 0.0
        tot_sold_profit = 0.0
        tot_sales_profit = 0.0
        tot_pl = 0.0

        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    q = int(r[3] or 0)
                    c_amt = float(r[4] or 0)
                    s_amt = float(r[5] or 0)
                    sold_amt = float(r[6] or 0)
                    sold_p = float(r[7] or 0)
                    sales_p = float(r[8] or 0)
                    pl = float(r[9] or 0)

                    tot_qty += q
                    tot_cost += c_amt
                    tot_sales += s_amt
                    tot_sold += sold_amt
                    tot_sold_profit += sold_p
                    tot_sales_profit += sales_p
                    tot_pl += pl

                    rows.append({
                        'entry_date': str(r[0]).strip(),
                        'barcode': str(r[1]).strip(),
                        'product_name': str(r[2]).strip(),
                        'total_qty': q,
                        'cost_amount': c_amt,
                        'sales_amount': s_amt,
                        'sold_amount': sold_amt,
                        'sold_profit': sold_p,
                        'sales_profit': sales_p,
                        'profit_loss': pl,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {
                'total_records': len(rows),
                'total_qty': tot_qty,
                'total_cost': tot_cost,
                'total_sales': tot_sales,
                'total_sold': tot_sold,
                'total_sold_profit': tot_sold_profit,
                'total_sales_profit': tot_sales_profit,
                'total_profit_loss': tot_pl,
            }
        })


class MonthwiseSalesReportViewSet(viewsets.ViewSet):
    """
    MonthWise Sales Report:
    Monthly roll-up of sales performance.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = MonthwiseSalesFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                DATENAME(MONTH, TSM.EntryDate) + ' ' + CAST(YEAR(TSM.EntryDate) AS VARCHAR(4)) AS MonthYear,
                COUNT(DISTINCT TSM.EntryID) AS TotalBills,
                SUM(ISNULL(TSD.Qty, 0)) AS TotalQty,
                CAST(SUM(ISNULL(TSD.Amount, 0)) AS NUMERIC(18,2)) AS GrossAmount,
                CAST(SUM(ISNULL(TSD.SaleDiscAmt, 0) + ISNULL(TSD.FinalDiscAmt, 0)) AS NUMERIC(18,2)) AS DiscAmount,
                CAST(SUM(ISNULL(TSD.NetAmount, 0)) AS NUMERIC(18,2)) AS NetAmount,
                YEAR(TSM.EntryDate) AS Y,
                MONTH(TSM.EntryDate) AS M
            FROM Trans_Sales_Det TSD
            INNER JOIN Trans_Sales_Mas TSM ON TSD.EntryID = TSM.EntryID
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))

        query += """
            GROUP BY DATENAME(MONTH, TSM.EntryDate), YEAR(TSM.EntryDate), MONTH(TSM.EntryDate)
            ORDER BY Y, M
        """

        rows = []
        tot_bills = 0
        tot_qty = 0
        tot_gross = 0.0
        tot_disc = 0.0
        tot_net = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    b = int(r[1] or 0)
                    q = int(r[2] or 0)
                    g = float(r[3] or 0)
                    disc = float(r[4] or 0)
                    net = float(r[5] or 0)

                    tot_bills += b
                    tot_qty += q
                    tot_gross += g
                    tot_disc += disc
                    tot_net += net

                    rows.append({
                        'month_year': str(r[0]).strip(),
                        'total_bills': b,
                        'total_qty': q,
                        'gross_amount': g,
                        'discount_amount': disc,
                        'net_amount': net,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {
                'total_records': len(rows),
                'total_bills': tot_bills,
                'total_qty': tot_qty,
                'total_gross': tot_gross,
                'total_discount': tot_disc,
                'total_net_amount': tot_net,
            }
        })


class BillWiseReferenceReportViewSet(viewsets.ViewSet):
    """
    Bill Wise Reference Report:
    Breakdown by LastBit Sales, Discount Sales, or Loyalty Sales.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = BillWiseReferenceFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']
        mode = d.get('mode', 'LastBit Sales')

        query = """
            SELECT 
                ISNULL(TSM.EntryNo, '') AS BillNo,
                CONVERT(VARCHAR(10), TSM.EntryDate, 120) AS BillDate,
                ISNULL(EMP.Name, 'SALESMAN') AS SalesMan,
                ISNULL(TSD.Description, '') AS Product,
                ISNULL(TSD.Qty, 0) AS Qty,
                CAST(ISNULL(TSD.Rate, 0) AS NUMERIC(18,2)) AS Rate,
                CAST(ISNULL(TSD.Amount, 0) AS NUMERIC(18,2)) AS Amount,
                CAST(ISNULL(TSD.SaleDiscAmt, 0) + ISNULL(TSD.FinalDiscAmt, 0) AS NUMERIC(18,2)) AS DiscAmt,
                CAST(ISNULL(TSD.NetAmount, 0) AS NUMERIC(18,2)) AS NetAmt,
                CAST(ISNULL(TSD.LastBit, 0) AS NUMERIC(18,2)) AS LastBit,
                CAST(ISNULL(TSD.LoyaltyCardAmt, 0) AS NUMERIC(18,2)) AS LoyaltyCardAmt
            FROM Trans_Sales_Det TSD
            INNER JOIN Trans_Sales_Mas TSM ON TSD.EntryID = TSM.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.EmployeeMas EMP ON TSD.SalesMan1Code = EMP.Code
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))
        if d.get('system_name'):
            query += " AND TSM.SystemName = ?"
            params.append(str(d['system_name']).strip())

        if mode == 'LastBit Sales':
            query += " AND ISNULL(TSD.LastBit, 0) > 0"
        elif mode == 'Discount Sales':
            query += " AND (ISNULL(TSD.SaleDiscAmt, 0) > 0 OR ISNULL(TSD.FinalDiscAmt, 0) > 0)"
        elif mode == 'Loyalty Sales':
            query += " AND ISNULL(TSD.LoyaltyCardAmt, 0) > 0"

        query += " ORDER BY TSM.EntryDate, TSM.EntryNo"

        rows = []
        tot_qty = 0
        tot_net = 0.0
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    q = int(r[4] or 0)
                    net = float(r[8] or 0)
                    tot_qty += q
                    tot_net += net
                    rows.append({
                        'bill_no': str(r[0]).strip(),
                        'bill_date': str(r[1]).strip(),
                        'salesman': str(r[2]).strip(),
                        'product': str(r[3]).strip(),
                        'qty': q,
                        'rate': float(r[5] or 0),
                        'amount': float(r[6] or 0),
                        'disc_amt': float(r[7] or 0),
                        'net_amount': net,
                        'last_bit': float(r[9] or 0),
                        'loyalty_card_amt': float(r[10] or 0),
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': rows,
            'summary': {'total_records': len(rows), 'total_qty': tot_qty, 'total_net_amount': tot_net}
        })
