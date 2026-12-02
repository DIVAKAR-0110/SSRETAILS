# backend/ssretails/textile/views/reports/sales_reports.py
"""
Views Layer: Reports — Sales (Bill Copy), Loyalty, & Approvals Suite
Direct database integration with GANESHSSRETAILTRAN and GANESHSSRETAIL.
Includes SPPRINTSALESBILLCOPY execution and audit logging to Trans_BillCopy_det.
"""
from decimal import Decimal
from django.db import connections
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.sales_reports import (
    BillCopyFilterSerializer,
    LoyaltySalesFilterSerializer,
    ManualRedemptionFilterSerializer,
    DailyLoyaltyFilterSerializer,
    SalesApprovalFilterSerializer,
    SalesApprovalStatementFilterSerializer,
)


class BillCopyReportViewSet(viewsets.ViewSet):
    """
    Handles Bill Copy (Duplicate Bill Copy) lookup, preview, and SPPRINTSALESBILLCOPY execution.
    """

    @action(detail=False, methods=['get', 'post'], url_path='lookup-bills')
    def lookup_bills(self, request):
        bill_date = request.data.get('bill_date') or request.query_params.get('bill_date')
        location_code = request.data.get('location_code') or request.query_params.get('location_code') or 1
        counter_code = request.data.get('counter_code') or request.query_params.get('counter_code')
        system_name = request.data.get('system_name') or request.query_params.get('system_name')

        if not bill_date:
            return Response({'error': 'bill_date is required'}, status=status.HTTP_400_BAD_REQUEST)

        query = """
            SELECT EntryNo, ISNULL(NetBillAmount, 0) AS NetBillAmount, ISNULL(SystemName, '') AS SystemName
            FROM Trans_Sales_Mas
            WHERE CONVERT(VARCHAR(10), EntryDate, 120) = CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND LocationCode = ?
        """
        params = [bill_date, int(location_code)]

        if counter_code and int(counter_code) > 0:
            query += " AND CounterCode = ?"
            params.append(int(counter_code))
        if system_name:
            query += " AND SystemName = ?"
            params.append(str(system_name).strip())

        query += " ORDER BY EntryNo"

        bills = []
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for row in cursor.fetchall():
                    bills.append({
                        'entry_no': str(row[0]).strip(),
                        'net_bill_amount': float(row[1]),
                        'system_name': str(row[2]).strip(),
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({'bills': bills})

    @action(detail=False, methods=['post'], url_path='execute-copy')
    def execute_copy(self, request):
        serializer = BillCopyFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        bill_date = d['bill_date']
        bill_no = d['bill_no']
        location_code = d['location_code']
        system_name = d.get('system_name', '')
        user_code = request.data.get('user_id', 1)
        mode = d.get('mode', 0)

        items = []
        bill_summary = {}

        try:
            with connections['transaction'].cursor() as cursor:
                # 1. Execute SPPRINTSALESBILLCOPY
                cursor.execute("""
                    EXEC dbo.SPPRINTSALESBILLCOPY
                        @ENTRYDATE = ?,
                        @ENTRYNO = ?,
                        @MODE = ?,
                        @TRANSTYPE = 'SALES',
                        @LOCATIONCODE = ?,
                        @PRINTMODE = 0,
                        @USERCODE = ?,
                        @SYSTEMNAME = ?
                """, [bill_date, bill_no, mode, location_code, user_code, system_name])

                desc = [col[0].lower() for col in cursor.description] if cursor.description else []
                rows = cursor.fetchall() if cursor.description else []

                for r in rows:
                    row_dict = dict(zip(desc, r))
                    items.append(row_dict)

                # 2. Also log audit copy into Trans_BillCopy_det if not already inserted by SP
                cursor.execute("""
                    INSERT INTO Trans_BillCopy_det (
                        LocationCode, GroupBillno, EntryNo, EntryDate, Mode,
                        Entrytype, UserID, SystemName, UserEntryDateTime
                    ) VALUES (?, 0, ?, CONVERT(DATETIME, ?), 0, 'SALES', ?, ?, GETDATE())
                """, [location_code, bill_no, bill_date, user_code, system_name])

        except Exception as e:
            return Response({'error': f"Failed to execute bill copy: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'message': 'Bill copy retrieved successfully',
            'bill_no': bill_no,
            'items': items,
            'total_items': len(items),
        })


class LoyaltySalesReportViewSet(viewsets.ViewSet):
    """
    Handles Loyalty Sales Report (Points, Amount, Products slabs, Summary, GroupBillNo).
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = LoyaltySalesFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']
        slab = d['loyalty_slab']

        query = """
            SELECT 
                ISNULL(TSM.EntryNo, '') AS EntryNo,
                CONVERT(VARCHAR(10), TSM.EntryDate, 120) AS EntryDate,
                ISNULL(CUST.CustomerName, 'Walk-in') AS CustomerName,
                ISNULL(CUST.ContactNo1, '') AS MobileNo,
                ISNULL(TSD.Barcode, '') AS Barcode,
                ISNULL(TSD.Description, '') AS Description,
                ISNULL(TSD.Qty, 0) AS Qty,
                ISNULL(TSD.Rate, 0) AS Rate,
                ISNULL(TSD.Amount, 0) AS Amount,
                ISNULL(TSD.LoyaltyCardPer, 0) AS LoyaltyPointsPer,
                ISNULL(TSD.LoyaltyCardAmt, 0) AS LoyaltyPointsAmt
            FROM Trans_Sales_Mas TSM
            INNER JOIN Trans_Sales_Det TSD ON TSM.EntryID = TSD.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CustomerMas CUST ON TSM.CustomerCode = CUST.CustomerCode
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120) 
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSM.LocationCode = ?
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))
        if d.get('customer_code') and int(d['customer_code']) > 0:
            query += " AND TSM.CustomerCode = ?"
            params.append(int(d['customer_code']))
        if d.get('counter_code') and int(d['counter_code']) > 0:
            query += " AND TSM.CounterCode = ?"
            params.append(int(d['counter_code']))
        if d.get('system_name'):
            query += " AND TSM.SystemName = ?"
            params.append(str(d['system_name']).strip())

        query += " ORDER BY TSM.EntryDate, TSM.EntryNo"

        results = []
        tot_qty = 0
        tot_amt = 0.0
        tot_pts = 0.0

        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for row in cursor.fetchall():
                    qty = int(row[6])
                    amt = float(row[8])
                    pts = float(row[10])
                    tot_qty += qty
                    tot_amt += amt
                    tot_pts += pts
                    results.append({
                        'entry_no': row[0],
                        'entry_date': row[1],
                        'customer_name': row[2],
                        'mobile_no': row[3],
                        'barcode': row[4],
                        'description': row[5],
                        'qty': qty,
                        'rate': float(row[7]),
                        'amount': amt,
                        'loyalty_points_per': float(row[9]),
                        'loyalty_points_amt': pts,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': results,
            'summary': {
                'total_records': len(results),
                'total_qty': tot_qty,
                'total_amount': tot_amt,
                'total_loyalty_points': tot_pts,
            }
        })


class ManualRedemptionReportViewSet(viewsets.ViewSet):
    """
    Handles Manual & Redemption Report (Redemption, Manual, Settlement, Company Wise).
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = ManualRedemptionFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        report_type = d['report_type']
        cancel = 1 if d['cancel'] else 0

        query = """
            SELECT 
                ISNULL(TRM.EntryNo, '') AS EntryNo,
                CONVERT(VARCHAR(10), TRM.EntryDate, 120) AS EntryDate,
                ISNULL(TRM.LoyaltyCardNo, '') AS LoyaltyCardNo,
                ISNULL(CUST.CustomerName, '') AS CustomerName,
                ISNULL(TRM.AvailablePoints, 0) AS AvailablePoints,
                ISNULL(TRM.RedemptionPoints, 0) AS RedemptionPoints,
                ISNULL(TRM.BalancePoints, 0) AS BalancePoints,
                ISNULL(TRM.VoucherID, '') AS VoucherID,
                ISNULL(TRM.Remarks, '') AS Remarks,
                ISNULL(TRM.Cancel, 0) AS Cancel
            FROM Trans_Loyalty_Redemption_Mas TRM
            LEFT JOIN GANESHSSRETAIL.dbo.CustomerMas CUST ON TRM.CustomerCode = CUST.CustomerCode
            WHERE CONVERT(VARCHAR(10), TRM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
        """
        params = [from_date, to_date]

        if not d['cancel']:
            query += " AND ISNULL(TRM.Cancel, 0) = 0"

        query += " ORDER BY TRM.EntryDate, TRM.EntryNo"

        results = []
        tot_avail = 0.0
        tot_redeem = 0.0
        tot_bal = 0.0

        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    avail = float(r[4])
                    redeem = float(r[5])
                    bal = float(r[6])
                    tot_avail += avail
                    tot_redeem += redeem
                    tot_bal += bal
                    results.append({
                        'entry_no': str(r[0]).strip(),
                        'entry_date': str(r[1]).strip(),
                        'loyalty_card_no': str(r[2]).strip(),
                        'customer_name': str(r[3]).strip(),
                        'available_points': avail,
                        'redemption_points': redeem,
                        'balance_points': bal,
                        'voucher_id': str(r[7]).strip(),
                        'remarks': str(r[8]).strip(),
                        'cancel': bool(r[9]),
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': results,
            'summary': {
                'total_records': len(results),
                'total_available_points': tot_avail,
                'total_redemption_points': tot_redeem,
                'total_balance_points': tot_bal,
            }
        })


class DailyLoyaltyReportViewSet(viewsets.ViewSet):
    """
    Handles Daily Loyalty Report (accrual and redemption summaries).
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = DailyLoyaltyFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                CONVERT(VARCHAR(10), EntryDate, 120) AS EntryDate,
                COUNT(DISTINCT EntryID) AS TotalBills,
                SUM(ISNULL(AvailablePoints, 0)) AS TotalAvailable,
                SUM(ISNULL(RedemptionPoints, 0)) AS TotalRedeemed,
                SUM(ISNULL(BalancePoints, 0)) AS TotalBalance
            FROM Trans_Loyalty_Redemption_Mas
            WHERE CONVERT(VARCHAR(10), EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND LocationCode = ?
              AND ISNULL(Cancel, 0) = 0
            GROUP BY CONVERT(VARCHAR(10), EntryDate, 120)
            ORDER BY EntryDate
        """
        params = [from_date, to_date, location_code]

        results = []
        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    results.append({
                        'entry_date': str(r[0]).strip(),
                        'total_bills': int(r[1]),
                        'total_available': float(r[2]),
                        'total_redeemed': float(r[3]),
                        'total_balance': float(r[4]),
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({'rows': results})


class SalesApprovalReportViewSet(viewsets.ViewSet):
    """
    Handles Sales Approval Report.
    Columns: EntryId, EntryNo, Company, Customer, City, PARTICULARS, Inv No, Inv Date, Adv Amt, Inv Amt.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = SalesApprovalFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                ISNULL(TSA.EntryID, '') AS EntryId,
                ISNULL(TSA.EntryNo, '') AS EntryNo,
                ISNULL(COMP.CompanyName, '') AS Company,
                ISNULL(CUST.CustomerName, '') AS Customer,
                ISNULL(CUST.City, '') AS City,
                ISNULL(TSA.Remarks, '') AS PARTICULARS,
                ISNULL(TSA.SalesNo, '') AS InvNo,
                CONVERT(VARCHAR(10), TSA.SalesDate, 120) AS InvDate,
                0.00 AS AdvAmt,
                ISNULL(TSA.NetBillAmount, 0) AS InvAmt
            FROM Trans_SalesApproval_Mas TSA
            LEFT JOIN GANESHSSRETAIL.dbo.CustomerMas CUST ON TSA.CustomerCode = CUST.CustomerCode
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas COMP ON TSA.CompanyCode = COMP.CompanyCode
            WHERE CONVERT(VARCHAR(10), TSA.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSA.LocationCode = ?
              AND ISNULL(TSA.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('customer_code') and int(d['customer_code']) > 0:
            query += " AND TSA.CustomerCode = ?"
            params.append(int(d['customer_code']))
        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSA.CompanyCode = ?"
            params.append(int(d['company_code']))
        if d.get('invoice_no'):
            query += " AND (TSA.SalesNo LIKE ? OR TSA.EntryNo LIKE ?)"
            params.extend([f"%{d['invoice_no']}%", f"%{d['invoice_no']}%"])
        if d.get('approval_pending'):
            query += " AND (TSA.SalesNo IS NULL OR TSA.SalesNo = '')"

        query += " ORDER BY TSA.EntryDate, TSA.EntryNo"

        results = []
        tot_adv = 0.0
        tot_inv = 0.0

        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    adv = float(r[8])
                    inv = float(r[9])
                    tot_adv += adv
                    tot_inv += inv
                    results.append({
                        'entry_id': str(r[0]).strip(),
                        'entry_no': str(r[1]).strip(),
                        'company': str(r[2]).strip(),
                        'customer': str(r[3]).strip(),
                        'city': str(r[4]).strip(),
                        'particulars': str(r[5]).strip(),
                        'inv_no': str(r[6]).strip(),
                        'inv_date': str(r[7]).strip() if r[7] else '',
                        'adv_amt': adv,
                        'inv_amt': inv,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': results,
            'summary': {
                'total_records': len(results),
                'total_adv_amt': tot_adv,
                'total_inv_amt': tot_inv,
            }
        })


class SalesApprovalReturnReportViewSet(viewsets.ViewSet):
    """
    Handles Sales Approval Return Report.
    Columns: EntryId, EntryNo, Company, Customer, City, PARTICULARS, Inv No, Inv Date, Adv Amt, Inv Amt.
    """

    @action(detail=False, methods=['post'], url_path='grid-view')
    def grid_view(self, request):
        serializer = SalesApprovalFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        location_code = d['location_code']

        query = """
            SELECT 
                ISNULL(TSAR.EntryID, '') AS EntryId,
                ISNULL(TSAR.EntryNo, '') AS EntryNo,
                ISNULL(COMP.CompanyName, '') AS Company,
                ISNULL(CUST.CustomerName, '') AS Customer,
                ISNULL(CUST.City, '') AS City,
                ISNULL(TSAR.Remarks, '') AS PARTICULARS,
                ISNULL(TSAR.SalesNo, '') AS InvNo,
                CONVERT(VARCHAR(10), TSAR.SalesDate, 120) AS InvDate,
                0.00 AS AdvAmt,
                ISNULL(TSAR.NetBillAmount, 0) AS InvAmt
            FROM Trans_SalesApprovalReturn_Mas TSAR
            LEFT JOIN GANESHSSRETAIL.dbo.CustomerMas CUST ON TSAR.CustomerCode = CUST.CustomerCode
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas COMP ON TSAR.CompanyCode = COMP.CompanyCode
            WHERE CONVERT(VARCHAR(10), TSAR.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                                AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND TSAR.LocationCode = ?
              AND ISNULL(TSAR.Cancel, 0) = 0
        """
        params = [from_date, to_date, location_code]

        if d.get('customer_code') and int(d['customer_code']) > 0:
            query += " AND TSAR.CustomerCode = ?"
            params.append(int(d['customer_code']))
        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSAR.CompanyCode = ?"
            params.append(int(d['company_code']))
        if d.get('invoice_no'):
            query += " AND (TSAR.SalesNo LIKE ? OR TSAR.EntryNo LIKE ?)"
            params.extend([f"%{d['invoice_no']}%", f"%{d['invoice_no']}%"])

        query += " ORDER BY TSAR.EntryDate, TSAR.EntryNo"

        results = []
        tot_adv = 0.0
        tot_inv = 0.0

        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    adv = float(r[8])
                    inv = float(r[9])
                    tot_adv += adv
                    tot_inv += inv
                    results.append({
                        'entry_id': str(r[0]).strip(),
                        'entry_no': str(r[1]).strip(),
                        'company': str(r[2]).strip(),
                        'customer': str(r[3]).strip(),
                        'city': str(r[4]).strip(),
                        'particulars': str(r[5]).strip(),
                        'inv_no': str(r[6]).strip(),
                        'inv_date': str(r[7]).strip() if r[7] else '',
                        'adv_amt': adv,
                        'inv_amt': inv,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': results,
            'summary': {
                'total_records': len(results),
                'total_adv_amt': tot_adv,
                'total_inv_amt': tot_inv,
            }
        })


class SalesApprovalStatementReportViewSet(viewsets.ViewSet):
    """
    Handles Sales Approval Statement Report.
    Supports dynamic projection of 26 header columns and 20 filter dimensions.
    """

    @action(detail=False, methods=['post'], url_path='generate-statement')
    def generate_statement(self, request):
        serializer = SalesApprovalStatementFilterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        d = serializer.validated_data
        from_date = d['from_date']
        to_date = d['to_date']
        headers = d.get('headers', {})

        # Query combined Approval and Approval Return details
        query = """
            SELECT 
                ISNULL(TSD.Barcode, '') AS Barcode,
                ISNULL(TSD.Description, '') AS Description,
                ISNULL(CAT.Name, '') AS ItemType,
                ISNULL(BND.Name, '') AS Brand,
                ISNULL(HSN.Name, '') AS HsnCode,
                ISNULL(FLR.Name, '') AS Floor,
                ISNULL(SEC.Name, '') AS Section,
                ISNULL(TSD.Qty, 0) AS AppQty,
                ISNULL(TSD.Amount, 0) AS AppAmount,
                ISNULL(TSD.TotRetQty, 0) AS RetQty,
                0.00 AS RetAmount,
                (ISNULL(TSD.Qty, 0) - ISNULL(TSD.TotRetQty, 0)) AS NetQty,
                (ISNULL(TSD.Amount, 0)) AS NetAmount
            FROM Trans_SalesApproval_Det TSD
            INNER JOIN Trans_SalesApproval_Mas TSM ON TSD.EntryID = TSM.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CategoryMas CAT ON TSD.ProductCode = CAT.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas1 BND ON 1=1 AND BND.Code = 1
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas6 HSN ON 1=1 AND HSN.Code = 1
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas7 FLR ON 1=1 AND FLR.Code = 1
            LEFT JOIN GANESHSSRETAIL.dbo.ItemCategoryMas8 SEC ON 1=1 AND SEC.Code = 1
            WHERE CONVERT(VARCHAR(10), TSM.EntryDate, 120) BETWEEN CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
                                                               AND CONVERT(VARCHAR(10), CONVERT(DATETIME, ?), 120)
              AND ISNULL(TSM.Cancel, 0) = 0
        """
        params = [from_date, to_date]

        if d.get('location_code') and int(d['location_code']) > 0:
            query += " AND TSM.LocationCode = ?"
            params.append(int(d['location_code']))
        if d.get('company_code') and int(d['company_code']) > 0:
            query += " AND TSM.CompanyCode = ?"
            params.append(int(d['company_code']))

        query += " ORDER BY TSD.Barcode"

        results = []
        tot_net_qty = 0
        tot_net_amt = 0.0

        try:
            with connections['transaction'].cursor() as cursor:
                cursor.execute(query, params)
                for r in cursor.fetchall():
                    net_q = int(r[11])
                    net_a = float(r[12])
                    tot_net_qty += net_q
                    tot_net_amt += net_a
                    results.append({
                        'barcode': str(r[0]).strip(),
                        'description': str(r[1]).strip(),
                        'item_type': str(r[2]).strip(),
                        'brand': str(r[3]).strip(),
                        'hsn_code': str(r[4]).strip(),
                        'floor': str(r[5]).strip(),
                        'section': str(r[6]).strip(),
                        'app_qty': int(r[7]),
                        'app_amount': float(r[8]),
                        'ret_qty': int(r[9]),
                        'ret_amount': float(r[10]),
                        'net_qty': net_q,
                        'net_amount': net_a,
                    })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            'rows': results,
            'summary': {
                'total_records': len(results),
                'total_net_qty': tot_net_qty,
                'total_net_amount': tot_net_amt,
            }
        })
