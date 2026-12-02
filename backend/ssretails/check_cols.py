# backend/ssretails/check_cols.py
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ssretails.settings')
django.setup()
from django.db import connections

def dump_cols(db, table):
    with connections[db].cursor() as cur:
        cur.execute(f"SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '{table}'")
        rows = cur.fetchall()
        print(f"--- {db} : {table} ---")
        for r in rows:
            print(f"  {r[0]} ({r[1]}, nullable={r[2]})")

dump_cols('transaction', 'Trans_StockCheck_Mas')
dump_cols('transaction', 'Trans_StockCheck_Det')
dump_cols('transaction', 'Trans_StockItemChange_Mas')
dump_cols('transaction', 'Trans_StockItemChange_Det')
dump_cols('transaction', 'Trans_ApplyDiscount_Mas')
dump_cols('default', 'StockMergeMas')
dump_cols('default', 'StockMergeDet')
