# backend/ssretails/ssretails/URLS/Reports/sales.py
"""
URL Routing for Reports -> Sales Suite:
1. Bill Copy (Duplicate Bill Copy)
2. Loyalty Sales Report (Loyalty Discount)
3. Manual & Redemption Report
4. Daily Loyalty Report
5. Sales Approval Report
6. Sales Approval Return Report
7. Sales Approval Statement Report
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.Reports.sales_reports import (
    BillCopyReportViewSet,
    LoyaltySalesReportViewSet,
    ManualRedemptionReportViewSet,
    DailyLoyaltyReportViewSet,
    SalesApprovalReportViewSet,
    SalesApprovalReturnReportViewSet,
    SalesApprovalStatementReportViewSet,
)

router = DefaultRouter()
router.register(r'reports/sales/bill-copy', BillCopyReportViewSet, basename='report-bill-copy')
router.register(r'reports/sales/loyalty/sales', LoyaltySalesReportViewSet, basename='report-loyalty-sales')
router.register(r'reports/sales/loyalty/manual-redemption', ManualRedemptionReportViewSet, basename='report-loyalty-redemption')
router.register(r'reports/sales/loyalty/daily', DailyLoyaltyReportViewSet, basename='report-loyalty-daily')
router.register(r'reports/sales/approval/report', SalesApprovalReportViewSet, basename='report-sales-approval')
router.register(r'reports/sales/approval-return/report', SalesApprovalReturnReportViewSet, basename='report-sales-approval-return')
router.register(r'reports/sales/approval/statement', SalesApprovalStatementReportViewSet, basename='report-sales-approval-statement')

urlpatterns = [
    path('', include(router.urls)),
]
