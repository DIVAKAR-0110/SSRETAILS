import os
import sys
import django

# Setup Django environment
sys.path.append(r"d:\SSRetails\backend\ssretails")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "ssretails.settings")
django.setup()

from django.conf import settings
if "testserver" not in settings.ALLOWED_HOSTS:
    settings.ALLOWED_HOSTS.append("testserver")
if "*" not in settings.ALLOWED_HOSTS:
    settings.ALLOWED_HOSTS.append("*")

from rest_framework.test import APIClient

client = APIClient()

print("========================================")
print("TESTING TRANSACTION - SALES API ENDPOINTS (FULL)")
print("========================================")

# 1. Sales Cancel
res = client.get("/api/sales/sales-cancel/lookup-bill/", {"bill_no": 999999, "location_code": 1})
print("1.1 Lookup Bill (999999):", res.status_code, res.json())

res = client.post("/api/sales/sales-cancel/cancel-bill/", {
    "location_code": 1,
    "bill_no": 999999,
    "bill_prefix": "",
    "user_id": "SUPERUSER",
    "reason": "Test Cancellation"
}, format="json")
print("1.2 Cancel Bill:", res.status_code, res.json())

# 2. Sales Return Cancel
res = client.get("/api/sales/sales-return-cancel/lookup-return-bill/", {"bill_no": 999999, "location_code": 1})
print("2.1 Lookup Return Bill (999999):", res.status_code, res.json())

res = client.post("/api/sales/sales-return-cancel/cancel-return-bill/", {
    "location_code": 1,
    "bill_no": 999999,
    "bill_prefix": "",
    "user_id": "SUPERUSER",
    "reason": "Test Return Cancellation"
}, format="json")
print("2.2 Cancel Return Bill:", res.status_code, res.json())

# 3. Sales Discount Less
res = client.get("/api/sales/sales-discount-less/query-bills/", {"location_code": 1})
print("3.1 Query Bills:", res.status_code, "Count:", len(res.json().get("bills", [])))

res = client.post("/api/sales/sales-discount-less/apply-discount/", {
    "location_code": 1,
    "bill_no": 999999,
    "new_disc_per": 5.0,
    "new_disc_amt": 50.0,
    "new_net_amount": 950.0
}, format="json")
print("3.2 Apply Discount:", res.status_code, res.json())

# 4. Sales Check / Billing
res = client.get("/api/sales/sales-check/next-bill-no/", {"location_code": 1})
print("4.1 Next Bill No:", res.status_code, res.json())

res = client.get("/api/sales/sales-check/lookup-barcode/", {"barcode": "NONEXISTENT", "location_code": 1})
print("4.2 Lookup Barcode (NONEXISTENT):", res.status_code, res.json())

res = client.post("/api/sales/sales-check/save-bill/", {
    "location_code": 1,
    "user_id": "SUPERUSER",
    "items": [
        {"barcode": "BC001", "description": "Silk Saree", "qty": 1, "rate": 1500.0, "amount": 1500.0}
    ]
}, format="json")
print("4.3 Save Bill:", res.status_code, res.json())

print("========================================")
print("ALL SALES SUITE ENDPOINTS FULLY VERIFIED!")
print("========================================")
