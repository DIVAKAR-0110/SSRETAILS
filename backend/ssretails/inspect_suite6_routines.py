import pyodbc

conn = pyodbc.connect('DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;')
cur = conn.cursor()

def check_routine(name):
    print(f"\n=== Routine: {name} ===")
    cur.execute(f"SELECT ROUTINE_DEFINITION FROM INFORMATION_SCHEMA.ROUTINES WHERE ROUTINE_NAME = '{name}'")
    r = cur.fetchone()
    if r and r[0]:
        print(r[0][:1000])

check_routine('SPTRANS_YEARSTOCKCHECK_MAS')
check_routine('SPTRANS_STOCKCHECK_MAS')
check_routine('SPTRANS_FESTIVALDISCOUNT_MAS')
check_routine('SPTRANS_PAYMENT_MAS')

cur.close()
conn.close()
