# backend/ssretails/ssretails/URLS/Reports/statements.py
"""
URL Routing for Reports -> Sales -> Statements Suite (17 Components):
Part 1 (8 Components):
1. Multi-View (SPMULTIVIEW)
2. Consolidate Counter Bill
3. Consolidate System Bill
4. Sales Multi-Column
5. Total Sales
6. Date-Wise Sales Register
7. Section-Wise Sales
8. Daily Sales

Part 2 (9 Components):
9. Counter-Section Sales 1
10. Day-wise Profit
11. Floor-wise sales
12. Combined Sales Report
13. Status Statement
14. Employee Target Report
15. Profit/Loss Report
16. Monthwise Sales
17. Bill Reference
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.Reports.sales_statements import (
    MultiViewReportViewSet,
    ConsolidateCounterBillReportViewSet,
    ConsolidateSystemBillReportViewSet,
    SalesMultiColumnReportViewSet,
    TotalSalesReportViewSet,
    DateWiseSalesRegisterViewSet,
    SectionWiseSalesReportViewSet,
    DailySalesReportViewSet,
    CounterSectionSalesReportViewSet,
    DaywiseProfitReportViewSet,
    FloorWiseSalesSummaryReportViewSet,
    CombinedSummaryReportViewSet,
    StatusReportViewSet,
    EmployeeTargetReportViewSet,
    ProfitLossReportViewSet,
    MonthwiseSalesReportViewSet,
    BillWiseReferenceReportViewSet,
)

router = DefaultRouter()
# Part 1
router.register(r'reports/sales/statements/multi-view', MultiViewReportViewSet, basename='report-multi-view')
router.register(r'reports/sales/statements/consolidate-counter-bill', ConsolidateCounterBillReportViewSet, basename='report-consolidate-counter-bill')
router.register(r'reports/sales/statements/consolidate-system-bill', ConsolidateSystemBillReportViewSet, basename='report-consolidate-system-bill')
router.register(r'reports/sales/statements/multi-column', SalesMultiColumnReportViewSet, basename='report-sales-multi-column')
router.register(r'reports/sales/statements/total-sales', TotalSalesReportViewSet, basename='report-total-sales')
router.register(r'reports/sales/statements/datewise-register', DateWiseSalesRegisterViewSet, basename='report-datewise-register')
router.register(r'reports/sales/statements/sectionwise-sales', SectionWiseSalesReportViewSet, basename='report-sectionwise-sales')
router.register(r'reports/sales/statements/daily-sales', DailySalesReportViewSet, basename='report-daily-sales')

# Part 2
router.register(r'reports/sales/statements/counter-section-sales', CounterSectionSalesReportViewSet, basename='report-counter-section-sales')
router.register(r'reports/sales/statements/daywise-profit', DaywiseProfitReportViewSet, basename='report-daywise-profit')
router.register(r'reports/sales/statements/floorwise-sales', FloorWiseSalesSummaryReportViewSet, basename='report-floorwise-sales')
router.register(r'reports/sales/statements/combined-summary', CombinedSummaryReportViewSet, basename='report-combined-summary')
router.register(r'reports/sales/statements/status-report', StatusReportViewSet, basename='report-status-report')
router.register(r'reports/sales/statements/employee-target', EmployeeTargetReportViewSet, basename='report-employee-target')
router.register(r'reports/sales/statements/profit-loss', ProfitLossReportViewSet, basename='report-profit-loss')
router.register(r'reports/sales/statements/monthwise-sales', MonthwiseSalesReportViewSet, basename='report-monthwise-sales')
router.register(r'reports/sales/statements/bill-wise-reference', BillWiseReferenceReportViewSet, basename='report-bill-wise-reference')

urlpatterns = [
    path('', include(router.urls)),
]
