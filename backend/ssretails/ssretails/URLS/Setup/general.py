from django.urls import include, path
from rest_framework.routers import DefaultRouter

from textile.views.Setup import (
    CommonSetupViewSet,
    DateChangeViewSet,
    EntrySetupViewSet,
    ExportSetupViewSet,
    GeneralSetupViewSet,
    ItemCategorySetupViewSet,
    MasterExportSetupViewSet,
    OpeningBalanceViewSet,
    StockMergeSetupViewSet,
    UserRightsViewSet,
)

router = DefaultRouter()
router.register(r"setup/date-change", DateChangeViewSet, basename="setup-date-change")
router.register(r"setup/general-setup", GeneralSetupViewSet, basename="setup-general-setup")
router.register(r"setup/common-setup", CommonSetupViewSet, basename="setup-common-setup")
router.register(r"setup/opening-balance", OpeningBalanceViewSet, basename="setup-opening-balance")
router.register(r"setup/user-rights", UserRightsViewSet, basename="setup-user-rights")
router.register(r"setup/item-category", ItemCategorySetupViewSet, basename="setup-item-category")
router.register(r"setup/entry-setup", EntrySetupViewSet, basename="setup-entry-setup")
router.register(r"setup/export-setup", ExportSetupViewSet, basename="setup-export-setup")
router.register(r"setup/stock-merge-setup", StockMergeSetupViewSet, basename="setup-stock-merge-setup")
router.register(r"setup/master-export-setup", MasterExportSetupViewSet, basename="setup-master-export-setup")

urlpatterns = [
    path("api/", include(router.urls)),
]
