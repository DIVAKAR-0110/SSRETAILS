# backend/ssretails/test_stock_options_api.py
import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ssretails.settings')
django.setup()

from django.conf import settings
if 'testserver' not in settings.ALLOWED_HOSTS:
    settings.ALLOWED_HOSTS.append('testserver')
if '*' not in settings.ALLOWED_HOSTS:
    settings.ALLOWED_HOSTS.append('*')

from rest_framework.test import APIClient

client = APIClient()

endpoints = [
    ("Stock Check Clear - Query Status", "GET", "/api/stock-check-clear/query-status/?location_code=1", None),
    ("Stock Check Clear - Start Check", "POST", "/api/stock-check-clear/start-check/", {"location_code": 1, "action": "START"}),
    ("Stock Check - Next Entry No", "GET", "/api/stock-check/next-entry-no/?location_code=1", None),
    ("Stock Check - Barcode Lookup", "GET", "/api/stock-check/lookup-barcode/?barcode=TEST001&location_code=1", None),
    ("Stock Check - Filter Items", "GET", "/api/stock-check/filter-items/", None),
    ("Year Stock Check - Next Entry No", "GET", "/api/year-stock-check/next-entry-no/?location_code=1", None),
    ("Year Stock Check - Filter Stock", "GET", "/api/year-stock-check/filter-stock/?location_code=1", None),
    ("Stock Item Change - Query Items", "GET", "/api/stock-item-change/query-items/", None),
    ("Stock Merge - Query Attributes", "GET", "/api/stock-merge/query-attributes/?location_code=1", None),
    ("Apply Discount - Next Entry No", "GET", "/api/apply-discount/next-entry-no/?location_code=1", None),
    ("Apply Discount - Query Discount Items", "GET", "/api/apply-discount/query-discount-items/?supplier_code=1", None),
]

print("=== Running Stock Options Suite Endpoints Verification ===")
all_passed = True
for name, method, url, payload in endpoints:
    if method == "GET":
        res = client.get(url, HTTP_HOST='localhost')
    else:
        res = client.post(url, payload, format='json', HTTP_HOST='localhost')
    
    status_code = res.status_code
    data = res.data if hasattr(res, 'data') else res.content
    if status_code in (200, 201):
        print(f"[PASS] {name}: HTTP {status_code} -> {data}")
    else:
        print(f"[FAIL] {name}: HTTP {status_code} -> {data}")
        all_passed = False

if all_passed:
    print("\nALL STOCK OPTIONS SUITE ENDPOINTS VERIFIED SUCCESSFULLY!")
else:
    print("\nSOME ENDPOINTS FAILED!")
    sys.exit(1)
