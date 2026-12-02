# backend/ssretails/ssretails/URLS/transaction/stock_options.py
"""
URLs Layer: Stock Options Suite
Exposes routes for Stock Check Clear, Stock Check, Year Stock Check,
Stock Item Change, Stock Merge, and Apply Discount.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from textile.views.transaction.stock_options import (
    StockCheckClearViewSet,
    StockCheckViewSet,
    YearStockCheckViewSet,
    StockItemChangeViewSet,
    StockMergeViewSet,
    ApplyDiscountViewSet
)

router = DefaultRouter()
router.register(r'stock-check-clear', StockCheckClearViewSet, basename='stock-check-clear')
router.register(r'stock-check', StockCheckViewSet, basename='stock-check')
router.register(r'year-stock-check', YearStockCheckViewSet, basename='year-stock-check')
router.register(r'stock-item-change', StockItemChangeViewSet, basename='stock-item-change')
router.register(r'stock-merge', StockMergeViewSet, basename='stock-merge')
router.register(r'apply-discount', ApplyDiscountViewSet, basename='apply-discount')

urlpatterns = [
    path('api/', include(router.urls)),
]
