import pyodbc

for db in ['GANESHSSRETAIL', 'GANESHSSRETAILTRAN']:
    print(f"\n==================== DATABASE: {db} ====================")
    conn = pyodbc.connect(f'DRIVER={{SQL Server}};SERVER=localhost\\SQL2008;DATABASE={db};Trusted_Connection=yes;')
    cur = conn.cursor()

    terms = ['Payment', 'Cheque', 'StockCheck', 'YearStock', 'Festival', 'Fest']
    for t in terms:
        cur.execute(f"SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME LIKE '%{t}%'")
        tables = [r[0] for r in cur.fetchall()]
        if tables:
            print(f"[{t}] Tables: {tables}")

        cur.execute(f"SELECT ROUTINE_NAME FROM INFORMATION_SCHEMA.ROUTINES WHERE ROUTINE_NAME LIKE '%{t}%'")
        routines = [r[0] for r in cur.fetchall()]
        if routines:
            print(f"[{t}] Routines: {routines[:15]}")

    cur.close()
    conn.close()
