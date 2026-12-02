from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.Reports.payment_stock_festival_reports import (
    SupplierPaymentReportViewSet,
    PaymentPendingReportViewSet,
    ChequePrintingReportViewSet,
    YearStockReportViewSet,
    StockCheckReportViewSet,
    FestivalReportViewSet,
    FestivalProfitLossReportViewSet,
    FestivalStatementReportViewSet,
)

router = DefaultRouter()
router.register(r"reports/payment-stock-festival/supplier-payment", SupplierPaymentReportViewSet, basename="rpt-supplier-payment")
router.register(r"reports/payment-stock-festival/payment-pending", PaymentPendingReportViewSet, basename="rpt-payment-pending")
router.register(r"reports/payment-stock-festival/cheque-printing", ChequePrintingReportViewSet, basename="rpt-cheque-printing")
router.register(r"reports/payment-stock-festival/year-stock", YearStockReportViewSet, basename="rpt-year-stock")
router.register(r"reports/payment-stock-festival/stock-check", StockCheckReportViewSet, basename="rpt-stock-check")
router.register(r"reports/payment-stock-festival/festival-summary", FestivalReportViewSet, basename="rpt-festival-summary")
router.register(r"reports/payment-stock-festival/festival-profit-loss", FestivalProfitLossReportViewSet, basename="rpt-festival-profit-loss")
router.register(r"reports/payment-stock-festival/festival-statement", FestivalStatementReportViewSet, basename="rpt-festival-statement")

urlpatterns = [
    path("api/", include(router.urls)),
]
