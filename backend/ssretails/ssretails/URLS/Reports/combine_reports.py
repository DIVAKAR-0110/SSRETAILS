from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.Reports.combine_reports import (
    CombineGroupBalanceReportViewSet,
    CombineLedgerReportViewSet,
    CombineMonthwiseReportViewSet,
    CombineTrialBalanceReportViewSet,
    CompanyConsolidateReportViewSet,
)
from textile.views.Reports.master_combine_reports import (
    AgentForTransactionHeadViewSet,
    CombineGroupLedgerReportViewSet,
    CombineTPLBalanceReportViewSet,
    GroupTransactionHeadListViewSet,
)

router = DefaultRouter()
router.register(r'reports/combine-group-balance', CombineGroupBalanceReportViewSet, basename='reports-combine-group-balance')
router.register(r'reports/combine-ledger', CombineLedgerReportViewSet, basename='reports-combine-ledger')
router.register(r'reports/combine-monthwise', CombineMonthwiseReportViewSet, basename='reports-combine-monthwise')
router.register(r'reports/company-consolidate', CompanyConsolidateReportViewSet, basename='reports-company-consolidate')
router.register(r'reports/combine-trial-balance', CombineTrialBalanceReportViewSet, basename='reports-combine-trial-balance')
router.register(r'reports/combine-group-ledger', CombineGroupLedgerReportViewSet, basename='reports-combine-group-ledger')
router.register(r'reports/combine-tpl-balance', CombineTPLBalanceReportViewSet, basename='reports-combine-tpl-balance')
router.register(r'reports/group-transaction-head-list', GroupTransactionHeadListViewSet, basename='reports-group-transaction-head-list')
router.register(r'reports/agent-transaction-head', AgentForTransactionHeadViewSet, basename='reports-agent-transaction-head')

urlpatterns = [
    path('api/', include(router.urls)),
]
