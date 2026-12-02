from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.MIS.sales_analysis import MISSalesAnalysisViewSet
from textile.views.MIS.sectionwise_sales import MISSectionwiseSalesViewSet
from textile.views.MIS.sales_statement import MISSalesStatementViewSet
from textile.views.MIS.daywise_sales_graph import MISDaywiseSalesGraphViewSet
from textile.views.MIS.weekly_sales import MISWeeklySalesViewSet
from textile.views.MIS.stock_statement import MISStockStatementViewSet
from textile.views.MIS.stock_analysis import MISStockAnalysisViewSet
from textile.views.MIS.comparison_reports import MISComparisonReportViewSet
from textile.views.MIS.matrix_reports import MISMatrixReportViewSet
from textile.views.MIS.purchase_analysis import MISPurchaseAnalysisViewSet
from textile.views.MIS.ageing_liquidation import MISStockAgeingViewSet, MISSalesLiquidationViewSet
from textile.views.MIS.stock_comparison import MISStockComparisonViewSet
from textile.views.MIS.purchaseorder_analysis import MISPurchaseOrderAnalysisViewSet

router = DefaultRouter()
router.register(r"mis/sales-analysis", MISSalesAnalysisViewSet, basename="mis-sales-analysis")
router.register(r"mis/sectionwise-sales", MISSectionwiseSalesViewSet, basename="mis-sectionwise-sales")
router.register(r"mis/sales-statement", MISSalesStatementViewSet, basename="mis-sales-statement")
router.register(r"mis/daywise-sales-graph", MISDaywiseSalesGraphViewSet, basename="mis-daywise-sales-graph")
router.register(r"mis/weekly-sales", MISWeeklySalesViewSet, basename="mis-weekly-sales")
router.register(r"mis/stock-statement", MISStockStatementViewSet, basename="mis-stock-statement")
router.register(r"mis/stock-analysis", MISStockAnalysisViewSet, basename="mis-stock-analysis")
router.register(r"mis/comparison-reports", MISComparisonReportViewSet, basename="mis-comparison-reports")
router.register(r"mis/matrix-reports", MISMatrixReportViewSet, basename="mis-matrix-reports")
router.register(r"mis/purchase-analysis", MISPurchaseAnalysisViewSet, basename="mis-purchase-analysis")
router.register(r"mis/stock-ageing", MISStockAgeingViewSet, basename="mis-stock-ageing")
router.register(r"mis/sales-liquidation", MISSalesLiquidationViewSet, basename="mis-sales-liquidation")
router.register(r"mis/stock-comparison", MISStockComparisonViewSet, basename="mis-stock-comparison")
router.register(r"mis/purchaseorder-analysis", MISPurchaseOrderAnalysisViewSet, basename="mis-purchaseorder-analysis")

urlpatterns = [
    path("api/", include(router.urls)),
]
