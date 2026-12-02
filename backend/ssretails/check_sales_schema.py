# backend/ssretails/check_sales_schema.py
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ssretails.settings')
django.setup()

from django.db import connections

def check_tables():
    with connections['transaction'].cursor() as cur:
        cur.execute("""
            SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_NAME LIKE '%Sales%' 
               OR TABLE_NAME LIKE '%Bill%'
            ORDER BY TABLE_NAME
        """)
        print("transaction DB Sales tables:")
        for r in cur.fetchall():
            print("  ", r[0])

    with connections['default'].cursor() as cur:
        cur.execute("""
            SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_NAME LIKE '%Sales%' 
               OR TABLE_NAME LIKE '%Bill%'
            ORDER BY TABLE_NAME
        """)
        print("\ndefault DB Sales tables:")
        for r in cur.fetchall():
            print("  ", r[0])

def check_stored_procedures():
    with connections['transaction'].cursor() as cur:
        cur.execute("""
            SELECT ROUTINE_NAME FROM INFORMATION_SCHEMA.ROUTINES 
            WHERE ROUTINE_TYPE = 'PROCEDURE' 
              AND (ROUTINE_NAME LIKE '%SALES%' OR ROUTINE_NAME LIKE '%BILL%')
            ORDER BY ROUTINE_NAME
        """)
        print("\ntransaction DB Sales Stored Procedures:")
        for r in cur.fetchall():
            print("  ", r[0])

    with connections['default'].cursor() as cur:
        cur.execute("""
            SELECT ROUTINE_NAME FROM INFORMATION_SCHEMA.ROUTINES 
            WHERE ROUTINE_TYPE = 'PROCEDURE' 
              AND (ROUTINE_NAME LIKE '%SALES%' OR ROUTINE_NAME LIKE '%BILL%')
            ORDER BY ROUTINE_NAME
        """)
        print("\ndefault DB Sales Stored Procedures:")
        for r in cur.fetchall():
            print("  ", r[0])

check_tables()
check_stored_procedures()
