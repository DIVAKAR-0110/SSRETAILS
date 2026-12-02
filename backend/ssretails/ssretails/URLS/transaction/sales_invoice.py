# backend/ssretails/ssretails/URLS/transaction/sales_invoice.py
"""
URL Routing for Sales Invoice Suite:
1. /api/sales-invoice/sales-invoice/
2. /api/sales-invoice/sales-invoice-edit/
3. /api/sales-invoice/sales-invoice-return/
4. /api/sales-invoice/sales-invoice-cancel/
5. /api/sales-invoice/sales-invoice-return-cancel/
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.transaction.sales_invoice import (
    SalesInvoiceViewSet,
    SalesInvoiceEditViewSet,
    SalesInvoiceReturnViewSet,
    SalesInvoiceCancelViewSet,
    SalesInvoiceReturnCancelViewSet,
)

router = DefaultRouter()
router.register(r'sales-invoice', SalesInvoiceViewSet, basename='sales-invoice')
router.register(r'sales-invoice-edit', SalesInvoiceEditViewSet, basename='sales-invoice-edit')
router.register(r'sales-invoice-return', SalesInvoiceReturnViewSet, basename='sales-invoice-return')
router.register(r'sales-invoice-cancel', SalesInvoiceCancelViewSet, basename='sales-invoice-cancel')
router.register(r'sales-invoice-return-cancel', SalesInvoiceReturnCancelViewSet, basename='sales-invoice-return-cancel')

urlpatterns = [
    path('api/sales-invoice/', include(router.urls)),
]
