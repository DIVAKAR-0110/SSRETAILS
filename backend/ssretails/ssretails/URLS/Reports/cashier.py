from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.Reports.cashier_reports import (
    SettlementDocumentReportViewSet,
    UnSettledSalesBillReportViewSet,
    CashierWiseReportViewSet,
    SettlementBillCopyReportViewSet,
    SettlementSalesReportViewSet,
    ManualVoucherBillCopyReportViewSet,
    ManualVoucherReportViewSet,
    SalesVsSettlementReportViewSet,
    BalanceSettlementReportViewSet,
    SettlementAbstractionReportViewSet,
)

router = DefaultRouter()
router.register(r'settlement-document', SettlementDocumentReportViewSet, basename='cashier-settlement-document')
router.register(r'unsettled-sales-bill', UnSettledSalesBillReportViewSet, basename='cashier-unsettled-sales-bill')
router.register(r'cashier-wise', CashierWiseReportViewSet, basename='cashier-cashier-wise')
router.register(r'settlement-bill-copy', SettlementBillCopyReportViewSet, basename='cashier-settlement-bill-copy')
router.register(r'settlement-sales', SettlementSalesReportViewSet, basename='cashier-settlement-sales')
router.register(r'manual-voucher-bill-copy', ManualVoucherBillCopyReportViewSet, basename='cashier-manual-voucher-bill-copy')
router.register(r'manual-voucher', ManualVoucherReportViewSet, basename='cashier-manual-voucher')
router.register(r'sales-vs-settlement', SalesVsSettlementReportViewSet, basename='cashier-sales-vs-settlement')
router.register(r'balance-settlement', BalanceSettlementReportViewSet, basename='cashier-balance-settlement')
router.register(r'settlement-abstraction', SettlementAbstractionReportViewSet, basename='cashier-settlement-abstraction')

urlpatterns = [
    path('', include(router.urls)),
]
