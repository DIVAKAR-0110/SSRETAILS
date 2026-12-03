from django.urls import include, path
from rest_framework.routers import DefaultRouter

from textile.views.Setup import (
    BarcodePrintOldSetupViewSet,
    BarcodePrintSetupViewSet,
    BarcodeSetupViewSet,
    CostEncryptionViewSet,
    MarginSetupViewSet,
    PurchaseEntryNoViewSet,
    PurchaseGroupEntryNoViewSet,
    PurchaseSetupViewSet,
)

router = DefaultRouter()
router.register(r"setup/purchase-setup", PurchaseSetupViewSet, basename="setup-purchase-setup")
router.register(r"setup/purchase-entry-no", PurchaseEntryNoViewSet, basename="setup-purchase-entry-no")
router.register(r"setup/purchase-group-entry-no", PurchaseGroupEntryNoViewSet, basename="setup-purchase-group-entry-no")
router.register(r"setup/cost-encryption", CostEncryptionViewSet, basename="setup-cost-encryption")
router.register(r"setup/barcode-setup", BarcodeSetupViewSet, basename="setup-barcode-setup")
router.register(r"setup/barcode-print", BarcodePrintSetupViewSet, basename="setup-barcode-print")
router.register(r"setup/barcode-print-old", BarcodePrintOldSetupViewSet, basename="setup-barcode-print-old")
router.register(r"setup/margin", MarginSetupViewSet, basename="setup-margin")

urlpatterns = [
    path("api/", include(router.urls)),
]
