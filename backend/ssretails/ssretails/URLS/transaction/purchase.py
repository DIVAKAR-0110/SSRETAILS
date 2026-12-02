# backend/ssretails/ssretails/URLS/transaction/purchase.py
"""
URLs Layer: Purchase Suite
Exposes routes for Purchase Entry, Purchase Return,
Credit/Debit/Rate Difference, and Festival Offer/Bit Conversion.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.transaction.purchase import (
    PurchaseEntryViewSet,
    PurchaseReturnViewSet,
    CreditDebitNoteViewSet,
    FestivalDiscountViewSet,
)

router = DefaultRouter()
router.register(r'purchase-entry', PurchaseEntryViewSet, basename='purchase-entry')
router.register(r'purchase-return', PurchaseReturnViewSet, basename='purchase-return')
router.register(r'credit-debit-note', CreditDebitNoteViewSet, basename='credit-debit-note')
router.register(r'festival-discount', FestivalDiscountViewSet, basename='festival-discount')

urlpatterns = [
    path('api/', include(router.urls)),
]
