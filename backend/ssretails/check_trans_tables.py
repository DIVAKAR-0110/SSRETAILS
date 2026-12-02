import pyodbc

conn = pyodbc.connect('DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;')
cur = conn.cursor()

cur.execute("SELECT ROUTINE_DEFINITION FROM INFORMATION_SCHEMA.ROUTINES WHERE ROUTINE_NAME = 'SPIMPORT_STOCKADJUSTMENTNOTE'")
row = cur.fetchone()
if row and row[0]:
    print("SPIMPORT_STOCKADJUSTMENTNOTE definition snippet:")
    print(row[0][:1500])

# Search for tables with 'Trans_' in GANESHSSRETAILTRAN
print("\n--- All Trans_ tables in GANESHSSRETAILTRAN ---")
cur.execute("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME LIKE 'Trans_%'")
for r in cur.fetchall():
    print(r[0])

cur.close()
conn.close()
