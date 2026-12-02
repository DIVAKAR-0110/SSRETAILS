from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.Reports.supplier_payment_reports import (
    AddressPrintViewSet,
    ChequeCancelReportViewSet,
    CompanywisePendingReportViewSet,
    GeneralChequeListReportViewSet,
    SupplierChequePrintingViewSet,
    SupplierPaymentDetailsViewSet,
    SupplierPaymentGroupListViewSet,
    SupplierPaymentPendingViewSet,
    SupplierPaymentSlipPrintViewSet,
)

router = DefaultRouter()
router.register(r'reports/supplier-cheque-printing', SupplierChequePrintingViewSet, basename='reports-supplier-cheque-printing')
router.register(r'reports/general-cheque-list', GeneralChequeListReportViewSet, basename='reports-general-cheque-list')
router.register(r'reports/supplier-payment-slip', SupplierPaymentSlipPrintViewSet, basename='reports-supplier-payment-slip')
router.register(r'reports/supplier-payment-pending', SupplierPaymentPendingViewSet, basename='reports-supplier-payment-pending')
router.register(r'reports/address-print', AddressPrintViewSet, basename='reports-address-print')
router.register(r'reports/supplier-payment-group-list', SupplierPaymentGroupListViewSet, basename='reports-supplier-payment-group-list')
router.register(r'reports/supplier-payment-details', SupplierPaymentDetailsViewSet, basename='reports-supplier-payment-details')
router.register(r'reports/cheque-cancel', ChequeCancelReportViewSet, basename='reports-cheque-cancel')
router.register(r'reports/companywise-pending', CompanywisePendingReportViewSet, basename='reports-companywise-pending')

urlpatterns = [
    path('api/', include(router.urls)),
]
