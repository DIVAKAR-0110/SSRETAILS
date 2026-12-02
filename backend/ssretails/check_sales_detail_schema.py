# backend/ssretails/check_sales_detail_schema.py
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ssretails.settings')
django.setup()
from django.db import connections

def dump_cols(db, table):
    with connections[db].cursor() as cur:
        cur.execute(f"SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '{table}'")
        rows = cur.fetchall()
        print(f"\n--- {db} : {table} ---")
        for r in rows:
            print(f"  {r[0]} ({r[1]}, nullable={r[2]})")

def dump_sp(db, sp_name):
    with connections[db].cursor() as cur:
        cur.execute(f"SELECT ROUTINE_DEFINITION FROM INFORMATION_SCHEMA.ROUTINES WHERE ROUTINE_NAME = '{sp_name}'")
        row = cur.fetchone()
        if row and row[0]:
            print(f"\n--- SP: {sp_name} (First 500 chars) ---")
            print(row[0][:500])

dump_cols('transaction', 'SalesCancelDet')
dump_cols('transaction', 'Trans_Sales_Mas')
dump_cols('transaction', 'Trans_SalesReturn_Mas')
dump_sp('transaction', 'SPSALESCANCELDET')
dump_sp('transaction', 'spTrans_ReverseSales')
dump_sp('transaction', 'spTrans_ReverseSalesRet')
