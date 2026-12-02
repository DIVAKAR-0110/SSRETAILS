# backend/ssretails/ssretails/URLS/transaction/sales_approval.py
"""
URL Routing for Sales Approval Suite:
1. /api/sales-approval/sales-approval-cancel/
2. /api/sales-approval/sales-approval-return-cancel/
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from textile.views.transaction.sales_approval import (
    SalesApprovalCancelViewSet,
    SalesApprovalReturnCancelViewSet,
)

router = DefaultRouter()
router.register(r'sales-approval-cancel', SalesApprovalCancelViewSet, basename='sales-approval-cancel')
router.register(r'sales-approval-return-cancel', SalesApprovalReturnCancelViewSet, basename='sales-approval-return-cancel')

urlpatterns = [
    path('api/sales-approval/', include(router.urls)),
]
