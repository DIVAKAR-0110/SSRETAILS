import csv
import io
import pyodbc
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Reports.stock_lr_reports import (
    ItemHistoryFilterSerializer,
    StockAsOnFilterSerializer,
    TurnOverFilterSerializer,
    LREntryFilterSerializer,
    LRIssueFilterSerializer,
    LRReceiptFilterSerializer,
    LRPendingIssueFilterSerializer,
    PurchaseLRComparisonFilterSerializer,
)

TRAN_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAILTRAN;Trusted_Connection=yes;"
MAS_CONN = "DRIVER={SQL Server};SERVER=localhost\\SQL2008;DATABASE=GANESHSSRETAIL;Trusted_Connection=yes;"

def get_tran_connection():
    return pyodbc.connect(TRAN_CONN)

def get_mas_connection():
    return pyodbc.connect(MAS_CONN)


# 1. Item History Report
class ItemHistoryReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = ItemHistoryFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        item_code = d.get("item_code", "").strip()

        # Query comprehensive stock and product information for the given barcode/item
        query = """
            SELECT TOP 1
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(s.Name, '') AS Supplier,
                ISNULL(ct.Name, '') AS SupplierCity,
                ISNULL(sg.Name, '') AS SectionGroup,
                ISNULL(sec.Name, '') AS Section,
                ISNULL(p.PrintName, '') AS Product,
                ISNULL(i.Name, '') AS Item,
                ISNULL(b.Name, '') AS Brand,
                ISNULL(t.Name, '') AS Type,
                ISNULL(stk.Designno, '') AS DesignNo,
                ISNULL(sty.Name, '') AS Style,
                ISNULL(pat.Name, '') AS Pattern,
                ISNULL(col.Name, '') AS Color,
                ISNULL(p.HsnCode, '') AS HsnCode,
                ISNULL(fl.Name, '') AS Floor,
                ISNULL(so.Name, '') AS SizeOrder,
                ISNULL(stk.PurchaseTax1Per, 0) AS PurTax1Per,
                ISNULL(stk.PurchaseTax2Per, 0) AS PurTax2Per,
                ISNULL(stk.PurchaseTax3Per, 0) AS PurTax3Per,
                ISNULL(ag.Name, '') AS AgentName,
                ISNULL(stk.Invno, '') AS InvoiceNo,
                CONVERT(VARCHAR(10), stk.InvDate, 120) AS InvoiceDate,
                ISNULL(stk.PBRate, 0) AS SupplierRate,
                ISNULL(stk.PurDiscountPer, 0) AS PurDisPer,
                ISNULL(stk.PurRate, 0) AS CPAfterPDis,
                0 AS CDPer,
                ISNULL(stk.PurRate, 0) AS CPAfterCD,
                ISNULL(stk.LandedCost, 0) AS CPAfterTax,
                ISNULL(stk.LandedCost, 0) AS NetPurRate,
                ISNULL(stk.Barcode, '') AS EntryNo,
                CONVERT(VARCHAR(10), stk.InvDate, 120) AS EntryDate,
                ISNULL(stk.SaleRate, 0) AS SalesRate,
                0 AS FestivalRate,
                0 AS SANAddQty,
                0 AS SANLessQty,
                ISNULL(stk.SalesTax1Per, 0) AS SalesTax1Per,
                ISNULL(stk.SalesTax2Per, 0) AS SalesTax2Per,
                ISNULL(stk.SalesTax3Per, 0) AS SalesTax3Per,
                ISNULL(stk.PurQty, 0) AS PurQty,
                ISNULL(stk.PurRetQty, 0) AS PurRetQty,
                ISNULL(stk.SalQty, 0) AS SalesQty,
                ISNULL(stk.SalesDiscountPer, 0) AS FesDiscPer,
                ISNULL(stk.SalInvQty, 0) AS InvoiceQty,
                ISNULL(stk.ApprovalQty, 0) AS Approval,
                0 AS ExcessQty,
                0 AS ShortageQty,
                ISNULL(stk.StockQty, 0) AS StockQty
            FROM GANESHSSRETAILTRAN.dbo.StockMas stk
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON stk.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON stk.SupplierCode = s.Code
            LEFT JOIN GANESHSSRETAIL.dbo.CityMas ct ON s.CityCode = ct.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ProductMas p ON stk.ProductCode = p.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemMas i ON stk.ItemCode = i.Code
            LEFT JOIN GANESHSSRETAIL.dbo.BrandMas b ON stk.ItemCategoryCode1 = b.Code
            LEFT JOIN GANESHSSRETAIL.dbo.TypeMas t ON stk.ItemCategoryCode2 = t.Code
            LEFT JOIN GANESHSSRETAIL.dbo.StyleMas sty ON stk.ItemCategoryCode3 = sty.Code
            LEFT JOIN GANESHSSRETAIL.dbo.PatternMas pat ON stk.ItemCategoryCode4 = pat.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ColorMas col ON stk.ItemCategoryCode5 = col.Code
            LEFT JOIN GANESHSSRETAIL.dbo.FloorMas fl ON stk.ItemCategoryCode6 = fl.Code
            LEFT JOIN GANESHSSRETAIL.dbo.SectionGroupMas sg ON stk.ItemCategoryCode7 = sg.Code
            LEFT JOIN GANESHSSRETAIL.dbo.SectionMas sec ON stk.ItemCategoryCode8 = sec.Code
            LEFT JOIN GANESHSSRETAIL.dbo.SizeOrderMas so ON stk.ItemCategoryCode9 = so.Code
            LEFT JOIN GANESHSSRETAIL.dbo.AgentMas ag ON s.AgentCode = ag.Code
            WHERE stk.Barcode = ? OR stk.Designno = ?
        """
        params = [item_code, item_code]
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND stk.LocationCode = ?"
            params.append(d["location_code"])

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                row = cur.fetchone()
                info = dict(zip(cols, row)) if row else {}

                # Also get transaction history ledger rows
                trans_rows = []
                # Check transactions
                cur.execute("""
                    SELECT 'Purchase' AS TransType, Entryno AS DocNo, CONVERT(VARCHAR(10), EntryDate, 120) AS DocDate, Qty, PurRate AS Rate, Qty * PurRate AS Amount
                    FROM Trans_Purchase_Det WHERE Barcode = ?
                    UNION ALL
                    SELECT 'Sales' AS TransType, Entryno AS DocNo, CONVERT(VARCHAR(10), EntryDate, 120) AS DocDate, Qty, Rate, Amount
                    FROM Trans_Sales_Det WHERE Barcode = ?
                    UNION ALL
                    SELECT 'Sales Return' AS TransType, Entryno AS DocNo, CONVERT(VARCHAR(10), EntryDate, 120) AS DocDate, Qty, Rate, Amount
                    FROM Trans_SalesReturn_Det WHERE Barcode = ?
                    ORDER BY DocDate DESC
                """, [item_code, item_code, item_code])
                t_cols = [col[0] for col in cur.description]
                trans_rows = [dict(zip(t_cols, r)) for r in cur.fetchall()]

                return Response({"info": info, "transactions": trans_rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# 2. Stock As On Report
class StockAsOnReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = StockAsOnFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT TOP 200
                stk.Barcode,
                ISNULL(p.PrintName, '') AS ProductName,
                ISNULL(i.Name, '') AS ItemName,
                ISNULL(b.Name, '') AS Brand,
                ISNULL(t.Name, '') AS Type,
                ISNULL(sty.Name, '') AS Style,
                ISNULL(col.Name, '') AS Color,
                ISNULL(stk.Designno, '') AS DesignNo,
                ISNULL(stk.StockQty, 0) AS StockQty,
                ISNULL(stk.OpeningQty, 0) AS OpeningQty,
                ISNULL(stk.PurQty, 0) AS PurQty,
                ISNULL(stk.SalQty, 0) AS SalQty,
                ISNULL(stk.PurRate, 0) AS PurRate,
                ISNULL(stk.SaleRate, 0) AS SaleRate,
                ISNULL(stk.StockQty * stk.PurRate, 0) AS PurValue,
                ISNULL(stk.StockQty * stk.SaleRate, 0) AS SalValue,
                CASE WHEN stk.PurRate > 0 THEN ((stk.SaleRate - stk.PurRate) / stk.PurRate) * 100 ELSE 0 END AS ProfitPercent
            FROM GANESHSSRETAILTRAN.dbo.StockMas stk
            LEFT JOIN GANESHSSRETAIL.dbo.ProductMas p ON stk.ProductCode = p.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemMas i ON stk.ItemCode = i.Code
            LEFT JOIN GANESHSSRETAIL.dbo.BrandMas b ON stk.ItemCategoryCode1 = b.Code
            LEFT JOIN GANESHSSRETAIL.dbo.TypeMas t ON stk.ItemCategoryCode2 = t.Code
            LEFT JOIN GANESHSSRETAIL.dbo.StyleMas sty ON stk.ItemCategoryCode3 = sty.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ColorMas col ON stk.ItemCategoryCode5 = col.Code
            WHERE (stk.Cancel = 0 OR stk.Cancel IS NULL)
        """
        params = []
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND stk.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND stk.CompanyCode = ?"
            params.append(d["company_code"])
        if d.get("supplier_code") and d["supplier_code"] > 0:
            query += " AND stk.SupplierCode = ?"
            params.append(d["supplier_code"])
        if d.get("item_code") and d["item_code"] > 0:
            query += " AND stk.ItemCode = ?"
            params.append(d["item_code"])
        if d.get("brand_code") and d["brand_code"] > 0:
            query += " AND stk.ItemCategoryCode1 = ?"
            params.append(d["brand_code"])

        query += " ORDER BY stk.StockQty DESC, stk.Barcode ASC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_qty = sum(float(r["StockQty"] or 0) for r in rows)
                tot_pur_val = sum(float(r["PurValue"] or 0) for r in rows)
                tot_sal_val = sum(float(r["SalValue"] or 0) for r in rows)
                return Response({
                    "rows": rows,
                    "summary": {
                        "total_count": len(rows),
                        "total_stock_qty": tot_qty,
                        "total_pur_value": tot_pur_val,
                        "total_sal_value": tot_sal_val,
                    }
                })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM SupplierMas WHERE Active=1 ORDER BY Name")
                suppliers = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM BrandMas WHERE Active=1 ORDER BY Name")
                brands = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM ItemMas WHERE Active=1 ORDER BY Name")
                items = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM SectionMas WHERE Active=1 ORDER BY Name")
                sections = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({
                    "locations": locations,
                    "companies": companies,
                    "suppliers": suppliers,
                    "brands": brands,
                    "items": items,
                    "sections": sections,
                })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Barcode", "Product", "Item", "Brand", "Type", "Style", "Color", "Design No", "Stock Qty", "Pur Rate", "Sale Rate", "Pur Value", "Sale Value", "Profit %"])
        for r in rows:
            writer.writerow([r.get("Barcode"), r.get("ProductName"), r.get("ItemName"), r.get("Brand"), r.get("Type"), r.get("Style"), r.get("Color"), r.get("DesignNo"), r.get("StockQty"), r.get("PurRate"), r.get("SaleRate"), r.get("PurValue"), r.get("SalValue"), r.get("ProfitPercent")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="StockAsOnReport.csv"'
        return response


# 3. TurnOver Report
class TurnOverReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = TurnOverFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT TOP 200
                stk.Barcode,
                ISNULL(p.PrintName, '') AS ProductName,
                ISNULL(i.Name, '') AS ItemName,
                ISNULL(b.Name, '') AS Brand,
                ISNULL(stk.OpeningQty, 0) AS OpeningQty,
                ISNULL(stk.PurQty, 0) AS PurQty,
                ISNULL(stk.SalQty, 0) AS SalQty,
                ISNULL(stk.StockQty, 0) AS ClosingQty,
                ISNULL(stk.PurRate, 0) AS PurRate,
                ISNULL(stk.SaleRate, 0) AS SaleRate,
                ISNULL(stk.SalQty * stk.SaleRate, 0) AS SalValue,
                CASE WHEN stk.OpeningQty + stk.StockQty > 0 
                     THEN (stk.SalQty / ((stk.OpeningQty + stk.StockQty) / 2.0)) 
                     ELSE 0 END AS TurnOverRatio
            FROM GANESHSSRETAILTRAN.dbo.StockMas stk
            LEFT JOIN GANESHSSRETAIL.dbo.ProductMas p ON stk.ProductCode = p.Code
            LEFT JOIN GANESHSSRETAIL.dbo.ItemMas i ON stk.ItemCode = i.Code
            LEFT JOIN GANESHSSRETAIL.dbo.BrandMas b ON stk.ItemCategoryCode1 = b.Code
            WHERE (stk.Cancel = 0 OR stk.Cancel IS NULL)
        """
        params = []
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND stk.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND stk.CompanyCode = ?"
            params.append(d["company_code"])

        query += " ORDER BY TurnOverRatio DESC, stk.SalQty DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_sales = sum(float(r["SalQty"] or 0) for r in rows)
                tot_sal_val = sum(float(r["SalValue"] or 0) for r in rows)
                return Response({
                    "rows": rows,
                    "summary": {
                        "total_count": len(rows),
                        "total_sales_qty": tot_sales,
                        "total_sales_value": tot_sal_val,
                    }
                })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "companies": companies})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Barcode", "Product", "Item", "Brand", "Opening Qty", "Pur Qty", "Sales Qty", "Closing Qty", "Pur Rate", "Sale Rate", "Sale Value", "TurnOver Ratio"])
        for r in rows:
            writer.writerow([r.get("Barcode"), r.get("ProductName"), r.get("ItemName"), r.get("Brand"), r.get("OpeningQty"), r.get("PurQty"), r.get("SalQty"), r.get("ClosingQty"), r.get("PurRate"), r.get("SaleRate"), r.get("SalValue"), r.get("TurnOverRatio")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="TurnOverReport.csv"'
        return response


# 4. LR Entry / Summary Report
class LREntryReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = LREntryFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(s.Name, '') AS Supplier,
                ISNULL(ct.Name, '') AS City,
                ISNULL(t.Name, '') AS Transport,
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(d.LRNo, '') AS LRNo,
                CONVERT(VARCHAR(10), d.LRDate, 120) AS LRDate,
                ISNULL(m.NoofBundles, 0) AS Bundles,
                ISNULL(m.LRAmount, 0) AS LRAmount,
                ISNULL(m.FreightAmount, 0) AS FreightAmount,
                ISNULL(m.OtherAmount, 0) AS OtherAmount,
                ISNULL(m.TotalAmount, 0) AS TotalAmount
            FROM GANESHSSRETAILTRAN.dbo.Trans_LR_Mas m
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LR_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LRInvoice_Det inv ON m.EntryID = inv.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON inv.SupplierCode = s.Code
            LEFT JOIN GANESHSSRETAIL.dbo.CityMas ct ON s.CityCode = ct.Code
            LEFT JOIN GANESHSSRETAIL.dbo.TransportMas t ON d.TransportCode = t.Code
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
        """
        params = []
        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])
        if d.get("lr_no"):
            query += " AND d.LRNo LIKE ?"
            params.append(f"%{d['lr_no']}%")

        query += " ORDER BY m.EntryDate DESC, m.Entryno DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_bundles = sum(float(r["Bundles"] or 0) for r in rows)
                tot_amt = sum(float(r["TotalAmount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_bundles": tot_bundles, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM TransportMas WHERE Active=1 ORDER BY Name")
                transports = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM SupplierMas WHERE Active=1 ORDER BY Name")
                suppliers = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM CityMas WHERE Active=1 ORDER BY Name")
                cities = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "companies": companies, "transports": transports, "suppliers": suppliers, "cities": cities})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Company", "Supplier", "City", "Transport", "Entry No", "Entry Date", "LR No", "LR Date", "Bundles", "LR Amount", "Freight Amount", "Other Amount", "Total Amount"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("Supplier"), r.get("City"), r.get("Transport"), r.get("EntryNo"), r.get("EntryDate"), r.get("LRNo"), r.get("LRDate"), r.get("Bundles"), r.get("LRAmount"), r.get("FreightAmount"), r.get("OtherAmount"), r.get("TotalAmount")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="LREntryReport.csv"'
        return response


# 5. LR Issue Report
class LRIssueReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = LRIssueFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(s.Name, '') AS Supplier,
                ISNULL(ct.Name, '') AS City,
                ISNULL(t.Name, '') AS Transport,
                m.Entryno AS EntryNo,
                CONVERT(VARCHAR(10), m.EntryDate, 120) AS EntryDate,
                ISNULL(lrd.LRNo, '') AS LRNo,
                CONVERT(VARCHAR(10), lrd.LRDate, 120) AS LRDate,
                ISNULL(d.Bundles, 0) AS Bundles,
                ISNULL(emp.ShortName, '') AS IssueTo,
                CONVERT(VARCHAR(8), d.EntryTime, 108) AS [Time],
                ISNULL(lrm.LRAmount, 0) AS LRAMOUNT,
                ISNULL(lrm.LRAmount, 0) AS LRUAMOUNT,
                ISNULL(lrm.FreightAmount, 0) AS FrieghtAmount,
                ISNULL(lrm.OtherAmount, 0) AS [Other Amount],
                ISNULL(lrm.TotalAmount, 0) AS ToTalAmount
            FROM GANESHSSRETAILTRAN.dbo.Trans_LRIssue_Mas m
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LRIssue_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LR_Mas lrm ON d.LREntryID = lrm.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LR_Det lrd ON lrm.EntryID = lrd.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LRInvoice_Det inv ON lrm.EntryID = inv.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON lrm.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON inv.SupplierCode = s.Code
            LEFT JOIN GANESHSSRETAIL.dbo.CityMas ct ON s.CityCode = ct.Code
            LEFT JOIN GANESHSSRETAIL.dbo.TransportMas t ON lrd.TransportCode = t.Code
            LEFT JOIN GANESHSSRETAIL.dbo.EmployeeMas emp ON m.IssuedToCode = emp.Code
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
        """
        params = []
        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])

        query += " ORDER BY m.EntryDate DESC, m.Entryno DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_bundles = sum(float(r["Bundles"] or 0) for r in rows)
                tot_amt = sum(float(r["ToTalAmount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_bundles": tot_bundles, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM TransportMas WHERE Active=1 ORDER BY Name")
                transports = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "companies": companies, "transports": transports})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Company", "Supplier", "City", "Transport", "Entry No", "Entry Date", "LR No", "LR Date", "Bundles", "Issue To", "Time", "LRAMOUNT", "LRUAMOUNT", "FrieghtAmount", "Other Amount", "ToTalAmount"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("Supplier"), r.get("City"), r.get("Transport"), r.get("EntryNo"), r.get("EntryDate"), r.get("LRNo"), r.get("LRDate"), r.get("Bundles"), r.get("IssueTo"), r.get("Time"), r.get("LRAMOUNT"), r.get("LRUAMOUNT"), r.get("FrieghtAmount"), r.get("Other Amount"), r.get("ToTalAmount")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="LRIssueReport.csv"'
        return response


# 6. LR Receipt Report
class LRReceiptReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = LRReceiptFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(t.Name, '') AS Transport,
                ISNULL(lrd.LRNo, '') AS LRNo,
                CONVERT(VARCHAR(10), lrd.LRDate, 120) AS LRDate,
                ISNULL(s.Name, '') AS Supplier,
                ISNULL(d.Bundles, 0) AS Bundles,
                ISNULL(d.RecvdBundles, 0) AS RecvdBundles,
                ISNULL(m.TaxAmount, 0) AS TaxAmount,
                CASE WHEN d.isPaid = 1 THEN 'Paid' ELSE 'Pending' END AS Status
            FROM GANESHSSRETAILTRAN.dbo.Trans_LRReceipt_Mas m
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LRReceipt_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LR_Mas lrm ON d.LREntryID = lrm.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LR_Det lrd ON lrm.EntryID = lrd.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LRInvoice_Det inv ON lrm.EntryID = inv.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON lrm.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON inv.SupplierCode = s.Code
            LEFT JOIN GANESHSSRETAIL.dbo.TransportMas t ON lrd.TransportCode = t.Code
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
        """
        params = []
        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])

        query += " ORDER BY m.EntryDate DESC, m.Entryno DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_bundles = sum(float(r["Bundles"] or 0) for r in rows)
                tot_rec = sum(float(r["RecvdBundles"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_bundles": tot_bundles, "total_received": tot_rec}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM TransportMas WHERE Active=1 ORDER BY Name")
                transports = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "transports": transports})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Company", "Transport", "LR No", "LR Date", "Supplier", "Bundles", "Recvd Bundles", "Tax Amount", "Status"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("Transport"), r.get("LRNo"), r.get("LRDate"), r.get("Supplier"), r.get("Bundles"), r.get("RecvdBundles"), r.get("TaxAmount"), r.get("Status")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="LRReceiptReport.csv"'
        return response


# 7. LR Pending Issue Report
class LRPendingIssueReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = LRPendingIssueFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(s.Name, '') AS Supplier,
                ISNULL(ct.Name, '') AS City,
                ISNULL(t.Name, '') AS Transport,
                ISNULL(d.LRNo, '') AS [LR No],
                CONVERT(VARCHAR(10), d.LRDate, 120) AS [LR Date],
                ISNULL(m.LRAmount, 0) AS [LR Amount],
                ISNULL(m.ActualWeight, 0) AS ActualWgt,
                ISNULL(m.NoofBundles, 0) AS Bundles,
                ISNULL(m.FreightAmount, 0) AS [Frei. Amt],
                ISNULL(m.OtherAmount, 0) AS [Oth.Charge],
                CONVERT(VARCHAR(10), inv.InvoiceDate, 120) AS INVDATE,
                ISNULL(inv.InvoiceNo, '') AS INVNO,
                ISNULL(inv.Bundles, 0) * ISNULL(m.LRAmount, 0) AS INVAMOUNT
            FROM GANESHSSRETAILTRAN.dbo.Trans_LR_Mas m
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LR_Det d ON m.EntryID = d.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LRInvoice_Det inv ON m.EntryID = inv.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON m.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON inv.SupplierCode = s.Code
            LEFT JOIN GANESHSSRETAIL.dbo.CityMas ct ON s.CityCode = ct.Code
            LEFT JOIN GANESHSSRETAIL.dbo.TransportMas t ON d.TransportCode = t.Code
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LRIssue_Det iss ON m.EntryID = iss.LREntryID
            WHERE (m.Cancel = 0 OR m.Cancel IS NULL)
        """
        params = []
        if d.get("only_issue_pending"):
            query += " AND iss.LREntryID IS NULL"

        if d.get("from_date"):
            query += " AND m.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND m.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND m.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND m.CompanyCode = ?"
            params.append(d["company_code"])

        query += " ORDER BY m.EntryDate DESC, d.LRNo ASC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_bundles = sum(float(r["Bundles"] or 0) for r in rows)
                tot_amt = sum(float(r["LR Amount"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_bundles": tot_bundles, "total_amount": tot_amt}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM TransportMas WHERE Active=1 ORDER BY Name")
                transports = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "companies": companies, "transports": transports})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Company", "Supplier", "City", "Transport", "LR No", "LR Date", "LR Amount", "ActualWgt", "Bundles", "Frei. Amt", "Oth.Charge", "INVDATE", "INVNO", "INVAMOUNT"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("Supplier"), r.get("City"), r.get("Transport"), r.get("LR No"), r.get("LR Date"), r.get("LR Amount"), r.get("ActualWgt"), r.get("Bundles"), r.get("Frei. Amt"), r.get("Oth.Charge"), r.get("INVDATE"), r.get("INVNO"), r.get("INVAMOUNT")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="LRPendingIssueReport.csv"'
        return response


# 8. Purchase LR Comparison Report
class PurchaseLRComparisonReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=["post"], url_path="filter")
    def filter_report(self, request):
        ser = PurchaseLRComparisonFilterSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data

        query = """
            SELECT 
                ISNULL(c.CompanyName, '') AS Company,
                ISNULL(loc.LocationName, '') AS Location,
                ISNULL(s.Name, '') AS Supplier,
                p.Entryno AS PurchaseNo,
                CONVERT(VARCHAR(10), p.EntryDate, 120) AS PurchaseDate,
                ISNULL(lrd.LRNo, '') AS LRNo,
                CONVERT(VARCHAR(10), lrd.LRDate, 120) AS LRDate,
                ISNULL(t.Name, '') AS Transport,
                ISNULL(lrm.NoofBundles, 0) AS Bundles,
                ISNULL(p.Invno, '') AS InvNo,
                CONVERT(VARCHAR(10), p.InvDate, 120) AS InvDate,
                ISNULL(p.NetBillAmount, 0) AS InvAmt,
                ISNULL(lrm.TotalAmount, 0) AS LRAmt
            FROM GANESHSSRETAILTRAN.dbo.Trans_Purchase_Mas p
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_PurchaseLR_Det plr ON p.EntryID = plr.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LR_Mas lrm ON plr.LREntryID = lrm.EntryID
            LEFT JOIN GANESHSSRETAILTRAN.dbo.Trans_LR_Det lrd ON lrm.EntryID = lrd.EntryID
            LEFT JOIN GANESHSSRETAIL.dbo.CompanyMas c ON p.CompanyCode = c.CompanyCode
            LEFT JOIN GANESHSSRETAIL.dbo.LocationMas loc ON p.LocationCode = loc.LocationCode
            LEFT JOIN GANESHSSRETAIL.dbo.SupplierMas s ON p.SupplierCode = s.Code
            LEFT JOIN GANESHSSRETAIL.dbo.TransportMas t ON lrd.TransportCode = t.Code
            WHERE (p.Cancel = 0 OR p.Cancel IS NULL)
        """
        params = []
        if d.get("from_date"):
            query += " AND p.EntryDate >= ?"
            params.append(d["from_date"])
        if d.get("to_date"):
            query += " AND p.EntryDate <= ?"
            params.append(d["to_date"])
        if d.get("location_code") and d["location_code"] > 0:
            query += " AND p.LocationCode = ?"
            params.append(d["location_code"])
        if d.get("company_code") and d["company_code"] > 0:
            query += " AND p.CompanyCode = ?"
            params.append(d["company_code"])

        query += " ORDER BY p.EntryDate DESC, p.Entryno DESC"

        try:
            with get_tran_connection() as conn:
                cur = conn.cursor()
                cur.execute(query, params)
                cols = [col[0] for col in cur.description]
                rows = [dict(zip(cols, r)) for r in cur.fetchall()]
                tot_inv = sum(float(r["InvAmt"] or 0) for r in rows)
                tot_lr = sum(float(r["LRAmt"] or 0) for r in rows)
                return Response({"rows": rows, "summary": {"total_count": len(rows), "total_inv_amt": tot_inv, "total_lr_amt": tot_lr}})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT LocationCode, LocationName FROM LocationMas WHERE Active=1 ORDER BY LocationName")
                locations = [{"LocationCode": r[0], "LocationName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT CompanyCode, CompanyName FROM CompanyMas WHERE Active=1 ORDER BY CompanyName")
                companies = [{"CompanyCode": r[0], "CompanyName": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM SupplierMas WHERE Active=1 ORDER BY Name")
                suppliers = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                cur.execute("SELECT Code, Name FROM TransportMas WHERE Active=1 ORDER BY Name")
                transports = [{"Code": r[0], "Name": r[1]} for r in cur.fetchall()]
                return Response({"locations": locations, "companies": companies, "suppliers": suppliers, "transports": transports})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="export_excel")
    def export_excel(self, request):
        res = self.filter_report(request)
        if res.status_code != 200:
            return res
        rows = res.data.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Company", "Location", "Supplier", "Purchase No", "Purchase Date", "LR No", "LR Date", "Transport", "Bundles", "Inv No", "Inv Date", "Inv Amt", "LR Amt"])
        for r in rows:
            writer.writerow([r.get("Company"), r.get("Location"), r.get("Supplier"), r.get("PurchaseNo"), r.get("PurchaseDate"), r.get("LRNo"), r.get("LRDate"), r.get("Transport"), r.get("Bundles"), r.get("InvNo"), r.get("InvDate"), r.get("InvAmt"), r.get("LRAmt")])
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="PurchaseLRComparisonReport.csv"'
        return response
