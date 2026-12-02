import pyodbc

conn_tran = pyodbc.connect('DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;')
cur_tran = conn_tran.cursor()

conn_mas = pyodbc.connect('DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAIL;Trusted_Connection=yes;')
cur_mas = conn_mas.cursor()

def print_cols(cur, table):
    print(f"\n=== Columns of {table} ===")
    cur.execute(f"SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '{table}'")
    for r in cur.fetchall():
        print(f"  {r[0]}: {r[1]} ({r[2] or ''}) null={r[3]}")

# Payment tables
print_cols(cur_tran, 'Trans_Payment_Mas')
print_cols(cur_tran, 'Trans_Payment_Det')
print_cols(cur_mas, 'GeneralChequePrint')
print_cols(cur_mas, 'ChequeDesignPath')

# Stock Check tables
print_cols(cur_tran, 'Trans_StockCheck_Mas')
print_cols(cur_tran, 'Trans_StockCheck_Det')

# Festival tables
print_cols(cur_tran, 'Trans_FestivalDiscount_Mas')
print_cols(cur_tran, 'Trans_FestivalDiscount_Det')

cur_tran.close()
conn_tran.close()
cur_mas.close()
conn_mas.close()
