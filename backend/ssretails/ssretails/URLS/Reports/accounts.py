from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.Reports.accounts_reports import (
    PartywiseStatementReportViewSet,
    TrialBalanceReportViewSet,
    LedgerReportViewSet,
    AllLedgerReportViewSet,
)

router = DefaultRouter()
router.register(r'accounts/partywise-statement', PartywiseStatementReportViewSet, basename='accounts-partywise-statement')
router.register(r'accounts/trial-balance', TrialBalanceReportViewSet, basename='accounts-trial-balance')
router.register(r'accounts/ledger-report', LedgerReportViewSet, basename='accounts-ledger-report')
router.register(r'accounts/all-ledger-report', AllLedgerReportViewSet, basename='accounts-all-ledger-report')

urlpatterns = [
    path('', include(router.urls)),
]
