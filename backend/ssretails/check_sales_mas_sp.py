# backend/ssretails/check_sales_mas_sp.py
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ssretails.settings')
django.setup()
from django.db import connections

with connections['transaction'].cursor() as cur:
    cur.execute("""
        SELECT definition FROM sys.sql_modules WHERE object_id = OBJECT_ID('dbo.SPTRANS_SALES_MAS')
    """)
    row = cur.fetchone()
    if row:
        lines = row[0].split('\n')
        print("SPTRANS_SALES_MAS total lines:", len(lines))
        print('\n'.join(lines[:60]))
