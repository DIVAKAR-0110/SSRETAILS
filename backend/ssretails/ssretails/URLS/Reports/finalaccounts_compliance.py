from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.Reports.finalaccounts_compliance_reports import (
    FinalAccountsReportViewSet,
    SeasonHeadReportViewSet,
    CFormPreparationReportViewSet,
    CFormPrintReportViewSet,
    VATReportViewSet,
)

router = DefaultRouter()
router.register(r'reports/final-accounts', FinalAccountsReportViewSet, basename='reports-final-accounts')
router.register(r'reports/season-head', SeasonHeadReportViewSet, basename='reports-season-head')
router.register(r'reports/cform-preparation', CFormPreparationReportViewSet, basename='reports-cform-preparation')
router.register(r'reports/cform-print', CFormPrintReportViewSet, basename='reports-cform-print')
router.register(r'reports/vat-report', VATReportViewSet, basename='reports-vat-report')

urlpatterns = [
    path('', include(router.urls)),
]
