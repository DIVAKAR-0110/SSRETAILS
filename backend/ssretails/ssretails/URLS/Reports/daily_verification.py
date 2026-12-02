from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.Reports.daily_verification_reports import (
    DayBookReportViewSet,
    CashBookReportViewSet,
    BankBookReportViewSet,
    PurchaseVerificationReportViewSet,
    TransactionHeadVerificationReportViewSet,
)

router = DefaultRouter()
router.register(r'reports/day-book', DayBookReportViewSet, basename='reports-day-book')
router.register(r'reports/cash-book', CashBookReportViewSet, basename='reports-cash-book')
router.register(r'reports/bank-book', BankBookReportViewSet, basename='reports-bank-book')
router.register(r'reports/purchase-verification', PurchaseVerificationReportViewSet, basename='reports-purchase-verification')
router.register(r'reports/transaction-verification', TransactionHeadVerificationReportViewSet, basename='reports-transaction-verification')

urlpatterns = [
    path('', include(router.urls)),
]
