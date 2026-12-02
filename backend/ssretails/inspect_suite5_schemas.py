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

# 1 & 2: Purchase Order
print_cols(cur_tran, 'Trans_PurchaseOrder_Mas')
print_cols(cur_tran, 'Trans_PurchaseOrder_Det')

# 3: Purchase Inward
print_cols(cur_tran, 'Trans_PurchaseInward_Mas')
print_cols(cur_tran, 'Trans_PurchaseInward_Det')

# 4: Stock Adjustment
print_cols(cur_tran, 'Trans_San_Mas')
print_cols(cur_tran, 'Trans_San_Det')

# 5: Job Work Issue
print_cols(cur_tran, 'Trans_JobWorkIssue_Mas')
print_cols(cur_tran, 'Trans_JobWorkIssue_Det')

# 6: Cash Balance / Balance Det
print_cols(cur_tran, 'Trans_Balance_Det')

# 7: Courier Inward / Outward
print_cols(cur_tran, 'Trans_CourierInward_Mas')
print_cols(cur_tran, 'Trans_CourierOutward_Mas')

# 8 & 9: Daily Expenses / IncomeExpenseMas
print_cols(cur_tran, 'DailyExpenses')
print_cols(cur_mas, 'IncomeAndExpenseMas')
print_cols(cur_mas, 'DayBookSetupMas')

# 10: Product ROL
print_cols(cur_mas, 'ProductRolMas')

# 11: CustomerMas & SupplierMas
print_cols(cur_mas, 'CustomerMas')
print_cols(cur_mas, 'SupplierMas')

cur_tran.close()
conn_tran.close()
cur_mas.close()
conn_mas.close()
