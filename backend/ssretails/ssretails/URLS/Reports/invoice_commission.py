# backend/ssretails/ssretails/URLS/Reports/invoice_commission.py
"""
URL Routing for Reports -> Sales -> Invoice & Commission Reports (11 Components)
Invoice:
1. Sales Invoice
2. Sales Invoice Return
3. Sales Invoice Tax Report
4. Sales Invoice Return Tax Report
5. Sales Invoice Statement
6. Sales Manufacture Invoice

Commission:
7. Employee Commission (Product Master Based)
8. Fixed Commission Report
9. Sectionwise Commission Report
10. New Commission Report
11. Employee Commission Preparation
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.Reports.invoice_commission_reports import (
    SalesInvoiceReportViewSet,
    SalesInvoiceReturnReportViewSet,
    SalesInvoiceTaxReportViewSet,
    SalesInvoiceReturnTaxReportViewSet,
    SalesInvoiceStatementReportViewSet,
    SalesManufactureInvoiceReportViewSet,
    EmployeeCommissionReportViewSet,
    FixedCommissionReportViewSet,
    SectionwiseCommissionReportViewSet,
    NewCommissionReportViewSet,
    EmployeeCommissionPreparationViewSet,
)

router = DefaultRouter()
# Invoice Reports
router.register(r'reports/sales/invoice/sales-invoice', SalesInvoiceReportViewSet, basename='report-invoice-sales')
router.register(r'reports/sales/invoice/sales-invoice-return', SalesInvoiceReturnReportViewSet, basename='report-invoice-sales-return')
router.register(r'reports/sales/invoice/sales-invoice-tax', SalesInvoiceTaxReportViewSet, basename='report-invoice-sales-tax')
router.register(r'reports/sales/invoice/sales-invoice-return-tax', SalesInvoiceReturnTaxReportViewSet, basename='report-invoice-sales-return-tax')
router.register(r'reports/sales/invoice/statement', SalesInvoiceStatementReportViewSet, basename='report-invoice-statement')
router.register(r'reports/sales/invoice/manufacture', SalesManufactureInvoiceReportViewSet, basename='report-invoice-manufacture')

# Commission Reports
router.register(r'reports/sales/commission/employee', EmployeeCommissionReportViewSet, basename='report-commission-employee')
router.register(r'reports/sales/commission/fixed', FixedCommissionReportViewSet, basename='report-commission-fixed')
router.register(r'reports/sales/commission/sectionwise', SectionwiseCommissionReportViewSet, basename='report-commission-sectionwise')
router.register(r'reports/sales/commission/new', NewCommissionReportViewSet, basename='report-commission-new')
router.register(r'reports/sales/commission/preparation', EmployeeCommissionPreparationViewSet, basename='report-commission-preparation')

urlpatterns = [
    path('api/', include(router.urls)),
]
