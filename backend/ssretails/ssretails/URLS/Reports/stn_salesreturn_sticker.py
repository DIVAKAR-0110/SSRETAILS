from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.Reports.stn_salesreturn_sticker_reports import (
    StockTransferReportViewSet,
    STNDocumentReportViewSet,
    StockInwardVerificationReportViewSet,
    ManualStockTransferReportViewSet,
    ReturnBillCopyReportViewSet,
    SalesReturnBillWiseReportViewSet,
    SalesReturnRegisterReportViewSet,
    SalesReturnVerificationReportViewSet,
    StickerPrintingReportViewSet,
    EmployeeStickerReportViewSet,
)

router = DefaultRouter()
router.register(r'stn/stock-transfer', StockTransferReportViewSet, basename='stn-stock-transfer')
router.register(r'stn/stn-document', STNDocumentReportViewSet, basename='stn-document')
router.register(r'stn/stock-inward-verification', StockInwardVerificationReportViewSet, basename='stn-inward-verification')
router.register(r'stn/manual-stock-transfer', ManualStockTransferReportViewSet, basename='stn-manual-transfer')
router.register(r'sales-return/bill-copy', ReturnBillCopyReportViewSet, basename='sales-return-bill-copy')
router.register(r'sales-return/bill-wise', SalesReturnBillWiseReportViewSet, basename='sales-return-bill-wise')
router.register(r'sales-return/register', SalesReturnRegisterReportViewSet, basename='sales-return-register')
router.register(r'sales-return/verification', SalesReturnVerificationReportViewSet, basename='sales-return-verification')
router.register(r'sticker/sticker-printing', StickerPrintingReportViewSet, basename='sticker-printing')
router.register(r'sticker/employee-sticker', EmployeeStickerReportViewSet, basename='employee-sticker')

urlpatterns = [
    path('', include(router.urls)),
]
