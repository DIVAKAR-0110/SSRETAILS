import pyodbc

conn_tran = pyodbc.connect('DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;')
cur_tran = conn_tran.cursor()

cur_tran.execute("SELECT ROUTINE_NAME FROM INFORMATION_SCHEMA.ROUTINES WHERE ROUTINE_NAME LIKE '%JOBWORK%'")
for r in cur_tran.fetchall():
    print("JOBWORK ROUTINE:", r[0])

cur_tran.execute("SELECT ROUTINE_DEFINITION FROM INFORMATION_SCHEMA.ROUTINES WHERE ROUTINE_NAME = 'SPTRANS_JOBWORKISSUE_MAS'")
row = cur_tran.fetchone()
if row and row[0]:
    print("\nSPTRANS_JOBWORKISSUE_MAS SNIPPET:")
    print(row[0][:1200])

cur_tran.close()
conn_tran.close()
