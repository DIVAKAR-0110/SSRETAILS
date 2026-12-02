# backend/ssretails/check_sp_details2.py
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ssretails.settings')
django.setup()
from django.db import connections

with connections['transaction'].cursor() as cur:
    cur.execute("SELECT ROUTINE_DEFINITION FROM INFORMATION_SCHEMA.ROUTINES WHERE ROUTINE_NAME = 'SPSALESCANCELDET'")
    row = cur.fetchone()
    if row:
        lines = row[0].split('\n')
        print("Total lines:", len(lines))
        print('\n'.join(lines[70:140]))
