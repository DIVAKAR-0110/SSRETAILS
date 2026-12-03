from django.urls import include, path
from rest_framework.routers import DefaultRouter

from textile.views.Setup import (
    CommissionSetupViewSet,
    CounterSectionViewSet,
    DenominationSetupViewSet,
    LocationIncentiveViewSet,
    SalesPrefixViewSet,
    SalesReturnPrefixViewSet,
    SalesSetupViewSet,
    SalesUnaccountablePrefixViewSet,
    SchemeDefinitionViewSet,
    SettlementPrefixViewSet,
)

router = DefaultRouter()
router.register(r"setup/sales-setup", SalesSetupViewSet, basename="setup-sales-setup")
router.register(r"setup/sales-prefix", SalesPrefixViewSet, basename="setup-sales-prefix")
router.register(r"setup/sales-return-prefix", SalesReturnPrefixViewSet, basename="setup-sales-return-prefix")
router.register(r"setup/settlement-prefix", SettlementPrefixViewSet, basename="setup-settlement-prefix")
router.register(
    r"setup/sales-unaccountable-prefix",
    SalesUnaccountablePrefixViewSet,
    basename="setup-sales-unaccountable-prefix",
)
router.register(r"setup/scheme-definition", SchemeDefinitionViewSet, basename="setup-scheme-definition")
router.register(r"setup/employee-commission", CommissionSetupViewSet, basename="setup-employee-commission")
router.register(r"setup/counter-section", CounterSectionViewSet, basename="setup-counter-section")
router.register(r"setup/denomination-setup", DenominationSetupViewSet, basename="setup-denomination-setup")
router.register(r"setup/location-incentive", LocationIncentiveViewSet, basename="setup-location-incentive")

urlpatterns = [
    path("api/", include(router.urls)),
]
