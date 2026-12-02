# backend/ssretails/check_sales_det_cols.py
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ssretails.settings')
django.setup()
from django.db import connections

with connections['transaction'].cursor() as cur:
    cur.execute("SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Trans_Sales_Det'")
    for r in cur.fetchall():
        print(f"  {r[0]} ({r[1]}, nullable={r[2]})")
