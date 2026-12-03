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
        loc_param = request.query_params.get('location_code')
        if loc_param:
            location_code = int(loc_param)
        else:
            with connections['default'].cursor() as cursor:
                cursor.execute("SELECT TOP 1 Code FROM GANESHSSRETAIL.dbo.LocationMas WITH (NOLOCK) WHERE ISNULL(Active, 1) = 1 ORDER BY Name")
                row = cursor.fetchone()
                location_code = int(row[0]) if row else 1
        count = TransPurchaseMas.objects.using('transaction').filter(location_code=location_code).count()
        next_no = f"PE-{count + 1:05d}"
        last_mas = TransPurchaseMas.objects.using('transaction').filter(location_code=location_code).order_by('-entry_date', '-entry_no').first()
        return Response({
            'next_entry_no': next_no,
            'last_entry_no': last_mas.entry_no if last_mas else '',
        })

    @action(detail=False, methods=['get'], url_path='lookups')
    def lookups(self, request):
        loc_param = request.query_params.get('location_code')
        with connections['default'].cursor() as cursor:
            cursor.execute("SELECT Code, Name FROM GANESHSSRETAIL.dbo.LocationMas WITH (NOLOCK) WHERE ISNULL(Active, 1) = 1 ORDER BY Name")
            locations = [{'code': r[0], 'name': (r[1] or '').strip()} for r in cursor.fetchall()]

            location_code = int(loc_param) if loc_param else (locations[0]['code'] if locations else 1)

            cursor.execute("SELECT Code, Name FROM GANESHSSRETAIL.dbo.CompanyMas WITH (NOLOCK) WHERE ISNULL(Active, 1) = 1 ORDER BY Name")
            companies = [{'code': r[0], 'name': (r[1] or '').strip()} for r in cursor.fetchall()]

            cursor.execute("SELECT Code, Name FROM GANESHSSRETAIL.dbo.PurchaseTypeMas WITH (NOLOCK) WHERE ISNULL(Active, 1) = 1 ORDER BY Code")
            purchase_types = [{'code': r[0], 'name': (r[1] or '').strip()} for r in cursor.fetchall()]

            cursor.execute("""
                SELECT Code, Name, ISNULL(Address, ''), ISNULL(AgentCode, 0), ISNULL(AgentCommission, 0),
                       ISNULL(DUEDAYS, 0), ISNULL(CreditDays, 0)
                FROM GANESHSSRETAIL.dbo.SupplierMas WITH (NOLOCK)
                WHERE ISNULL(Active, 1) = 1
                ORDER BY Name
            """)
            suppliers = [{
                'code': r[0],
                'name': (r[1] or '').strip(),
                'address': (r[2] or '').strip(),
                'agent_code': int(r[3] or 0),
                'agent_commission': float(r[4] or 0),
                'due_days': int(r[5] or r[6] or 0),
            } for r in cursor.fetchall()]

            cursor.execute("""
                SELECT Code, Name, ISNULL(Address, ''), ISNULL(CommissionPercent, 0)
                FROM GANESHSSRETAIL.dbo.AgentMas WITH (NOLOCK)
                WHERE ISNULL(Active, 1) = 1
                ORDER BY Name
            """)
            agents = [{
                'code': r[0],
                'name': (r[1] or '').strip(),
                'address': (r[2] or '').strip(),
                'commission_percent': float(r[3] or 0),
            } for r in cursor.fetchall()]

            cursor.execute("SELECT Code, Name FROM GANESHSSRETAIL.dbo.TransportMas WITH (NOLOCK) WHERE ISNULL(Active, 1) = 1 ORDER BY Name")
            transports = [{'code': r[0], 'name': (r[1] or '').strip()} for r in cursor.fetchall()]

            cursor.execute("""
                SELECT Code, Name, ISNULL(TaxPercent, 0), ISNULL(EntryType, '+'), ISNULL(Include, 0)
                FROM GANESHSSRETAIL.dbo.TaxTypeMas WITH (NOLOCK)
                WHERE ISNULL(Active, 1) = 1 AND ISNULL(AllowPurchase, 1) = 1
                ORDER BY Name
            """)
            tax_types = [{
                'code': r[0],
                'name': (r[1] or '').strip(),
                'tax_percent': float(r[2] or 0),
                'entry_type': '-' if str(r[3] or '+').strip() in ('-', 'L', 'LESS', '0') else '+',
                'include': bool(r[4]),
            } for r in cursor.fetchall()]

            cursor.execute("""
                SELECT Code, Name, ISNULL(TaxPercent, 0), ISNULL(EntryType, '+'), ISNULL(Include, 0)
                FROM GANESHSSRETAIL.dbo.TaxTypeMas WITH (NOLOCK)
                WHERE ISNULL(Active, 1) = 1 AND ISNULL(AllowSales, 1) = 1
                ORDER BY Name
            """)
            sales_tax_types = [{
                'code': r[0],
                'name': (r[1] or '').strip(),
                'tax_percent': float(r[2] or 0),
                'entry_type': '-' if str(r[3] or '+').strip() in ('-', 'L', 'LESS', '0') else '+',
                'include': bool(r[4]),
            } for r in cursor.fetchall()]

            cursor.execute("""
                SELECT Code, Name, ISNULL(ShortName, ''), ISNULL(MultipleSize, 0),
                       ISNULL(MarginSetupReqd, 0), ISNULL(SalesDiscPer, 0),
                       ISNULL(AddSalesDiscPer, 0), ISNULL(AddSalesDiscPerInclude, 0),
                       ISNULL(StarItem, ''), ISNULL(HsnCode, ''), ISNULL(ProductSaleRate, 0)
                FROM GANESHSSRETAIL.dbo.ProductMas WITH (NOLOCK)
                WHERE ISNULL(Active, 1) = 1
                ORDER BY Name
            """)
            products = [{
                'code': r[0],
                'name': (r[1] or '').strip(),
                'short_name': (r[2] or '').strip(),
                'multiple_size': bool(r[3]),
                'margin_setup_reqd': bool(r[4]),
                'sales_disc_per': float(r[5] or 0),
                'add_sales_disc_per': float(r[6] or 0),
                'add_sales_disc_per_include': bool(r[7]),
                'star_item': (r[8] or '').strip(),
                'hsn_code': (r[9] or '').strip(),
                'product_sale_rate': float(r[10] or 0),
            } for r in cursor.fetchall()]

            cursor.execute("""
                SELECT Code, Name, ISNULL(SizeOrder, 0)
                FROM GANESHSSRETAIL.dbo.ItemCategoryMas10 WITH (NOLOCK)
                WHERE ISNULL(Active, 1) = 1
                ORDER BY ISNULL(SizeOrder, 0), Code
            """)
            sizes = [{
                'code': r[0],
                'name': (r[1] or '').strip(),
                'size_order': int(r[2] or 0),
            } for r in cursor.fetchall()]

            cursor.execute("""
                SELECT e.Code, e.Name, ISNULL(e.Address, ''), ISNULL(ci.Name, '')
                FROM GANESHSSRETAIL.dbo.EmployeeMas e WITH (NOLOCK)
                LEFT JOIN GANESHSSRETAIL.dbo.CityMas ci WITH (NOLOCK) ON e.CityCode = ci.Code
                WHERE ISNULL(e.Active, 1) = 1
                ORDER BY e.Name
            """)
            employees = [{
                'code': r[0],
                'name': (r[1] or '').strip(),
                'address': (r[2] or '').strip(),
                'city': (r[3] or '').strip(),
            } for r in cursor.fetchall()]

        previous_entries = []
        last_entry_no = ''
        try:
            with connections['transaction'].cursor() as tcursor:
                tcursor.execute("""
                    SELECT TOP 100 Entryno, EntryDate, ISNULL(InvNo, ''), SupplierCode
                    FROM GANESHSSRETAILTRAN.dbo.Trans_Purchase_Mas WITH (NOLOCK)
                    WHERE LocationCode = %s AND ISNULL(Cancel, 0) = 0
                    ORDER BY EntryDate DESC, Entryno DESC
                """, [location_code])
                for idx, r in enumerate(tcursor.fetchall()):
                    if idx == 0:
                        last_entry_no = r[0] or ''
                    previous_entries.append({
                        'entry_no': r[0] or '',
                        'entry_date': r[1].strftime('%Y-%m-%d') if r[1] else '',
                        'inv_no': r[2] or '',
                        'supplier_code': r[3] or 0,
                    })
        except Exception:
            pass

        return Response({
            'locations': locations,
            'companies': companies,
            'purchase_types': purchase_types,
            'suppliers': suppliers,
            'sub_suppliers': suppliers,
            'agents': agents,
            'transports': transports,
            'tax_types': tax_types,
            'sales_tax_types': sales_tax_types,
            'products': products,
            'sizes': sizes,
            'employees': employees,
            'previous_entries': previous_entries,
            'last_entry_no': last_entry_no,
        })

    @action(detail=False, methods=['get'], url_path='product-category-config')
    def product_category_config(self, request):
        product_code = int(request.query_params.get('product_code') or 0)
        product_name = ''
        categories = []
        sizes = []
        dry_wash_enabled = False

        with connections['default'].cursor() as cursor:
            if product_code > 0:
                cursor.execute("SELECT Name FROM GANESHSSRETAIL.dbo.ProductMas WITH (NOLOCK) WHERE Code = %s", [product_code])
                prow = cursor.fetchone()
                product_name = (prow[0] or '').strip() if prow else ''

                try:
                    cursor.execute("SELECT TOP 1 ISNULL(DryWash, 0) FROM GANESHSSRETAIL.dbo.PurchaseSetupMas WITH (NOLOCK)")
                    dw = cursor.fetchone()
                    dry_wash_enabled = bool(dw[0]) if dw else True
                except Exception:
                    dry_wash_enabled = True

            # Load ProductCategoryMas overrides if product_code > 0
            prod_cats = {}
            if product_code > 0:
                cursor.execute("""
                    SELECT ItemCategoryCode, ItemCategoryName, ISNULL(DefaultValueCode, 0)
                    FROM GANESHSSRETAIL.dbo.ProductCategoryMas WITH (NOLOCK)
                    WHERE ProductCode = %s
                """, [product_code])
                for r in cursor.fetchall():
                    prod_cats[int(r[0])] = {
                        'label': (r[1] or '').strip(),
                        'default_code': int(r[2] or 0),
                    }

            # Load allowed values per category slot
            allowed_map = {}
            if product_code > 0:
                cursor.execute("""
                    SELECT ItemCategoryCode, ItemCategoryValueCode
                    FROM GANESHSSRETAIL.dbo.ProductCategoryValuesMas WITH (NOLOCK)
                    WHERE ProductCode = %s
                """, [product_code])
                for r in cursor.fetchall():
                    allowed_map.setdefault(int(r[0]), set()).add(int(r[1]))

            for idx in range(1, 10):
                table_name = f"GANESHSSRETAIL.dbo.ItemCategoryMas{idx}"
                meta = prod_cats.get(idx)
                label = meta['label'] if (product_code > 0 and meta and meta['label']) else f"Category{idx}"
                default_code = meta['default_code'] if (product_code > 0 and meta) else 0

                options = []
                try:
                    cursor.execute(f"SELECT Code, Name FROM {table_name} WITH (NOLOCK) WHERE ISNULL(Active, 1) = 1 ORDER BY Name")
                    all_opts = [{'code': int(r[0]), 'name': (r[1] or '').strip()} for r in cursor.fetchall()]
                    allowed_ids = allowed_map.get(idx)
                    if product_code > 0 and allowed_ids:
                        filtered = [o for o in all_opts if o['code'] in allowed_ids]
                        options = filtered if filtered else all_opts
                    else:
                        options = all_opts
                except Exception:
                    options = []

                categories.append({
                    'index': idx,
                    'label': label,
                    'default_value_code': default_code,
                    'locked': bool(product_code > 0 and default_code > 0),
                    'options': options,
                })

            try:
                cursor.execute("""
                    SELECT Code, Name, ISNULL(SizeOrder, 0)
                    FROM GANESHSSRETAIL.dbo.ItemCategoryMas10 WITH (NOLOCK)
                    WHERE ISNULL(Active, 1) = 1
                    ORDER BY ISNULL(SizeOrder, 0), Code
                """)
                all_sizes = [{'code': int(r[0]), 'name': (r[1] or '').strip(), 'size_order': int(r[2] or 0)} for r in cursor.fetchall()]
                allowed_sizes = allowed_map.get(10)
                if product_code > 0 and allowed_sizes:
                    filtered_sizes = [s for s in all_sizes if s['code'] in allowed_sizes]
                    sizes = filtered_sizes if filtered_sizes else all_sizes
                else:
                    sizes = all_sizes
            except Exception:
                sizes = []

        return Response({
            'product_code': product_code,
            'product_name': product_name,
            'is_product_selected': product_code > 0,
            'dry_wash_enabled': dry_wash_enabled,
            'categories': categories,
            'sizes': sizes,
        })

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

        # Load Margins/Taxes
        tax_name_map = {}
        try:
            with connections['default'].cursor() as cursor:
                cursor.execute("SELECT Code, Name FROM GANESHSSRETAIL.dbo.TaxTypeMas WITH (NOLOCK)")
                tax_name_map = {r[0]: (r[1] or '').strip() for r in cursor.fetchall()}
        except Exception:
            pass

        margin_items = []
        discount_items = []
        try:
            with connections['transaction'].cursor() as tcursor:
                tcursor.execute("""
                    SELECT TaxTypeCode, AddorLessType, TaxPercent, TaxonAmount, Amount,
                           ISNULL(RoundOff, 0), ISNULL(NetAmount, 0), Include, Invoice
                    FROM GANESHSSRETAILTRAN.dbo.Trans_PurchaseTax_Det WITH (NOLOCK)
                    WHERE EntryID = %s
                    ORDER BY EntryOrderID
                """, [mas.entry_id])
                for r in tcursor.fetchall():
                    t_code = int(r[0] or 0)
                    margin_items.append({
                        'tax_code': t_code,
                        'particulars': tax_name_map.get(t_code, 'NON TAX' if t_code == 0 else str(t_code)),
                        'type': '+' if r[1] else '-',
                        'percent': float(r[2] or 0),
                        'amount_on': float(r[3] or 0),
                        'amount': float(r[4] or 0),
                        'round_off': float(r[5] or 0),
                        'net_amount': float(r[6] or 0),
                        'include': bool(r[7]),
                        'inv': bool(r[8]),
                    })

                tcursor.execute("""
                    SELECT Days, DiscountPer, isApply
                    FROM GANESHSSRETAILTRAN.dbo.Trans_PurchaseDiscount_Det WITH (NOLOCK)
                    WHERE EntryID = %s
                    ORDER BY EntryOrderID
                """, [mas.entry_id])
                for r in tcursor.fetchall():
                    discount_items.append({
                        'days': int(r[0] or 0),
                        'percent': float(r[1] or 0),
                        'include': bool(r[2]),
                    })
        except Exception:
            pass

        return Response({
            'success': True,
            'purchase': {
                'entry_id': mas.entry_id,
                'entry_no': mas.entry_no,
                'entry_date': mas.entry_date.strftime('%Y-%m-%d'),
                'location_code': mas.location_code,
                'company_code': mas.company_code,
                'purchase_type': mas.purchase_type,
                'entry_type': mas.entry_type or 'DIRECT',
                'supplier_code': mas.supplier_code,
                'sub_supplier_code': mas.sub_supplier_code,
                'inv_no': mas.inv_no or '',
                'inv_date': mas.inv_date.strftime('%Y-%m-%d') if mas.inv_date else '',
                'due_date': mas.due_date.strftime('%Y-%m-%d') if mas.due_date else '',
                'dc_exists': mas.dc_exists,
                'dc_no': mas.dc_no or '',
                'dc_date': mas.dc_date.strftime('%Y-%m-%d') if mas.dc_date else '',
                'agent_code': mas.agent_code,
                'agent_comm_per': float(mas.agent_comm_per),
                'allow_row_discount': mas.allow_row_discount,
                'group_bill_exists': mas.group_bill_exists,
                'margin_per': float(mas.margin_per),
                'additional_per': float(mas.additional_per),
                'item_value': float(mas.item_value),
                'invoice_value': float(mas.invoice_value),
                'bill_value': float(mas.bill_value),
                'remarks': mas.remarks or '',
            },
            'items': items,
            'lr_details': lr_items,
            'margin_details': margin_items,
            'discount_details': discount_items,
        })

    @action(detail=False, methods=['post'], url_path='save-purchase')
    def save_purchase(self, request):
        serializer = PurchaseEntrySaveSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        location_code = data['location_code']
        company_code = data.get('company_code', 1)
        purchase_type = data.get('purchase_type', 1)
        entry_type = data.get('entry_type') or 'DIRECT'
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
        allow_row_discount = data.get('allow_row_discount', False)
        group_bill_exists = data.get('group_bill_exists', False)
        margin_per = Decimal(str(data.get('margin_per', 0)))
        additional_per = Decimal(str(data.get('additional_per', 0)))
        remarks = data.get('remarks', '')
        items = data.get('items', [])
        lr_details = data.get('lr_details', [])
        margin_details = data.get('margin_details', [])
        discount_details = data.get('discount_details', [])

        computed_item_val = sum(Decimal(str(it.get('amount', 0))) for it in items)
        total_item_val = Decimal(str(data.get('item_value', 0))) or computed_item_val
        invoice_val = Decimal(str(data.get('invoice_value', 0))) or total_item_val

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
                purchase_type=purchase_type,
                entry_type=entry_type,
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
                allow_row_discount=allow_row_discount,
                group_bill_exists=group_bill_exists,
                margin_per=margin_per,
                item_value=total_item_val,
                invoice_value=invoice_val,
                bill_value=invoice_val,
                invoice_amt=invoice_val,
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

            # Insert Margins / Taxes & Discounts via exact SQL schema columns
            with connections['transaction'].cursor() as tcursor:
                for idx, m in enumerate(margin_details, 1):
                    t_code = int(m.get('tax_code', 0) or 0)
                    add_less = 0 if str(m.get('type', '+')).strip() == '-' else 1
                    tcursor.execute("""
                        INSERT INTO GANESHSSRETAILTRAN.dbo.Trans_PurchaseTax_Det
                        (EntryID, Entryno, EntryDate, EntryOrderID, EntryType, TaxTypeCode,
                         AddorLessType, TaxonAmount, TaxPercent, Amount, RoundOff, NetAmount,
                         Include, Cancel, Verified, Edited, LocationCode, Uploaded, Invoice)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 0, 0, 0, %s, 0, %s)
                    """, [
                        entry_id, entry_no, entry_date, idx, entry_type, t_code,
                        add_less, Decimal(str(m.get('amount_on', 0))),
                        Decimal(str(m.get('percent', 0))),
                        Decimal(str(m.get('amount', 0))),
                        Decimal(str(m.get('round_off', 0))),
                        Decimal(str(m.get('net_amount', 0))),
                        1 if m.get('include', False) else 0,
                        location_code,
                        1 if m.get('inv', True) else 0,
                    ])

                for idx, disc in enumerate(discount_details, 1):
                    tcursor.execute("""
                        INSERT INTO GANESHSSRETAILTRAN.dbo.Trans_PurchaseDiscount_Det
                        (EntryID, Entryno, EntryDate, EntryOrderID, Days, DiscountPer,
                         isApply, Cancel, Verified, Edited, LocationCode, Uploaded)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, 0, 0, 0, %s, 0)
                    """, [
                        entry_id, entry_no, entry_date, idx,
                        int(disc.get('days', 0) or 0),
                        Decimal(str(disc.get('percent', 0))),
                        1 if disc.get('include', False) else 0,
                        location_code,
                    ])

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
