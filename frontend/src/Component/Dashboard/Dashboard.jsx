// src/Component/Dashboard/Dashboard.jsx
import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./Dashboard.css";

import Navbar from "../Navbar/Navbar.jsx";
import Tools from "../Tools.jsx";
import Dialog from "../Common/Dialog.jsx";

// 1. General Masters
import Country from "../Master/General/Country/Country.jsx";
import State from "../Master/General/State/State.jsx";
import City from "../Master/General/City/City.jsx";
import Title from "../Master/General/Title/Title.jsx";
import Grade from "../Master/General/Grade/Grade.jsx";
import Group from "../Master/General/Group/Group.jsx";
import Category from "../Master/General/Category/Category.jsx";
import Relation from "../Master/General/Relation/Relation.jsx";
import Religion from "../Master/General/Religion/Religion.jsx";
import Occupation from "../Master/General/Occupation/Occupation.jsx";
import Bank from "../Master/General/Bank/Bank.jsx";
import Employee from "../Master/General/Employee/Employee.jsx";
import TaxType from "../Master/General/TaxType/TaxType.jsx";
import SystemMas from "../Master/General/System/SystemMas.jsx";
import Counter from "../Master/General/Counter/Counter.jsx";
import SystemCounterIntegration from "../Master/General/SystemCounterIngestion/SystemCounterIntegration.jsx";
import CounterGroup1 from "../Master/General/CounterGroup1/CounterGroup1.jsx";
import GiftVoucher from "../Master/General/GiftVoucher/GiftVoucher.jsx";
import PaymentMode from "../Master/General/PaymentMode/PaymentMode.jsx";
import DiscountType from "../Master/General/DiscountType/DiscountType.jsx";
import IncomeAndExpense from "../Master/General/IncomeAndExpense/IncomeAndExpense.jsx";
import Department from "../Master/General/Department/Department.jsx";
import Floor from "../Master/General/Floor/Floor.jsx";
import TransferMode from "../Master/General/TransferMode/TransferMode.jsx";
import Star from "../Master/General/Star/Star.jsx";

// 2. Location & Company
import Location from "../Master/Location/Location.jsx";
import Company from "../Master/Company/Company.jsx";

// 2.1 Purchase Type & Document Type
import PurchaseType from "../Master/PurchaseType/PurchaseType.jsx";
import DocumentType from "../Master/DocumentType/DocumentType.jsx";
import CourierType from "../Master/CourierType/CourierType.jsx";

// 2.2 Job Work
import JobWorkChargeHead from "../Master/JobWork/JobWorkChargeHead/JobWorkChargeHead.jsx";
import Tailor from "../Master/JobWork/Tailor/Tailor.jsx";
import ConsumptionMaster from "../Master/JobWork/ConsumptionMaster/ConsumptionMaster.jsx";

// 3. Tally
import GroupHead from "../Master/Tally/GroupHead/GroupHead.jsx";
import AccountHead from "../Master/Tally/AccountHead/AccountHead.jsx";

// 3.1 Accounts
import AccountsGroupHead from "../Master/Accounts/AccountsGroupHead/AccountsGroupHead.jsx";
import Naration from "../Master/Accounts/Naration/Naration.jsx";
import TransactionHead from "../Master/Accounts/TransactionHead/TransactionHead.jsx";

// 4. Item Definition -> Item Categories & Core Masters
import ItemCategory from "../Master/ItemDefinition/ItemCategories/ItemCategory.jsx";
import Item from "../Master/ItemDefinition/Item/Item.jsx";
import UOM from "../Master/ItemDefinition/UOM/UOM.jsx";
import Product from "../Master/ItemDefinition/Product/Product.jsx";
import CommodityCode from "../Master/ItemDefinition/CommodityCode/CommodityCode.jsx";
import ROL from "../Master/ItemDefinition/ROL/ROL.jsx";

// 5. Intractors
import Supplier from "../Master/Intractors/Supplier/Supplier.jsx";
import Agent from "../Master/Intractors/Agent/Agent.jsx";
import Manufacture from "../Master/Intractors/Manufacture/Manufacture.jsx";
import Customer from "../Master/Intractors/Customer/Customer.jsx";
import Courier from "../Master/Intractors/Courier/Courier.jsx";
import Transport from "../Master/Intractors/Transport/Transport.jsx";

// 6. Transactions -> LR
import LREntry from "../Transaction/LR/LREntry.jsx";
import LRIssue from "../Transaction/LR/LRIssue.jsx";
import LRReceipt from "../Transaction/LR/LRReceipt.jsx";
import LRExport from "../Transaction/LR/LRExport.jsx";
import LRAccountPost from "../Transaction/LR/LRAccountPost.jsx";

// 7. Transactions -> Purchase Order
import PurchaseOrder from "../Transaction/PurchaseOrder/PurchaseOrder.jsx";

// 8. Transactions -> Payment
import PaymentEntry from "../Transaction/Payment/PaymentEntry.jsx";

// 9. Transactions -> Loyalty Card
import LoyaltyBlock from "../Transaction/LoyalityCard/LoyaltyBlock.jsx";
import ManualEntryCancel from "../Transaction/LoyalityCard/ManualEntryCancel.jsx";

// 10. Transactions -> Gift Voucher
import GiftVoucherIssue from "../Transaction/GiftVoucher/GiftVoucherIssue.jsx";
import GiftVoucherCancel from "../Transaction/GiftVoucher/GiftVoucherCancel.jsx";

// 11. Transactions -> Settlement
import SettlementCancel from "../Transaction/Settlement/SettlementCancel.jsx";
import ManualVoucherCancel from "../Transaction/Settlement/ManualVoucherCancel.jsx";

// 12. Transactions -> Others
import DayBook from "../Transaction/Others/DayBook.jsx";
import CourierInward from "../Transaction/Others/CourierInward.jsx";
import CashDrawerDenomination from "../Transaction/Others/CashDrawerDenomination.jsx";
import SalesManEdit from "../Transaction/Others/SalesManEdit.jsx";
import TemplateClearOff from "../Transaction/Others/TemplateClearOff.jsx";

// 13. Transactions -> Stock
import StockAdjustmentNote from "../Transaction/Stock/StockAdjustmentNote.jsx";
import StockTransfer from "../Transaction/Stock/StockTransfer.jsx";
import ManualStockTransfer from "../Transaction/Stock/ManualStockTransfer.jsx";
import StockExport from "../Transaction/Stock/StockExport.jsx";
import StockInward from "../Transaction/Stock/StockInward.jsx";
import BranchExport from "../Transaction/Stock/BranchExport.jsx";
import StockCheckClear from "../Transaction/Stock/StockCheckClear.jsx";
import StockCheck from "../Transaction/Stock/StockCheck.jsx";
import YearStockCheck from "../Transaction/Stock/YearStockCheck.jsx";
import StockItemChange from "../Transaction/Stock/StockItemChange.jsx";
import StockMerge from "../Transaction/Stock/StockMerge.jsx";
import ApplyDiscount from "../Transaction/Stock/ApplyDiscount.jsx";

// 14. Transactions -> Purchase
import PurchaseEntry from "../Transaction/Purchase/PurchaseEntry.jsx";
import PurchaseReturn from "../Transaction/Purchase/PurchaseReturn.jsx";
import PurchaseReturnDc from "../Transaction/Purchase/PurchaseReturnDc.jsx";
import CreditDebitRateDiff from "../Transaction/Purchase/CreditDebitRateDiff.jsx";
import FestivalOffer from "../Transaction/Purchase/FestivalOffer.jsx";
import BitConversion from "../Transaction/Purchase/BitConversion.jsx";

// 15. Transactions -> Sales
import SalesCancel from "../Transaction/Sales/SalesCancel.jsx";
import SalesReturnCancel from "../Transaction/Sales/SalesReturnCancel.jsx";
import SalesDiscountLess from "../Transaction/Sales/SalesDiscountLess.jsx";
import SalesCheck from "../Transaction/Sales/SalesCheck.jsx";
import SalesEntry from "../Transaction/Sales/SalesEntry.jsx";
import SalesApprovalCancel from "../Transaction/Sales/SalesApprovalCancel.jsx";
import SalesApprovalReturnCancel from "../Transaction/Sales/SalesApprovalReturnCancel.jsx";
import SalesInvoice from "../Transaction/Sales/SalesInvoice.jsx";
import SalesInvoiceEdit from "../Transaction/Sales/SalesInvoiceEdit.jsx";
import SalesInvoiceReturn from "../Transaction/Sales/SalesInvoiceReturn.jsx";
import SalesInvoiceCancel from "../Transaction/Sales/SalesInvoiceCancel.jsx";
import SalesInvoiceReturnCancel from "../Transaction/Sales/SalesInvoiceReturnCancel.jsx";

// 16. Reports -> Sales
import BillCopy from "../Reports/Sales/BillCopy.jsx";
import LoyaltySalesReport from "../Reports/Sales/LoyaltySalesReport.jsx";
import ManualRedemptionReport from "../Reports/Sales/ManualRedemptionReport.jsx";
import DailyLoyaltyReport from "../Reports/Sales/DailyLoyaltyReport.jsx";
import SalesApprovalReport from "../Reports/Sales/SalesApprovalReport.jsx";
import SalesApprovalReturnReport from "../Reports/Sales/SalesApprovalReturnReport.jsx";
import SalesApprovalStatementReport from "../Reports/Sales/SalesApprovalStatementReport.jsx";

// 17. Reports -> Sales -> Statements
import MultiViewReport from "../Reports/Sales/Statements/MultiViewReport.jsx";
import ConsolidateCounterBillReport from "../Reports/Sales/Statements/ConsolidateCounterBillReport.jsx";
import ConsolidateSystemBillReport from "../Reports/Sales/Statements/ConsolidateSystemBillReport.jsx";
import SalesMultiColumnReport from "../Reports/Sales/Statements/SalesMultiColumnReport.jsx";
import TotalSalesReport from "../Reports/Sales/Statements/TotalSalesReport.jsx";
import DateWiseSalesRegister from "../Reports/Sales/Statements/DateWiseSalesRegister.jsx";
import SectionWiseSales from "../Reports/Sales/Statements/SectionWiseSales.jsx";
import DailySalesReport from "../Reports/Sales/Statements/DailySalesReport.jsx";
import CounterSectionSales from "../Reports/Sales/Statements/CounterSectionSales.jsx";
import DaywiseProfitReport from "../Reports/Sales/Statements/DaywiseProfitReport.jsx";
import FloorWiseSalesSummary from "../Reports/Sales/Statements/FloorWiseSalesSummary.jsx";
import CombinedSummaryReport from "../Reports/Sales/Statements/CombinedSummaryReport.jsx";
import StatusReport from "../Reports/Sales/Statements/StatusReport.jsx";
import EmployeeTargetReport from "../Reports/Sales/Statements/EmployeeTargetReport.jsx";
import ProfitLossReport from "../Reports/Sales/Statements/ProfitLossReport.jsx";
import MonthWiseSales from "../Reports/Sales/Statements/MonthWiseSales.jsx";
import BillWiseReference from "../Reports/Sales/Statements/BillWiseReference.jsx";

// 18. Reports -> Sales -> Tax Reports
import ESalesReport from "../Reports/Sales/TaxReports/ESalesReport.jsx";
import SalesTaxwiseReport from "../Reports/Sales/TaxReports/SalesTaxwiseReport.jsx";
import CounterwiseTaxReport from "../Reports/Sales/TaxReports/CounterwiseTaxReport.jsx";
import ProductWiseSalesTaxReport from "../Reports/Sales/TaxReports/ProductWiseSalesTaxReport.jsx";
import MonthWiseSalesTaxReport from "../Reports/Sales/TaxReports/MonthWiseSalesTaxReport.jsx";
import GSTTaxReport from "../Reports/Sales/TaxReports/GSTTaxReport.jsx";
import GSTR1Report from "../Reports/Sales/TaxReports/GSTR1Report.jsx";
import EInvoiceBillReport from "../Reports/Sales/TaxReports/EInvoiceBillReport.jsx";

// 19. Reports -> Sales -> Discount Reports
import SalesDiscountReport from "../Reports/Sales/DiscountReports/SalesDiscountReport.jsx";
import FinalDiscountReport from "../Reports/Sales/DiscountReports/FinalDiscountReport.jsx";
import SalesDiscountVerification from "../Reports/Sales/DiscountReports/SalesDiscountVerification.jsx";

// 20. Reports -> Sales -> Invoice Reports
import SalesInvoiceReport from "../Reports/Sales/Invoice/SalesInvoiceReport.jsx";
import SalesInvoiceReturnReport from "../Reports/Sales/Invoice/SalesInvoiceReturnReport.jsx";
import SalesInvoiceTaxReport from "../Reports/Sales/Invoice/SalesInvoiceTaxReport.jsx";
import SalesInvoiceReturnTaxReport from "../Reports/Sales/Invoice/SalesInvoiceReturnTaxReport.jsx";
import SalesInvoiceStatementReport from "../Reports/Sales/Invoice/SalesInvoiceStatementReport.jsx";
import SalesManufactureInvoiceReport from "../Reports/Sales/Invoice/SalesManufactureInvoiceReport.jsx";

// 21. Reports -> Sales -> Commission Reports
import EmployeeCommissionReport from "../Reports/Sales/CommissionReports/EmployeeCommissionReport.jsx";
import FixedCommissionReport from "../Reports/Sales/CommissionReports/FixedCommissionReport.jsx";
import SectionwiseCommissionReport from "../Reports/Sales/CommissionReports/SectionwiseCommissionReport.jsx";
import NewCommissionReport from "../Reports/Sales/CommissionReports/NewCommissionReport.jsx";
import EmployeeCommissionPreparation from "../Reports/Sales/CommissionReports/EmployeeCommissionPreparation.jsx";

// 22. Reports -> Purchase
import PurchaseReport from "../Reports/Purchase/PurchaseReport.jsx";
import PurchaseReturnReport from "../Reports/Purchase/PurchaseReturnReport.jsx";
import PurchaseTaxwiseReport from "../Reports/Purchase/PurchaseTaxwiseReport.jsx";
import CreditDebitRateDiffReport from "../Reports/Purchase/CreditDebitRateDiffReport.jsx";
import CreditDebitRateDiffSummaryReport from "../Reports/Purchase/CreditDebitRateDiffSummaryReport.jsx";
import PurchaseSummaryReport from "../Reports/Purchase/PurchaseSummaryReport.jsx";
import PurchaseAnalysisReport from "../Reports/Purchase/PurchaseAnalysisReport.jsx";
import PurchaseStatementReport from "../Reports/Purchase/PurchaseStatementReport.jsx";
import BillPassReport from "../Reports/Purchase/BillPassReport.jsx";
import PurchaseDueDateSummaryReport from "../Reports/Purchase/PurchaseDueDateSummaryReport.jsx";

// 23. Reports -> Inventory, Job Work, Other & Customer/Supplier
import PurchaseOrderReport from "../Reports/PurchaseOrder/PurchaseOrderReport.jsx";
import PurchaseOrderPendingReport from "../Reports/PurchaseOrder/PurchaseOrderPendingReport.jsx";
import PurchaseInwardReport from "../Reports/PurchaseInward/PurchaseInwardReport.jsx";
import StockAdjustmentReport from "../Reports/Stock/StockAdjustmentReport.jsx";
import JobWorkIssueReport from "../Reports/JobWork/JobWorkIssueReport.jsx";
import CashBalanceReport from "../Reports/Other/CashBalanceReport.jsx";
import CourierReport from "../Reports/Other/CourierReport.jsx";
import CashCounterSummaryReport from "../Reports/Other/CashCounterSummaryReport.jsx";
import DayBookReport from "../Reports/Other/DayBookReport.jsx";
import ProductROLReport from "../Reports/Other/ProductROLReport.jsx";
import CustomerSupplierReport from "../Reports/Master/CustomerSupplierReport.jsx";

// 24. Reports -> Payment, Stock Check & Festival Reports
import SupplierPaymentReport from "../Reports/Payment/SupplierPaymentReport.jsx";
import PaymentPendingReport from "../Reports/Payment/PaymentPendingReport.jsx";
import ChequePrintingReport from "../Reports/Payment/ChequePrintingReport.jsx";
import YearStockReport from "../Reports/Stock/YearStockReport.jsx";
import StockCheckReport from "../Reports/Stock/StockCheckReport.jsx";
import FestivalReport from "../Reports/Festival/FestivalReport.jsx";
import FestivalProfitLossReport from "../Reports/Festival/FestivalProfitLossReport.jsx";
import FestivalStatementReport from "../Reports/Festival/FestivalStatementReport.jsx";

// 25. Reports -> STN Reports
import StockTransferReport from "../Reports/STN/StockTransferReport.jsx";
import STNDocumentReport from "../Reports/STN/STNDocumentReport.jsx";
import StockInwardVerificationReport from "../Reports/STN/StockInwardVerificationReport.jsx";
import ManualStockTransferReport from "../Reports/STN/ManualStockTransferReport.jsx";

// 26. Reports -> Sales Return Reports
import ReturnBillCopyReport from "../Reports/SalesReturn/ReturnBillCopyReport.jsx";
import SalesReturnBillWiseReport from "../Reports/SalesReturn/SalesReturnBillWiseReport.jsx";
import SalesReturnRegisterReport from "../Reports/SalesReturn/SalesReturnRegisterReport.jsx";
import SalesReturnVerificationReport from "../Reports/SalesReturn/SalesReturnVerificationReport.jsx";

// 27. Reports -> Sticker Printing
import StickerPrintingReport from "../Reports/StickerPrinting/StickerPrintingReport.jsx";
import EmployeeStickerReport from "../Reports/StickerPrinting/EmployeeStickerReport.jsx";

// 28. Reports -> Stock Reports
import ItemHistoryReport from "../Reports/Stock/ItemHistoryReport.jsx";
import StockAsOnReport from "../Reports/Stock/StockAsOnReport.jsx";
import TurnOverReport from "../Reports/Stock/TurnOverReport.jsx";

// 29. Reports -> LR Reports
import LREntryReport from "../Reports/LR/LREntryReport.jsx";
import LRIssueReport from "../Reports/LR/LRIssueReport.jsx";
import LRReceiptReport from "../Reports/LR/LRReceiptReport.jsx";
import LRPendingIssueReport from "../Reports/LR/LRPendingIssueReport.jsx";
import PurchaseLRComparisonReport from "../Reports/LR/PurchaseLRComparisonReport.jsx";

// 30. Reports -> Cashier Reports
import SettlementDocumentReport from "../Reports/Cashier/SettlementDocumentReport.jsx";
import UnSettledSalesBillReport from "../Reports/Cashier/UnSettledSalesBillReport.jsx";
import CashierWiseReport from "../Reports/Cashier/CashierWiseReport.jsx";
import SettlementBillCopyReport from "../Reports/Cashier/SettlementBillCopyReport.jsx";
import SettlementSalesReport from "../Reports/Cashier/SettlementSalesReport.jsx";
import ManualVoucherBillCopyReport from "../Reports/Cashier/ManualVoucherBillCopyReport.jsx";
import ManualVoucherReport from "../Reports/Cashier/ManualVoucherReport.jsx";
import SalesVsSettlementReport from "../Reports/Cashier/SalesVsSettlementReport.jsx";
import BalanceSettlementReport from "../Reports/Cashier/BalanceSettlementReport.jsx";
import SettlementAbstractionReport from "../Reports/Cashier/SettlementAbstractionReport.jsx";

// 31. Reports -> Accounts Reports
import PartywiseStatementReport from "../Reports/Accounts/PartywiseStatementReport.jsx";
import TrialBalanceReport from "../Reports/Accounts/TrialBalanceReport.jsx";
import LedgerReport from "../Reports/Accounts/LedgerReport.jsx";
import AllLedgerReport from "../Reports/Accounts/AllLedgerReport.jsx";
import FinalAccountsReport from "../Reports/Accounts/FinalAccountsReport.jsx";

// 32. Reports -> Other Reports (Season Head, C-Form, VAT)
import SeasonHeadReport from "../Reports/Other/SeasonHeadReport.jsx";
import CFormPreparationReport from "../Reports/Other/CFormPreparationReport.jsx";
import CFormPrintReport from "../Reports/Other/CFormPrintReport.jsx";
import VATReport from "../Reports/Other/VATReport.jsx";

// 33. Reports -> Daily & Verification Reports
import AccountsDayBookReport from "../Reports/Accounts/AccountsDayBookReport.jsx";
import CashBookReport from "../Reports/Accounts/CashBookReport.jsx";
import BankBookReport from "../Reports/Accounts/BankBookReport.jsx";
import PurchaseVerificationReport from "../Reports/Accounts/PurchaseVerificationReport.jsx";
import TransactionHeadVerificationReport from "../Reports/Accounts/TransactionHeadVerificationReport.jsx";

// 34. Reports -> Accounts Combine Reports
import CombineGroupBalanceReport from "../Reports/Accounts/CombineGroupBalanceReport.jsx";
import CombineLedgerReport from "../Reports/Accounts/CombineLedgerReport.jsx";
import CombineMonthwiseReport from "../Reports/Accounts/CombineMonthwiseReport.jsx";
import CompanyConsolidateReport from "../Reports/Accounts/CompanyConsolidateReport.jsx";
import CombineTrialBalanceReport from "../Reports/Accounts/CombineTrialBalanceReport.jsx";
import CombineGroupLedgerReport from "../Reports/Accounts/CombineGroupLedgerReport.jsx";
import CombineTPLBalanceReport from "../Reports/Accounts/CombineTPLBalanceReport.jsx";

// 35. Reports -> Accounts Master Reports
import GroupTransactionHeadList from "../Reports/Accounts/GroupTransactionHeadList.jsx";
import AgentForTransactionHeadReport from "../Reports/Accounts/AgentForTransactionHeadReport.jsx";

// 36. Reports -> Accounts Supplier Payment Reports
import SupplierChequePrintingReport from "../Reports/Accounts/SupplierChequePrintingReport.jsx";
import GeneralChequeListReport from "../Reports/Accounts/GeneralChequeListReport.jsx";
import SupplierPaymentSlipPrintReport from "../Reports/Accounts/SupplierPaymentSlipPrintReport.jsx";
import SupplierPaymentPendingReport from "../Reports/Accounts/SupplierPaymentPendingReport.jsx";
import AddressPrintReport from "../Reports/Accounts/AddressPrintReport.jsx";
import SupplierPaymentGroupListReport from "../Reports/Accounts/SupplierPaymentGroupListReport.jsx";
import SupplierPaymentDetailsReport from "../Reports/Accounts/SupplierPaymentDetailsReport.jsx";
import ChequeCancelReport from "../Reports/Accounts/ChequeCancelReport.jsx";
import CompanywisePendingReport from "../Reports/Accounts/CompanywisePendingReport.jsx";
import DaywiseAnalysisReport from "../Reports/Accounts/DaywiseAnalysisReport.jsx";
import MonthwiseAnalysisReport from "../Reports/Accounts/MonthwiseAnalysisReport.jsx";
import YearwiseAnalysisReport from "../Reports/Accounts/YearwiseAnalysisReport.jsx";
import CustomHeadAnalysisReport from "../Reports/Accounts/CustomHeadAnalysisReport.jsx";
import SalesAnalysis from "../MIS/SalesAnalysis.jsx";
import SectionwiseSalesAnalysis from "../MIS/SectionwiseSalesAnalysis.jsx";
import SalesStatement from "../MIS/SalesStatement.jsx";
import DaywiseSalesGraph from "../MIS/DaywiseSalesGraph.jsx";
import WeeklySales from "../MIS/WeeklySales.jsx";
import StockStatement from "../MIS/StockStatement.jsx";
import StockAnalysis from "../MIS/StockAnalysis.jsx";
import PurchaseVsSales from "../MIS/PurchaseVsSales.jsx";
import SalesVsPurchase from "../MIS/SalesVsPurchase.jsx";
import SalesComparison from "../MIS/SalesComparison.jsx";
import StockMatrixReport from "../MIS/StockMatrixReport.jsx";
import SalesMatrixReport from "../MIS/SalesMatrixReport.jsx";
import PurchaseAnalysis from "../MIS/PurchaseAnalysis.jsx";
import StockAgeingReport from "../MIS/StockAgeingReport.jsx";
import SalesLiquidationReport from "../MIS/SalesLiquidationReport.jsx";
import StockComparison from "../MIS/StockComparison.jsx";
import PurchaseOrderAnalysis from "../MIS/PurchaseOrderAnalysis.jsx";
import DateChange from "../Setup/DateChange.jsx";
import GeneralSetup from "../Setup/GeneralSetup.jsx";
import CommonSetup from "../Setup/CommonSetup.jsx";
import OpeningBalance from "../Setup/OpeningBalance.jsx";
import UserRights from "../Setup/UserRights.jsx";
import ItemCategorySetup from "../Setup/ItemCategorySetup.jsx";
import EntrySetup from "../Setup/EntrySetup.jsx";
import ExportSetup from "../Setup/ExportSetup.jsx";
import StockMergeSetup from "../Setup/StockMergeSetup.jsx";
import MasterExportSetup from "../Setup/MasterExportSetup.jsx";
import PurchaseSetup from "../Setup/PurchaseSetup.jsx";
import PurchaseEntryNo from "../Setup/PurchaseEntryNo.jsx";
import PurchaseGroupEntryNo from "../Setup/PurchaseGroupEntryNo.jsx";
import CostEncryption from "../Setup/CostEncryption.jsx";
import BarcodeSetup from "../Setup/BarcodeSetup.jsx";
import BarcodePrintSetup from "../Setup/BarcodePrintSetup.jsx";
import BarcodePrintOldSetup from "../Setup/BarcodePrintOldSetup.jsx";
import MarginSetup from "../Setup/MarginSetup.jsx";
import SalesSetup from "../Setup/SalesSetup.jsx";
import SalesPrefixSetup, {
  SalesReturnPrefixSetup,
  SettlementPrefixSetup,
  SalesUnaccountablePrefixSetup,
} from "../Setup/SalesPrefixSetup.jsx";
import SchemeDefinition from "../Setup/SchemeDefinition.jsx";
import EmployeeCommissionSetup from "../Setup/EmployeeCommissionSetup.jsx";
import CounterSectionSetup from "../Setup/CounterSectionSetup.jsx";
import DenominationSetup from "../Setup/DenominationSetup.jsx";
import LocationIncentiveSetup from "../Setup/LocationIncentiveSetup.jsx";
import ProductIncentiveSetup from "../Setup/ProductIncentiveSetup.jsx";
import EmployeeMappingSetup from "../Setup/EmployeeMappingSetup.jsx";
import BulkSalesSetup from "../Setup/BulkSalesSetup.jsx";
import LRSetup from "../Setup/LRSetup.jsx";
import MasterExportData from "../Setup/MasterExportData.jsx";
import MasterImportData from "../Setup/MasterImportData.jsx";
import StockTakingSetup from "../Setup/StockTakingSetup.jsx";
import PaymentSetup from "../Setup/PaymentSetup.jsx";
import ExportToAccounts from "../Setup/ExportToAccounts.jsx";
import CFormSetup from "../Setup/CFormSetup.jsx";
import AccountsImport from "../Setup/AccountsImport.jsx";
import ItemChange from "../Tools/ItemChange.jsx";
import CityMerge from "../Tools/CityMerge.jsx";
import PortMapping from "../Tools/PortMapping.jsx";
import SmsTool from "../Tools/SmsTool.jsx";
import UserPasswordChange from "../Tools/UserPasswordChange.jsx";
import ExceptionsTool from "../Tools/ExceptionsTool.jsx";
import PayModeChange from "../Tools/PayModeChange.jsx";
import DenominationTool from "../Tools/DenominationTool.jsx";
import DbConversion from "../Tools/DbConversion.jsx";
import HoleCodeUpdate from "../Tools/HoleCodeUpdate.jsx";
import StructureCheck from "../Tools/StructureCheck.jsx";
import BackupDatabase from "../Tools/BackupDatabase.jsx";
import OfflineCreation from "../Tools/OfflineCreation.jsx";
import OfflineSystemMaster from "../Tools/OfflineSystemMaster.jsx";
import ExeVersionPopup from "../Tools/ExeVersionPopup.jsx";
import IndexUpdationBanner from "../Tools/IndexUpdationBanner.jsx";




// Helper function to format tab title like classic ERP (e.g. "Location Listing", "Supplier Listing")
function getTabTitle(label) {
  if (!label) return "Listing";
  if (label === "Multi-View" || label === "MultiView") return "Multi View Report";
  if (label === "Consolidate Counter Bill") return "Consolidate Counter Bill Report";
  if (label === "Consolidate System Bill") return "Consolidate System Bill Report";
  if (label === "Sales MULTI-Column" || label === "Sales Multi-Column") return "Sales Multi Column Report";
  if (label === "Total Sales") return "Total Sales Report";
  if (label === "Date-Wise Sales Register") return "DateWise Sales Register";
  if (label === "Section-Wise Sales") return "SectionWise Sales";
  if (label === "Daily Sales") return "Daily Sales Report";
  if (label === "Counter-Section Sales 1" || label === "CounterSectionSales") return "Counter Section Sales";
  if (label === "Day-Wise Profit" || label === "Daywise Profit" || label === "Day-wise Profile") return "Daywise Profit Report";
  if (label === "Floor-Wise Sales" || label === "Floor-wise sales" || label === "FloorWiseSales") return "Floor Wise Sales Summary";
  if (label === "Combined Sales Report" || label === "Combined Sales" || label === "CombinedSummary") return "Combined Summary Report";
  if (label === "Combine Group Balance Report" || label === "Combine Group Balance") return "Combine Group Balance";
  if (label === "Combine Ledger Report") return "Combine Ledger Report";
  if (label === "Combine Monthwise Report" || label === "Monthwise Report") return "Monthwise Report";
  if (label === "Company Consolidate Report") return "Company Consolidate Report";
  if (label === "Combine Trial Balance Report" || label === "Combine Trial Balance") return "Combine Trial Balance";
  if (label === "Combine Group Ledger Report" || label === "Combine Group Ledger Rpt") return "Combine Group Ledger Rpt";
  if (label === "Combine T_P_L_Balance Report" || label === "Combine T_P_L Balance Report") return "Combine Trading, ProfitOrLoss and BalanceSheet";
  if (label === "Group Transaction Head List" || label === "Transaction Head List") return "Transaction Head List";
  if (label === "Agent For Transaction Head" || label === "Agent For TransactionHead Report") return "Agent For TransactionHead Report";
  if (label === "Supplier Cheque Printing") return "Cheque Printing";
  if (label === "General Cheque List Report" || label === "General Cheque Printing") return "General Cheque Printing";
  if (label === "Supplier Payment Slip Print") return "Supplier Payment Slip Print";
  if (label === "Supplier Payment Pending") return "Supplier Payment Pending";
  if (label === "Address Print") return "Address Print";
  if (label === "Supplier Payment Group List" || label === "Supplier Group List Print") return "Supplier Group List Print";
  if (label === "Supplier Payment Details") return "Supplier Payment Details";
  if (label === "Cheque Cancel") return "Cheque Cancel";
  if (label === "Companywise Pending Report" || label === "Companywise Pending") return "Companywise Pending";
  if (label === "Daywise Analysis") return "Daywise Analysis";
  if (label === "Monthwise Analysis") return "Monthwise Analysis";
  if (label === "Yearwise Analysis") return "Yearwise Analysis";
  if (label === "Custom Head Analysis" || label === "Custom Analysis Report") return "Custom Analysis Report";
  if (label === "Sales Analysis") return "Sales Analysis";
  if (label === "SectionWise Sales Analysis" || label === "Section Wise Analysis") return "Section Wise Analysis";
  if (label === "Sales Statement") return "Sales Statement";
  if (label === "Day Wise Sales Graph" || label === "Sales Graph") return "Sales Graph";
  if (label === "Weekly Sales" || label === "Weekly Analysis") return "Weekly Analysis";
  if (label === "Stock Statement" || label === "Stock Report") return "Stock Report";
  if (label === "Stock Analysis") return "Stock Analysis";
  if (label === "Purchase Vs Sales" || label === "PURCHASE VS SALES") return "PURCHASE VS SALES";
  if (label === "Sales Vs Purchase" || label === "SALES VS PURCHASE") return "SALES VS PURCHASE";
  if (label === "Sales Comparison" || label === "PERIODWISE COMPARISION") return "PERIODWISE COMPARISION";
  if (label === "Stock Matrix Report") return "Stock Matrix Report";
  if (label === "Sales Matrix Report") return "Sales Matrix Report";
  if (label === "Purchase Analysis") return "Purchase Analysis";
  if (label === "Stock Ageing Report" || label === "Stock Aging Report" || label === "Stock Ageing") return "Stock Ageing";
  if (label === "Sales Liquidation Report") return "Sales Liquidation Report";
  if (label === "Stock Comparison" || label === "Stock Comparision") return "Stock Comparision";
  if (label === "PurchaseOrder Analysis" || label === "Purchase Order Analysis") return "PurchaseOrder Analysis";
  if (label === "Setup General") return "General Setup";
  if (label === "Setup Purchase") return "Purchase Setup";
  if (label === "Setup Sales" || label === "Sales Setup") return "Sales Setup";
  if (label === "User Rights") return "User Rights Listing";
  if (label === "Export Setup") return "Accounts Setup";
  if (label === "Stock Merge Setup") return "STOCK MERGE Listing";
  if (label === "Cost Encryption") return "Cost Encryption Setup";
  if (label === "Barcode") return "Barcode Setup Listing";
  if (label === "Barcode Print" || label === "Barcode Print Old") return "Barcode Print Setup Listing";
  if (label === "Margin") return "Margin Setup Listing";
  if (label === "Sales Prefix") return "Sales Prefix Setup";
  if (label === "Sales Return Prefix") return "Sales Return Prefix Setup";
  if (label === "Settlement Prefix") return "Settlement Prefix Setup";
  if (label === "Scheme Definition") return "Scheme Definition Listing";
  if (label === "Sales Unaccountable Prefix" || label === "Sales UnAccountable Prefix") return "Sales UnAccountable Prefix Setup";
  if (label === "Employee Commision" || label === "Employee Commission") return "Employee Commission Setup";
  if (label === "Counter-Section") return "Counter/Section Setup";
  if (label === "Denomination Setup") return "Denomination & Day Book Setup";
  if (label === "Location Based Incentive") return "Location Based Incentive";
  if (label === "Product Incentive Setup") return "ProductIncentive Setup";
  if (label === "Employee Mapping Setup") return "EmployeeMapping Setup";
  if (label === "LR Setup") return "LREntrySetup";
  if (label === "Master Import") return "Import Master";
  if (label === "StockTakingOnly") return "Stock Taking";
  if (label === "Export To Accounts") return "Accounts Posting";
  if (label === "C Form") return "C Form Setup";
  if (label === "Accounts Import") return "Accounts Posting From SSRetail";
  if (label === "Item Change") return "Product Change";
  if (label === "Port Mapping") return "Printer Port Mapping";
  if (label === "User Password Change") return "Change User Password";
  if (label === "DB Conversion") return "Db Conversion";
  if (label === "Hole Code Update") return "Hole Code Listing";
  if (label === "Offline System Master") return "Offline SystemMas Listing";
  if (
    label === "Date Change" ||
    label === "Common Setup" ||
    label === "Opening Balance" ||
    label === "Item Category" ||
    label === "Entry Setup" ||
    label === "Master Export Setup" ||
    label === "Purchase Entry No" ||
    label === "Purchase Group Entry No" ||
    label === "Master Export" ||
    label === "Payment Setup" ||
    label === "Bulk Sales" ||
    label === "Exceptions" ||
    label === "Pay Mode Change" ||
    label === "Denomination" ||
    label === "City Merge" ||
    label === "EXEVersion" ||
    label === "Structure Check" ||
    label === "Backup Database" ||
    label === "Index Updation" ||
    label === "Offline Creation" ||
    label === "SMS"
  )
    return label;
  if (label === "Status Statement" || label === "Status Report" || label === "StatusReport") return "Status Report";
  if (label === "Employee Target Report" || label === "Employee Target" || label === "EmployeeTarget") return "EmployeeTarget";
  if (label === "Profit/Loss Report" || label === "Profile/Loss Report" || label === "Profit Loss Report") return "Profit Loss Report";
  if (label === "Monthwise Sales" || label === "MonthWise Sales") return "MonthWise Sales";
  if (label === "Bill Reference" || label === "Bill Wise Reference") return "Bill Wise Reference";
  if (label === "E-Sales" || label === "E-Sales Report") return "E-Sales Report";
  if (label === "Taxwise" || label === "Sales Tax Report" || label === "Sales Taxwise Report") return "Sales Tax Report";
  if (label === "Counter-Wise Tax Sales" || label === "Counterwise Tax Report") return "Counterwise Tax Report";
  if (label === "Product Wise Sales Tax Report" || label === "ProductWise Sales Tax Report") return "ProductWise Sales Tax Report";
  if (label === "Month Wise Sales Tax Report") return "Month Wise Sales Tax Report";
  if (label === "GST Tax Report") return "GST Tax Report";
  if (label === "GST R1 Report" || label === "GST R 1 Report") return "GST R 1 Report";
  if (label === "eINVOICE BILL" || label === "EINNVOICE" || label === "Sales - Detail Report") return "EINNVOICE";
  if (label === "Sales Discount" || label === "Sales Discount Report") return "Sales Discount Report";
  if (label === "Final Discount" || label === "Final Discount Report") return "Final Discount Report";
  if (label === "Discount Verification Report" || label === "Sales Discount Verification") return "Sales Discount Verification";

  // Invoice Reports
  if (label === "Sales Invoice Report") return "Sales Invoice Report";
  if (label === "Sales Invoice Return Report" || label === "SalesInvoice Return") return "SalesInvoice Return";
  if (label === "Sales Invoice Tax Report") return "Sales Invoice Tax Report";
  if (label === "Sales Invoice Return Tax Report") return "Sales Invoice Return Tax Report";
  if (label === "Sales Invoice Statement" || label === "SalesInvoice Statement") return "SalesInvoice Statement";
  if (label === "Sales Manufacture Invoice") return "Sales Invoice Report";

  // Commission Reports
  if (label === "Employee Commission" || label === "Employee Commission Report") return "Employee Commission Report";
  if (label === "Fixed Commission Report" || label === "frmFixedCommissionReport") return "frmFixedCommissionReport";
  if (label === "Sectionwise Commission Report" || label === "FrmSectionwiseCommission") return "FrmSectionwiseCommission";
  if (label === "New Commission Report") return "Employee Commission";
  if (label === "Employee Commission Preparation" || label === "Employee Comission Prepration") return "Employee Comission Prepration";

  // Purchase Reports
  if (label === "Purchase Summary Report" || label === "Purchase Report") return "Purchase Summary Report";
  if (label === "Purchase Return Summary Report" || label === "Purchase Return Report") return "Purchase Return Summary Report";
  if (label === "Purchase / Purchase Return Taxwise Report" || label === "Purchase Taxwise Report") return "Purchase / Purchase Return Taxwise Report";
  if (label === "Credit / Debit / RateDiff Report" || label === "CreditDebitRateDiffReport") return "Credit / Debit / RateDiff Report";
  if (label === "Credit / Debit / RateDiff Summary Report" || label === "CreditDebitRateDiffSummaryReport") return "Credit / Debit / RateDiff Summary Report";
  if (label === "Purchase Summary") return "Purchase Summary";
  if (label === "Purchase Analysis Report" || label === "Purchase Analysis") return "Purchase Analysis Report";
  if (label === "Purchase Statement") return "Purchase Statement";
  if (label === "Bill Pass Report" || label === "Bill Pass System" || label === "Bill Pass") return "Bill Pass Report";
  if (label === "Purchase Due Date Summary Report" || label === "Purchase Due Date Summary") return "Purchase Due Date Summary Report";

  // Inventory, Job Work & Other Reports
  if (label === "Purchase Order Document/Summary" || label === "Purchase Order Document / Summary" || label === "Purchase Order Summary/Document Report") return "Purchase Order Summary/Document Report";
  if (label === "Purchase Order Pending Report" || label === "Purchase Order Pending Details") return "Purchase Order Pending Details";
  if (label === "Purchase Inward Doc/Summary" || label === "Purchase Inward Doc / Summary" || label === "PurchaseInwardReport") return "PurchaseInwardReport";
  if (label === "Stock Adjustment Document/Summary" || label === "Stock Adjustment Document / Summary" || label === "Stock Adjustment Note") return "Stock Adjustment Note";
  if (label === "Job Work Issue Reports" || label === "Job Work Issue Report") return "Job Work Issue Report";
  if (label === "Cash Balance" || label === "Cash Balance Report") return "Cash Balance Report";
  if (label === "Courier Report") return "Courier Report";
  if (label === "Cash Counter Summary Report") return "Cash Counter Summary Report";
  if (label === "Daily Expense Report" || label === "Day Book Report") return "Day Book Report";
  if (label === "Product ROL Report" || label === "Product ROL" || label === "ProductROLReport" || label === "ROL") return "ProductROLReport";
  if (label === "Customer / Supplier" || label === "Customer / Supplier Report" || label === "frmCustomerAndSupplierReport") return "frmCustomerAndSupplierReport";

  // Payment, Stock Check & Festival Reports
  if (label === "Supplier Payment Report" || label === "Payment Summary") return "Supplier Payment Report";
  if (label === "Payment Pending" || label === "PAYMENT PENDING") return "Payment Pending";
  if (label === "Cheque Printing" || label === "CHEQUE PRINTING") return "Cheque Printing";
  if (label === "Year End Stock Report" || label === "Year Stock Report" || label === "Year Stock Check") return "Year End Stock Report";
  if (label === "Stock Check Report") return "Stock Check Report";
  if (label === "Festival Report" || label === "Festival Summary") return "Festival Report";
  if (label === "Festival Profit Loss Report" || label === "FestProfitLossRpt" || label === "MONTHWISE PROFIT LOSS") return "Festival Profit Loss Report";
  if (label === "Festival Statement Report" || label === "Festival Stock Report") return "Festival Statement Report";
  if (
    label.startsWith("LR ") ||
    label.startsWith("Purchase ") ||
    label.startsWith("Sales ") ||
    label.startsWith("Payment ") ||
    label.startsWith("Loyalty") ||
    label.startsWith("Manual ") ||
    label.startsWith("ManualVoucher") ||
    label.startsWith("Gift Voucher") ||
    label.startsWith("GIFT VOUCHER") ||
    label.startsWith("Settlement") ||
    label === "Day Book" ||
    label === "Cash Balance" ||
    label === "Courier Inward" ||
    label.startsWith("Cash Drawer") ||
    label === "Sales Man Edit" ||
    label === "Template Clear Off" ||
    label.startsWith("Stock ") ||
    label.startsWith("Manual Stock") ||
    label.startsWith("Year Stock") ||
    label.startsWith("Apply Discount") ||
    label === "Export" ||
    label === "Branch Export" ||
    label.startsWith("Credit/Debit") ||
    label.startsWith("Festival") ||
    label.startsWith("Bit ") ||
    label.endsWith(" Report") ||
    label.endsWith(" Reports") ||
    label.endsWith(" Statement") ||
    label.endsWith(" Statements") ||
    label.endsWith(" Register") ||
    label.endsWith(" Analysis") ||
    label.endsWith(" Book") ||
    label.endsWith(" Print") ||
    label.endsWith(" Copy") ||
    label.endsWith(" Preparation") ||
    label.startsWith("Combine ") ||
    label.startsWith("Company Consolidate") ||
    label.startsWith("Consolidate ") ||
    label === "Bill Copy" ||
    label === "Multi-View" ||
    label === "Taxwise" ||
    label === "eINVOICE BILL" ||
    label === "E-Sales" ||
    label === "Total Sales" ||
    label === "Daily Sales" ||
    label === "Day-Wise Profit" ||
    label === "Bill Reference"
  )
    return label;
  if (label === "Stock Transfer Report") return "Stock Transfer Report";
  if (label === "STN Document Report") return "STN Document Report";
  if (label === "Stock Inward Verification" || label === "StockInward Verification Reports") return "StockInward Verification Reports";
  if (label === "Manual Stock Transfer Report" || label === "ManualStock Transfer") return "ManualStockTransferReport";
  if (label === "Return Bill Copy" || label === "Duplicate Bill") return "Duplicate Bill";
  if (label === "Bill-wise" || label === "Sales Return Bill Wise Report") return "Sales Return Bill Wise Report";
  if (label === "Register" || label === "Sales Return Register Report") return "Sales Return Register Report";
  if (label === "Sales Return Verification Report" || label === "Sales Return Verfiication Report") return "Sales Return Verification Report";
  if (label === "Sticker Printing") return "Sticker Printing";
  if (label === "Employee Printing" || label === "Employee Sticker") return "Employee Sticker";

  if (label === "Item History" || label === "Item Report") return "Item History";
  if (label === "Stock As On" || label === "StockAsOnReport") return "Stock As On";
  if (label === "TurnOverReport" || label === "Turnover Report") return "TurnOverReport";
  if (label === "LR Entry Report" || label === "LR Reports") return "LR Reports";
  if (label === "LR Issue Report" || label === "LRIssueReport") return "LR Issue Report";
  if (label === "LR Receipt Report" || label === "LRReceiptReport") return "LR Receipt Report";
  if (label === "LR Pending Issue Report" || label === "LRPendingIssueReport") return "LR Pending Issue Report";
  if (label === "Purchase-LR Comparision" || label === "Purchase LR Report") return "Purchase LR Report";

  // Cashier Reports
  if (label === "Settlement Document Summary" || label === "Settlement Document/Summary" || label === "Settlement Summary") return "Settlement Summary";
  if (label === "Un-Settled Sales Bill" || label === "Un-settled Sales bill" || label === "UnSettled Sales Bill") return "UnSettled Sales Bill";
  if (label === "Cashier Wise" || label === "Cashier wise Report") return "Cashier wise Report";
  if (label === "Settlement Bill Copy") return "Settlement Bill Copy";
  if (label === "Settlement Sales Report") return "Settlement Sales Report";
  if (label === "Manual Voucher Copy" || label === "ManualVoucher BillCopy") return "ManualVoucher BillCopy";
  if (label === "Manual Voucher Document/Settlement" || label === "Manual Voucher Report" || label === "Manual Voucher Document/Summary") return "Manual Voucher Report";
  if (label === "Sales vs Settlement" || label === "Sales Vs Settlement Report" || label === "Sales Vs Settlement Report\"") return "Sales Vs Settlement Report\"";
  if (label === "Balance Settlement Report") return "Balance Settlement Report";
  if (label === "Settlement Abstraction Report" || label === "Sales Settlement Wise") return "Sales Settlement Wise";

  // Accounts Reports
  if (label === "Partywise Report" || label === "Partywise Statement" || label === "Partywise Statement Report") return "Partywise Statement";
  if (label === "Trial Balance Report" || label === "Trial Balance") return "Trial Balance Report";
  if (label === "Ledger Report") return "Ledger Report";
  if (label === "All Ledger Report") return "All Ledger Report";
  if (label === "Final Accounts Report" || label === "Trading Profit & Loss And Balance Sheet Report") return "Trading Profit & Loss And Balance Sheet Report";

  // Other Reports (Season Head, C-Form, VAT)
  if (label === "Season Head Report") return "Season Head Report";
  if (label === "C Form Preparation" || label === "CForm Preparation") return "CForm Preparation";
  if (label === "C Form Print") return "C Form Print";
  if (label === "VAT Report") return "VAT Report";

  // Daily Reports & Verification Reports
  if (label === "Day Book" || label === "Daily Transaction Report") return "Daily Transaction Report";
  if (label === "Cash Book" || label === "Daily Cash Transaction") return "Daily Cash Transaction";
  if (label === "Bank Book") return "Bank Book";
  if (label === "Purchase Verification Report") return "Purchase Verification Report";
  if (label === "Transaction Head Verification Report" || label === "Transaction Verification") return "Transaction Verification";

  if (label.endsWith(" Listing")) return label;
  const clean = label.replace(/\s+Master$/i, "");
  return `${clean} Listing`;
}

export default function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();

  const adminFromState = location.state?.admin || null;
  const stored = !adminFromState
    ? JSON.parse(localStorage.getItem("admin") || "null")
    : null;
  const admin = adminFromState || stored;

  // Multi-Tab MDI State
  const [tabs, setTabs] = useState([]);
  const [activeTab, setActiveTab] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [showExeVersion, setShowExeVersion] = useState(false);
  const [indexUpdationState, setIndexUpdationState] = useState(null);
  const [currentSkin, setCurrentSkin] = useState(
    () => localStorage.getItem("ssretail_skin") || "Caramel"
  );

  const handleSelectSkin = useCallback((skinName) => {
    setCurrentSkin(skinName);
    localStorage.setItem("ssretail_skin", skinName);
  }, []);

  const handleCloseAll = useCallback(() => {
    setTabs([]);
    setActiveTab(null);
  }, []);

  // Redirect to login if unauthenticated
  useEffect(() => {
    if (!admin) {
      navigate("/", { replace: true });
    }
  }, [admin, navigate]);

  const adminId = admin ? admin.id : null;

  const handleLogout = useCallback(() => {
    setDialog({
      isOpen: true,
      title: "Confirm Log Off",
      message: "Are you sure you want to log off and exit SSRetails ERP?",
      type: "confirm",
      confirmText: "Log Off",
      cancelText: "Cancel",
      onConfirm: () => {
        setDialog(null);
        localStorage.removeItem("admin");
        navigate("/", { replace: true });
      },
      onCancel: () => setDialog(null),
    });
  }, [navigate]);

  // Open a new tab, focus existing one, or trigger global Tools overlays
  const handleNavigate = useCallback((label) => {
    if (label === "EXEVersion") {
      setShowExeVersion(true);
      return;
    }
    if (label === "Index Updation") {
      setIndexUpdationState({ running: true, message: "" });
      fetch("http://127.0.0.1:8000/api/tools/index-updation/run/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ db_type: "Both" }),
      })
        .then((r) => r.json())
        .then((d) => {
          setIndexUpdationState({
            running: false,
            message: d.message || d.error || "Index updation finished.",
          });
        })
        .catch((err) => {
          setIndexUpdationState({ running: false, message: String(err) });
        });
      return;
    }
    setTabs((prev) => {
      if (!prev.includes(label)) {
        return [...prev, label];
      }
      return prev;
    });
    setActiveTab(label);
  }, []);

  // Close specific tab
  const handleCloseTab = useCallback((tabToClose) => {
    setTabs((prev) => {
      const idx = prev.indexOf(tabToClose);
      const nextTabs = prev.filter((t) => t !== tabToClose);

      if (activeTab === tabToClose) {
        if (nextTabs.length > 0) {
          const newIdx = Math.max(0, idx - 1);
          setActiveTab(nextTabs[newIdx]);
        } else {
          setActiveTab(null);
        }
      }
      return nextTabs;
    });
  }, [activeTab]);

  // Global shortcut to close active tab (Ctrl+F4 / Escape)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isCloseKey =
        e.key === "Escape" ||
        ((e.ctrlKey || e.metaKey) && (e.key === "F4" || e.keyCode === 115));

      if (isCloseKey && activeTab) {
        e.preventDefault();
        e.stopPropagation();
        handleCloseTab(activeTab);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTab, handleCloseTab]);

  if (!admin) return null;

  // Render component for each tab
  const renderScreenComponent = (tabKey) => {
    const onExit = () => handleCloseTab(tabKey);

    switch (tabKey) {
      // General
      case "Country":
        return <Country adminId={adminId} onExit={onExit} />;
      case "State":
        return <State adminId={adminId} onExit={onExit} />;
      case "City":
        return <City adminId={adminId} onExit={onExit} />;
      case "Title":
        return <Title adminId={adminId} onExit={onExit} />;
      case "Grade":
        return <Grade adminId={adminId} onExit={onExit} />;
      case "Group":
        return <Group adminId={adminId} onExit={onExit} />;
      case "Category":
        return <Category adminId={adminId} onExit={onExit} />;
      case "Relation":
        return <Relation adminId={adminId} onExit={onExit} />;
      case "Religion":
        return <Religion adminId={adminId} onExit={onExit} />;
      case "Occupation":
        return <Occupation adminId={adminId} onExit={onExit} />;
      case "Bank":
        return <Bank adminId={adminId} onExit={onExit} />;
      case "Employee":
        return <Employee adminId={adminId} onExit={onExit} />;
      case "Tax Type":
        return <TaxType adminId={adminId} onExit={onExit} />;
      case "System":
      case "System Master":
      case "SystemMas":
        return <SystemMas adminId={adminId} onExit={onExit} />;
      case "Counter":
      case "Counters":
      case "Counter Master":
        return <Counter adminId={adminId} onExit={onExit} />;
      case "System Counter Integration 2":
      case "System Counter Integration":
      case "System-Counter Integration":
        return <SystemCounterIntegration adminId={adminId} onExit={onExit} />;
      case "Counter Group 1":
      case "Counter Group":
      case "Counter Group Master":
        return <CounterGroup1 adminId={adminId} onExit={onExit} />;
      case "Gift Voucher":
      case "Gift voucher":
        return <GiftVoucher adminId={adminId} onExit={onExit} />;
      case "Payment Mode":
        return <PaymentMode adminId={adminId} onExit={onExit} />;
      case "Discount Type":
        return <DiscountType adminId={adminId} onExit={onExit} />;
      case "Income and Expenses 3":
      case "Income and Expenses":
      case "Income And Expense":
      case "Income and Expense":
        return <IncomeAndExpense adminId={adminId} onExit={onExit} />;
      case "Department":
        return <Department adminId={adminId} onExit={onExit} />;
      case "Floor":
        return <Floor adminId={adminId} onExit={onExit} />;
      case "Transfer Mode":
        return <TransferMode adminId={adminId} onExit={onExit} />;
      case "Star":
        return <Star adminId={adminId} onExit={onExit} />;

      // Location & Company
      case "Location":
        return <Location adminId={adminId} onExit={onExit} />;
      case "Company":
        return <Company adminId={adminId} onExit={onExit} />;

      // Purchase Type & Document Type
      case "Purchase Type":
        return <PurchaseType adminId={adminId} onExit={onExit} />;
      case "Document Type":
        return <DocumentType adminId={adminId} onExit={onExit} />;
      case "Courier Type":
      case "Courier Type Mas":
        return <CourierType adminId={adminId} onExit={onExit} />;

      // Job Work
      case "Job Work Charged Header":
      case "Job Work Charged Head":
      case "Job Work Charge Head":
        return <JobWorkChargeHead adminId={adminId} onExit={onExit} />;
      case "Tailor Mas":
      case "Tailor":
      case "Tailor Master":
        return <Tailor adminId={adminId} onExit={onExit} />;
      case "Consumption Master":
      case "Consumption":
        return <ConsumptionMaster adminId={adminId} onExit={onExit} />;

      // Tally
      case "Group Head":
        return <GroupHead adminId={adminId} onExit={onExit} />;
      case "Account Head":
        return <AccountHead adminId={adminId} onExit={onExit} />;

      // Accounts
      case "Accounts Group Head":
      case "Account Group Head":
        return <AccountsGroupHead adminId={adminId} onExit={onExit} />;
      case "Naration":
        return <Naration adminId={adminId} onExit={onExit} />;
      case "Transaction Head":
        return <TransactionHead adminId={adminId} onExit={onExit} />;

      // Item Definition Masters
      case "Item":
      case "Item Master":
        return <Item adminId={adminId} onExit={onExit} />;
      case "UOM":
      case "UOM Master":
        return <UOM adminId={adminId} onExit={onExit} />;
      case "Product":
      case "Product Master":
        return <Product adminId={adminId} onExit={onExit} />;
      case "Commodity Code":
      case "Commodity code":
      case "Commodity Code Master":
      case "Commudity Code":
        return <CommodityCode adminId={adminId} onExit={onExit} />;
      case "ROL":
      case "ROL Master":
        return <ROL adminId={adminId} onExit={onExit} />;

      // Intractors
      case "Supplier":
      case "Supplier Master":
        return <Supplier adminId={adminId} onExit={onExit} />;
      case "Agent":
      case "Agent Master":
        return <Agent adminId={adminId} onExit={onExit} />;
      case "Manufacture":
      case "Manufacture Master":
        return <Manufacture adminId={adminId} onExit={onExit} />;
      case "Customer":
      case "Customer Master":
        return <Customer adminId={adminId} onExit={onExit} />;
      case "Courier":
      case "Courier Master":
      case "courier":
        return <Courier adminId={adminId} onExit={onExit} />;
      case "Transport":
      case "Transport Master":
      case "transport":
        return <Transport adminId={adminId} onExit={onExit} />;

      // Transaction -> LR
      case "LR Entry":
      case "LREntry":
        return <LREntry adminId={adminId} onExit={onExit} />;
      case "LR Issue":
      case "LR Issue Entry":
      case "LRIssue":
        return <LRIssue adminId={adminId} onExit={onExit} />;
      case "LR Receipt":
      case "LR Receipt Entry":
      case "LRReceipt":
        return <LRReceipt adminId={adminId} onExit={onExit} />;
      case "LR Export":
      case "LRExport":
        return <LRExport adminId={adminId} onExit={onExit} />;
      case "LR Account Post":
      case "LR Accounts Post":
      case "LRAccountPost":
        return <LRAccountPost adminId={adminId} onExit={onExit} />;

      // Transaction -> Purchase Order
      case "Purchase Order":
      case "PurchaseOrder":
        return <PurchaseOrder adminId={adminId} onExit={onExit} />;

      // Transaction -> Payment
      case "Payment Entry":
      case "PaymentEntry":
      case "Payment":
        return <PaymentEntry adminId={adminId} onExit={onExit} />;

      // Transaction -> Loyalty Card
      case "Loyalty Block":
      case "LoyaltyBlock":
      case "LoyaltyCard Update":
      case "Loyalty Card Update":
        return <LoyaltyBlock adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Manual Entry Cancel":
      case "ManualEntryCancel":
      case "Manual Cancel":
        return <ManualEntryCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Transaction -> Gift Voucher
      case "Gift Voucher Issue":
      case "GiftVoucherIssue":
      case "GIFT VOUCHER ISSUE":
        return <GiftVoucherIssue adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Gift Voucher Issue Cancel":
      case "Gift Voucher Cancel":
      case "GiftVoucherCancel":
      case "GiftVoucherIssueCancel":
        return <GiftVoucherCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Transaction -> Settlement
      case "Settlement Cancel":
      case "SettlementCancel":
        return <SettlementCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Manual Voucher Cancel":
      case "ManualVoucher Cancel":
      case "ManualVoucherCancel":
        return <ManualVoucherCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Transaction -> Others
      case "Day Book":
      case "DayBook":
      case "Cash Balance":
        return <DayBook adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Courier Inward":
      case "CourierInward":
        return <CourierInward adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Cash Drawer Denomination":
      case "CashDrawerDenomination":
      case "Cash Drawer With Denomination":
        return <CashDrawerDenomination adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Man Edit":
      case "SalesManEdit":
      case "Salesman Edit":
        return <SalesManEdit adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Template Clear Off":
      case "TemplateClearOff":
        return <TemplateClearOff adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Transaction -> Stock
      case "Stock Adjustment Note":
      case "StockAdjustmentNote":
        return <StockAdjustmentNote adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Transfer":
      case "StockTransfer":
      case "Stock Transfer Entry":
        return <StockTransfer adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Manual Stock Transfer":
      case "ManualStockTransfer":
      case "Manual Stock Transfer Entry":
        return <ManualStockTransfer adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Export":
      case "Stock Export":
      case "StockExport":
        return <StockExport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Inward":
      case "StockInward":
      case "Stock Inward Entry":
        return <StockInward adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Branch Export":
      case "BranchExport":
        return <BranchExport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Transaction -> Stock -> Options
      case "Stock Check Clear":
      case "StockCheckClear":
        return <StockCheckClear adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Check":
      case "StockCheck":
      case "Stock Check Entry":
        return <StockCheck adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Year Stock Check":
      case "YearStockCheck":
      case "Year Stock Check Entry":
        return <YearStockCheck adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Item Change":
      case "StockItemChange":
        return <StockItemChange adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Merge":
      case "StockMerge":
        return <StockMerge adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Apply Discount":
      case "ApplyDiscount":
        return <ApplyDiscount adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Transaction -> Purchase
      case "Purchase Entry":
      case "PurchaseEntry":
        return <PurchaseEntry adminId={adminId} isUpdation={false} onClose={onExit} onExit={onExit} />;

      case "Purchase Updation":
      case "PurchaseUpdation":
        return <PurchaseEntry adminId={adminId} isUpdation={true} onClose={onExit} onExit={onExit} />;

      case "Purchase Return":
      case "PurchaseReturn":
      case "Purchase Return Entry":
        return <PurchaseReturn adminId={adminId} isDC={false} onClose={onExit} onExit={onExit} />;

      case "PurchaseReturn Dc":
      case "PurchaseReturnDc":
      case "Purchase Return DC":
        return <PurchaseReturnDc adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Credit/Debit/Rate Difference":
      case "CreditDebitRateDiff":
      case "Debit Note Entry":
      case "Debit Note":
        return <CreditDebitRateDiff adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Festival Offer":
      case "FestivalOffer":
      case "Festival Discount":
        return <FestivalOffer adminId={adminId} isBitConversion={false} onClose={onExit} onExit={onExit} />;

      case "Bit Conversion":
      case "BitConversion":
        return <BitConversion adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Transaction -> Sales
      case "Sales Cancel":
      case "SalesCancel":
        return <SalesCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Return Cancel":
      case "SalesReturnCancel":
        return <SalesReturnCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Discount Less":
      case "SalesDiscountLess":
        return <SalesDiscountLess adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Check":
      case "SalesCheck":
        return <SalesCheck adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales":
      case "Sales Entry":
      case "SalesEntry":
        return <SalesEntry adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Transaction -> Sales -> Approval
      case "Sales Approval Cancel":
      case "SalesApprovalCancel":
        return <SalesApprovalCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Approval Return Cancel":
      case "SalesApprovalReturnCancel":
        return <SalesApprovalReturnCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Transaction -> Sales -> Invoice
      case "Sales Invoice":
      case "SalesInvoice":
      case "Sales Invoice Entry":
        return <SalesInvoice adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Invoice Edit":
      case "SalesInvoiceEdit":
        return <SalesInvoiceEdit isManual={false} adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Invoice Manual Edit":
      case "SalesInvoiceManualEdit":
        return <SalesInvoiceEdit isManual={true} adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Invoice Return":
      case "SalesInvoiceReturn":
      case "Sales Invoice Return Entry":
        return <SalesInvoiceReturn adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Invoice Cancel":
      case "SalesInvoiceCancel":
        return <SalesInvoiceCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Invoice Return Cancel":
      case "SalesInvoiceReturnCancel":
        return <SalesInvoiceReturnCancel adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Reports -> Sales
      case "Bill Copy":
      case "BillCopy":
      case "Duplicate Bill":
      case "Duplicate Bill Copy":
        return <BillCopy adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Loyalty Discount Report":
      case "LoyaltySalesReport":
      case "Loyalty Sales":
      case "Loyalty Report":
        return <LoyaltySalesReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Manual / Redemption Report":
      case "Manual And Redemption Report":
      case "ManualRedemptionReport":
        return <ManualRedemptionReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Daily Loyalty Report":
      case "DailyLoyaltyReport":
        return <DailyLoyaltyReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Approval":
      case "SalesApproval":
      case "Sales Approval Report":
        return <SalesApprovalReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Approval Return":
      case "SalesApprovalReturn":
      case "Sales Approval Return Report":
        return <SalesApprovalReturnReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Approval Statement":
      case "SalesApprovalStatement":
      case "SalesApproval Statement":
        return <SalesApprovalStatementReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Reports -> Sales -> Statements
      case "Multi-View":
      case "MultiView":
      case "Multi View Report":
      case "MultiViewReport":
        return <MultiViewReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Consolidate Counter Bill":
      case "ConsolidateCounterBill":
      case "Consolidate Counter Bill Report":
      case "ConsolidateCounterBillReport":
        return <ConsolidateCounterBillReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Consolidate System Bill":
      case "ConsolidateSystemBill":
      case "Consolidate System Bill Report":
      case "ConsolidateSystemBillReport":
        return <ConsolidateSystemBillReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales MULTI-Column":
      case "Sales Multi-Column":
      case "SalesMultiColumn":
      case "Sales Multi Column Report":
      case "SalesMultiColumnReport":
        return <SalesMultiColumnReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Total Sales":
      case "TotalSales":
      case "Total Sales Report":
      case "TotalSalesReport":
        return <TotalSalesReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Date-Wise Sales Register":
      case "DateWise Sales Register":
      case "DateWiseSalesRegister":
      case "Date Wise Sales Register":
        return <DateWiseSalesRegister adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Section-Wise Sales":
      case "SectionWise Sales":
      case "SectionWiseSales":
      case "Section Wise Sales":
        return <SectionWiseSales adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Daily Sales":
      case "DailySales":
      case "Daily Sales Report":
      case "DailySalesReport":
        return <DailySalesReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Counter-Section Sales 1":
      case "Counter Section Sales":
      case "CounterSectionSales":
        return <CounterSectionSales adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Day-Wise Profit":
      case "Day-wise Profile":
      case "Daywise Profit Report":
      case "DaywiseProfitReport":
        return <DaywiseProfitReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Floor-Wise Sales":
      case "Floor-wise sales":
      case "Floor Wise Sales Summary":
      case "FloorWiseSalesSummary":
        return <FloorWiseSalesSummary adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Combined Sales Report":
      case "Combined Sales":
      case "Combined Summary Report":
      case "CombinedSummaryReport":
        return <CombinedSummaryReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Status Statement":
      case "Status Report":
      case "StatusReport":
        return <StatusReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Employee Target Report":
      case "Employee Target":
      case "EmployeeTarget":
      case "EmployeeTargetReport":
        return <EmployeeTargetReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Profit/Loss Report":
      case "Profile/Loss Report":
      case "Profit Loss Report":
      case "ProfitLossReport":
        return <ProfitLossReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Monthwise Sales":
      case "MonthWise Sales":
      case "MonthWiseSales":
        return <MonthWiseSales adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Bill Reference":
      case "Bill Wise Reference":
      case "BillWiseReference":
        return <BillWiseReference adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Tax Reports
      case "E-Sales":
      case "E-Sales Report":
      case "ESalesReport":
        return <ESalesReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Taxwise":
      case "Sales Tax Report":
      case "Sales Taxwise Report":
      case "SalesTaxwiseReport":
        return <SalesTaxwiseReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Counter-Wise Tax Sales":
      case "Counterwise Tax Report":
      case "CounterwiseTaxReport":
        return <CounterwiseTaxReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Product Wise Sales Tax Report":
      case "ProductWise Sales Tax Report":
      case "ProductWiseSalesTaxReport":
        return <ProductWiseSalesTaxReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Month Wise Sales Tax Report":
      case "MonthWise Sales Tax Report":
      case "MonthWiseSalesTaxReport":
        return <MonthWiseSalesTaxReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "GST Tax Report":
      case "GSTTaxReport":
        return <GSTTaxReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "GST R1 Report":
      case "GST R 1 Report":
      case "GSTR1Report":
        return <GSTR1Report adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "eINVOICE BILL":
      case "EINNVOICE":
      case "EInvoiceBillReport":
      case "Sales - Detail Report":
        return <EInvoiceBillReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Discount Reports
      case "Sales Discount":
      case "Sales Discount Report":
      case "SalesDiscountReport":
        return <SalesDiscountReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Final Discount":
      case "Final Discount Report":
      case "FinalDiscountReport":
        return <FinalDiscountReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Discount Verification Report":
      case "Sales Discount Verification":
      case "SalesDiscountVerification":
        return <SalesDiscountVerification adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Invoice Reports
      case "Sales Invoice Report":
      case "SalesInvoiceReport":
        return <SalesInvoiceReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Invoice Return Report":
      case "SalesInvoice Return":
      case "SalesInvoiceReturnReport":
        return <SalesInvoiceReturnReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Invoice Tax Report":
      case "SalesInvoiceTaxReport":
        return <SalesInvoiceTaxReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Invoice Return Tax Report":
      case "SalesInvoiceReturnTaxReport":
        return <SalesInvoiceReturnTaxReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Invoice Statement":
      case "SalesInvoice Statement":
      case "SalesInvoiceStatementReport":
        return <SalesInvoiceStatementReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Manufacture Invoice":
      case "SalesManufactureInvoiceReport":
        return <SalesManufactureInvoiceReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Commission Reports
      case "Employee Commission":
      case "Employee Commission Report":
      case "EmployeeCommissionReport":
        return <EmployeeCommissionReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Fixed Commission Report":
      case "frmFixedCommissionReport":
      case "FixedCommissionReport":
        return <FixedCommissionReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sectionwise Commission Report":
      case "FrmSectionwiseCommission":
      case "SectionwiseCommissionReport":
        return <SectionwiseCommissionReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "New Commission Report":
      case "NewCommissionReport":
        return <NewCommissionReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Employee Commission Preparation":
      case "Employee Comission Prepration":
      case "EmployeeCommissionPreparation":
        return <EmployeeCommissionPreparation adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Reports -> Purchase
      case "Purchase Summary Report":
      case "Purchase Report":
      case "PurchaseReport":
        return <PurchaseReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Return Summary Report":
      case "Purchase Return Report":
      case "PurchaseReturnReport":
        return <PurchaseReturnReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase / Purchase Return Taxwise Report":
      case "Purchase Taxwise Report":
      case "PurchaseTaxwiseReport":
        return <PurchaseTaxwiseReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Credit / Debit / RateDiff Report":
      case "CreditDebitRateDiffReport":
        return <CreditDebitRateDiffReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Credit / Debit / RateDiff Summary Report":
      case "CreditDebitRateDiffSummaryReport":
        return <CreditDebitRateDiffSummaryReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Summary":
      case "PurchaseSummaryReport":
        return <PurchaseSummaryReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Analysis Report":
      case "Purchase Analysis":
      case "PurchaseAnalysisReport":
        return <PurchaseAnalysisReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Statement":
      case "PurchaseStatementReport":
        return <PurchaseStatementReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Bill Pass Report":
      case "Bill Pass System":
      case "Bill Pass":
      case "BillPassReport":
        return <BillPassReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Due Date Summary Report":
      case "Purchase Due Date Summary":
      case "PurchaseDueDateSummaryReport":
        return <PurchaseDueDateSummaryReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Reports -> Inventory, Job Work, Other & Customer/Supplier
      case "Purchase Order Summary/Document Report":
      case "Purchase Order Document/Summary":
      case "Purchase Order Document / Summary":
      case "PurchaseOrderReport":
        return <PurchaseOrderReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Order Pending Details":
      case "Purchase Order Pending Report":
      case "PurchaseOrderPendingReport":
        return <PurchaseOrderPendingReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "PurchaseInwardReport":
      case "Purchase Inward Doc/Summary":
      case "Purchase Inward Doc / Summary":
        return <PurchaseInwardReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Adjustment Note":
      case "Stock Adjustment Document/Summary":
      case "Stock Adjustment Document / Summary":
      case "StockAdjustmentReport":
        return <StockAdjustmentReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Job Work Issue Report":
      case "Job Work Issue Reports":
      case "JobWorkIssueReport":
        return <JobWorkIssueReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Cash Balance Report":
      case "CashBalanceReport":
        return <CashBalanceReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Courier Report":
      case "CourierReport":
        return <CourierReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Cash Counter Summary Report":
      case "CashCounterSummaryReport":
        return <CashCounterSummaryReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Day Book Report":
      case "Daily Expense Report":
      case "DayBookReport":
        return <DayBookReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "ProductROLReport":
      case "Product ROL Report":
      case "Product ROL":
      case "ProductRolReport":
        return <ProductROLReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "frmCustomerAndSupplierReport":
      case "Customer / Supplier":
      case "Customer / Supplier Report":
      case "CustomerSupplierReport":
        return <CustomerSupplierReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Reports -> Payment, Stock Check & Festival Reports
      case "Supplier Payment Report":
      case "Payment Summary":
      case "SupplierPaymentReport":
        return <SupplierPaymentReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Payment Pending":
      case "PAYMENT PENDING":
      case "PaymentPendingReport":
        return <PaymentPendingReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Cheque Printing":
      case "CHEQUE PRINTING":
      case "ChequePrintingReport":
        return <ChequePrintingReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Year End Stock Report":
      case "Year Stock Report":
      case "YearStockReport":
        return <YearStockReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Check Report":
      case "StockCheckReport":
        return <StockCheckReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Festival Report":
      case "Festival Summary":
      case "FestivalReport":
        return <FestivalReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Festival Profit Loss Report":
      case "FestProfitLossRpt":
      case "FestivalProfitLossReport":
        return <FestivalProfitLossReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Festival Statement Report":
      case "Festival Stock Report":
      case "FestivalStatementReport":
        return <FestivalStatementReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // STN Reports
      case "Stock Transfer Report":
      case "StockTransferReport":
        return <StockTransferReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "STN Document Report":
      case "STNDocumentReport":
        return <STNDocumentReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Inward Verification":
      case "StockInward Verification Reports":
      case "StockInwardVerificationReport":
        return <StockInwardVerificationReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Manual Stock Transfer Report":
      case "ManualStockTransferReport":
      case "ManualStock Transfer":
        return <ManualStockTransferReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Sales Return Reports
      case "Return Bill Copy":
      case "Duplicate Bill":
      case "ReturnBillCopyReport":
        return <ReturnBillCopyReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Bill-wise":
      case "Sales Return Bill Wise Report":
      case "SalesReturnBillWiseReport":
        return <SalesReturnBillWiseReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Register":
      case "Sales Return Register Report":
      case "SalesReturnRegisterReport":
        return <SalesReturnRegisterReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Return Verification Report":
      case "Sales Return Verfiication Report":
      case "SalesReturnVerificationReport":
        return <SalesReturnVerificationReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Sticker Printing
      case "Sticker Printing":
      case "StickerPrintingReport":
        return <StickerPrintingReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Employee Printing":
      case "Employee Sticker":
      case "EmployeeStickerReport":
        return <EmployeeStickerReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Stock Reports
      case "Item History":
      case "Item Report":
      case "ItemHistoryReport":
        return <ItemHistoryReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock As On":
      case "StockAsOnReport":
        return <StockAsOnReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "TurnOverReport":
      case "Turnover Report":
        return <TurnOverReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // LR Reports
      case "LR Entry Report":
      case "LR Reports":
      case "LREntryReport":
        return <LREntryReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "LR Issue Report":
      case "LRIssueReport":
        return <LRIssueReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "LR Receipt Report":
      case "LRReceiptReport":
        return <LRReceiptReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "LR Pending Issue Report":
      case "LRPendingIssueReport":
        return <LRPendingIssueReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase-LR Comparision":
      case "Purchase LR Report":
      case "PurchaseLRComparisonReport":
        return <PurchaseLRComparisonReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // 30. Reports -> Cashier Reports
      case "Settlement Document Summary":
      case "Settlement Document/Summary":
      case "Settlement Summary":
      case "SettlementDocumentReport":
        return <SettlementDocumentReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Un-Settled Sales Bill":
      case "Un-settled Sales bill":
      case "UnSettled Sales Bill":
      case "UnSettledSalesBillReport":
        return <UnSettledSalesBillReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Cashier Wise":
      case "Cashier wise Report":
      case "CashierWiseReport":
        return <CashierWiseReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Settlement Bill Copy":
      case "SettlementBillCopyReport":
        return <SettlementBillCopyReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Settlement Sales Report":
      case "SettlementSalesReport":
        return <SettlementSalesReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Manual Voucher Copy":
      case "ManualVoucher BillCopy":
      case "ManualVoucherBillCopyReport":
        return <ManualVoucherBillCopyReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Manual Voucher Document/Settlement":
      case "Manual Voucher Report":
      case "Manual Voucher Document/Summary":
      case "ManualVoucherReport":
        return <ManualVoucherReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales vs Settlement":
      case "Sales Vs Settlement Report":
      case "Sales Vs Settlement Report\"":
      case "SalesVsSettlementReport":
        return <SalesVsSettlementReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Balance Settlement Report":
      case "BalanceSettlementReport":
        return <BalanceSettlementReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Settlement Abstraction Report":
      case "Sales Settlement Wise":
      case "SettlementAbstractionReport":
        return <SettlementAbstractionReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // 31. Reports -> Accounts Reports
      case "Partywise Report":
      case "Partywise Statement":
      case "Partywise Statement Report":
      case "PartywiseStatementReport":
        return <PartywiseStatementReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Trial Balance Report":
      case "Trial Balance":
      case "TrialBalanceReport":
        return <TrialBalanceReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Ledger Report":
      case "LedgerReport":
        return <LedgerReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "All Ledger Report":
      case "AllLedgerReport":
        return <AllLedgerReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Final Accounts Report":
      case "FinalAccountsReport":
      case "Trading Profit & Loss And Balance Sheet Report":
        return <FinalAccountsReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Season Head Report":
      case "SeasonHeadReport":
        return <SeasonHeadReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "C Form Preparation":
      case "CForm Preparation":
      case "CFormPreparationReport":
        return <CFormPreparationReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "C Form Print":
      case "CForm Print":
      case "CFormPrintReport":
        return <CFormPrintReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "VAT Report":
      case "VATReport":
        return <VATReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Daily Reports & Verification Reports
      case "Daily Transaction Report":
      case "Day Book":
      case "AccountsDayBookReport":
        return <AccountsDayBookReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Daily Cash Transaction":
      case "Cash Book":
      case "CashBookReport":
        return <CashBookReport adminId={adminId} onClose={onExit} onExit={onExit} onSwitchTab={openScreen} />;

      case "Bank Book":
      case "BankBookReport":
        return <BankBookReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Verification Report":
      case "PurchaseVerificationReport":
        return <PurchaseVerificationReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Transaction Head Verification Report":
      case "Transaction Verification":
      case "TransactionHeadVerificationReport":
        return <TransactionHeadVerificationReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Accounts -> Combine Reports
      case "Combine Group Balance Report":
      case "Combine Group Balance":
      case "CombineGroupBalanceReport":
        return <CombineGroupBalanceReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Combine Ledger Report":
      case "CombineLedgerReport":
        return <CombineLedgerReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Combine Monthwise Report":
      case "Monthwise Report":
      case "CombineMonthwiseReport":
        return <CombineMonthwiseReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Company Consolidate Report":
      case "CompanyConsolidateReport":
        return <CompanyConsolidateReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Combine Trial Balance Report":
      case "Combine Trial Balance":
      case "CombineTrialBalanceReport":
        return <CombineTrialBalanceReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Combine Group Ledger Report":
      case "Combine Group Ledger Rpt":
      case "CombineGroupLedgerReport":
        return <CombineGroupLedgerReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Combine T_P_L_Balance Report":
      case "Combine T_P_L Balance Report":
      case "Combine Trading, ProfitOrLoss and BalanceSheet":
      case "CombineTPLBalanceReport":
        return <CombineTPLBalanceReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Accounts -> Master Reports
      case "Group Transaction Head List":
      case "Transaction Head List":
      case "GroupTransactionHeadList":
        return <GroupTransactionHeadList adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Agent For Transaction Head":
      case "Agent For TransactionHead Report":
      case "AgentForTransactionHeadReport":
        return <AgentForTransactionHeadReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Accounts -> Supplier Payment Reports
      case "Supplier Cheque Printing":
      case "SupplierChequePrintingReport":
        return <SupplierChequePrintingReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "General Cheque List Report":
      case "General Cheque Printing":
      case "GeneralChequeListReport":
        return <GeneralChequeListReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Supplier Payment Slip Print":
      case "SupplierPaymentSlipPrintReport":
        return <SupplierPaymentSlipPrintReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Supplier Payment Pending":
      case "SupplierPaymentPendingReport":
        return <SupplierPaymentPendingReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Address Print":
      case "AddressPrintReport":
        return <AddressPrintReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Supplier Payment Group List":
      case "Supplier Group List Print":
      case "SupplierPaymentGroupListReport":
        return <SupplierPaymentGroupListReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Supplier Payment Details":
      case "SupplierPaymentDetailsReport":
        return <SupplierPaymentDetailsReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Cheque Cancel":
      case "ChequeCancelReport":
        return <ChequeCancelReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Companywise Pending Report":
      case "Companywise Pending":
      case "CompanywisePendingReport":
        return <CompanywisePendingReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Daywise Analysis":
      case "DaywiseAnalysisReport":
        return <DaywiseAnalysisReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Monthwise Analysis":
      case "MonthwiseAnalysisReport":
        return <MonthwiseAnalysisReport adminId={adminId} onClose={onExit} onExit={onExit} onSwitchTab={openScreen} />;

      case "Yearwise Analysis":
      case "YearwiseAnalysisReport":
        return <YearwiseAnalysisReport adminId={adminId} onClose={onExit} onExit={onExit} onSwitchTab={openScreen} />;

      case "Custom Head Analysis":
      case "Custom Analysis Report":
      case "CustomHeadAnalysisReport":
        return <CustomHeadAnalysisReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Analysis":
      case "SalesAnalysis":
        return <SalesAnalysis adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "SectionWise Sales Analysis":
      case "Section Wise Analysis":
      case "SectionwiseSalesAnalysis":
        return <SectionwiseSalesAnalysis adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Statement":
      case "SalesStatement":
        return <SalesStatement adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Day Wise Sales Graph":
      case "Sales Graph":
      case "DaywiseSalesGraph":
        return <DaywiseSalesGraph adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Weekly Sales":
      case "Weekly Analysis":
      case "WeeklySales":
        return <WeeklySales adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Statement":
      case "Stock Report":
      case "StockStatement":
        return <StockStatement adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Analysis":
      case "StockAnalysis":
        return <StockAnalysis adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Vs Sales":
      case "PURCHASE VS SALES":
      case "PurchaseVsSales":
        return <PurchaseVsSales adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Vs Purchase":
      case "SALES VS PURCHASE":
      case "SalesVsPurchase":
        return <SalesVsPurchase adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Comparison":
      case "PERIODWISE COMPARISION":
      case "SalesComparison":
        return <SalesComparison adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Matrix Report":
      case "StockMatrixReport":
        return <StockMatrixReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Matrix Report":
      case "SalesMatrixReport":
        return <SalesMatrixReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Analysis":
      case "PurchaseAnalysis":
        return <PurchaseAnalysis adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Ageing Report":
      case "Stock Aging Report":
      case "Stock Ageing":
      case "StockAgeingReport":
        return <StockAgeingReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Liquidation Report":
      case "SalesLiquidationReport":
        return <SalesLiquidationReport adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Comparison":
      case "Stock Comparision":
      case "StockComparison":
        return <StockComparison adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "PurchaseOrder Analysis":
      case "Purchase Order Analysis":
      case "PurchaseOrderAnalysis":
        return <PurchaseOrderAnalysis adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Date Change":
        return <DateChange adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Setup General":
      case "General Setup":
        return <GeneralSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Common Setup":
        return <CommonSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Opening Balance":
        return <OpeningBalance adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "User Rights":
        return <UserRights adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Item Category":
        return <ItemCategorySetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Entry Setup":
        return <EntrySetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Export Setup":
      case "Accounts Setup":
        return <ExportSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Stock Merge Setup":
        return <StockMergeSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Master Export Setup":
        return <MasterExportSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Setup Purchase":
      case "Purchase Setup":
        return <PurchaseSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Entry No":
        return <PurchaseEntryNo adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Purchase Group Entry No":
        return <PurchaseGroupEntryNo adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Cost Encryption":
        return <CostEncryption adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Barcode":
        return <BarcodeSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Barcode Print":
        return <BarcodePrintSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Barcode Print Old":
        return <BarcodePrintOldSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Margin":
        return <MarginSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Setup Sales":
      case "Sales Setup":
        return <SalesSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Prefix":
        return <SalesPrefixSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Return Prefix":
        return <SalesReturnPrefixSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Settlement Prefix":
        return <SettlementPrefixSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Sales Unaccountable Prefix":
      case "Sales UnAccountable Prefix":
        return <SalesUnaccountablePrefixSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Scheme Definition":
        return <SchemeDefinition adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Employee Commision":
      case "Employee Commission":
        return <EmployeeCommissionSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Counter-Section":
        return <CounterSectionSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Denomination Setup":
        return <DenominationSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Location Based Incentive":
        return <LocationIncentiveSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Product Incentive Setup":
        return <ProductIncentiveSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Employee Mapping Setup":
        return <EmployeeMappingSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Bulk Sales":
        return <BulkSalesSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "LR Setup":
        return <LRSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Master Export":
        return <MasterExportData adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Master Import":
        return <MasterImportData adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "StockTakingOnly":
        return <StockTakingSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Payment Setup":
        return <PaymentSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Export To Accounts":
        return <ExportToAccounts adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "C Form":
        return <CFormSetup adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Accounts Import":
        return <AccountsImport adminId={adminId} onClose={onExit} onExit={onExit} />;

      // Tools Menu
      case "Item Change":
        return <ItemChange adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "City Merge":
        return <CityMerge adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Port Mapping":
        return <PortMapping adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "SMS":
        return <SmsTool adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "User Password Change":
        return <UserPasswordChange adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Exceptions":
        return <ExceptionsTool adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Pay Mode Change":
        return <PayModeChange adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Denomination":
        return <DenominationTool adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "DB Conversion":
        return <DbConversion adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Hole Code Update":
        return <HoleCodeUpdate adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Structure Check":
        return <StructureCheck adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Backup Database":
        return <BackupDatabase adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Offline Creation":
        return <OfflineCreation adminId={adminId} onClose={onExit} onExit={onExit} />;

      case "Offline System Master":
        return <OfflineSystemMaster adminId={adminId} onClose={onExit} onExit={onExit} />;




      // Item Categories (Unified ItemCategory component)
      case "Brand":
      case "Type":
      case "Style":
      case "Pattern":
      case "Color":
      case "Floor":
      case "Floor Category":
      case "Floors":
      case "Section":
      case "Section Group":
      case "Hsn Code":
      case "Size Order":
        return <ItemCategory categoryKey={tabKey} adminId={adminId} onExit={onExit} />;

      // Fallback for all other unmapped masters (Supplier, Agent, Customer, etc.)
      default:
        return (
          <Tools
            title={tabKey}
            columns={[
              { name: "code", label: "CODE" },
              { name: "name", label: "NAME", required: true, transform: (v) => v.toUpperCase() },
              { name: "shortname", label: "SHORT NAME", transform: (v) => v.toUpperCase() },
              { name: "active", label: "ACTIVE", type: "boolean" },
            ]}
            apiBase={`http://localhost:8000/${tabKey.toLowerCase().replace(/\s+/g, "_")}/`}
            extraPayload={{ admin_id: adminId }}
            onExit={onExit}
          />
        );
    }
  };

  return (
    <div className="dash-root" data-skin={currentSkin}>
      {/* 1. Menu Bar */}
      <Navbar
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        onCloseAll={handleCloseAll}
        currentSkin={currentSkin}
        onSelectSkin={handleSelectSkin}
      />

      {/* 2. MDI Multi-Tab Strip (Image 1) */}
      {tabs.length > 0 && (
        <div className="erp-tab-strip">
          <div className="erp-tabs-scroll-area">
            {tabs.map((tabKey) => {
              const isActive = tabKey === activeTab;
              const tabTitle = getTabTitle(tabKey);
              return (
                <div
                  key={tabKey}
                  className={`erp-tab ${isActive ? "active" : ""}`}
                  onClick={() => setActiveTab(tabKey)}
                  title={tabTitle}
                >
                  <span className="erp-tab-title">{tabTitle}</span>
                  {isActive && (
                    <button
                      className="erp-tab-close"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCloseTab(tabKey);
                      }}
                      title="Close Tab (Ctrl+F4)"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Far-Right Tabstrip Close Control (Image 1 & Image 2) */}
          <div className="erp-tabstrip-controls">
            <button
              className="erp-tabstrip-close-btn"
              onClick={() => activeTab && handleCloseTab(activeTab)}
              title="Close Active Tab (Ctrl+F4)"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* 3. Main Workspace Area */}
      <main className="dash-body">
        {tabs.length === 0 ? (
          <div className="erp-desktop-canvas">
            <div className="erp-desktop-watermark">
              <span className="watermark-logo">❖</span>
              <h2>SSRETAIL-GANESH TEXTILES</h2>
              <p>Ready. Select an option from Master, Transaction, or Reports menu.</p>
            </div>
          </div>
        ) : (
          tabs.map((tabKey) => (
            <div
              key={tabKey}
              className="erp-tab-content-panel"
              style={{
                display: tabKey === activeTab ? "flex" : "none",
                height: "100%",
                width: "100%",
              }}
            >
              {renderScreenComponent(tabKey)}
            </div>
          ))
        )}
      </main>

      {/* Reusable ERP Dialog Box */}
      {dialog && (
        <Dialog
          isOpen={dialog.isOpen}
          title={dialog.title}
          message={dialog.message}
          type={dialog.type}
          confirmText={dialog.confirmText}
          cancelText={dialog.cancelText}
          onConfirm={dialog.onConfirm}
          onCancel={dialog.onCancel}
        />
      )}

      {/* Global Tools -> EXEVersion & Index Updation overlays on any page */}
      <ExeVersionPopup isOpen={showExeVersion} onClose={() => setShowExeVersion(false)} />
      <IndexUpdationBanner state={indexUpdationState} onClose={() => setIndexUpdationState(null)} />
    </div>
  );
}
