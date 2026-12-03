from django.urls import include, path
from rest_framework.routers import DefaultRouter

from textile.views.Tools import (
    BackupDatabaseViewSet,
    CityMergeViewSet,
    DbConversionViewSet,
    DenominationToolViewSet,
    ExceptionsViewSet,
    EXEVersionViewSet,
    HoleCodeUpdateViewSet,
    IndexUpdationViewSet,
    ItemChangeViewSet,
    OfflineCreationViewSet,
    OfflineSystemMasterViewSet,
    PasswordChangeViewSet,
    PayModeChangeViewSet,
    PortMappingViewSet,
    SMSViewSet,
    StructureCheckViewSet,
)

router = DefaultRouter()
router.register(r"tools/item-change", ItemChangeViewSet, basename="tools-item-change")
router.register(r"tools/city-merge", CityMergeViewSet, basename="tools-city-merge")
router.register(r"tools/port-mapping", PortMappingViewSet, basename="tools-port-mapping")
router.register(r"tools/sms", SMSViewSet, basename="tools-sms")
router.register(r"tools/password-change", PasswordChangeViewSet, basename="tools-password-change")
router.register(r"tools/exceptions", ExceptionsViewSet, basename="tools-exceptions")
router.register(r"tools/pay-mode-change", PayModeChangeViewSet, basename="tools-pay-mode-change")
router.register(r"tools/denomination", DenominationToolViewSet, basename="tools-denomination")
router.register(r"tools/db-conversion", DbConversionViewSet, basename="tools-db-conversion")
router.register(r"tools/hole-code-update", HoleCodeUpdateViewSet, basename="tools-hole-code-update")
router.register(r"tools/structure-check", StructureCheckViewSet, basename="tools-structure-check")
router.register(r"tools/backup-database", BackupDatabaseViewSet, basename="tools-backup-database")
router.register(r"tools/index-updation", IndexUpdationViewSet, basename="tools-index-updation")
router.register(r"tools/offline-creation", OfflineCreationViewSet, basename="tools-offline-creation")
router.register(r"tools/offline-system-master", OfflineSystemMasterViewSet, basename="tools-offline-system-master")
router.register(r"tools/exe-version", EXEVersionViewSet, basename="tools-exe-version")

urlpatterns = [
    path("api/", include(router.urls)),
]
