from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.Reports.inventory_other_reports import (
    PurchaseOrderReportViewSet,
    PurchaseOrderPendingReportViewSet,
    PurchaseInwardReportViewSet,
    StockAdjustmentReportViewSet,
    JobWorkIssueReportViewSet,
    CashBalanceReportViewSet,
    CourierReportViewSet,
    CashCounterSummaryReportViewSet,
    DailyExpenseReportViewSet,
    ProductROLReportViewSet,
    CustomerSupplierReportViewSet,
)

router = DefaultRouter()
router.register(r"reports/inventory-other/purchase-order", PurchaseOrderReportViewSet, basename="rpt-po")
router.register(r"reports/inventory-other/purchase-order-pending", PurchaseOrderPendingReportViewSet, basename="rpt-po-pending")
router.register(r"reports/inventory-other/purchase-inward", PurchaseInwardReportViewSet, basename="rpt-purchase-inward")
router.register(r"reports/inventory-other/stock-adjustment", StockAdjustmentReportViewSet, basename="rpt-stock-adjustment")
router.register(r"reports/inventory-other/job-work-issue", JobWorkIssueReportViewSet, basename="rpt-job-work-issue")
router.register(r"reports/inventory-other/cash-balance", CashBalanceReportViewSet, basename="rpt-cash-balance")
router.register(r"reports/inventory-other/courier", CourierReportViewSet, basename="rpt-courier")
router.register(r"reports/inventory-other/cash-counter-summary", CashCounterSummaryReportViewSet, basename="rpt-cash-counter-summary")
router.register(r"reports/inventory-other/daily-expense", DailyExpenseReportViewSet, basename="rpt-daily-expense")
router.register(r"reports/inventory-other/product-rol", ProductROLReportViewSet, basename="rpt-product-rol")
router.register(r"reports/inventory-other/customer-supplier", CustomerSupplierReportViewSet, basename="rpt-customer-supplier")

urlpatterns = [
    path("api/", include(router.urls)),
]
