# backend/ssretails/test_purchase_api.py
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
    ("Purchase Entry - Next Entry No", "/api/purchase-entry/next-entry-no/?location_code=1"),
    ("Purchase Entry - Barcode Lookup", "/api/purchase-entry/lookup-barcode/?barcode=TEST001"),
    ("Purchase Return - Next Entry No", "/api/purchase-return/next-entry-no/?location_code=1"),
    ("Purchase Return - Lookup Purchase Items", "/api/purchase-return/lookup-purchase-items/?purchase_no=PE-00001"),
    ("Debit Note - Next Entry No (Debit)", "/api/credit-debit-note/next-entry-no/?location_code=1&note_type=Debit"),
    ("Credit Note - Next Entry No (Credit)", "/api/credit-debit-note/next-entry-no/?location_code=1&note_type=Credit"),
    ("Rate Diff - Next Entry No (Rate Diff)", "/api/credit-debit-note/next-entry-no/?location_code=1&note_type=Rate%20Diff"),
    ("Festival Discount - Next Entry No", "/api/festival-discount/next-entry-no/?location_code=1"),
    ("Festival Discount - Barcode Lookup", "/api/festival-discount/lookup-barcode/?barcode=TEST001"),
]

print("=== Running Purchase Suite Endpoints Verification ===")
all_passed = True
for name, url in endpoints:
    res = client.get(url, HTTP_HOST='localhost')
    status_code = res.status_code
    data = res.data if hasattr(res, 'data') else res.content
    if status_code == 200:
        print(f"[PASS] {name}: HTTP {status_code} -> {data}")
    else:
        print(f"[FAIL] {name}: HTTP {status_code} -> {data}")
        all_passed = False

if all_passed:
    print("\nALL PURCHASE SUITE ENDPOINTS VERIFIED SUCCESSFULLY!")
else:
    print("\nSOME ENDPOINTS FAILED!")
    sys.exit(1)
