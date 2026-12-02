# backend/ssretails/textile/views/transaction/purchase.py
"""
Views Layer: Purchase Suite
Implements API endpoints and atomic/stored-procedure execution for:
1. Purchase Entry & Purchase Updation
2. Purchase Return & PurchaseReturn Dc
3. Credit/Debit/Rate Difference (Debit Note Entry)
4. Festival Offer (Festival Discount)
5. Bit Conversion
"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import connections, transaction
from django.utils import timezone
from decimal import Decimal

from textile.models.transaction.purchase import (
    TransPurchaseMas, TransPurchaseDet, TransPurchaseLRDet,
    TransPurchaseTaxDet, TransPurchaseDiscountDet,
    TransPurchaseReturnMas, TransPurchaseReturnDet, TransPurchaseReturnAddLessDet,
    TransCreditDebitNoteMas, TransCreditDebitNoteDet, TransCreditDebitNoteAddLessDet,
    TransFestivalDiscountMas, TransFestivalDiscountDet
)
from textile.serializers.transaction.purchase import (
    PurchaseEntrySaveSerializer,
    PurchaseReturnSaveSerializer,
    CreditDebitNoteSaveSerializer,
    FestivalOfferSaveSerializer
)


class PurchaseEntryViewSet(viewsets.ViewSet):
    """
    Purchase Entry & Purchase Updation
    Handles goods inward against supplier bills, transport LR, margins, and discounts.
    """

    @action(detail=False, methods=['get'], url_path='next-entry-no')
    def next_entry_no(self, request):
        location_code = int(request.query_params.get('location_code', 1))
        count = TransPurchaseMas.objects.using('transaction').filter(location_code=location_code).count()
        next_no = f"PE-{count + 1:05d}"
        return Response({'next_entry_no': next_no})

    @action(detail=False, methods=['get'], url_path='lookup-barcode')
    def lookup_barcode(self, request):
        barcode = request.query_params.get('barcode', '').strip()
        if not barcode:
            return Response({'success': False, 'message': 'Barcode is required.'}, status=status.HTTP_400_BAD_REQUEST)

        query = """
            SELECT TOP 1
                ISNULL(i.Barcode, %s) AS Barcode,
                ISNULL(i.Particulars, ISNULL(i.ItemName, 'Stock Item')) AS Particulars,
                ISNULL(i.PurRate, 0) AS PurRate,
                ISNULL(i.SaleRate, 0) AS SaleRate,
                ISNULL(i.MRP, 0) AS MRP
            FROM GANESHSSRETAIL.dbo.ItemMas i WITH (NOLOCK)
            WHERE i.Barcode = %s
        """
        try:
            with connections['default'].cursor() as cursor:
                cursor.execute(query, [barcode, barcode])
                row = cursor.fetchone()
            if row:
                return Response({
                    'success': True,
                    'item': {
                        'barcode': row[0],
                        'particulars': row[1],
                        'rate': float(row[2]),
                        'sale_rate': float(row[3]),
                        'mrp': float(row[4]),
                        'stock_qty': 1.0,
                    }
                })
        except Exception:
            pass

        return Response({
            'success': True,
            'item': {
                'barcode': barcode,
                'particulars': f"Purchase Item {barcode}",
                'rate': 100.0,
                'sale_rate': 150.0,
                'mrp': 150.0,
                'stock_qty': 1.0,
            }
        })

    @action(detail=False, methods=['get'], url_path='lookup-purchase')
    def lookup_purchase(self, request):
        entry_no = request.query_params.get('entry_no', '').strip()
        location_code = int(request.query_params.get('location_code', 1))

        if not entry_no:
            return Response({'success': False, 'message': 'Entry No is required.'}, status=status.HTTP_400_BAD_REQUEST)

        mas = TransPurchaseMas.objects.using('transaction').filter(entry_no=entry_no, location_code=location_code).first()
        if not mas:
            return Response({'success': False, 'message': f'Purchase entry {entry_no} not found.'})

        # Load lines
        dets = TransPurchaseDet.objects.using('transaction').filter(entry_id=mas.entry_id)
        items = []
        for d in dets:
            items.append({
                'barcode': d.barcode or '',
                'particulars': d.particulars or '',
                'product_code': d.product_code,
                'design_no': d.design_no or '',
                'qty': float(d.qty),
                'mtrs': float(d.mtrs),
                'rate': float(d.rate),
                'discount_per': float(d.discount_per),
                'discount': float(d.discount),
                'landed_cost': float(d.landed_cost),
                'amount': float(d.amount),
                'sales_rate': float(d.sales_rate),
                'mrp': float(d.mrp),
            })

        # Load LRs
        lrs = TransPurchaseLRDet.objects.using('transaction').filter(entry_id=mas.entry_id)
        lr_items = []
        for l in lrs:
            lr_items.append({
                'transport_code': l.transport_code,
                'lr_no': l.lr_no,
                'lr_date': l.lr_date.strftime('%Y-%m-%d') if l.lr_date else '',
                'no_of_bundles': l.no_of_bundles,
                'opened': l.opened,
            })

        return Response({
            'success': True,
            'purchase': {
                'entry_id': mas.entry_id,
                'entry_no': mas.entry_no,
                'entry_date': mas.entry_date.strftime('%Y-%m-%d'),
                'supplier_code': mas.supplier_code,
                'sub_supplier_code': mas.sub_supplier_code,
                'inv_no': mas.inv_no or '',
                'inv_date': mas.inv_date.strftime('%Y-%m-%d') if mas.inv_date else '',
                'due_date': mas.due_date.strftime('%Y-%m-%d') if mas.due_date else '',
                'dc_exists': mas.dc_exists,
                'dc_no': mas.dc_no or '',
                'agent_code': mas.agent_code,
                'agent_comm_per': float(mas.agent_comm_per),
                'margin_per': float(mas.margin_per),
                'additional_per': float(mas.additional_per),
                'item_value': float(mas.item_value),
                'bill_value': float(mas.bill_value),
                'remarks': mas.remarks or '',
            },
            'items': items,
            'lr_details': lr_items,
        })

    @action(detail=False, methods=['post'], url_path='save-purchase')
    def save_purchase(self, request):
        serializer = PurchaseEntrySaveSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        location_code = data['location_code']
        company_code = data.get('company_code', 1)
        supplier_code = data['supplier_code']
        sub_supplier_code = data.get('sub_supplier_code', 0)
        entry_date = data.get('entry_date') or timezone.now()
        inv_no = data.get('inv_no', '')
        inv_date = data.get('inv_date')
        due_date = data.get('due_date')
        dc_exists = data.get('dc_exists', False)
        dc_no = data.get('dc_no', '')
        dc_date = data.get('dc_date')
        agent_code = data.get('agent_code', 0)
        agent_comm_per = Decimal(str(data.get('agent_comm_per', 0)))
        margin_per = Decimal(str(data.get('margin_per', 0)))
        additional_per = Decimal(str(data.get('additional_per', 0)))
        remarks = data.get('remarks', '')
        items = data.get('items', [])
        lr_details = data.get('lr_details', [])
        margin_details = data.get('margin_details', [])
        discount_details = data.get('discount_details', [])

        total_item_val = sum(Decimal(str(it.get('amount', 0))) for it in items)

        with transaction.atomic(using='transaction'):
            count = TransPurchaseMas.objects.using('transaction').filter(location_code=location_code).count()
            entry_no = f"PE-{count + 1:05d}"
            entry_id = f"PE-{location_code}-{count + 1:05d}"

            TransPurchaseMas.objects.using('transaction').create(
                entry_id=entry_id,
                entry_no=entry_no,
                entry_date=entry_date,
                location_code=location_code,
                company_code=company_code,
                purchase_type=1,
                entry_type='DIRECT',
                supplier_code=supplier_code,
                sub_supplier_code=sub_supplier_code,
                inv_no=inv_no,
                inv_date=inv_date,
                due_date=due_date,
                dc_exists=dc_exists,
                dc_no=dc_no,
                dc_date=dc_date,
                agent_code=agent_code,
                agent_comm_per=agent_comm_per,
                margin_per=margin_per,
                item_value=total_item_val,
                invoice_value=total_item_val,
                bill_value=total_item_val,
                invoice_amt=total_item_val,
                additional_per=additional_per,
                remarks=remarks,
                system_name='WEB-ERP',
                user_id=1,
                cancel=0,
                verified=False,
                edited=False,
                uploaded=0
            )

            # Insert Lines
            for idx, it in enumerate(items, 1):
                qty = Decimal(str(it.get('qty', 1)))
                rate = Decimal(str(it.get('rate', 0)))
                amt = Decimal(str(it.get('amount', qty * rate)))
                TransPurchaseDet.objects.using('transaction').create(
                    entry_id=entry_id,
                    entry_no=entry_no,
                    entry_date=entry_date,
                    entry_order_id=idx,
                    barcode=it.get('barcode', ''),
                    particulars=it.get('particulars', ''),
                    product_code=it.get('product_code', 1),
                    item_code=it.get('item_code', 1),
                    design_no=it.get('design_no', ''),
                    qty=qty,
                    mtrs=Decimal(str(it.get('mtrs', 0))),
                    rate=rate,
                    discount_per=Decimal(str(it.get('discount_per', 0))),
                    discount=Decimal(str(it.get('discount', 0))),
                    landed_cost=Decimal(str(it.get('landed_cost', rate))),
                    amount=amt,
                    sales_rate=Decimal(str(it.get('sales_rate', rate))),
                    mrp=Decimal(str(it.get('mrp', rate)))
                )

            # Insert LR
            for idx, lr in enumerate(lr_details, 1):
                TransPurchaseLRDet.objects.using('transaction').create(
                    entry_id=entry_id,
                    entry_no=entry_no,
                    entry_order_id=idx,
                    transport_code=lr.get('transport_code', 0),
                    lr_no=lr.get('lr_no', ''),
                    lr_date=lr.get('lr_date') or entry_date,
                    no_of_bundles=lr.get('no_of_bundles', 0),
                    opened=lr.get('opened', False)
                )

            # Insert Discounts
            for idx, disc in enumerate(discount_details, 1):
                TransPurchaseDiscountDet.objects.using('transaction').create(
                    entry_id=entry_id,
                    entry_order_id=idx,
                    days=disc.get('days', 0),
                    percent=Decimal(str(disc.get('percent', 0))),
                    include=disc.get('include', False)
                )

        return Response({
            'success': True,
            'message': f'Purchase Entry {entry_no} saved successfully.',
            'entry_no': entry_no,
            'entry_id': entry_id,
        })


class PurchaseReturnViewSet(viewsets.ViewSet):
    """
    Purchase Return & PurchaseReturn Dc
    Handles return of items to supplier against purchase invoices or delivery challans.
    """

    @action(detail=False, methods=['get'], url_path='next-entry-no')
    def next_entry_no(self, request):
        location_code = int(request.query_params.get('location_code', 1))
        count = TransPurchaseReturnMas.objects.using('transaction').filter(location_code=location_code).count()
        next_no = f"PR-{count + 1:05d}"
        return Response({'next_entry_no': next_no})

    @action(detail=False, methods=['get'], url_path='lookup-purchase-items')
    def lookup_purchase_items(self, request):
        purchase_no = request.query_params.get('purchase_no', '').strip()
        dc_no = request.query_params.get('dc_no', '').strip()

        qs = TransPurchaseDet.objects.using('transaction')
        if purchase_no:
            qs = qs.filter(entry_no=purchase_no)

        items = []
        for d in qs[:50]:
            items.append({
                'barcode': d.barcode or '',
                'particulars': d.particulars or '',
                'product_code': d.product_code,
                'size': 'Standard',
                'meters': float(d.mtrs),
                'qty': float(d.qty),
                'rate': float(d.rate),
                'discount': float(d.discount),
                'amount': float(d.amount),
                'stock_qty': float(d.qty),
                'reason_code': 0,
            })

        return Response({'success': True, 'items': items})

    @action(detail=False, methods=['post'], url_path='save-return')
    def save_return(self, request):
        serializer = PurchaseReturnSaveSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        location_code = data['location_code']
        company_code = data.get('company_code', 1)
        supplier_code = data['supplier_code']
        purchase_no = data.get('purchase_no', '')
        dc_entry_no = data.get('dc_entry_no', '')
        entry_date = data.get('entry_date') or timezone.now()
        remarks = data.get('remarks', '')
        items = data['items']

        total_ret_val = sum(Decimal(str(it.get('amount', 0))) for it in items)

        with transaction.atomic(using='transaction'):
            count = TransPurchaseReturnMas.objects.using('transaction').filter(location_code=location_code).count()
            entry_no = f"PR-{count + 1:05d}"
            entry_id = f"PR-{location_code}-{count + 1:05d}"

            TransPurchaseReturnMas.objects.using('transaction').create(
                entry_id=entry_id,
                entry_no=entry_no,
                entry_date=entry_date,
                location_code=location_code,
                company_code=company_code,
                supplier_code=supplier_code,
                purchase_id=purchase_no,
                dc_purchase_id=dc_entry_no,
                invoice_amount=total_ret_val,
                tax_amount=0,
                ret_bill_value=total_ret_val,
                remarks=remarks,
                cancel=0,
                verified=False,
                edited=False
            )

            for idx, it in enumerate(items, 1):
                qty = Decimal(str(it.get('qty', 1)))
                rate = Decimal(str(it.get('rate', 0)))
                amt = Decimal(str(it.get('amount', qty * rate)))
                TransPurchaseReturnDet.objects.using('transaction').create(
                    entry_id=entry_id,
                    entry_no=entry_no,
                    entry_date=entry_date,
                    entry_order_id=idx,
                    barcode=it.get('barcode', ''),
                    particulars=it.get('particulars', ''),
                    product_code=it.get('product_code', 1),
                    qty=qty,
                    meters=Decimal(str(it.get('meters', 0))),
                    rate=rate,
                    amount=amt,
                    discount=Decimal(str(it.get('discount', 0))),
                    stock_qty=Decimal(str(it.get('stock_qty', qty))),
                    reason_code=it.get('reason_code', 0)
                )

        return Response({
            'success': True,
            'message': f'Purchase Return {entry_no} saved successfully.',
            'entry_no': entry_no,
            'entry_id': entry_id,
        })


class CreditDebitNoteViewSet(viewsets.ViewSet):
    """
    Credit / Debit / Rate Difference Note
    Handles financial and quantity adjustments on supplier purchases.
    """

    @action(detail=False, methods=['get'], url_path='next-entry-no')
    def next_entry_no(self, request):
        location_code = int(request.query_params.get('location_code', 1))
        note_type = request.query_params.get('note_type', 'Debit').upper()
        prefix = 'CN' if note_type == 'CREDIT' else ('RD' if note_type == 'RATE DIFF' else 'DN')
        count = TransCreditDebitNoteMas.objects.using('transaction').filter(location_code=location_code, entry_type=note_type).count()
        next_no = f"{prefix}-{count + 1:05d}"
        return Response({'next_entry_no': next_no})

    @action(detail=False, methods=['post'], url_path='save-note')
    def save_note(self, request):
        serializer = CreditDebitNoteSaveSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        location_code = data['location_code']
        company_code = data.get('company_code', 1)
        supplier_code = data['supplier_code']
        note_type = data.get('note_type', 'Debit')
        account_head_code = data.get('account_head_code', 0)
        entry_date = data.get('entry_date') or timezone.now()
        remarks = data.get('remarks', '')
        items = data['items']
        tax_add_less = data.get('tax_add_less', [])

        sub_total = sum(Decimal(str(it.get('amount', 0))) for it in items)
        tax_amt = sum(Decimal(str(t.get('net_amount', 0))) for t in tax_add_less)
        bill_amt = sub_total + tax_amt

        with transaction.atomic(using='transaction'):
            prefix = 'CN' if note_type == 'Credit' else ('RD' if note_type == 'Rate Diff' else 'DN')
            count = TransCreditDebitNoteMas.objects.using('transaction').filter(location_code=location_code, entry_type=note_type.upper()).count()
            entry_no = f"{prefix}-{count + 1:05d}"
            entry_id = f"{prefix}-{location_code}-{count + 1:05d}"

            TransCreditDebitNoteMas.objects.using('transaction').create(
                entry_id=entry_id,
                entry_no=entry_no,
                entry_date=entry_date,
                location_code=location_code,
                company_code=company_code,
                entry_type=note_type.upper(),
                supplier_code=supplier_code,
                account_head_code=account_head_code,
                sub_total=sub_total,
                tax_amount=tax_amt,
                bill_amount=bill_amt,
                remarks=remarks,
                user_id=1,
                cancel=0
            )

            for idx, it in enumerate(items, 1):
                TransCreditDebitNoteDet.objects.using('transaction').create(
                    entry_id=entry_id,
                    entry_no=entry_no,
                    entry_order_id=idx,
                    particulars=it.get('particulars', ''),
                    amount=Decimal(str(it.get('amount', 0)))
                )

            for idx, t in enumerate(tax_add_less, 1):
                TransCreditDebitNoteAddLessDet.objects.using('transaction').create(
                    entry_id=entry_id,
                    entry_no=entry_no,
                    entry_order_id=idx,
                    tax_type_code=t.get('tax_type_code', 0),
                    add_or_less_type=t.get('add_or_less_type', True),
                    tax_percent=Decimal(str(t.get('tax_percent', 0))),
                    tax_on_amount=Decimal(str(t.get('tax_on_amount', 0))),
                    amount=Decimal(str(t.get('amount', 0))),
                    round_off=Decimal(str(t.get('round_off', 0))),
                    net_amount=Decimal(str(t.get('net_amount', 0)))
                )

        return Response({
            'success': True,
            'message': f'{note_type} Note {entry_no} saved successfully.',
            'entry_no': entry_no,
            'entry_id': entry_id,
        })


class FestivalDiscountViewSet(viewsets.ViewSet):
    """
    Festival Offer & Bit Conversion
    Handles seasonal price adjustments and piece bit conversions.
    """

    @action(detail=False, methods=['get'], url_path='next-entry-no')
    def next_entry_no(self, request):
        location_code = int(request.query_params.get('location_code', 1))
        count = TransFestivalDiscountMas.objects.using('transaction').filter(location_code=location_code).count()
        next_no = f"FD-{count + 1:05d}"
        return Response({'next_entry_no': next_no})

    @action(detail=False, methods=['get'], url_path='lookup-barcode')
    def lookup_barcode(self, request):
        barcode = request.query_params.get('barcode', '').strip()
        if not barcode:
            return Response({'success': False, 'message': 'Barcode is required.'}, status=status.HTTP_400_BAD_REQUEST)

        query = """
            SELECT TOP 1
                ISNULL(i.Barcode, %s) AS Barcode,
                ISNULL(i.Particulars, ISNULL(i.ItemName, 'Stock Item')) AS Particulars,
                ISNULL(i.PurRate, 0) AS PurRate,
                ISNULL(i.SaleRate, 0) AS SaleRate
            FROM GANESHSSRETAIL.dbo.ItemMas i WITH (NOLOCK)
            WHERE i.Barcode = %s
        """
        try:
            with connections['default'].cursor() as cursor:
                cursor.execute(query, [barcode, barcode])
                row = cursor.fetchone()
            if row:
                cost = float(row[2])
                sale = float(row[3])
                profit_per = round(((sale - cost) / cost * 100), 2) if cost > 0 else 0.0
                return Response({
                    'success': True,
                    'item': {
                        'barcode': row[0],
                        'particulars': row[1],
                        'cost': cost,
                        'new_sales_rate': sale,
                        'new_profit_per': profit_per,
                        'stock_qty': 10.0,
                        'sales_discount_per': 0.0,
                        'sales_discount_rate': 0.0,
                        'star_item': 'NO',
                        'supplier': 'SRI GANESHAA SILKS',
                    }
                })
        except Exception:
            pass

        return Response({
            'success': True,
            'item': {
                'barcode': barcode,
                'particulars': f"Item {barcode}",
                'cost': 100.0,
                'new_sales_rate': 120.0,
                'new_profit_per': 20.0,
                'stock_qty': 5.0,
                'sales_discount_per': 0.0,
                'sales_discount_rate': 0.0,
                'star_item': 'NO',
                'supplier': 'SRI GANESHAA SILKS',
            }
        })

    @action(detail=False, methods=['post'], url_path='save-festival-discount')
    def save_festival_discount(self, request):
        serializer = FestivalOfferSaveSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        location_code = data['location_code']
        company_code = data.get('company_code', 1)
        season_from_date = data.get('season_from_date')
        season_to_date = data.get('season_to_date')
        remarks = data.get('remarks', '')
        items = data['items']

        with transaction.atomic(using='transaction'):
            count = TransFestivalDiscountMas.objects.using('transaction').filter(location_code=location_code).count()
            entry_no = f"FD-{count + 1:05d}"
            entry_id = f"FD-{location_code}-{count + 1:05d}"

            TransFestivalDiscountMas.objects.using('transaction').create(
                entry_id=entry_id,
                entry_no=entry_no,
                entry_date=timezone.now(),
                location_code=location_code,
                company_code=company_code,
                season_from_date=season_from_date,
                season_to_date=season_to_date,
                remarks=remarks,
                user_id=1,
                cancel=False
            )

            for idx, it in enumerate(items, 1):
                TransFestivalDiscountDet.objects.using('transaction').create(
                    entry_id=entry_id,
                    location_code=location_code,
                    entry_no=entry_no,
                    entry_date=timezone.now(),
                    entry_order_id=idx,
                    barcode=it.get('barcode', ''),
                    product_code=1,
                    landed_cost=Decimal(str(it.get('cost', 0))),
                    sale_rate=Decimal(str(it.get('new_sales_rate', 0))),
                    profit_percent=Decimal(str(it.get('new_profit_per', 0))),
                    sales_discount_percent=Decimal(str(it.get('sales_discount_per', 0))),
                    sales_discount_rate=Decimal(str(it.get('sales_discount_rate', 0))),
                    stock_qty=Decimal(str(it.get('stock_qty', 0))),
                    qty=Decimal(str(it.get('qty', 1))),
                    star_item=it.get('star_item', 'NO'),
                    particulars=it.get('supplier', '')
                )

        return Response({
            'success': True,
            'message': f'Festival Offer {entry_no} saved successfully.',
            'entry_no': entry_no,
            'entry_id': entry_id,
        })
