from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.Reports.analysis_reports import (
    CustomHeadAnalysisReportViewSet,
    DaywiseAnalysisReportViewSet,
    MonthwiseAnalysisReportViewSet,
    YearwiseAnalysisReportViewSet,
)

router = DefaultRouter()
router.register(r'reports/daywise-analysis', DaywiseAnalysisReportViewSet, basename='reports-daywise-analysis')
router.register(r'reports/monthwise-analysis', MonthwiseAnalysisReportViewSet, basename='reports-monthwise-analysis')
router.register(r'reports/yearwise-analysis', YearwiseAnalysisReportViewSet, basename='reports-yearwise-analysis')
router.register(r'reports/custom-head-analysis', CustomHeadAnalysisReportViewSet, basename='reports-custom-head-analysis')

urlpatterns = [
    path('api/', include(router.urls)),
]
