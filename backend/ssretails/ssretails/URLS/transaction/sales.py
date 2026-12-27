from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.transaction.sales import (
    SalesCancelViewSet,
    SalesReturnCancelViewSet,
    SalesDiscountLessViewSet,
    SalesCheckViewSet,
    SalesEntryViewSet,
)

router = DefaultRouter()
router.register(r'sales-cancel', SalesCancelViewSet, basename='sales-cancel')
router.register(r'sales-return-cancel', SalesReturnCancelViewSet, basename='sales-return-cancel')
router.register(r'sales-discount-less', SalesDiscountLessViewSet, basename='sales-discount-less')
router.register(r'sales-check', SalesCheckViewSet, basename='sales-check')
router.register(r'sales-entry', SalesEntryViewSet, basename='sales-entry')

urlpatterns = [
    path('api/sales/', include(router.urls)),
]
