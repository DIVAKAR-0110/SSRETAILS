from django.urls import include, path
from rest_framework.routers import DefaultRouter

from textile.views.Setup import (
    AccountsImportViewSet,
    BulkSalesSetupViewSet,
    CFormSetupViewSet,
    EmployeeMappingSetupViewSet,
    ExportToAccountsViewSet,
    LRSetupViewSet,
    MasterExportDataViewSet,
    MasterImportDataViewSet,
    PaymentSetupViewSet,
    ProductIncentiveSetupViewSet,
    StockTakingSetupViewSet,
)

router = DefaultRouter()
router.register(r"setup/product-incentive", ProductIncentiveSetupViewSet, basename="setup-product-incentive")
router.register(r"setup/employee-mapping", EmployeeMappingSetupViewSet, basename="setup-employee-mapping")
router.register(r"setup/bulk-sales", BulkSalesSetupViewSet, basename="setup-bulk-sales")
router.register(r"setup/lr-setup", LRSetupViewSet, basename="setup-lr-setup")
router.register(r"setup/master-export", MasterExportDataViewSet, basename="setup-master-export")
router.register(r"setup/master-import", MasterImportDataViewSet, basename="setup-master-import")
router.register(r"setup/stock-taking", StockTakingSetupViewSet, basename="setup-stock-taking")
router.register(r"setup/payment-setup", PaymentSetupViewSet, basename="setup-payment-setup")
router.register(r"setup/export-to-accounts", ExportToAccountsViewSet, basename="setup-export-to-accounts")
router.register(r"setup/c-form", CFormSetupViewSet, basename="setup-c-form")
router.register(r"setup/accounts-import", AccountsImportViewSet, basename="setup-accounts-import")

urlpatterns = [
    path("api/", include(router.urls)),
]
