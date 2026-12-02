from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.Reports.stock_lr_reports import (
    ItemHistoryReportViewSet,
    StockAsOnReportViewSet,
    TurnOverReportViewSet,
    LREntryReportViewSet,
    LRIssueReportViewSet,
    LRReceiptReportViewSet,
    LRPendingIssueReportViewSet,
    PurchaseLRComparisonReportViewSet,
)

router = DefaultRouter()
router.register(r'stock/item-history', ItemHistoryReportViewSet, basename='stock-item-history')
router.register(r'stock/stock-as-on', StockAsOnReportViewSet, basename='stock-as-on')
router.register(r'stock/turnover', TurnOverReportViewSet, basename='stock-turnover')
router.register(r'lr/entry-report', LREntryReportViewSet, basename='lr-entry-report')
router.register(r'lr/issue-report', LRIssueReportViewSet, basename='lr-issue-report')
router.register(r'lr/receipt-report', LRReceiptReportViewSet, basename='lr-receipt-report')
router.register(r'lr/pending-issue-report', LRPendingIssueReportViewSet, basename='lr-pending-issue-report')
router.register(r'lr/purchase-comparison', PurchaseLRComparisonReportViewSet, basename='lr-purchase-comparison')

urlpatterns = [
    path('', include(router.urls)),
]
