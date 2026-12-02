import pyodbc

for db in ['GANESHSSRETAIL', 'GANESHSSRETAILTRAN']:
    conn = pyodbc.connect(f'DRIVER={{SQL Server}};SERVER=localhost\\SQL2008;DATABASE={db};Trusted_Connection=yes;')
    cur = conn.cursor()
    print(f"\n=== Report Routines in {db} ===")
    cur.execute("SELECT ROUTINE_NAME FROM INFORMATION_SCHEMA.ROUTINES WHERE ROUTINE_NAME LIKE '%RPT%' OR ROUTINE_NAME LIKE '%REPORT%'")
    for r in cur.fetchall():
        print(" ", r[0])
    cur.close()
    conn.close()
