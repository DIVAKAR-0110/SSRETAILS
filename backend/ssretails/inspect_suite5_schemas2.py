import pyodbc

conn_tran = pyodbc.connect('DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;')
cur_tran = conn_tran.cursor()

def print_cols(cur, table):
    print(f"\n=== Columns of {table} ===")
    cur.execute(f"SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '{table}'")
    for r in cur.fetchall():
        print(f"  {r[0]}: {r[1]} ({r[2] or ''}) null={r[3]}")

print_cols(cur_tran, 'Trans_JobWorkIssue_Mas')
print_cols(cur_tran, 'Trans_JobWorkIssue_Det')
print_cols(cur_tran, 'Trans_Balance_Det')
print_cols(cur_tran, 'Trans_CourierInward_Mas')
print_cols(cur_tran, 'Trans_CourierOutward_Mas')
print_cols(cur_tran, 'DailyExpenses')

cur_tran.close()
conn_tran.close()
