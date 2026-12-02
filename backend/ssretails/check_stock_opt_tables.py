# backend/ssretails/check_stock_opt_tables.py
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ssretails.settings')
django.setup()

from django.db import connections

with connections['transaction'].cursor() as cur:
    cur.execute("""
        SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_NAME LIKE '%StockCheck%' 
           OR TABLE_NAME LIKE '%StockItem%' 
           OR TABLE_NAME LIKE '%ApplyDiscount%' 
           OR TABLE_NAME LIKE '%StockMerge%'
    """)
    print("transaction DB tables:", cur.fetchall())

with connections['default'].cursor() as cur:
    cur.execute("""
        SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_NAME LIKE '%StockCheck%' 
           OR TABLE_NAME LIKE '%StockItem%' 
           OR TABLE_NAME LIKE '%ApplyDiscount%' 
           OR TABLE_NAME LIKE '%StockMerge%'
    """)
    print("default DB tables:", cur.fetchall())
