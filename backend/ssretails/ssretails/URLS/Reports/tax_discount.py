# backend/ssretails/ssretails/URLS/Reports/tax_discount.py
"""
URL Routing for Reports -> Sales -> Tax & Discount Reports (11 Components)
Tax:
1. E-Sales (SPESALESREPORT)
2. Taxwise
3. Counter-Wise Tax Sales
4. Product Wise Sales Tax Report
5. Month Wise Sales Tax Report
6. GST Tax Report
7. GST R1 Report
8. eINVOICE BILL

Discount:
9. Sales Discount
10. Final Discount
11. Discount Verification Report
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.Reports.tax_discount_reports import (
    ESalesReportViewSet,
    TaxwiseSalesReportViewSet,
    CounterwiseTaxReportViewSet,
    ProductwiseTaxReportViewSet,
    MonthwiseTaxReportViewSet,
    GSTTaxReportViewSet,
    GSTR1ReportViewSet,
    EInvoiceBillReportViewSet,
    SalesDiscountReportViewSet,
    FinalDiscountReportViewSet,
    DiscountVerificationReportViewSet,
)

router = DefaultRouter()
# Tax Reports
router.register(r'reports/sales/tax/e-sales', ESalesReportViewSet, basename='report-tax-e-sales')
router.register(r'reports/sales/tax/taxwise', TaxwiseSalesReportViewSet, basename='report-tax-taxwise')
router.register(r'reports/sales/tax/counterwise-tax', CounterwiseTaxReportViewSet, basename='report-tax-counterwise')
router.register(r'reports/sales/tax/productwise-tax', ProductwiseTaxReportViewSet, basename='report-tax-productwise')
router.register(r'reports/sales/tax/monthwise-tax', MonthwiseTaxReportViewSet, basename='report-tax-monthwise')
router.register(r'reports/sales/tax/gst-tax', GSTTaxReportViewSet, basename='report-tax-gst')
router.register(r'reports/sales/tax/gst-r1', GSTR1ReportViewSet, basename='report-tax-gst-r1')
router.register(r'reports/sales/tax/einvoice', EInvoiceBillReportViewSet, basename='report-tax-einvoice')

# Discount Reports
router.register(r'reports/sales/discount/sales-discount', SalesDiscountReportViewSet, basename='report-discount-sales')
router.register(r'reports/sales/discount/final-discount', FinalDiscountReportViewSet, basename='report-discount-final')
router.register(r'reports/sales/discount/verification', DiscountVerificationReportViewSet, basename='report-discount-verification')

urlpatterns = [
    path('', include(router.urls)),
]
