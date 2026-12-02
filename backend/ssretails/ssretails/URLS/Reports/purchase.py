# backend/ssretails/ssretails/URLS/Reports/purchase.py
"""
URL Routing for Reports -> Purchase (10 Components)
1. Purchase
2. Purchase Return
3. Purchase / Purchase Return Taxwise
4. Credit / Debit / RateDiff
5. Credit / Debit / RateDiff Summary
6. Purchase Summary
7. Purchase Analysis Document
8. Purchase Statement
9. Bill Pass Report
10. Purchase Due Date Summary
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.Reports.purchase_reports import (
    PurchaseReportViewSet,
    PurchaseReturnReportViewSet,
    PurchaseTaxwiseReportViewSet,
    CreditDebitRateDiffReportViewSet,
    CreditDebitRateDiffSummaryReportViewSet,
    PurchaseSummaryReportViewSet,
    PurchaseAnalysisReportViewSet,
    PurchaseStatementReportViewSet,
    BillPassReportViewSet,
    PurchaseDueDateSummaryReportViewSet,
)

router = DefaultRouter()
router.register(r'reports/purchase/purchase-report', PurchaseReportViewSet, basename='report-purchase')
router.register(r'reports/purchase/purchase-return', PurchaseReturnReportViewSet, basename='report-purchase-return')
router.register(r'reports/purchase/taxwise', PurchaseTaxwiseReportViewSet, basename='report-purchase-taxwise')
router.register(r'reports/purchase/credit-debit-ratediff', CreditDebitRateDiffReportViewSet, basename='report-purchase-credit-debit-ratediff')
router.register(r'reports/purchase/credit-debit-ratediff-summary', CreditDebitRateDiffSummaryReportViewSet, basename='report-purchase-credit-debit-ratediff-summary')
router.register(r'reports/purchase/purchase-summary', PurchaseSummaryReportViewSet, basename='report-purchase-summary')
router.register(r'reports/purchase/purchase-analysis', PurchaseAnalysisReportViewSet, basename='report-purchase-analysis')
router.register(r'reports/purchase/purchase-statement', PurchaseStatementReportViewSet, basename='report-purchase-statement')
router.register(r'reports/purchase/bill-pass', BillPassReportViewSet, basename='report-purchase-bill-pass')
router.register(r'reports/purchase/due-date-summary', PurchaseDueDateSummaryReportViewSet, basename='report-purchase-due-date-summary')

urlpatterns = [
    path('api/', include(router.urls)),
]
