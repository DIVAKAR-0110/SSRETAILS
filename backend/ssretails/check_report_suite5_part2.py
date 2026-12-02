import pyodbc

conn = pyodbc.connect('DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;')
cur = conn.cursor()

print("--- Stock tables in GANESHSSRETAILTRAN ---")
cur.execute("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME LIKE '%Stock%'")
for r in cur.fetchall():
    print(r[0])

print("--- Cash / Daybook / Expense in GANESHSSRETAILTRAN ---")
cur.execute("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME LIKE '%Cash%' OR TABLE_NAME LIKE '%Drawer%' OR TABLE_NAME LIKE '%Day%'")
for r in cur.fetchall():
    print(r[0])

cur.close()
conn.close()

conn2 = pyodbc.connect('DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAIL;Trusted_Connection=yes;')
cur2 = conn2.cursor()

print("--- Stock / Cash / Daybook / Expense in GANESHSSRETAIL ---")
cur2.execute("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME LIKE '%Stock%' OR TABLE_NAME LIKE '%Cash%' OR TABLE_NAME LIKE '%Drawer%' OR TABLE_NAME LIKE '%Day%'")
for r in cur2.fetchall():
    print(r[0])

cur2.close()
conn2.close()
