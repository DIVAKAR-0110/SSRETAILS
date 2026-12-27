// frontend/src/Component/Transaction/Purchase/PurchaseEntry.jsx
import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./PurchaseEntry.css";

const API_BASE = "http://localhost:8000";

const calcDateAddDays = (isoDate, daysNum) => {
  if (!isoDate) return "";
  const d = new Date(isoDate + "T00:00:00");
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + Math.round(Number(daysNum) || 0));
  return d.toISOString().slice(0, 10);
};

const calcDaysDiff = (startIso, endIso) => {
  if (!startIso || !endIso) return 0;
  const s = new Date(startIso + "T00:00:00");
  const e = new Date(endIso + "T00:00:00");
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 0;
  return Math.round((e - s) / 86400000);
};

const createEmptyLrRow = (dateVal) => ({
  transport_code: "",
  transport_name: "",
  lr_no: "",
  lr_date: dateVal || "2025-08-02",
  no_of_bundles: "",
  opened: false,
});

const createEmptyMarginRow = () => ({
  tax_code: 0,
  particulars: "NON TAX",
  type: "+",
  percent: 0,
  amount_on: 0,
  amount: "",
  roundoff: 0,
  net_amount: "",
  include: true,
  inv: true,
});

const createEmptyDiscountRow = () => ({
  days: "",
  percent: "",
  include: false,
});

const createDefaultPriceDetails = () => ({
  row_discount_per: 0,
  row_discount_inc: true,
  row_discount2_per: 0,
  purchase_tax1: "",
  purchase_tax2: "",
  purchase_tax3: "",
  sales_tax1: "",
  sales_tax2: "",
  sales_tax3: "",
  group_tax: false,
  margin_type: "",
  landed_cost: 0,
  profit_per: 0,
  sales_price: 0,
  sales_discount_per: 0,
  sd_rate: 0,
  fixed_discount_per: 0,
  fixed_discount_inherit: true,
  fd_rate: 0,
  size_diff_per: 0,
  size_diff_amt: 0,
  wholesale_profit_per: 0,
  wholesale_amt: 0,
  mrp_per: 0,
  mrp: 0,
  final_price: 0,
  final_wholesale_price: 0,
  accepted_rate: 0,
  actual_received_qty: 0,
  from_season_date: "",
  to_season_date: "",
  season_discount_per: 0,
  season_discount_amt: 0,
});

const createEmptySizeRow = (defaultRate = 0, isFabric = false) => ({
  barcode: "",
  size: "",
  qty: isFabric ? 1 : 0,
  mtrs: isFabric ? 0 : 1,
  net_rate: Number(defaultRate || 0),
  profit_per: 0,
  mrp: 0,
  sales_price: 0,
  accepted_rate: Number(defaultRate || 0),
  actual_received_qty: isFabric ? 1 : 0,
  actual_received_mtrs: isFabric ? 0 : 1,
  star_item: isFabric ? "0" : "",
  discount_per: 0,
  discount_amount: 0,
});

const createEmptyItemDetailRow = () => ({
  product_code: "",
  product_name: "",
  item: "",
  item_type_name: "",
  barcode_type: "Batch",
  is_fabric: false,
  qty: 0,
  rate: 0,
  amount: 0,
  particulars: "",
  categories_summary: "",
  price_details: createDefaultPriceDetails(),
  category_details: {
    values: {},
    design_no: "",
    from_size: "",
    to_size: "",
    double_from_size: "",
    increment: 0,
    size_method: "END",
    guarantee: false,
    dry_wash: false,
    qty: 0,
    rate: 0,
    image_name: "",
    image_url: "",
    matrix_col: 0,
    row_copy: true,
    matrix_rows: [],
  },
  size_rows: [],
});

const SIZE_METHODS = ["CENTER LOWER", "CENTER UPPER", "START", "END"];

export default function PurchaseEntry({ adminId, isUpdation = false, onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("Purchase");

  // Masters from /api/purchase-entry/lookups/
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [purchaseTypes, setPurchaseTypes] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [subSuppliers, setSubSuppliers] = useState([]);
  const [agents, setAgents] = useState([]);
  const [transports, setTransports] = useState([]);
  const [taxTypes, setTaxTypes] = useState([]);
  const [salesTaxTypes, setSalesTaxTypes] = useState([]);
  const [products, setProducts] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [previousEntries, setPreviousEntries] = useState([]);

  // Form Header State
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("");
  const [purchaseType, setPurchaseType] = useState(1);
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [selectedSubSupplier, setSelectedSubSupplier] = useState("");
  const [supplierAddress, setSupplierAddress] = useState("");
  const [entryType, setEntryType] = useState("DIRECT");
  const [template, setTemplate] = useState("");
  const [lastEntryNo, setLastEntryNo] = useState("");
  const [entryNo, setEntryNo] = useState("");
  const [invNo, setInvNo] = useState("");
  const [invDate, setInvDate] = useState("2025-08-02");
  const [dueDate, setDueDate] = useState("2025-08-02");
  const [dueDays, setDueDays] = useState("0.00");
  const [dcExists, setDcExists] = useState(false);
  const [dcNo, setDcNo] = useState("");
  const [dcDate, setDcDate] = useState("2025-08-02");
  const [agentCode, setAgentCode] = useState("");
  const [agentAddress, setAgentAddress] = useState("");
  const [agentCommPer, setAgentCommPer] = useState("0.00");
  const [billDefaultMargin, setBillDefaultMargin] = useState("0.00");
  const [additionalPer, setAdditionalPer] = useState("0.00");
  const [rowDiscount, setRowDiscount] = useState(false);
  const [loadAllLr, setLoadAllLr] = useState(false);
  const [groupBill, setGroupBill] = useState(false);
  const [oldRate, setOldRate] = useState(false);
  const [accLocation, setAccLocation] = useState("");
  const [accCompany, setAccCompany] = useState("");
  const [remarks, setRemarks] = useState("");

  // Sub grids & active row tracking
  const [lrDetails, setLrDetails] = useState([createEmptyLrRow("2025-08-02")]);
  const [activeLrIdx, setActiveLrIdx] = useState(0);
  const [marginDetails, setMarginDetails] = useState([createEmptyMarginRow()]);
  const [activeMarginIdx, setActiveMarginIdx] = useState(0);
  const [discountDetails, setDiscountDetails] = useState([createEmptyDiscountRow()]);
  const [activeDiscountIdx, setActiveDiscountIdx] = useState(0);

  // Tax Particulars dropdown popup state (matches WinForms TAX NAME | TAX PERCENT grid combo)
  const [taxDropdown, setTaxDropdown] = useState({ open: false, rowIdx: -1, top: 0, left: 0 });
  const [taxFilter, setTaxFilter] = useState("");
  const taxPopupRef = useRef(null);
  const billScanInputRef = useRef(null);

  // Details Tab State (ITEM DETAILS 1 + ITEM SIZE DETAILS 2 + WinForms Popups)
  const [itemDetailsRows, setItemDetailsRows] = useState([createEmptyItemDetailRow()]);
  const [activeItemIdx, setActiveItemIdx] = useState(0);
  const [activeSizeIdx, setActiveSizeIdx] = useState(0);
  const [emptyProductAlert, setEmptyProductAlert] = useState(false);
  const [priceModal, setPriceModal] = useState({ open: false, rowIdx: -1, data: null });
  const [categoryModal, setCategoryModal] = useState({
    open: false,
    rowIdx: -1,
    config: null,
    data: null,
    sizeMethodOpen: false,
    imageViewOpen: false,
  });
  const catImageInputRef = useRef(null);

  // Summary Tab State (ITEM SUMMARY DETAILS, Amount Details, 5 Inner Sub-Tabs, Representative Picker)
  const [activeSummaryItemIdx, setActiveSummaryItemIdx] = useState(0);
  const [cashPaidAmt, setCashPaidAmt] = useState(0);
  const [partialFlag, setPartialFlag] = useState(false);
  const [summarySubTab, setSummarySubTab] = useState("Purchase");
  const [subTabAdjustments, setSubTabAdjustments] = useState({
    "Purchase Return": [],
    "Credit Note": [],
    "Debit Note": [],
    "Rate Diff": [],
  });
  const [subTabEntryNos, setSubTabEntryNos] = useState({
    "Purchase Return": "",
    "Credit Note": "",
    "Debit Note": "",
    "Rate Diff": "",
  });
  const [representativeName, setRepresentativeName] = useState("SUPERUSER");
  const [representativeCode, setRepresentativeCode] = useState(1);
  const [empDropdown, setEmpDropdown] = useState({ open: false, top: 0, left: 0 });
  const empPopupRef = useRef(null);
  const xmlInputRef = useRef(null);

  // Recall / Updation, Mode Toolbar & Status
  const [entryMode, setEntryMode] = useState(isUpdation ? "edit" : "add"); // "add" | "edit" | "cancel" | "view"
  const [entryId, setEntryId] = useState("");
  const [modeWarning, setModeWarning] = useState({ open: false, targetMode: null });
  const [entryPopup, setEntryPopup] = useState({ open: false, top: 0, left: 0 });
  const [entryFilters, setEntryFilters] = useState({ entry_no: "", entry_date: "", supplier_name: "" });
  const entryPopupRef = useRef(null);
  const [recallEntryNo, setRecallEntryNo] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [itemValueOverride, setItemValueOverride] = useState(null);

  const handleClose = onClose || onExit || (() => { });

  const MODE_LABELS = { add: "Add", edit: "Edit", cancel: "Cancel", view: "View" };

  const resetFormForMode = (targetMode) => {
    setEntryId("");
    setEntryNo("");
    setRecallEntryNo("");
    setSelectedSupplier("");
    setSelectedSubSupplier("");
    setSupplierAddress("");
    setEntryType("DIRECT");
    setTemplate("");
    setInvNo("");
    setInvDate("2025-08-02");
    setDueDate("2025-08-02");
    setDueDays("0.00");
    setDcExists(false);
    setDcNo("");
    setDcDate("2025-08-02");
    setAgentCode("");
    setAgentAddress("");
    setAgentCommPer("0.00");
    setBillDefaultMargin("0.00");
    setAdditionalPer("0.00");
    setRowDiscount(false);
    setGroupBill(false);
    setOldRate(false);
    setRemarks("");
    setItemValueOverride(null);
    setEntryDate(targetMode === "add" ? "2025-08-02" : "");
    setLrDetails([createEmptyLrRow("2025-08-02")]);
    setMarginDetails([createEmptyMarginRow()]);
    setDiscountDetails([createEmptyDiscountRow()]);
    setItemDetailsRows([createEmptyItemDetailRow()]);
    setActiveItemIdx(0);
    setActiveSizeIdx(0);
    setCashPaidAmt(0);
    setPartialFlag(false);
    setSubTabEntryNos({ "Purchase Return": "", "Credit Note": "", "Debit Note": "", "Rate Diff": "" });
    setEntryPopup({ open: false, top: 0, left: 0 });
    setStatusMsg("");
    if (targetMode === "add") {
      fetchNextEntryNo(selectedLocation);
    }
  };

  const requestModeChange = (targetMode) => {
    if (targetMode === entryMode) return;
    setModeWarning({ open: true, targetMode });
  };

  const confirmModeChange = () => {
    const nextMode = modeWarning.targetMode;
    setModeWarning({ open: false, targetMode: null });
    if (!nextMode) return;
    setEntryMode(nextMode);
    resetFormForMode(nextMode);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "F2") {
        e.preventDefault();
        if (entryMode !== "add") requestModeChange("add");
      } else if (e.key === "F3") {
        e.preventDefault();
        if (entryMode !== "edit") requestModeChange("edit");
      } else if (e.key === "F6") {
        e.preventDefault();
        if (entryMode !== "cancel") requestModeChange("cancel");
      } else if (e.key === "F7") {
        e.preventDefault();
        if (entryMode !== "view") requestModeChange("view");
      } else if (e.ctrlKey && e.key === "F4") {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [entryMode]);

  useEffect(() => {
    if (!entryPopup.open) return;
    const handleOutsideEntry = (e) => {
      if (entryPopupRef.current && !entryPopupRef.current.contains(e.target)) {
        setEntryPopup({ open: false, top: 0, left: 0 });
      }
    };
    document.addEventListener("mousedown", handleOutsideEntry);
    return () => document.removeEventListener("mousedown", handleOutsideEntry);
  }, [entryPopup.open]);

  const loadLookups = (locCode = "") => {
    const params = locCode ? { location_code: locCode } : {};
    axios
      .get(`${API_BASE}/api/purchase-entry/lookups/`, { params })
      .then((res) => {
        const d = res.data || {};
        if (Array.isArray(d.locations) && d.locations.length > 0) {
          setLocations(d.locations);
          setSelectedLocation((prev) => prev || d.locations[0].code);
        }
        if (Array.isArray(d.companies) && d.companies.length > 0) {
          setCompanies(d.companies);
          setSelectedCompany((prev) => prev || d.companies[0].code);
        }
        if (Array.isArray(d.purchase_types) && d.purchase_types.length > 0) {
          setPurchaseTypes(d.purchase_types);
          setPurchaseType(d.purchase_types[0].code);
        }
        setSuppliers(d.suppliers || []);
        setSubSuppliers(d.sub_suppliers || []);
        setAgents(d.agents || []);
        setTransports(d.transports || []);
        const rawTaxes = d.tax_types || [];
        setTaxTypes([
          { code: 0, name: "NON TAX", tax_percent: 0, entry_type: "+", include: true },
          ...rawTaxes.filter((t) => String(t.name).toUpperCase() !== "NON TAX"),
        ]);
        setSalesTaxTypes(d.sales_tax_types || []);
        setProducts(d.products || []);
        setSizes(d.sizes || []);
        const empList = d.employees || [];
        setEmployees(empList);
        const superUser = empList.find((em) => em.name.toUpperCase() === "SUPERUSER") || empList[0];
        if (superUser) {
          setRepresentativeName(superUser.name);
          setRepresentativeCode(superUser.code);
        }
        setPreviousEntries(d.previous_entries || []);
        setLastEntryNo(d.last_entry_no || "");
      })
      .catch((err) => console.error("Error fetching purchase lookups:", err));
  };

  useEffect(() => {
    loadLookups();
    fetchNextEntryNo();
  }, []);

  useEffect(() => {
    if (!taxDropdown.open && !empDropdown.open) return;
    const handleOutside = (e) => {
      if (taxDropdown.open && taxPopupRef.current && !taxPopupRef.current.contains(e.target)) {
        setTaxDropdown({ open: false, rowIdx: -1, top: 0, left: 0 });
      }
      if (empDropdown.open && empPopupRef.current && !empPopupRef.current.contains(e.target)) {
        setEmpDropdown({ open: false, top: 0, left: 0 });
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [taxDropdown.open, empDropdown.open]);

  const fetchNextEntryNo = (locCode) => {
    const params = locCode ? { location_code: locCode } : {};
    axios
      .get(`${API_BASE}/api/purchase-entry/next-entry-no/`, { params })
      .then((res) => {
        if (res.data?.next_entry_no) {
          setEntryNo(res.data.next_entry_no);
        }
        if (res.data?.last_entry_no !== undefined) {
          setLastEntryNo(res.data.last_entry_no);
        }
      })
      .catch((err) => console.error("Error fetching next entry no:", err));
  };

  const handleSupplierChange = (e) => {
    const code = e.target.value;
    setSelectedSupplier(code);
    const supp = suppliers.find((s) => String(s.code) === String(code));
    if (supp) {
      setSupplierAddress(supp.address || "");
      if (supp.agent_code) {
        setAgentCode(String(supp.agent_code));
        const ag = agents.find((a) => String(a.code) === String(supp.agent_code));
        setAgentAddress(ag ? ag.address || "" : "");
        const comm = supp.agent_commission || (ag ? ag.commission_percent : 0) || 0;
        setAgentCommPer(Number(comm).toFixed(2));
      } else {
        setAgentCode("");
        setAgentAddress("");
        setAgentCommPer("0.00");
      }
      if (supp.due_days > 0) {
        setDueDays(Number(supp.due_days).toFixed(2));
        setDueDate(calcDateAddDays(invDate, supp.due_days));
      }
    } else {
      setSupplierAddress("");
    }
  };

  const handleAgentChange = (e) => {
    const code = e.target.value;
    setAgentCode(code);
    const ag = agents.find((a) => String(a.code) === String(code));
    if (ag) {
      setAgentAddress(ag.address || "");
      setAgentCommPer(Number(ag.commission_percent || 0).toFixed(2));
    } else {
      setAgentAddress("");
      setAgentCommPer("0.00");
    }
  };

  const handleInvDateChange = (val) => {
    setInvDate(val);
    const d = parseFloat(dueDays) || 0;
    setDueDate(calcDateAddDays(val, d));
  };

  const handleDueDateChange = (val) => {
    setDueDate(val);
    setDueDays(Number(calcDaysDiff(invDate, val)).toFixed(2));
  };

  const handleDueDaysChange = (val) => {
    setDueDays(val);
    const num = parseFloat(val);
    if (!Number.isNaN(num)) {
      setDueDate(calcDateAddDays(invDate, num));
    }
  };

  const handleLrChange = (idx, field, val) => {
    setLrDetails((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === "transport_code") {
          const tr = transports.find((t) => String(t.code) === String(val));
          return { ...row, transport_code: val, transport_name: tr ? tr.name : val };
        }
        return { ...row, [field]: val };
      })
    );
  };

  const recalcMarginRow = (row) => {
    const pct = parseFloat(row.percent) || 0;
    const amtOn = parseFloat(row.amount_on) || 0;
    const rnd = parseFloat(row.roundoff) || 0;
    const rawAmt = row.amount !== "" && amtOn === 0 && pct === 0 ? parseFloat(row.amount) || 0 : (amtOn * pct) / 100;
    const net = rawAmt + rnd;
    return {
      ...row,
      amount: pct === 0 && amtOn === 0 && row.amount === "" ? "" : Number(rawAmt.toFixed(2)),
      net_amount: pct === 0 && amtOn === 0 && rnd === 0 && row.net_amount === "" ? "" : Number(net.toFixed(2)),
    };
  };

  const handleMarginChange = (idx, field, val) => {
    setMarginDetails((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, [field]: val };
        if (field === "percent" || field === "amount_on" || field === "roundoff") {
          return recalcMarginRow(next);
        }
        if (field === "amount") {
          const rawAmt = parseFloat(val) || 0;
          const rnd = parseFloat(next.roundoff) || 0;
          return { ...next, net_amount: val === "" ? "" : Number((rawAmt + rnd).toFixed(2)) };
        }
        return next;
      })
    );
  };

  const handleSelectTaxType = (rowIdx, tax) => {
    setMarginDetails((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const baseAmtOn = parseFloat(row.amount_on) || effectiveItemValue || 0;
        return recalcMarginRow({
          ...row,
          tax_code: tax.code,
          particulars: tax.name,
          type: tax.entry_type || "+",
          percent: Number(tax.tax_percent || 0),
          amount_on: baseAmtOn,
          include: !!tax.include,
        });
      })
    );
    setTaxDropdown({ open: false, rowIdx: -1, top: 0, left: 0 });
    setTaxFilter("");
  };

  const openTaxPopup = (e, rowIdx) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setActiveMarginIdx(rowIdx);
    setTaxFilter("");
    setTaxDropdown({
      open: true,
      rowIdx,
      top: Math.min(rect.bottom + 1, window.innerHeight - 230),
      left: Math.min(rect.left, window.innerWidth - 250),
    });
  };

  const handleDiscountChange = (idx, field, val) => {
    setDiscountDetails((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const handleRecall = (entryNoToLoad, entryIdToLoad = "") => {
    const targetNo = (entryNoToLoad ?? recallEntryNo).trim();
    const targetId = (entryIdToLoad || "").trim();
    if (!targetNo && !targetId) return;
    setRecallEntryNo(targetNo);
    const params = { location_code: selectedLocation || 4 };
    if (targetId) params.entry_id = targetId;
    if (targetNo) params.entry_no = targetNo;
    axios
      .get(`${API_BASE}/api/purchase-entry/lookup-purchase/`, { params })
      .then((res) => {
        if (res.data?.success && res.data?.purchase) {
          const p = res.data.purchase;
          setEntryId(p.entry_id || targetId);
          setEntryNo(p.entry_no || targetNo);
          setRecallEntryNo(p.entry_no || targetNo);
          if (res.data.ref_entry_nos) {
            setSubTabEntryNos((prev) => ({ ...prev, ...res.data.ref_entry_nos }));
          }
          setEntryDate(p.entry_date || "2025-08-02");
          if (p.location_code) setSelectedLocation(p.location_code);
          if (p.company_code) setSelectedCompany(p.company_code);
          if (p.purchase_type) setPurchaseType(p.purchase_type);
          if (p.entry_type) setEntryType(p.entry_type);
          setSelectedSupplier(p.supplier_code ? String(p.supplier_code) : "");
          setSelectedSubSupplier(p.sub_supplier_code ? String(p.sub_supplier_code) : "");
          const supp = suppliers.find((s) => String(s.code) === String(p.supplier_code));
          setSupplierAddress(supp ? supp.address || "" : "");
          setInvNo(p.inv_no || "");
          setInvDate(p.inv_date || p.entry_date || "2025-08-02");
          setDueDate(p.due_date || p.inv_date || "2025-08-02");
          setDueDays(Number(calcDaysDiff(p.inv_date || p.entry_date, p.due_date || p.inv_date)).toFixed(2));
          setDcExists(!!p.dc_exists);
          setDcNo(p.dc_no || "");
          setDcDate(p.dc_date || p.entry_date || "2025-08-02");
          setAgentCode(p.agent_code ? String(p.agent_code) : "");
          const ag = agents.find((a) => String(a.code) === String(p.agent_code));
          setAgentAddress(ag ? ag.address || "" : "");
          setAgentCommPer(Number(p.agent_comm_per || 0).toFixed(2));
          setRowDiscount(!!p.allow_row_discount);
          setGroupBill(!!p.group_bill_exists);
          setBillDefaultMargin(Number(p.margin_per || 0).toFixed(2));
          setAdditionalPer(Number(p.additional_per || 0).toFixed(2));
          setRemarks(p.remarks || "");
          const loadedItems = res.data.items || [];
          const sizeMethodRevMap = { CL: "CENTER LOWER", CU: "CENTER UPPER", S: "START", E: "END" };
          const mappedItems =
            loadedItems.length > 0
              ? loadedItems.map((it) => {
                const baseEmpty = createEmptyItemDetailRow();
                const safeFixedBc = it.barcode && String(it.barcode).trim() !== "0" ? String(it.barcode).trim() : "";
                const resolvedSizes =
                  Array.isArray(it.size_rows) && it.size_rows.length > 0
                    ? it.size_rows.map((sr) => ({
                      ...createEmptySizeRow(it.rate),
                      barcode: sr.barcode || safeFixedBc || "",
                      size: sr.size || "",
                      size_code: Number(sr.size_code || 1),
                      qty: Number(sr.qty || 0),
                      mtrs: Number(sr.mtrs || 1),
                      net_rate: Number(sr.net_rate || it.landed_cost || it.rate || 0),
                      profit_per: Number(sr.profit_per ?? it.profit_per ?? 0),
                      mrp: Number(sr.mrp ?? it.mrp ?? 0),
                      sales_price: Number(sr.sales_price ?? it.sales_rate ?? 0),
                      accepted_rate: Number(sr.accepted_rate ?? it.accepted_rate ?? it.rate ?? 0),
                      actual_received_qty: Number(sr.actual_received_qty ?? it.actual_received_qty ?? sr.qty ?? 0),
                      actual_received_mtrs: Number(sr.actual_received_mtrs ?? sr.mtrs ?? 1),
                      star_item: sr.star_item || "",
                      discount_per: Number(sr.discount_per ?? it.discount_per ?? 0),
                      discount_amount: Number(sr.sd_rate ?? sr.discount_amount ?? it.discount ?? 0),
                    }))
                    : [
                      {
                        ...createEmptySizeRow(it.rate),
                        barcode: safeFixedBc,
                        qty: Number(it.qty || 0),
                        net_rate: Number(it.landed_cost || it.rate || 0),
                        profit_per: Number(it.profit_per || 0),
                        mrp: Number(it.mrp || 0),
                        sales_price: Number(it.sales_rate || 0),
                        accepted_rate: Number(it.accepted_rate || it.rate || 0),
                        actual_received_qty: Number(it.actual_received_qty || it.qty || 0),
                        discount_per: Number(it.discount_per || 0),
                        discount_amount: Number(it.discount || 0),
                      },
                    ];
                const firstSr = resolvedSizes[0] || {};
                const loadedCatCodes = {};
                if (it.category_codes && typeof it.category_codes === "object") {
                  Object.entries(it.category_codes).forEach(([k, v]) => {
                    if (v && String(v) !== "0") loadedCatCodes[k] = String(v);
                  });
                }
                const spVal = Number(it.sales_rate || firstSr.sales_price || 0);
                const sdPerVal = Number(firstSr.discount_per ?? it.discount_per ?? 0);
                const sdRateVal = Number(firstSr.discount_amount ?? (spVal - (spVal * sdPerVal) / 100));
                const matchedProd = products.find((pr) => String(pr.code) === String(it.product_code));
                const isFab = !!matchedProd?.is_fabric || String(it.barcode_type || "").toUpperCase() === "UNIQUE";
                return {
                  ...baseEmpty,
                  product_code: it.product_code ? String(it.product_code) : "",
                  product_name: it.particulars || "",
                  item: it.particulars || "",
                  item_type_name: matchedProd?.item_type_name || "",
                  barcode_type: isFab ? "Unique" : (it.barcode_type || matchedProd?.barcode_type || "Batch"),
                  is_fabric: isFab,
                  qty: Number(it.qty || 0),
                  rate: Number(it.rate || 0),
                  amount: Number(it.amount || 0),
                  particulars: it.particulars || "",
                  categories_summary: it.categories_summary || "",
                  category_details: {
                    ...baseEmpty.category_details,
                    values: loadedCatCodes,
                    design_no: it.design_no || "",
                    from_size: it.from_size_code ? String(it.from_size_code) : "",
                    to_size: it.to_size_code ? String(it.to_size_code) : "",
                    increment: Number(it.jump_ratio || 0),
                    size_method: sizeMethodRevMap[String(it.size_type || "CL").toUpperCase()] || "CENTER LOWER",
                    guarantee: !!it.guarantee,
                    dry_wash: !!it.dry_wash,
                    qty: Number(it.qty || 0),
                    rate: Number(it.rate || 0),
                    matrix_col: resolvedSizes.length,
                    matrix_rows: resolvedSizes.map((sr, k) => ({
                      sl: k + 1,
                      size: sr.size || "",
                      size_code: sr.size_code || 1,
                      barcode: sr.barcode || "",
                      design_no: it.design_no || "",
                      qty: Number(sr.qty || 0),
                      rate: Number(sr.accepted_rate || it.rate || 0),
                    })),
                  },
                  price_details: {
                    ...baseEmpty.price_details,
                    purchase_tax1: it.purchase_tax1_code ? String(it.purchase_tax1_code) : "",
                    sales_tax1: it.sales_tax1_code ? String(it.sales_tax1_code) : "",
                    row_discount_per: Number(it.row_discount_per || 0),
                    row_discount_inc: it.include_discount !== false,
                    landed_cost: Number(it.landed_cost || it.rate || 0),
                    profit_per: Number(it.profit_per || 0),
                    sales_price: spVal,
                    sales_discount_per: sdPerVal,
                    sd_rate: Number(sdRateVal.toFixed(2)),
                    mrp: Number(it.mrp || spVal || 0),
                    accepted_rate: Number(it.accepted_rate || it.rate || 0),
                    actual_received_qty: Number(it.actual_received_qty || it.qty || 0),
                  },
                  size_rows: resolvedSizes,
                };
              })
              : [createEmptyItemDetailRow()];
          setItemDetailsRows(mappedItems);
          const sumAmt = mappedItems.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
          if (p.item_value != null && Number(p.item_value) > 0 && Math.abs(Number(p.item_value) - sumAmt) > 0.01) {
            setItemValueOverride(Number(p.item_value).toFixed(2));
          } else {
            setItemValueOverride(null);
          }
          setLrDetails(
            res.data.lr_details && res.data.lr_details.length > 0
              ? res.data.lr_details.map((l) => ({
                transport_code: l.transport_code ? String(l.transport_code) : "",
                lr_no: l.lr_no || "",
                lr_date: l.lr_date || p.entry_date,
                no_of_bundles: l.no_of_bundles || 0,
                opened: !!l.opened,
              }))
              : [createEmptyLrRow(p.entry_date)]
          );
          setMarginDetails(
            res.data.margin_details && res.data.margin_details.length > 0
              ? res.data.margin_details.map((m) => ({
                tax_code: m.tax_code || 0,
                particulars: m.particulars || "NON TAX",
                type: m.type || "+",
                percent: Number(m.percent || 0),
                amount_on: Number(m.amount_on || 0),
                amount: Number(m.amount || 0),
                roundoff: Number(m.round_off || 0),
                net_amount: Number(m.net_amount || 0),
                include: !!m.include,
                inv: m.inv !== false,
              }))
              : [createEmptyMarginRow()]
          );
          setDiscountDetails(
            res.data.discount_details && res.data.discount_details.length > 0
              ? res.data.discount_details
              : [createEmptyDiscountRow()]
          );
          setStatusMsg(`Purchase Entry ${p.entry_no} loaded successfully.`);
          setIsSuccess(true);
        } else {
          setStatusMsg(res.data?.message || "Entry not found.");
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Recall failed: " + err.message);
        setIsSuccess(false);
      });
  };

  const handleItemDetailChange = (idx, field, val) => {
    if (field === "qty" || field === "rate" || field === "amount") {
      setItemValueOverride(null);
    }
    setItemDetailsRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === "product_code") {
          const prod = products.find((p) => String(p.code) === String(val));
          const pName = prod ? prod.name : "";
          const isFab = !!prod?.is_fabric;
          const bType = isFab ? "Unique" : (prod?.barcode_type || "Batch");
          return {
            ...row,
            product_code: val,
            product_name: pName,
            item_type_name: prod?.item_type_name || "",
            barcode_type: bType,
            is_fabric: isFab,
            item: row.item || pName.replace(/\s+/g, ""),
            particulars: row.particulars || pName,
          };
        }
        const next = { ...row, [field]: val };
        if (field === "qty" || field === "rate") {
          const q = parseFloat(field === "qty" ? val : row.qty) || 0;
          const r = parseFloat(field === "rate" ? val : row.rate) || 0;
          next.amount = Number((q * r).toFixed(2));
        }
        return next;
      })
    );
    if (field === "product_code" && val) {
      handleOpenCategoryModal(idx, val);
    }
  };

  const handleOpenDiffModal = (idx, overrideRow = null) => {
    setActiveItemIdx(idx);
    const row = overrideRow || itemDetailsRows[idx];
    if (!row || !row.product_code) {
      setEmptyProductAlert(true);
      return;
    }
    const q = parseFloat(row.qty) || 0;
    const r = parseFloat(row.rate) || 0;
    const baseAmt = q * r;
    const pd = row.price_details || createDefaultPriceDetails();
    setPriceModal({
      open: true,
      rowIdx: idx,
      productName: row.product_name || row.item || "",
      qty: q,
      rate: r,
      poQty: 0,
      poRate: 0,
      baseAmount: baseAmt,
      data: {
        ...pd,
        landed_cost: pd.landed_cost || r,
        accepted_rate: pd.accepted_rate || r,
        actual_received_qty: pd.actual_received_qty || q,
      },
    });
  };

  const updatePriceField = (field, val) => {
    setPriceModal((prev) => {
      const nextData = { ...prev.data, [field]: val };
      const baseRate = parseFloat(prev.rate) || 0;
      const rDisc = parseFloat(nextData.row_discount_per) || 0;
      const netPur = baseRate * (1 - rDisc / 100);
      const pt1 = taxTypes.find((t) => String(t.code) === String(nextData.purchase_tax1));
      const taxPct = pt1 ? Number(pt1.tax_percent || 0) : 0;
      const landed = netPur * (1 + taxPct / 100);
      nextData.landed_cost = Number(landed.toFixed(2));

      if (field === "profit_per") {
        const prof = parseFloat(val) || 0;
        const sp = landed * (1 + prof / 100);
        nextData.sales_price = Number(sp.toFixed(2));
        nextData.mrp = Number(sp.toFixed(2));
      } else if (field === "sales_price") {
        const sp = parseFloat(val) || 0;
        nextData.profit_per = landed > 0 ? Number((((sp - landed) / landed) * 100).toFixed(2)) : 0;
      } else if (field === "row_discount_per" || field === "purchase_tax1") {
        const prof = parseFloat(nextData.profit_per) || 0;
        const sp = landed * (1 + prof / 100);
        if (sp > 0) {
          nextData.sales_price = Number(sp.toFixed(2));
          nextData.mrp = Number(sp.toFixed(2));
        }
      }

      const spVal = parseFloat(nextData.sales_price) || 0;
      if (field === "sd_rate") {
        // Preserve user's edited SD Rate and back-calculate Sales Discount (%)
        const typedSd = parseFloat(val);
        if (!Number.isNaN(typedSd) && spVal > 0) {
          const calcDiscPer = ((spVal - typedSd) / spVal) * 100;
          nextData.sales_discount_per = Number(Math.max(0, calcDiscPer).toFixed(2));
        } else if (val === "" || val === null) {
          nextData.sales_discount_per = 0;
        }
      } else {
        const sdPer = parseFloat(nextData.sales_discount_per) || 0;
        nextData.sd_rate = Number((spVal - (spVal * sdPer) / 100).toFixed(2));
      }

      const fdPer = nextData.fixed_discount_inherit
        ? parseFloat(nextData.sales_discount_per) || 0
        : parseFloat(nextData.fixed_discount_per) || 0;
      if (nextData.fixed_discount_inherit) {
        nextData.fixed_discount_per = fdPer;
      }
      nextData.fd_rate = Number((spVal - (spVal * fdPer) / 100).toFixed(2));

      const sizeDiffPer = parseFloat(nextData.size_diff_per) || 0;
      nextData.size_diff_amt = Number(((spVal * sizeDiffPer) / 100).toFixed(2));

      return { ...prev, data: nextData };
    });
  };

  const handleSavePriceModal = () => {
    const { rowIdx, data } = priceModal;
    if (rowIdx < 0 || !data) return;
    setItemDetailsRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const nextSizeRows = (row.size_rows || []).map((sr) => ({
          ...sr,
          net_rate: Number(data.landed_cost || sr.net_rate || row.rate || 0),
          profit_per: Number(data.profit_per || 0),
          mrp: Number(data.mrp || sr.mrp || 0),
          sales_price: Number(data.sales_price || sr.sales_price || 0),
          accepted_rate: Number(data.accepted_rate || sr.accepted_rate || row.rate || 0),
          discount_per: Number(data.sales_discount_per || 0),
          discount_amount: Number(data.sd_rate || 0),
        }));
        return { ...row, price_details: data, size_rows: nextSizeRows };
      })
    );
    setPriceModal({ open: false, rowIdx: -1, data: null });
  };

  const handleOpenCategoryModal = (idx, overrideProductCode = null) => {
    setActiveItemIdx(idx);
    const row = itemDetailsRows[idx];
    const prodCode = overrideProductCode !== null
      ? parseInt(overrideProductCode, 10) || 0
      : (row?.product_code ? parseInt(row.product_code, 10) : 0);
    axios
      .get(`${API_BASE}/api/purchase-entry/product-category-config/`, {
        params: { product_code: prodCode },
      })
      .then((res) => {
        const cfg = res.data || {};
        const prevCat = row?.category_details || {};
        const mergedValues = { ...(prevCat.values || {}) };
        (cfg.categories || []).forEach((c) => {
          if (c.default_value_code > 0 && !mergedValues[c.index]) {
            mergedValues[c.index] = String(c.default_value_code);
          }
        });
        setCategoryModal({
          open: true,
          rowIdx: idx,
          config: cfg,
          sizeMethodOpen: false,
          imageViewOpen: false,
          data: {
            ...prevCat,
            values: mergedValues,
            qty: prevCat.qty || row?.qty || 0,
            rate: prevCat.rate || row?.rate || 0,
            size_method: prevCat.size_method || (prodCode > 0 ? "CENTER LOWER" : "END"),
          },
        });
      })
      .catch((err) => {
        setStatusMsg("Failed to load category configuration: " + err.message);
        setIsSuccess(false);
      });
  };

  const expandSizeRange = (availSizes, fromCode, toCode, incrementVal) => {
    const list = availSizes || [];
    const fc = String(fromCode || "").trim();
    const tc = String(toCode || "").trim();
    const step = Math.max(1, parseInt(incrementVal, 10) || 1);

    if (fc && tc) {
      const fromObj = list.find((s) => String(s.code) === fc);
      const toObj = list.find((s) => String(s.code) === tc);
      if (fromObj && toObj) {
        const fName = String(fromObj.name || "").trim();
        const tName = String(toObj.name || "").trim();
        if (/^\d+$/.test(fName) && /^\d+$/.test(tName)) {
          const n1 = parseInt(fName, 10);
          const n2 = parseInt(tName, 10);
          const [lo, hi] = n1 <= n2 ? [n1, n2] : [n2, n1];
          const picked = [];
          for (let n = lo; n <= hi; n += step) {
            const match = list.find((s) => String(s.name || "").trim() === String(n));
            if (match) picked.push(match);
          }
          if (picked.length > 0) return picked;
        }
        const i1 = list.findIndex((s) => String(s.code) === fc);
        const i2 = list.findIndex((s) => String(s.code) === tc);
        if (i1 >= 0 && i2 >= 0) {
          const [lo, hi] = i1 <= i2 ? [i1, i2] : [i2, i1];
          return list.slice(lo, hi + 1).filter((_, k) => k % step === 0);
        }
      }
    }
    if (fc) {
      const single = list.filter((s) => String(s.code) === fc);
      if (single.length > 0) return single;
    }
    if (tc) {
      const single = list.filter((s) => String(s.code) === tc);
      if (single.length > 0) return single;
    }
    return list.slice(0, 1);
  };

  const distributeQtyAcrossRows = (totalQty, rowCount) => {
    const count = Math.max(1, rowCount);
    const total = parseFloat(totalQty) || 0;
    if (total <= 0) return Array(count).fill(0);
    if (Number.isInteger(total)) {
      const base = Math.floor(total / count);
      const rem = total - base * count;
      return Array.from({ length: count }, (_, idx) => base + (idx < rem ? 1 : 0));
    }
    const base = Number((total / count).toFixed(2));
    const result = Array(count).fill(base);
    const diff = Number((total - base * count).toFixed(2));
    if (result.length > 0 && Math.abs(diff) > 0) {
      result[0] = Number((result[0] + diff).toFixed(2));
    }
    return result;
  };

  const handleCatLoadMatrix = () => {
    setCategoryModal((prev) => {
      if (!prev.data || !prev.config) return prev;
      const availSizes = prev.config.sizes || sizes || [];
      const picked = expandSizeRange(
        availSizes,
        prev.data.from_size,
        prev.data.to_size,
        prev.data.increment
      );
      const q = parseFloat(prev.data.qty) || 0;
      const r = parseFloat(prev.data.rate) || 0;
      const qtys = distributeQtyAcrossRows(q, picked.length);
      const matrix = picked.map((s, k) => ({
        sl: k + 1,
        size: s.name,
        size_code: s.code,
        design_no: prev.data.design_no || "",
        qty: qtys[k],
        rate: r,
      }));
      return {
        ...prev,
        data: { ...prev.data, matrix_col: picked.length, matrix_rows: matrix },
      };
    });
  };

  const handleSaveCategoryModal = () => {
    const { rowIdx, config, data } = categoryModal;
    if (rowIdx < 0 || !data) return;
    const summaryParts = [];
    (config?.categories || []).forEach((c) => {
      const selVal = data.values?.[c.index];
      if (selVal) {
        const opt = (c.options || []).find((o) => String(o.code) === String(selVal));
        if (opt) summaryParts.push(`${c.label}: ${opt.name}`);
      }
    });
    if (data.design_no) summaryParts.push(`Design: ${data.design_no}`);

    const existingRow = itemDetailsRows[rowIdx] || createEmptyItemDetailRow();
    const isFab = !!config?.is_fabric || !!existingRow.is_fabric;
    const bType = isFab ? "Unique" : (config?.barcode_type || existingRow.barcode_type || "Batch");
    const availSizes = config?.sizes || sizes || [];
    const mRows = data.matrix_rows || [];
    const effRate = Number(data.rate || existingRow.rate || 0);
    const effTotalQty = Number(data.qty || existingRow.qty || 0);
    const pd = existingRow.price_details || {};
    let nextSizeRows = existingRow.size_rows || [];

    if (isFab) {
      if (nextSizeRows.length === 0) {
        nextSizeRows = [
          {
            ...createEmptySizeRow(effRate, true),
            qty: 1,
            mtrs: effTotalQty,
            net_rate: effRate,
            profit_per: Number(pd.profit_per || 0),
            mrp: Number(pd.mrp || effRate),
            sales_price: Number(pd.sales_price || effRate),
            accepted_rate: effRate,
            actual_received_qty: 1,
            actual_received_mtrs: effTotalQty,
            star_item: "0",
            discount_per: Number(pd.sales_discount_per || 0),
            discount_amount: Number(pd.sd_rate || 0),
          },
        ];
      } else {
        nextSizeRows = nextSizeRows.map((sr) => ({
          ...sr,
          qty: Number(sr.qty || 1),
          actual_received_qty: Number(sr.actual_received_qty || sr.qty || 1),
          mtrs: Number(sr.mtrs || 0),
          actual_received_mtrs: Number(sr.actual_received_mtrs || sr.mtrs || 0),
          net_rate: Number(sr.net_rate || effRate),
          accepted_rate: Number(sr.accepted_rate || effRate),
          mrp: Number(sr.mrp || pd.mrp || effRate),
          sales_price: Number(sr.sales_price || pd.sales_price || effRate),
          star_item: sr.star_item || "0",
        }));
      }
    } else if (mRows.length > 0) {
      nextSizeRows = mRows.map((mr, k) => {
        const prevSr = nextSizeRows[k] || {};
        const rowRate = Number(mr.rate || effRate || 0);
        return {
          ...createEmptySizeRow(rowRate),
          barcode: mr.barcode || prevSr.barcode || "",
          size: mr.size,
          size_code: Number(mr.size_code || prevSr.size_code || 1),
          qty: Number(mr.qty || 0),
          net_rate: Number(prevSr.net_rate || rowRate),
          profit_per: Number(prevSr.profit_per ?? pd.profit_per ?? 0),
          mrp: Number(prevSr.mrp || pd.mrp || rowRate),
          sales_price: Number(prevSr.sales_price || pd.sales_price || rowRate),
          accepted_rate: Number(mr.rate || prevSr.accepted_rate || rowRate),
          actual_received_qty: Number(mr.qty || 0),
          star_item: prevSr.star_item || "0",
          discount_per: Number(prevSr.discount_per ?? pd.sales_discount_per ?? 0),
          discount_amount: Number(prevSr.discount_amount ?? pd.sd_rate ?? 0),
        };
      });
    } else if (data.from_size || data.to_size) {
      const picked = expandSizeRange(availSizes, data.from_size, data.to_size, data.increment);
      const qtys = distributeQtyAcrossRows(effTotalQty, picked.length);
      nextSizeRows = picked.map((s, k) => ({
        ...createEmptySizeRow(effRate),
        barcode: "",
        size: s.name,
        size_code: Number(s.code || 1),
        qty: qtys[k],
        net_rate: effRate,
        profit_per: Number(pd.profit_per || 0),
        mrp: Number(pd.mrp || effRate),
        sales_price: Number(pd.sales_price || effRate),
        accepted_rate: effRate,
        actual_received_qty: qtys[k],
        star_item: "0",
        discount_per: Number(pd.sales_discount_per || 0),
        discount_amount: Number(pd.sd_rate || 0),
      }));
    } else if (nextSizeRows.length === 0 && (effTotalQty > 0 || effRate > 0)) {
      nextSizeRows = [
        {
          ...createEmptySizeRow(effRate),
          qty: effTotalQty,
          net_rate: effRate,
          mrp: Number(pd.mrp || effRate),
          sales_price: Number(pd.sales_price || effRate),
          accepted_rate: effRate,
          actual_received_qty: effTotalQty,
          star_item: "0",
        },
      ];
    }

    const totalRowQty = isFab
      ? (nextSizeRows.reduce((s, r2) => s + (parseFloat(r2.mtrs) || 0), 0) || effTotalQty)
      : (nextSizeRows.reduce((s, r2) => s + (parseFloat(r2.qty) || 0), 0) || effTotalQty);
    const totalRowAmt = isFab
      ? (nextSizeRows.reduce(
        (s, r2) => s + (parseFloat(r2.mtrs) || 0) * (parseFloat(r2.accepted_rate || effRate) || 0),
        0
      ) || totalRowQty * effRate)
      : (nextSizeRows.reduce(
        (s, r2) => s + (parseFloat(r2.qty) || 0) * (parseFloat(r2.accepted_rate || effRate) || 0),
        0
      ) || totalRowQty * effRate);
    const updatedRow = {
      ...existingRow,
      is_fabric: isFab,
      barcode_type: bType,
      item_type_name: config?.item_type_name || existingRow.item_type_name || "",
      qty: Number(totalRowQty.toFixed(2)),
      rate: effRate,
      amount: Number(totalRowAmt.toFixed(2)),
      categories_summary: summaryParts.join(" | "),
      category_details: {
        ...data,
        matrix_col: nextSizeRows.length,
        matrix_rows: nextSizeRows.map((sr, k) => ({
          sl: k + 1,
          size: sr.size || "",
          size_code: sr.size_code || 1,
          barcode: sr.barcode || "",
          design_no: data.design_no || "",
          qty: Number(sr.qty || 0),
          rate: Number(sr.accepted_rate || effRate),
        })),
      },
      size_rows: nextSizeRows,
    };

    setItemValueOverride(null);
    setItemDetailsRows((prev) =>
      prev.map((row, i) => (i === rowIdx ? updatedRow : row))
    );
    setCategoryModal({ open: false, rowIdx: -1, config: null, data: null, sizeMethodOpen: false, imageViewOpen: false });
    // Auto-open Diff (PURCHASE ITEM PRICE DETAILS) immediately after Item Display OK
    handleOpenDiffModal(rowIdx, updatedRow);
  };

  const handleSizeRowChange = (sizeIdx, field, val) => {
    setItemDetailsRows((prev) =>
      prev.map((row, ri) => {
        if (ri !== activeItemIdx) return row;
        const updatedSizes = (row.size_rows || []).map((sr, si) => {
          if (si !== sizeIdx) return sr;
          const next = { ...sr, [field]: val };
          if (field === "qty") {
            const oldQty = parseFloat(sr.qty) || 0;
            const oldRec = parseFloat(sr.actual_received_qty) || 0;
            if (oldRec === oldQty || oldRec === 0) {
              next.actual_received_qty = val === "" ? 0 : parseFloat(val) || 0;
            }
          } else if (field === "mtrs") {
            const oldMtrs = parseFloat(sr.mtrs) || 0;
            const oldRecM = parseFloat(sr.actual_received_mtrs) || 0;
            if (oldRecM === oldMtrs || oldRecM === 0) {
              next.actual_received_mtrs = val === "" ? 0 : parseFloat(val) || 0;
            }
          } else if (field === "net_rate") {
            const nr = parseFloat(val) || 0;
            const prof = parseFloat(next.profit_per) || 0;
            if (prof > 0) {
              const sp = Number((nr * (1 + prof / 100)).toFixed(2));
              next.sales_price = sp;
              next.mrp = sp;
            }
          } else if (field === "profit_per") {
            const nr = parseFloat(next.net_rate) || 0;
            const prof = parseFloat(val) || 0;
            const sp = Number((nr * (1 + prof / 100)).toFixed(2));
            next.sales_price = sp;
            next.mrp = sp;
          } else if (field === "sales_price") {
            const nr = parseFloat(next.net_rate) || 0;
            const sp = parseFloat(val) || 0;
            next.profit_per = nr > 0 ? Number((((sp - nr) / nr) * 100).toFixed(2)) : 0;
            const dPer = parseFloat(next.discount_per) || 0;
            next.discount_amount = Number((sp - (sp * dPer) / 100).toFixed(2));
          } else if (field === "discount_per") {
            const sp = parseFloat(next.sales_price) || 0;
            const dPer = parseFloat(val) || 0;
            next.discount_amount = Number((sp - (sp * dPer) / 100).toFixed(2));
          } else if (field === "discount_amount") {
            const sp = parseFloat(next.sales_price) || 0;
            const sd = parseFloat(val);
            if (!Number.isNaN(sd) && sp > 0) {
              next.discount_per = Number(Math.max(0, ((sp - sd) / sp) * 100).toFixed(2));
            }
          }
          return next;
        });

        const nextRow = { ...row, size_rows: updatedSizes };
        if (row.is_fabric && (field === "mtrs" || field === "accepted_rate")) {
          const sumMtrs = updatedSizes.reduce((s, r2) => s + (parseFloat(r2.mtrs) || 0), 0);
          const sumAmt = updatedSizes.reduce(
            (s, r2) => s + (parseFloat(r2.mtrs) || 0) * (parseFloat(r2.accepted_rate || row.rate) || 0),
            0
          );
          nextRow.qty = Number(sumMtrs.toFixed(2));
          nextRow.amount = Number(sumAmt.toFixed(2));
        } else if (!row.is_fabric && (field === "qty" || field === "accepted_rate")) {
          const sumQty = updatedSizes.reduce((s, r2) => s + (parseFloat(r2.qty) || 0), 0);
          const sumAmt = updatedSizes.reduce(
            (s, r2) => s + (parseFloat(r2.qty) || 0) * (parseFloat(r2.accepted_rate || row.rate) || 0),
            0
          );
          nextRow.qty = sumQty;
          nextRow.amount = Number(sumAmt.toFixed(2));
        }
        return nextRow;
      })
    );
    if (field === "qty" || field === "mtrs" || field === "accepted_rate") {
      setItemValueOverride(null);
    }
  };

  const totalItemValue = itemDetailsRows.reduce((acc, it) => acc + (parseFloat(it.amount) || 0), 0);
  const effectiveItemValue = itemValueOverride !== null ? (parseFloat(itemValueOverride) || 0) : totalItemValue;
  const totalQty = itemDetailsRows.reduce((acc, it) => acc + (parseFloat(it.qty) || 0), 0);
  const totalMtrs = 0;

  const activeDetailRow = itemDetailsRows[activeItemIdx] || createEmptyItemDetailRow();
  const activeSizeRows = activeDetailRow.size_rows || [];
  const totalSizeQty = activeSizeRows.reduce((acc, s) => acc + (parseFloat(s.qty) || 0), 0);
  const totalActualReceivedQty = activeSizeRows.reduce((acc, s) => acc + (parseFloat(s.actual_received_qty) || 0), 0);

  const marginNetTotal = marginDetails.reduce((acc, m) => {
    const val = parseFloat(m.net_amount);
    if (Number.isNaN(val)) return acc;
    return m.type === "-" ? acc - val : acc + val;
  }, 0);

  const invoiceTotal = effectiveItemValue + marginNetTotal;

  const handleSave = () => {
    if (entryMode === "view") return;
    if (entryMode === "cancel") {
      if (!entryId) {
        setStatusMsg("Please select a Purchase Entry No. to cancel.");
        setIsSuccess(false);
        return;
      }
      setLoading(true);
      axios
        .post(`${API_BASE}/api/purchase-entry/cancel-purchase/`, {
          entry_id: entryId,
          entry_no: entryNo || recallEntryNo,
          location_code: parseInt(selectedLocation) || 4,
          user_id: adminId || 1,
        })
        .then((res) => {
          if (res.data?.success) {
            setStatusMsg(res.data.message);
            setIsSuccess(true);
            resetFormForMode("cancel");
            loadLookups(selectedLocation);
          } else {
            setStatusMsg(res.data?.message || "Cancel failed.");
            setIsSuccess(false);
          }
        })
        .catch((err) => {
          setStatusMsg("Cancel failed: " + (err.response?.data?.message || err.message));
          setIsSuccess(false);
        })
        .finally(() => setLoading(false));
      return;
    }

    if (entryMode === "edit" && !entryId) {
      setStatusMsg("Please select a Purchase Entry No. to edit.");
      setIsSuccess(false);
      return;
    }

    if (!selectedSupplier) {
      setStatusMsg("Please select a Supplier Name before saving.");
      setIsSuccess(false);
      return;
    }
    setLoading(true);
    setStatusMsg("");

    const mapSizeMethodCode = (sm) => {
      const u = String(sm || "CL").trim().toUpperCase();
      if (u === "CENTER LOWER" || u === "CL") return "CL";
      if (u === "CENTER UPPER" || u === "CU") return "CU";
      if (u === "START" || u === "S") return "S";
      if (u === "END" || u === "E") return "E";
      return "CL";
    };

    const flatItems = [];
    itemDetailsRows.forEach((row) => {
      if (!row.product_code && !row.particulars && !(parseFloat(row.amount) > 0)) return;
      const catVals = row.category_details?.values || {};
      const pd = row.price_details || {};
      const pt1 = taxTypes.find((t) => String(t.code) === String(pd.purchase_tax1));
      const st1 = salesTaxTypes.find((t) => String(t.code) === String(pd.sales_tax1));
      flatItems.push({
        barcode: "",
        particulars: row.particulars || row.product_name || row.item || "",
        product_code: parseInt(row.product_code, 10) || 1,
        item_code: 1,
        design_no: row.category_details?.design_no || "",
        qty: parseFloat(row.qty) || 0,
        mtrs: 0,
        rate: parseFloat(row.rate) || 0,
        discount_per: parseFloat(pd.sales_discount_per) || 0,
        discount: 0,
        landed_cost: parseFloat(pd.landed_cost) || parseFloat(row.rate) || 0,
        amount: parseFloat(row.amount) || 0,
        sales_rate: parseFloat(pd.sales_price) || 0,
        mrp: parseFloat(pd.mrp) || 0,
        size_type: mapSizeMethodCode(row.category_details?.size_method),
        from_size_code: parseInt(row.category_details?.from_size, 10) || 1,
        to_size_code: parseInt(row.category_details?.to_size, 10) || 1,
        jump_ratio: parseInt(row.category_details?.increment, 10) || 1,
        matrix_cols: parseInt(row.category_details?.matrix_col, 10) || 0,
        guarantee: !!row.category_details?.guarantee,
        dry_wash: !!row.category_details?.dry_wash,
        image_name: row.category_details?.image_name || "",
        category_codes: catVals,
        purchase_tax1_code: parseInt(pd.purchase_tax1, 10) || 0,
        purchase_tax1_per: pt1 ? Number(pt1.tax_percent || 0) : 0,
        sales_tax1_code: parseInt(pd.sales_tax1, 10) || 0,
        sales_tax1_per: st1 ? Number(st1.tax_percent || 0) : 0,
        profit_per: parseFloat(pd.profit_per) || 0,
        row_discount_per: parseFloat(pd.row_discount_per) || 0,
        include_discount: pd.row_discount_inc !== false,
        accepted_rate: parseFloat(pd.accepted_rate) || parseFloat(row.rate) || 0,
        actual_received_qty: parseFloat(pd.actual_received_qty) || parseFloat(row.qty) || 0,
        barcode_type: row.barcode_type || (row.is_fabric ? "Unique" : "Batch"),
        size_rows: (row.size_rows || []).map((sr) => ({
          barcode: sr.barcode || "",
          size: sr.size || "",
          size_code: parseInt(sr.size_code, 10) || 1,
          qty: parseFloat(sr.qty) || 0,
          mtrs: row.is_fabric ? (parseFloat(sr.mtrs) || 0) : 1,
          net_rate: parseFloat(sr.net_rate) || parseFloat(row.rate) || 0,
          profit_per: parseFloat(sr.profit_per) || 0,
          mrp: parseFloat(sr.mrp) || 0,
          sales_price: parseFloat(sr.sales_price) || 0,
          accepted_rate: parseFloat(sr.accepted_rate) || parseFloat(row.rate) || 0,
          actual_received_qty: parseFloat(sr.actual_received_qty) || parseFloat(sr.qty) || 0,
          actual_received_mtrs: row.is_fabric ? (parseFloat(sr.actual_received_mtrs) || parseFloat(sr.mtrs) || 0) : 1,
          star_item: sr.star_item || "",
          discount_per: parseFloat(sr.discount_per) || 0,
          discount_amount: parseFloat(sr.discount_amount) || 0,
        })),
      });
    });

    const payload = {
      mode: entryMode === "edit" ? 1 : 0,
      entry_id: entryMode === "edit" ? entryId : "",
      entry_no: entryMode === "edit" ? entryNo || recallEntryNo : "",
      location_code: parseInt(selectedLocation) || 4,
      company_code: parseInt(selectedCompany) || 1,
      purchase_type: parseInt(purchaseType) || 1,
      entry_type: entryType || "DIRECT",
      supplier_code: parseInt(selectedSupplier) || 1,
      sub_supplier_code: parseInt(selectedSubSupplier) || 0,
      entry_date: entryDate || "2025-08-02",
      inv_no: invNo,
      inv_date: invDate,
      due_date: dueDate,
      dc_exists: dcExists,
      dc_no: dcNo,
      dc_date: dcExists ? dcDate : null,
      agent_code: parseInt(agentCode) || 0,
      agent_comm_per: parseFloat(agentCommPer) || 0,
      allow_row_discount: rowDiscount,
      group_bill_exists: groupBill,
      allow_partial: partialFlag,
      margin_per: parseFloat(billDefaultMargin) || 0,
      additional_per: rowDiscount ? parseFloat(additionalPer) || 0 : 0,
      item_value: effectiveItemValue,
      invoice_value: invoiceTotal,
      cash_inv_amt: parseFloat(cashPaidAmt) || 0,
      posted_by: parseInt(representativeCode, 10) || 1,
      acc_location_code: parseInt(accLocation || selectedLocation, 10) || 0,
      acc_company_code: parseInt(accCompany || selectedCompany, 10) || 0,
      user_id: adminId || 1,
      remarks: remarks,
      items: flatItems,
      lr_details: lrDetails
        .filter((lr) => lr.transport_code || lr.lr_no || Number(lr.no_of_bundles) > 0)
        .map((lr) => ({
          transport_code: parseInt(lr.transport_code) || 0,
          lr_no: lr.lr_no || "DIRECT",
          lr_date: lr.lr_date || entryDate,
          no_of_bundles: parseInt(lr.no_of_bundles) || 0,
          opened: !!lr.opened,
        })),
      margin_details: marginDetails
        .filter((m) => m.tax_code > 0 || parseFloat(m.net_amount) || m.particulars !== "NON TAX")
        .map((m) => ({
          tax_code: parseInt(m.tax_code) || 0,
          particulars: m.particulars || "NON TAX",
          type: m.type || "+",
          percent: parseFloat(m.percent) || 0,
          amount_on: parseFloat(m.amount_on) || 0,
          amount: parseFloat(m.amount) || 0,
          round_off: parseFloat(m.roundoff) || 0,
          net_amount: parseFloat(m.net_amount) || 0,
          include: !!m.include,
          inv: !!m.inv,
        })),
      discount_details: discountDetails
        .filter((d) => parseInt(d.days) > 0 || parseFloat(d.percent) > 0)
        .map((d) => ({
          days: parseInt(d.days) || 0,
          percent: parseFloat(d.percent) || 0,
          include: !!d.include,
        })),
    };

    axios
      .post(`${API_BASE}/api/purchase-entry/save-purchase/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setItemDetailsRows([createEmptyItemDetailRow()]);
          setActiveItemIdx(0);
          fetchNextEntryNo(selectedLocation);
          loadLookups(selectedLocation);
        } else {
          setStatusMsg(res.data?.message || "Save failed.");
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Error saving purchase entry: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  const filteredTaxTypes = taxTypes.filter((t) =>
    t.name.toLowerCase().includes(taxFilter.trim().toLowerCase())
  );

  const filteredEntries = previousEntries.filter((pe) => {
    const fNo = entryFilters.entry_no.trim().toLowerCase();
    const fDt = entryFilters.entry_date.trim().toLowerCase();
    const fNm = entryFilters.supplier_name.trim().toLowerCase();
    const dtStr = (pe.entry_date || "").toLowerCase();
    return (
      (!fNo || (pe.entry_no || "").toLowerCase().includes(fNo)) &&
      (!fDt || dtStr.includes(fDt)) &&
      (!fNm || (pe.supplier_name || "").toLowerCase().includes(fNm))
    );
  });

  const isEditOrLookupMode = entryMode !== "add";

  return (
    <div className="pe-root">
      {/* Top WinForms Mode Toolbar (Screenshots 1-4) */}
      <div className="pe-mode-toolbar">
        <button
          type="button"
          className="pe-mode-btn"
          disabled={entryMode === "add"}
          onClick={() => requestModeChange("add")}
        >
          <span>📄</span> Add {"{F2}"}
        </button>
        <button
          type="button"
          className="pe-mode-btn"
          disabled={entryMode === "edit"}
          onClick={() => requestModeChange("edit")}
        >
          <span>💾</span> Edit {"{F3}"}
        </button>
        <button
          type="button"
          className="pe-mode-btn"
          disabled={entryMode === "cancel"}
          onClick={() => requestModeChange("cancel")}
        >
          <span style={{ color: "#c5221f" }}>✖</span> Cancel {"{F6}"}
        </button>
        <button
          type="button"
          className="pe-mode-btn"
          disabled={entryMode === "view"}
          onClick={() => requestModeChange("view")}
        >
          <span>🔍</span> View {"{F7}"}
        </button>
        <button type="button" className="pe-mode-btn" onClick={handleClose}>
          <span style={{ color: "#c5221f" }}>⊗</span> Exit {"{Ctrl+F4}"}
        </button>
      </div>

      <fieldset className="pe-fieldset">
        <legend className="pe-legend">
          {isUpdation ? "PURCHASE UPDATION (T/R)" : "PURCHASE (T/R)"}
        </legend>

        {/* Tab Navigation */}
        <div className="pe-tab-header">
          {["Purchase", "Details", "Summary", "Accounts"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`pe-tab-btn ${activeTab === tab ? "active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="pe-tab-panel">
          {/* Tab Content: Purchase (Exact WinForms Layout) */}
          {activeTab === "Purchase" && (
            <>
              {/* Top 3-Column Header Area */}
              <div className="pe-top-3col">
                {/* Left Column */}
                <div className="pe-col-stack">
                  <div className="pe-row-2">
                    <label className="pe-label pe-label-muted">Location</label>
                    <select
                      className="pe-control pe-control-soft"
                      value={selectedLocation}
                      onChange={(e) => {
                        setSelectedLocation(e.target.value);
                        fetchNextEntryNo(e.target.value);
                        loadLookups(e.target.value);
                      }}
                    >
                      {locations.length === 0 ? (
                        <option value={1}>KOLLEGAL</option>
                      ) : (
                        locations.map((loc) => (
                          <option key={loc.code} value={loc.code}>
                            {loc.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="pe-row-2">
                    <label className="pe-label pe-label-muted">Company Name</label>
                    <select
                      className="pe-control pe-control-soft"
                      value={selectedCompany}
                      onChange={(e) => setSelectedCompany(e.target.value)}
                    >
                      {companies.length === 0 ? (
                        <option value={1}>SRI GANESHAA SILKS</option>
                      ) : (
                        companies.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="pe-row-2">
                    <label className="pe-label pe-label-muted">Purchase Type</label>
                    <select
                      className="pe-control pe-control-soft"
                      value={purchaseType}
                      onChange={(e) => setPurchaseType(e.target.value)}
                    >
                      {purchaseTypes.length === 0 ? (
                        <option value={1}>PURCHASE</option>
                      ) : (
                        purchaseTypes.map((pt) => (
                          <option key={pt.code} value={pt.code}>
                            {pt.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="pe-row-2">
                    <label className={`pe-label ${isEditOrLookupMode ? "" : "pe-label-muted"}`}>
                      Entry Date
                    </label>
                    <input
                      type="date"
                      className={`pe-control ${entryMode === "edit" ? "" : "pe-control-soft"}`}
                      disabled={entryMode === "view"}
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                    />
                  </div>
                </div>

                {/* Middle Column */}
                <div className="pe-col-stack pe-col-stack-mid">
                  <div className="pe-row-2">
                    <label className="pe-label">Supplier Name</label>
                    <select
                      className="pe-control"
                      value={selectedSupplier}
                      onChange={handleSupplierChange}
                    >
                      <option value="">[SELECT]</option>
                      {suppliers.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pe-row-2 pe-row-top">
                    <label className="pe-label pe-label-muted">Address</label>
                    <textarea
                      className="pe-textarea"
                      rows={3}
                      readOnly
                      value={supplierAddress}
                    />
                  </div>

                  <div className="pe-row-2">
                    <label className={`pe-label ${entryMode === "edit" ? "pe-label-muted" : ""}`}>
                      Entry Type
                    </label>
                    <select
                      className={`pe-control ${entryMode === "edit" ? "pe-shaded" : ""}`}
                      disabled={entryMode !== "add"}
                      value={entryType}
                      onChange={(e) => setEntryType(e.target.value)}
                    >
                      <option value="DIRECT">DIRECT</option>
                      <option value="PO">PO</option>
                      <option value="DC">DC</option>
                    </select>
                  </div>

                  <div className="pe-row-2">
                    <label className="pe-label pe-label-muted">Template</label>
                    <select
                      className="pe-control"
                      value={template}
                      onChange={(e) => setTemplate(e.target.value)}
                      disabled={entryType === "DIRECT"}
                    >
                      <option value=""></option>
                    </select>
                  </div>
                </div>

                {/* Right Column */}
                <div className="pe-col-stack pe-col-stack-right">
                  <div className="pe-row-2">
                    <label className="pe-label">Sub Supplier</label>
                    <select
                      className="pe-control"
                      value={selectedSubSupplier}
                      onChange={(e) => setSelectedSubSupplier(e.target.value)}
                    >
                      <option value="">[SELECT]</option>
                      {subSuppliers.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pe-row-2">
                    <label className={`pe-label ${isEditOrLookupMode ? "" : "pe-label-muted"}`}>
                      {isEditOrLookupMode ? "Purchase Entry No." : "Purchase Last Entry No."}
                    </label>
                    {isEditOrLookupMode ? (
                      <button
                        type="button"
                        className="pe-tax-combo-trigger"
                        style={{ border: "1px solid #b8b2a2", height: "22px" }}
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setEntryFilters({ entry_no: "", entry_date: "", supplier_name: "" });
                          setEntryPopup({
                            open: !entryPopup.open,
                            top: Math.min(rect.bottom + 1, window.innerHeight - 280),
                            left: Math.min(rect.left, window.innerWidth - 405),
                          });
                        }}
                      >
                        <span>{entryNo || recallEntryNo || ""}</span>
                        <span className="pe-tax-combo-arrow">▼</span>
                      </button>
                    ) : (
                      <input
                        type="text"
                        className="pe-control pe-shaded"
                        value={lastEntryNo}
                        readOnly
                      />
                    )}
                  </div>

                  <div className="pe-row-2">
                    <label className="pe-label">Invoice No.</label>
                    <input
                      type="text"
                      className="pe-control"
                      value={invNo}
                      onChange={(e) => setInvNo(e.target.value)}
                    />
                  </div>

                  <div className="pe-row-2">
                    <label className="pe-label">Invoice Date</label>
                    <input
                      type="date"
                      className="pe-control"
                      value={invDate}
                      onChange={(e) => handleInvDateChange(e.target.value)}
                    />
                  </div>

                  <div className="pe-row-2">
                    <label className="pe-label">Due Date</label>
                    <div className="pe-row-split">
                      <input
                        type="date"
                        className="pe-control"
                        value={dueDate}
                        onChange={(e) => handleDueDateChange(e.target.value)}
                      />
                      <span className="pe-label">Due Days</span>
                      <input
                        type="text"
                        className="pe-control pe-num-right"
                        value={dueDays}
                        onChange={(e) => handleDueDaysChange(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="pe-row-dc-split">
                    <div className="pe-dc-label-wrap">
                      <label className="pe-check-inline">
                        <input
                          type="checkbox"
                          checked={dcExists}
                          onChange={(e) => setDcExists(e.target.checked)}
                        />
                        <span>DC</span>
                      </label>
                      <span className={`pe-label ${dcExists ? "" : "pe-label-muted"}`}>DC No.</span>
                    </div>
                    <input
                      type="text"
                      className="pe-control"
                      value={dcNo}
                      onChange={(e) => setDcNo(e.target.value)}
                      disabled={!dcExists}
                    />
                  </div>

                  <div className="pe-row-2">
                    <label className={`pe-label ${dcExists ? "" : "pe-label-muted"}`}>DC Date</label>
                    <input
                      type="date"
                      className="pe-control"
                      value={dcDate}
                      onChange={(e) => setDcDate(e.target.value)}
                      disabled={!dcExists}
                    />
                  </div>

                  <div className="pe-row-2">
                    <label className="pe-label">Agent Name</label>
                    <select
                      className="pe-control"
                      value={agentCode}
                      onChange={handleAgentChange}
                    >
                      <option value=""></option>
                      {agents.map((a) => (
                        <option key={a.code} value={a.code}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pe-row-2 pe-row-top">
                    <label className="pe-label pe-label-muted">Address</label>
                    <textarea
                      className="pe-textarea"
                      rows={2}
                      readOnly
                      value={agentAddress}
                    />
                  </div>

                  <div className="pe-row-2">
                    <label className="pe-label">Agent (%)</label>
                    <input
                      type="text"
                      className="pe-control pe-num-right"
                      value={agentCommPer}
                      onChange={(e) => setAgentCommPer(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Lower Split Area: Left (LR Details + Margin Details) vs Right (Cash Discount Details) */}
              <div className="pe-lower-split">
                <div className="pe-lower-left">
                  {/* LR DETAILS */}
                  <div>
                    <div className="pe-section-bar">
                      <div className="pe-section-bar-left">
                        <span className="pe-section-title">LR DETAILS</span>
                        <label className="pe-check-inline">
                          <input
                            type="checkbox"
                            checked={loadAllLr}
                            onChange={(e) => setLoadAllLr(e.target.checked)}
                          />
                          <span>Load All LR</span>
                        </label>
                      </div>
                    </div>

                    <div className="pe-grid-box pe-grid-lr">
                      <div className="pe-grid-scroll">
                        <table className="pe-dgv">
                          <thead>
                            <tr>
                              <th style={{ width: "28px" }}></th>
                              <th style={{ width: "22%" }}>Transport</th>
                              <th style={{ width: "22%" }}>LR No.</th>
                              <th style={{ width: "22%" }}>LR Date</th>
                              <th style={{ width: "18%" }}>Bundles</th>
                              <th style={{ width: "16%" }}>Opened</th>
                            </tr>
                          </thead>
                          <tbody>
                            {lrDetails.map((lr, idx) => (
                              <tr
                                key={idx}
                                className={activeLrIdx === idx ? "is-active" : ""}
                                onClick={() => setActiveLrIdx(idx)}
                              >
                                <td className="pe-dgv-idx">
                                  {activeLrIdx === idx ? `▶ ${idx + 1}` : idx + 1}
                                </td>
                                <td className={activeLrIdx === idx ? "pe-cell-focus" : ""}>
                                  <select
                                    className="pe-cell-select"
                                    value={lr.transport_code}
                                    onChange={(e) => handleLrChange(idx, "transport_code", e.target.value)}
                                  >
                                    <option value=""></option>
                                    {transports.map((tr) => (
                                      <option key={tr.code} value={tr.code}>
                                        {tr.name}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td>
                                  <input
                                    type="text"
                                    className="pe-cell-input"
                                    value={lr.lr_no}
                                    onChange={(e) => handleLrChange(idx, "lr_no", e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="date"
                                    className="pe-cell-input"
                                    value={lr.lr_date}
                                    onChange={(e) => handleLrChange(idx, "lr_date", e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    className="pe-cell-input pe-num-right"
                                    value={lr.no_of_bundles}
                                    onChange={(e) => handleLrChange(idx, "no_of_bundles", e.target.value)}
                                  />
                                </td>
                                <td className="pe-cell-center">
                                  <input
                                    type="checkbox"
                                    checked={!!lr.opened}
                                    onChange={(e) => handleLrChange(idx, "opened", e.target.checked)}
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="pe-grid-footer-strip">
                        <div className="pe-grid-row-btns">
                          <button
                            type="button"
                            className="pe-mini-row-btn"
                            onClick={() => {
                              setLrDetails((p) => [...p, createEmptyLrRow(entryDate)]);
                              setActiveLrIdx(lrDetails.length);
                            }}
                          >
                            + Row
                          </button>
                          {lrDetails.length > 1 && (
                            <button
                              type="button"
                              className="pe-mini-row-btn"
                              onClick={() => {
                                setLrDetails((p) => p.filter((_, i) => i !== activeLrIdx));
                                setActiveLrIdx((i) => Math.max(0, i - 1));
                              }}
                            >
                              - Row
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* MARGIN DETAILS */}
                  <div>
                    <div className="pe-section-bar">
                      <span className="pe-section-title">MARGIN DETAILS</span>
                      <div className="pe-item-value-inline">
                        <span className="pe-label">Item Value</span>
                        <input
                          type="number"
                          step="0.01"
                          className="pe-control pe-num-right"
                          value={itemValueOverride !== null ? itemValueOverride : totalItemValue.toFixed(2)}
                          onChange={(e) => setItemValueOverride(e.target.value)}
                          disabled={entryMode === "view"}
                        />
                      </div>
                    </div>

                    <div className="pe-grid-box pe-grid-margin">
                      <div className="pe-grid-scroll">
                        <table className="pe-dgv">
                          <thead>
                            <tr>
                              <th style={{ width: "28px" }}></th>
                              <th style={{ width: "17%" }}>Particulars</th>
                              <th style={{ width: "8%" }}>Type</th>
                              <th style={{ width: "10%" }}>Percent</th>
                              <th style={{ width: "14%" }}>Amount On</th>
                              <th style={{ width: "12%" }}>Amount</th>
                              <th style={{ width: "12%" }}>RoundOff</th>
                              <th style={{ width: "14%" }}>Net Amount</th>
                              <th style={{ width: "7%" }}>Include</th>
                              <th style={{ width: "6%" }}>Inv</th>
                            </tr>
                          </thead>
                          <tbody>
                            {marginDetails.map((m, idx) => (
                              <tr
                                key={idx}
                                className={activeMarginIdx === idx ? "is-active" : ""}
                                onClick={() => setActiveMarginIdx(idx)}
                              >
                                <td className="pe-dgv-idx">
                                  {activeMarginIdx === idx ? `▶ ${idx + 1}` : idx + 1}
                                </td>
                                <td className={activeMarginIdx === idx ? "pe-cell-focus" : ""}>
                                  <button
                                    type="button"
                                    className="pe-tax-combo-trigger"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openTaxPopup(e, idx);
                                    }}
                                  >
                                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                      {m.particulars || "NON TAX"}
                                    </span>
                                    <span className="pe-tax-combo-arrow">▼</span>
                                  </button>
                                </td>
                                <td>
                                  <select
                                    className="pe-cell-select"
                                    value={m.type}
                                    onChange={(e) => handleMarginChange(idx, "type", e.target.value)}
                                  >
                                    <option value="+">+</option>
                                    <option value="-">-</option>
                                  </select>
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    step="0.01"
                                    className="pe-cell-input pe-num-right"
                                    value={m.percent}
                                    onChange={(e) => handleMarginChange(idx, "percent", e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    step="0.01"
                                    className="pe-cell-input pe-num-right"
                                    value={m.amount_on}
                                    onChange={(e) => handleMarginChange(idx, "amount_on", e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    step="0.01"
                                    className="pe-cell-input pe-num-right"
                                    value={m.amount}
                                    onChange={(e) => handleMarginChange(idx, "amount", e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    step="0.01"
                                    className="pe-cell-input pe-num-right"
                                    value={m.roundoff}
                                    onChange={(e) => handleMarginChange(idx, "roundoff", e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    step="0.01"
                                    className="pe-cell-input pe-num-right"
                                    value={m.net_amount}
                                    onChange={(e) => handleMarginChange(idx, "net_amount", e.target.value)}
                                  />
                                </td>
                                <td className="pe-cell-center">
                                  <input
                                    type="checkbox"
                                    checked={!!m.include}
                                    onChange={(e) => handleMarginChange(idx, "include", e.target.checked)}
                                  />
                                </td>
                                <td className="pe-cell-center">
                                  <input
                                    type="checkbox"
                                    checked={!!m.inv}
                                    onChange={(e) => handleMarginChange(idx, "inv", e.target.checked)}
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="pe-grid-footer-strip">
                        <div className="pe-grid-row-btns">
                          <button
                            type="button"
                            className="pe-mini-row-btn"
                            onClick={() => {
                              setMarginDetails((p) => [...p, createEmptyMarginRow()]);
                              setActiveMarginIdx(marginDetails.length);
                            }}
                          >
                            + Row
                          </button>
                          {marginDetails.length > 1 && (
                            <button
                              type="button"
                              className="pe-mini-row-btn"
                              onClick={() => {
                                setMarginDetails((p) => p.filter((_, i) => i !== activeMarginIdx));
                                setActiveMarginIdx((i) => Math.max(0, i - 1));
                              }}
                            >
                              - Row
                            </button>
                          )}
                        </div>
                        <div className="pe-margin-total-cell">{marginNetTotal.toFixed(2)}</div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Margin Strip: Group Bill, Old Rate, Invoice Total */}
                  <div className="pe-margin-bottom-strip">
                    <div className="pe-margin-action-group">
                      <label className={`pe-check-inline ${groupBill ? "" : "pe-label-muted"}`}>
                        <input
                          type="checkbox"
                          checked={groupBill}
                          onChange={(e) => setGroupBill(e.target.checked)}
                        />
                        <span>Group Bill</span>
                      </label>
                      <button
                        type="button"
                        className="pe-erp-btn"
                        onClick={() => setGroupBill((v) => !v)}
                      >
                        Group Bill
                      </button>

                      <label className="pe-check-inline">
                        <input
                          type="checkbox"
                          checked={oldRate}
                          onChange={(e) => setOldRate(e.target.checked)}
                        />
                        <span>Old Rate</span>
                      </label>
                      <button
                        type="button"
                        className="pe-erp-btn"
                        onClick={() => setOldRate((v) => !v)}
                      >
                        Old Rate
                      </button>
                    </div>

                    <div className="pe-invoice-total-box">
                      <span className="pe-label">Invoice Total</span>
                      <input
                        type="text"
                        className="pe-invoice-total-input"
                        readOnly
                        value={invoiceTotal.toFixed(2)}
                      />
                    </div>
                  </div>
                </div>

                {/* Right Column: CASH DISCOUNT DETAILS + Bill Default Margin + Additional */}
                <div className="pe-lower-right">
                  <div>
                    <div className="pe-section-title-muted">CASH DISCOUNT DETAILS</div>
                    <div className="pe-grid-box pe-grid-discount">
                      <div className="pe-grid-scroll">
                        <table className="pe-dgv">
                          <thead>
                            <tr>
                              <th style={{ width: "28px" }}></th>
                              <th style={{ width: "33%" }}>Days</th>
                              <th style={{ width: "34%" }}>Percent</th>
                              <th style={{ width: "33%" }}>Include</th>
                            </tr>
                          </thead>
                          <tbody>
                            {discountDetails.map((d, idx) => (
                              <tr
                                key={idx}
                                className={activeDiscountIdx === idx ? "is-active" : ""}
                                onClick={() => setActiveDiscountIdx(idx)}
                              >
                                <td className="pe-dgv-idx">
                                  {activeDiscountIdx === idx ? `▶ ${idx + 1}` : idx + 1}
                                </td>
                                <td className={activeDiscountIdx === idx ? "pe-cell-focus" : ""}>
                                  <input
                                    type="number"
                                    className="pe-cell-input pe-num-right"
                                    value={d.days}
                                    onChange={(e) => handleDiscountChange(idx, "days", e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    step="0.01"
                                    className="pe-cell-input pe-num-right"
                                    value={d.percent}
                                    onChange={(e) => handleDiscountChange(idx, "percent", e.target.value)}
                                  />
                                </td>
                                <td className="pe-cell-center">
                                  <input
                                    type="checkbox"
                                    checked={!!d.include}
                                    onChange={(e) => handleDiscountChange(idx, "include", e.target.checked)}
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="pe-grid-footer-strip">
                        <div className="pe-grid-row-btns">
                          <button
                            type="button"
                            className="pe-mini-row-btn"
                            onClick={() => {
                              setDiscountDetails((p) => [...p, createEmptyDiscountRow()]);
                              setActiveDiscountIdx(discountDetails.length);
                            }}
                          >
                            + Row
                          </button>
                          {discountDetails.length > 1 && (
                            <button
                              type="button"
                              className="pe-mini-row-btn"
                              onClick={() => {
                                setDiscountDetails((p) => p.filter((_, i) => i !== activeDiscountIdx));
                                setActiveDiscountIdx((i) => Math.max(0, i - 1));
                              }}
                            >
                              - Row
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pe-discount-bottom">
                    <div className="pe-discount-row-1">
                      <label className="pe-label">Bill Default Margin (%)</label>
                      <input
                        type="text"
                        className="pe-control pe-num-right"
                        value={billDefaultMargin}
                        onChange={(e) => setBillDefaultMargin(e.target.value)}
                      />
                    </div>
                    <div className="pe-discount-row-2">
                      <label className={`pe-label ${rowDiscount ? "" : "pe-label-muted"}`}>
                        Additional (%)
                      </label>
                      <input
                        type="text"
                        className="pe-control pe-num-right"
                        value={additionalPer}
                        onChange={(e) => setAdditionalPer(e.target.value)}
                        disabled={!rowDiscount}
                      />
                      <label className="pe-check-inline">
                        <input
                          type="checkbox"
                          checked={rowDiscount}
                          onChange={(e) => setRowDiscount(e.target.checked)}
                        />
                        <span>Row Discount</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Tab Content: Details (Exact WinForms ITEM DETAILS 1 & ITEM SIZE DETAILS 2) */}
          {activeTab === "Details" && (
            <div className="pe-details-wrap">
              {/* ITEM DETAILS 1 */}
              <div className="pe-details-section">
                <div className="pe-section-title-muted">ITEM DETAILS 1</div>
                <div className="pe-grid-box pe-grid-item1">
                  <div className="pe-grid-scroll">
                    <table className="pe-dgv">
                      <thead>
                        <tr>
                          <th style={{ width: "30px" }}></th>
                          <th style={{ width: "13%" }}>Product</th>
                          <th style={{ width: "12%" }}>Item</th>
                          <th style={{ width: "8%" }}>Qty</th>
                          <th style={{ width: "8%" }}>Rate</th>
                          <th style={{ width: "9%" }}>Amount</th>
                          <th style={{ width: "7%" }}>Diff</th>
                          <th style={{ width: "8%" }}>Item Display</th>
                          <th style={{ width: "45%" }}>Particulars</th>
                        </tr>
                      </thead>
                      <tbody>
                        {itemDetailsRows.map((row, idx) => (
                          <tr
                            key={idx}
                            className={activeItemIdx === idx ? "is-active" : ""}
                            onClick={() => setActiveItemIdx(idx)}
                          >
                            <td className="pe-dgv-idx">
                              {activeItemIdx === idx ? `▶ ${idx + 1}` : idx + 1}
                            </td>
                            <td className={activeItemIdx === idx ? "pe-cell-focus" : ""}>
                              <select
                                className="pe-cell-select"
                                value={row.product_code}
                                onChange={(e) => handleItemDetailChange(idx, "product_code", e.target.value)}
                              >
                                <option value=""></option>
                                {products.map((p) => (
                                  <option key={p.code} value={p.code}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <input
                                type="text"
                                className="pe-cell-input"
                                value={row.item}
                                onChange={(e) => handleItemDetailChange(idx, "item", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="pe-cell-input pe-num-right"
                                value={row.qty}
                                onChange={(e) => handleItemDetailChange(idx, "qty", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="pe-cell-input pe-num-right"
                                value={row.rate}
                                onChange={(e) => handleItemDetailChange(idx, "rate", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                className="pe-cell-input pe-num-right"
                                readOnly
                                value={Number(row.amount || 0).toFixed(2)}
                              />
                            </td>
                            <td style={{ padding: "1px 3px" }}>
                              <button
                                type="button"
                                className="pe-dots-btn"
                                title="Purchase Item Price Details"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenDiffModal(idx);
                                }}
                              >
                                ...
                              </button>
                            </td>
                            <td style={{ padding: "1px 3px" }}>
                              <button
                                type="button"
                                className="pe-dots-btn"
                                title="General Item Category"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenCategoryModal(idx);
                                }}
                              >
                                ...
                              </button>
                            </td>
                            <td>
                              <input
                                type="text"
                                className="pe-cell-input"
                                value={row.particulars}
                                onChange={(e) => handleItemDetailChange(idx, "particulars", e.target.value)}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="pe-grid-footer-strip">
                    <div className="pe-grid-row-btns">
                      <button
                        type="button"
                        className="pe-mini-row-btn"
                        onClick={() => {
                          setItemDetailsRows((p) => [...p, createEmptyItemDetailRow()]);
                          setActiveItemIdx(itemDetailsRows.length);
                        }}
                      >
                        + Row
                      </button>
                      {itemDetailsRows.length > 1 && (
                        <button
                          type="button"
                          className="pe-mini-row-btn"
                          onClick={() => {
                            setItemDetailsRows((p) => p.filter((_, i) => i !== activeItemIdx));
                            setActiveItemIdx((i) => Math.max(0, i - 1));
                          }}
                        >
                          - Row
                        </button>
                      )}
                    </div>
                    <div className="pe-grid-footer-metrics">
                      <span className="pe-grid-metric-box">{totalQty}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ITEM SIZE DETAILS 2 */}
              <div className="pe-details-section">
                <div className="pe-size-header-bar">
                  <span className="pe-section-title-muted" style={{ marginBottom: 0 }}>
                    ITEM SIZE DETAILS 2
                  </span>
                  <span className="pe-label pe-label-muted">Categories</span>
                  <input
                    type="text"
                    className="pe-cat-summary-bar"
                    readOnly
                    value={activeDetailRow.categories_summary || ""}
                  />
                </div>

                <div className="pe-grid-box pe-grid-size2">
                  <div className="pe-grid-scroll">
                    <table className="pe-dgv">
                      <thead>
                        <tr>
                          <th style={{ width: "28px" }}></th>
                          <th style={{ width: "8%" }}>Bar Code</th>
                          {activeDetailRow.is_fabric ? (
                            <th style={{ width: "7%" }}>Mtrs</th>
                          ) : (
                            <th style={{ width: "7%" }}>Size</th>
                          )}
                          <th style={{ width: "6%" }}>Qty</th>
                          <th style={{ width: "7%" }}>Net Rate</th>
                          <th style={{ width: "6%" }}>Profit (%)</th>
                          <th style={{ width: "7%" }}>MRP</th>
                          <th style={{ width: "8%" }}>Sales Price</th>
                          <th style={{ width: "8%" }}>Accepted Rate</th>
                          <th style={{ width: "9%" }}>Actual Received Qty</th>
                          {activeDetailRow.is_fabric && (
                            <th style={{ width: "9%" }}>Actual Received Mtrs</th>
                          )}
                          <th style={{ width: "7%" }}>Star Item</th>
                          <th style={{ width: "7%" }}>Discount (%)</th>
                          <th style={{ width: "9%" }}>Discount Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeSizeRows.map((sr, sIdx) => (
                          <tr
                            key={sIdx}
                            className={activeSizeIdx === sIdx ? "is-active" : ""}
                            onClick={() => setActiveSizeIdx(sIdx)}
                          >
                            <td className="pe-dgv-idx">
                              {activeSizeIdx === sIdx ? `▶ ${sIdx + 1}` : sIdx + 1}
                            </td>
                            <td>
                              <input
                                type="text"
                                className="pe-cell-input"
                                placeholder={entryMode === "add" ? "(Auto)" : ""}
                                value={sr.barcode}
                                onChange={(e) => handleSizeRowChange(sIdx, "barcode", e.target.value)}
                              />
                            </td>
                            {activeDetailRow.is_fabric ? (
                              <td>
                                <input
                                  type="number"
                                  step="0.01"
                                  className="pe-cell-input pe-num-right"
                                  value={sr.mtrs}
                                  onChange={(e) => handleSizeRowChange(sIdx, "mtrs", e.target.value)}
                                />
                              </td>
                            ) : (
                              <td>
                                <input
                                  type="text"
                                  className="pe-cell-input"
                                  value={sr.size}
                                  onChange={(e) => handleSizeRowChange(sIdx, "size", e.target.value)}
                                />
                              </td>
                            )}
                            <td>
                              <input
                                type="number"
                                className="pe-cell-input pe-num-right"
                                value={sr.qty}
                                onChange={(e) => handleSizeRowChange(sIdx, "qty", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="pe-cell-input pe-num-right"
                                value={sr.net_rate}
                                onChange={(e) => handleSizeRowChange(sIdx, "net_rate", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="pe-cell-input pe-num-right"
                                value={sr.profit_per}
                                onChange={(e) => handleSizeRowChange(sIdx, "profit_per", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="pe-cell-input pe-num-right"
                                value={sr.mrp}
                                onChange={(e) => handleSizeRowChange(sIdx, "mrp", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="pe-cell-input pe-num-right"
                                value={sr.sales_price}
                                onChange={(e) => handleSizeRowChange(sIdx, "sales_price", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="pe-cell-input pe-num-right"
                                value={sr.accepted_rate}
                                onChange={(e) => handleSizeRowChange(sIdx, "accepted_rate", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                className="pe-cell-input pe-num-right"
                                value={sr.actual_received_qty}
                                onChange={(e) => handleSizeRowChange(sIdx, "actual_received_qty", e.target.value)}
                              />
                            </td>
                            {activeDetailRow.is_fabric && (
                              <td>
                                <input
                                  type="number"
                                  step="0.01"
                                  className="pe-cell-input pe-num-right"
                                  value={sr.actual_received_mtrs}
                                  onChange={(e) => handleSizeRowChange(sIdx, "actual_received_mtrs", e.target.value)}
                                />
                              </td>
                            )}
                            <td>
                              <input
                                type="text"
                                className="pe-cell-input"
                                value={sr.star_item}
                                onChange={(e) => handleSizeRowChange(sIdx, "star_item", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="pe-cell-input pe-num-right"
                                value={sr.discount_per}
                                onChange={(e) => handleSizeRowChange(sIdx, "discount_per", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="pe-cell-input pe-num-right"
                                value={sr.discount_amount}
                                onChange={(e) => handleSizeRowChange(sIdx, "discount_amount", e.target.value)}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="pe-grid-footer-strip">
                    <div className="pe-grid-row-btns">
                      <button
                        type="button"
                        className="pe-mini-row-btn"
                        onClick={() => {
                          setItemDetailsRows((p) =>
                            p.map((r, ri) =>
                              ri === activeItemIdx
                                ? { ...r, size_rows: [...(r.size_rows || []), createEmptySizeRow(r.rate, !!r.is_fabric)] }
                                : r
                            )
                          );
                        }}
                      >
                        + Row
                      </button>
                      {activeSizeRows.length > 0 && (
                        <button
                          type="button"
                          className="pe-mini-row-btn"
                          onClick={() => {
                            setItemDetailsRows((p) =>
                              p.map((r, ri) =>
                                ri === activeItemIdx
                                  ? { ...r, size_rows: (r.size_rows || []).filter((_, si) => si !== activeSizeIdx) }
                                  : r
                              )
                            );
                            setActiveSizeIdx((si) => Math.max(0, si - 1));
                          }}
                        >
                          - Row
                        </button>
                      )}
                    </div>
                    <div className="pe-grid-footer-metrics">
                      <span className="pe-grid-metric-box">{totalSizeQty}</span>
                      <span className="pe-grid-metric-box">{totalActualReceivedQty}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab Content: Summary (Exact WinForms Layout + 5 Inner Sub-Tabs + Employee Picker) */}
          {activeTab === "Summary" && (() => {
            const summaryItems = itemDetailsRows.filter(
              (r) => r.product_code || r.item || r.particulars || Number(r.amount) > 0
            );
            const profitRows = summaryItems
              .map((r) => parseFloat(r.price_details?.profit_per))
              .filter((v) => !Number.isNaN(v) && v > 0);
            const avgProfitText =
              profitRows.length > 0
                ? (profitRows.reduce((a, b) => a + b, 0) / profitRows.length).toFixed(2)
                : "NaN";

            const activeSubRows =
              summarySubTab === "Purchase"
                ? marginDetails
                : subTabAdjustments[summarySubTab] || [];

            const subTabNetTotal = activeSubRows.reduce((acc, r) => {
              const v = parseFloat(r.net_amount) || 0;
              return r.type === "-" ? acc - v : acc + v;
            }, 0);

            const subTabEntryLabelMap = {
              "Purchase Return": "Purchase Return Entry No.",
              "Credit Note": "Credit Note Entry No.",
              "Debit Note": "Debit Note Entry No.",
              "Rate Diff": "Rate Diff. Entry No",
            };

            const handleSaveXml = () => {
              const xmlContent = [
                `<PurchaseEntry entryNo="${entryNo || ""}" entryDate="${entryDate}" invNo="${invNo}" supplier="${selectedSupplier}" rep="${representativeName}">`,
                ...summaryItems.map(
                  (it) =>
                    `  <Item name="${it.item || it.product_name}" qty="${it.qty}" rate="${it.rate}" amount="${it.amount}" />`
                ),
                `  <NetTotal>${invoiceTotal.toFixed(2)}</NetTotal>`,
                `</PurchaseEntry>`,
              ].join("\n");
              const blob = new Blob([xmlContent], { type: "application/xml" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `${entryNo || "purchase_entry"}.xml`;
              a.click();
              URL.revokeObjectURL(url);
              setStatusMsg("Purchase summary XML exported.");
              setIsSuccess(true);
            };

            return (
              <div className="pe-summary-wrap">
                {/* ITEM SUMMARY DETAILS */}
                <div>
                  <div className="pe-section-title-muted">ITEM SUMMARY DETAILS</div>
                  <div className="pe-grid-box pe-grid-summary-top">
                    <div className="pe-grid-scroll">
                      <table className="pe-dgv">
                        <thead>
                          <tr>
                            <th style={{ width: "28px" }}></th>
                            <th style={{ width: "36%" }}>Item</th>
                            <th style={{ width: "21%" }}>Qty</th>
                            <th style={{ width: "21%" }}>Rate</th>
                            <th style={{ width: "22%" }}>Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {summaryItems.map((it, idx) => (
                            <tr
                              key={idx}
                              className={activeSummaryItemIdx === idx ? "is-active" : ""}
                              onClick={() => setActiveSummaryItemIdx(idx)}
                            >
                              <td className="pe-dgv-idx">
                                {activeSummaryItemIdx === idx ? `▶ ${idx + 1}` : idx + 1}
                              </td>
                              <td className={activeSummaryItemIdx === idx ? "pe-cell-focus" : ""} style={{ padding: "0 6px" }}>
                                {it.item || it.product_name || it.particulars}
                              </td>
                              <td className="pe-num-right" style={{ padding: "0 6px" }}>
                                {Number(it.qty || 0).toFixed(2)}
                              </td>
                              <td className="pe-num-right" style={{ padding: "0 6px" }}>
                                {Number(it.rate || 0).toFixed(2)}
                              </td>
                              <td className="pe-num-right" style={{ padding: "0 6px" }}>
                                {Number(it.amount || 0).toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="pe-grid-footer-strip" style={{ justifyContent: "flex-end", gap: "33%" }}>
                      <span className="pe-grid-metric-box" style={{ minWidth: "110px" }}>
                        {totalQty}
                      </span>
                      <span className="pe-grid-metric-box" style={{ minWidth: "110px" }}>
                        {effectiveItemValue > 0 ? effectiveItemValue.toFixed(2) : 0}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Split: Left (Amount Details, Avg Profit, Remarks, XML) | Right (5 Inner Tabs + Representative) */}
                <div className="pe-summary-bottom-split">
                  {/* Left Column */}
                  <div className="pe-summary-left">
                    <div>
                      <div className="pe-label pe-label-muted" style={{ marginBottom: "3px" }}>
                        Amount Details
                      </div>
                      <div className="pe-grid-box pe-grid-amt-det">
                        <div className="pe-grid-scroll">
                          <table className="pe-dgv">
                            <thead>
                              <tr>
                                <th style={{ width: "26px" }}></th>
                                <th style={{ width: "36%" }}>Particulars</th>
                                <th style={{ width: "32%" }}>Amount</th>
                                <th style={{ width: "32%" }}>Cash Paid</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="is-active">
                                <td className="pe-dgv-idx">▶ 1</td>
                                <td className="pe-cell-focus" style={{ padding: "0 5px" }}>
                                  INVOICE
                                </td>
                                <td className="pe-num-right" style={{ padding: "0 5px" }}>
                                  {invoiceTotal.toFixed(2)}
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    step="0.01"
                                    className="pe-cell-input pe-num-right"
                                    value={cashPaidAmt}
                                    onChange={(e) => setCashPaidAmt(e.target.value)}
                                  />
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                        <div className="pe-grid-footer-strip" style={{ justifyContent: "flex-end", gap: "6px" }}>
                          <span className="pe-grid-metric-box">{invoiceTotal.toFixed(2)}</span>
                          <span className="pe-grid-metric-box">{Number(cashPaidAmt || 0)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pe-avg-profit-line">Avg Profit(%) : {avgProfitText}</div>

                    <div>
                      <div className="pe-label" style={{ marginBottom: "2px" }}>
                        Remarks
                      </div>
                      <textarea
                        className="pe-summary-remarks"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                    </div>

                    <div className="pe-summary-xml-row">
                      <label className="pe-check-inline">
                        <input
                          type="checkbox"
                          checked={partialFlag}
                          onChange={(e) => setPartialFlag(e.target.checked)}
                        />
                        <span>Partial ?</span>
                      </label>
                      <div className="pe-xml-btn-group">
                        <input
                          ref={xmlInputRef}
                          type="file"
                          accept=".xml"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setStatusMsg(`Loaded XML file: ${f.name}`);
                              setIsSuccess(true);
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="pe-xml-btn"
                          onClick={() => xmlInputRef.current?.click()}
                        >
                          Load XML
                        </button>
                        <button type="button" className="pe-xml-btn" onClick={handleSaveXml}>
                          Save XML
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="pe-summary-right">
                    <div>
                      <div className="pe-inner-tab-header">
                        {["Purchase", "Purchase Return", "Credit Note", "Debit Note", "Rate Diff"].map(
                          (sub) => (
                            <button
                              key={sub}
                              type="button"
                              className={`pe-tab-btn ${summarySubTab === sub ? "active" : ""}`}
                              onClick={() => setSummarySubTab(sub)}
                            >
                              {sub}
                            </button>
                          )
                        )}
                      </div>

                      <div className="pe-inner-tab-panel">
                        <div className="pe-grid-box pe-grid-subtab">
                          <div className="pe-grid-scroll">
                            <table className="pe-dgv">
                              <thead>
                                <tr>
                                  <th style={{ width: "26px" }}></th>
                                  <th style={{ width: "22%" }}>Particulars</th>
                                  <th style={{ width: "10%" }}>Type</th>
                                  <th style={{ width: "12%" }}>AOL (%)</th>
                                  <th style={{ width: "15%" }}>Amount On</th>
                                  <th style={{ width: "14%" }}>Amount</th>
                                  <th style={{ width: "13%" }}>Round Off</th>
                                  <th style={{ width: "14%" }}>Net Amount</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeSubRows.map((row, rIdx) => (
                                  <tr key={rIdx} className={rIdx === 0 ? "is-active" : ""}>
                                    <td className="pe-dgv-idx">{rIdx === 0 ? `▶ ${rIdx + 1}` : rIdx + 1}</td>
                                    <td className={rIdx === 0 ? "pe-cell-focus" : ""} style={{ padding: "0 5px" }}>
                                      {row.particulars || ""}
                                    </td>
                                    <td style={{ padding: "0 5px" }}>{row.type || "+"}</td>
                                    <td className="pe-num-right" style={{ padding: "0 5px" }}>
                                      {Number(row.percent || 0).toFixed(2)}
                                    </td>
                                    <td className="pe-num-right" style={{ padding: "0 5px" }}>
                                      {Number(row.amount_on || 0).toFixed(2)}
                                    </td>
                                    <td className="pe-num-right" style={{ padding: "0 5px" }}>
                                      {row.amount === "" ? "" : Number(row.amount || 0).toFixed(2)}
                                    </td>
                                    <td className="pe-num-right" style={{ padding: "0 5px" }}>
                                      {Number(row.roundoff || 0).toFixed(2)}
                                    </td>
                                    <td className="pe-num-right" style={{ padding: "0 5px" }}>
                                      {row.net_amount === "" ? "" : Number(row.net_amount || 0).toFixed(2)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <div className="pe-grid-footer-strip" style={{ justifyContent: "flex-end" }}>
                            <span className="pe-margin-total-cell">
                              {summarySubTab === "Purchase"
                                ? marginNetTotal.toFixed(2)
                                : subTabNetTotal > 0
                                  ? subTabNetTotal.toFixed(2)
                                  : 0}
                            </span>
                          </div>
                        </div>

                        {summarySubTab !== "Purchase" && (
                          <div className="pe-subtab-entry-bar">
                            <label className="pe-label pe-label-muted">
                              {subTabEntryLabelMap[summarySubTab]}
                            </label>
                            <input
                              type="text"
                              className="pe-control pe-shaded"
                              readOnly
                              value={subTabEntryNos[summarySubTab] || ""}
                            />
                            <button
                              type="button"
                              className="pe-view-green-btn"
                              onClick={() => {
                                setStatusMsg(
                                  `${summarySubTab}: No linked entry recorded for ${entryNo || "current purchase"}.`
                                );
                                setIsSuccess(true);
                              }}
                            >
                              View
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Representative / Post + Net Total Amount */}
                    <div className="pe-summary-rep-bar">
                      <label className="pe-label">Representative / Post</label>
                      <button
                        type="button"
                        className="pe-tax-combo-trigger"
                        style={{ border: "1px solid #b8b2a2", height: "22px" }}
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setEmpDropdown({
                            open: true,
                            top: Math.max(20, rect.top - 210),
                            left: Math.min(rect.left, window.innerWidth - 360),
                          });
                        }}
                      >
                        <span>{representativeName}</span>
                        <span className="pe-tax-combo-arrow">▼</span>
                      </button>

                      <label className="pe-label" style={{ textAlign: "right" }}>
                        Net Total Amount
                      </label>
                      <input
                        type="text"
                        className="pe-control pe-num-right"
                        readOnly
                        value={invoiceTotal.toFixed(2)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Tab Content: Accounts (Exact WinForms Acc Location & Acc Company Layout) */}
          {activeTab === "Accounts" && (
            <div className="pe-accounts-row">
              <div className="pe-accounts-field">
                <label className="pe-label pe-label-muted">Acc Location</label>
                <select
                  className="pe-control pe-shaded"
                  disabled
                  value={accLocation}
                  onChange={(e) => setAccLocation(e.target.value)}
                >
                  <option value=""></option>
                  {locations.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pe-accounts-field">
                <label className="pe-label pe-label-muted">Acc Company</label>
                <select
                  className="pe-control pe-shaded"
                  disabled
                  value={accCompany}
                  onChange={(e) => setAccCompany(e.target.value)}
                >
                  <option value=""></option>
                  {companies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </fieldset>

      {/* Bottom Action Bar (Exact WinForms Footer) */}
      <div className="pe-footer-bar">
        <div className="pe-footer-left">
          <label className="pe-label">Previous Entry No.</label>
          <select
            className="pe-prev-entry-select"
            value={recallEntryNo}
            onChange={(e) => {
              const val = e.target.value;
              setRecallEntryNo(val);
              if (val) handleRecall(val);
            }}
          >
            <option value=""></option>
            {previousEntries.map((pe) => (
              <option key={pe.entry_no} value={pe.entry_no}>
                {pe.entry_no} {pe.inv_no ? `(${pe.inv_no})` : ""}
              </option>
            ))}
          </select>

          <button type="button" className="pe-btn" onClick={() => window.print()}>
            Print
          </button>

          <input
            ref={billScanInputRef}
            type="file"
            accept="image/*,.pdf"
            style={{ display: "none" }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setStatusMsg(`Selected Bill Scan: ${file.name}`);
                setIsSuccess(true);
              }
            }}
          />
          <button
            type="button"
            className="pe-btn pe-btn-scan"
            onClick={() => billScanInputRef.current?.click()}
          >
            Bill Scan
          </button>

          {statusMsg && (
            <span className={`pe-status-msg ${isSuccess ? "ok" : "err"}`}>
              {statusMsg}
            </span>
          )}
        </div>

        <div className="pe-footer-actions">
          <button
            type="button"
            className="pe-btn pe-btn-primary"
            onClick={handleSave}
            disabled={loading || entryMode === "view"}
          >
            💾 {loading ? "Working..." : entryMode === "cancel" ? "Cancel Entry" : "OK"}
          </button>
          <button type="button" className="pe-btn pe-btn-close" onClick={handleClose}>
            <span style={{ color: "#c5221f", fontWeight: 700 }}>✖</span> Close
          </button>
        </div>
      </div>

      {/* Mode Switch Warning Confirmation Popup (Screenshot 2) */}
      {modeWarning.open && (
        <div className="pe-modal-backdrop">
          <div className="pe-warn-dialog">
            <div className="pe-win-titlebar">
              <span>Warning</span>
              <button
                type="button"
                className="pe-win-close-x"
                onClick={() => setModeWarning({ open: false, targetMode: null })}
              >
                ×
              </button>
            </div>
            <div className="pe-warn-body">
              <div className="pe-warn-row">
                <span className="pe-question-badge">?</span>
                <div>
                  <div>Are you sure to change the mode to '{MODE_LABELS[modeWarning.targetMode] || modeWarning.targetMode}'?</div>
                  <div>If you are in middle of the data entry, your data will be lose if you press YES!</div>
                </div>
              </div>
              <div className="pe-warn-btns">
                <button type="button" className="pe-btn" onClick={confirmModeChange}>
                  Yes
                </button>
                <button
                  type="button"
                  className="pe-btn"
                  autoFocus
                  onClick={() => setModeWarning({ open: false, targetMode: null })}
                >
                  No
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating 3-Column Purchase Entry No. Popup (Screenshot 4: ENTRYNO | ENTRYDATE | NAME) */}
      {entryPopup.open && (
        <div
          ref={entryPopupRef}
          className="pe-entry-popup"
          style={{ top: `${entryPopup.top}px`, left: `${entryPopup.left}px` }}
        >
          <div className="pe-entry-head">
            <span>ENTRYNO</span>
            <span>ENTRYDATE</span>
            <span>NAME</span>
          </div>
          <div className="pe-entry-filter-row">
            <input
              type="text"
              placeholder="Filter..."
              value={entryFilters.entry_no}
              onChange={(e) => setEntryFilters((f) => ({ ...f, entry_no: e.target.value }))}
              autoFocus
            />
            <input
              type="text"
              placeholder="YYYY-MM-DD"
              value={entryFilters.entry_date}
              onChange={(e) => setEntryFilters((f) => ({ ...f, entry_date: e.target.value }))}
            />
            <input
              type="text"
              placeholder="Supplier..."
              value={entryFilters.supplier_name}
              onChange={(e) => setEntryFilters((f) => ({ ...f, supplier_name: e.target.value }))}
            />
          </div>
          <div className="pe-entry-list">
            {filteredEntries.map((pe) => (
              <div
                key={pe.entry_id || pe.entry_no}
                className={`pe-entry-row ${(entryId && pe.entry_id === entryId) || pe.entry_no === recallEntryNo ? "selected" : ""}`}
                onClick={() => {
                  setEntryPopup({ open: false, top: 0, left: 0 });
                  handleRecall(pe.entry_no, pe.entry_id);
                }}
              >
                <span>{pe.entry_no}</span>
                <span>{pe.entry_date}</span>
                <span>{pe.supplier_name}</span>
              </div>
            ))}
          </div>
          <div className="pe-tax-popup-foot">
            <button
              type="button"
              className="pe-tax-popup-close"
              onClick={() => setEntryPopup({ open: false, top: 0, left: 0 })}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* WinForms Floating Multi-Column TaxTypeMas Particulars Dropdown */}
      {taxDropdown.open && (
        <div
          ref={taxPopupRef}
          className="pe-tax-popup"
          style={{ top: `${taxDropdown.top}px`, left: `${taxDropdown.left}px` }}
        >
          <input
            type="text"
            className="pe-tax-popup-filter"
            placeholder="Filter tax..."
            value={taxFilter}
            onChange={(e) => setTaxFilter(e.target.value)}
            autoFocus
          />
          <div className="pe-tax-popup-head">
            <span>TAX NAME</span>
            <span>TAX PERCENT</span>
          </div>
          <div className="pe-tax-popup-list">
            {filteredTaxTypes.map((tax) => (
              <div
                key={tax.code}
                className={`pe-tax-popup-row ${marginDetails[taxDropdown.rowIdx]?.particulars === tax.name ? "selected" : ""
                  }`}
                onClick={() => handleSelectTaxType(taxDropdown.rowIdx, tax)}
              >
                <span>{tax.name}</span>
                <span>{Number(tax.tax_percent || 0).toFixed(5)}</span>
              </div>
            ))}
          </div>
          <div className="pe-tax-popup-foot">
            <button
              type="button"
              className="pe-tax-popup-close"
              onClick={() => setTaxDropdown({ open: false, rowIdx: -1, top: 0, left: 0 })}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* WinForms Floating 3-Column Employee Popup (EMPLOYEENAME | ADDRESS | CITY) */}
      {empDropdown.open && (
        <div
          ref={empPopupRef}
          className="pe-emp-popup"
          style={{ top: `${empDropdown.top}px`, left: `${empDropdown.left}px` }}
        >
          <div className="pe-emp-popup-top">
            <button
              type="button"
              className="pe-tax-popup-close"
              onClick={() => setEmpDropdown({ open: false, top: 0, left: 0 })}
            >
              X
            </button>
          </div>
          <div className="pe-emp-head">
            <span>EMPLOYEENAME</span>
            <span>ADDRESS</span>
            <span>CITY</span>
          </div>
          <div className="pe-emp-list">
            {employees.map((em) => (
              <div
                key={em.code}
                className={`pe-emp-row ${representativeCode === em.code ? "selected" : ""}`}
                onClick={() => {
                  setRepresentativeCode(em.code);
                  setRepresentativeName(em.name);
                  setEmpDropdown({ open: false, top: 0, left: 0 });
                }}
              >
                <span>{em.name}</span>
                <span>{em.address}</span>
                <span>{em.city}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Popup 1 (Image 4): Empty Product Warning */}
      {emptyProductAlert && (
        <div className="pe-modal-backdrop" onClick={() => setEmptyProductAlert(false)}>
          <div className="pe-alert-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="pe-alert-titlebar">
              <span>Empty</span>
              <button
                type="button"
                className="pe-win-close-x"
                onClick={() => setEmptyProductAlert(false)}
              >
                ×
              </button>
            </div>
            <div className="pe-alert-content">
              <div className="pe-alert-msg-row">
                <span className="pe-warn-icon">⚠️</span>
                <span>Product is Empty</span>
              </div>
              <button
                type="button"
                className="pe-btn"
                autoFocus
                onClick={() => setEmptyProductAlert(false)}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup 2 (Image 3): PURCHASE ITEM PRICE DETAILS */}
      {priceModal.open && priceModal.data && (
        <div className="pe-modal-backdrop">
          <div className="pe-win-dialog pe-price-dialog">
            <div className="pe-win-titlebar">
              <span>PURCHASE ITEM PRICE DETAILS ( {priceModal.productName} )</span>
              <button
                type="button"
                className="pe-win-close-x"
                onClick={() => setPriceModal({ open: false, rowIdx: -1, data: null })}
              >
                ×
              </button>
            </div>
            <div className="pe-win-body">
              <fieldset className="pe-win-fieldset">
                <legend className="pe-win-legend">PURCHASE ITEM PRICE DETAILS</legend>
                <div className="pe-price-grid">
                  {/* Left & Right paired rows matching Screenshot 3 */}
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Qty</label>
                    <div className="pe-price-inline-2">
                      <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.qty || 0).toFixed(2)} />
                      <span className="pe-label pe-label-muted">Rate</span>
                      <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.rate || 0).toFixed(2)} />
                    </div>
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">PO Qty</label>
                    <div className="pe-price-inline-2">
                      <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.poQty || 0).toFixed(2)} />
                      <span className="pe-label pe-label-muted">PO Rate</span>
                      <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.poRate || 0).toFixed(2)} />
                    </div>
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Row Discount(%)</label>
                    <div className="pe-price-inline-2">
                      <input
                        type="number"
                        step="0.01"
                        className="pe-control pe-shaded pe-num-right"
                        readOnly
                        value={Number(priceModal.data.row_discount_per || 0).toFixed(2)}
                      />
                      <label className="pe-check-inline">
                        <input
                          type="checkbox"
                          checked={!!priceModal.data.row_discount_inc}
                          onChange={(e) => updatePriceField("row_discount_inc", e.target.checked)}
                        />
                        <span>Inc</span>
                      </label>
                    </div>
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Amount</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.baseAmount || 0).toFixed(2)} />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Row Discount2(%)</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.data.row_discount2_per || 0).toFixed(2)} />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Amount</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.baseAmount || 0).toFixed(2)} />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label">Purchase Tax1</label>
                    <select
                      className="pe-control pe-price-tax-focus"
                      value={priceModal.data.purchase_tax1}
                      onChange={(e) => updatePriceField("purchase_tax1", e.target.value)}
                    >
                      <option value=""></option>
                      {taxTypes.map((t) => (
                        <option key={t.code} value={t.code}>
                          {t.name} ({Number(t.tax_percent || 0).toFixed(2)}%)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label">Sales Tax1</label>
                    <select
                      className="pe-control"
                      value={priceModal.data.sales_tax1}
                      onChange={(e) => updatePriceField("sales_tax1", e.target.value)}
                    >
                      <option value=""></option>
                      {salesTaxTypes.map((t) => (
                        <option key={t.code} value={t.code}>
                          {t.name} ({Number(t.tax_percent || 0).toFixed(2)}%)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Purchase Tax2</label>
                    <select className="pe-control pe-shaded" disabled value={priceModal.data.purchase_tax2}>
                      <option value=""></option>
                    </select>
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Sales Tax2</label>
                    <select className="pe-control pe-shaded" disabled value={priceModal.data.sales_tax2}>
                      <option value=""></option>
                    </select>
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Purchase Tax3</label>
                    <select className="pe-control pe-shaded" disabled value={priceModal.data.purchase_tax3}>
                      <option value=""></option>
                    </select>
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Sales Tax3</label>
                    <select className="pe-control pe-shaded" disabled value={priceModal.data.sales_tax3}>
                      <option value=""></option>
                    </select>
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-check-inline pe-label-muted">
                      <input
                        type="checkbox"
                        checked={!!priceModal.data.group_tax}
                        onChange={(e) => updatePriceField("group_tax", e.target.checked)}
                      />
                      <span>Group Tax</span>
                    </label>
                    <div className="pe-price-inline-2">
                      <button
                        type="button"
                        className="pe-cat-btn-sm"
                        onClick={() => updatePriceField("group_tax", !priceModal.data.group_tax)}
                      >
                        Group Tax
                      </button>
                      <span className="pe-label pe-label-muted">Margin</span>
                      <select className="pe-control pe-shaded" disabled={!priceModal.data.group_tax} value={priceModal.data.margin_type} onChange={(e) => updatePriceField("margin_type", e.target.value)}>
                        <option value=""></option>
                      </select>
                    </div>
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Landed Cost</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.data.landed_cost || 0).toFixed(2)} />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label">Profit (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="pe-control pe-num-right"
                      value={priceModal.data.profit_per}
                      onChange={(e) => updatePriceField("profit_per", e.target.value)}
                    />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label">Sales Price</label>
                    <div className="pe-price-inline-2">
                      <input
                        type="number"
                        step="0.01"
                        className="pe-control pe-num-right"
                        value={priceModal.data.sales_price}
                        onChange={(e) => updatePriceField("sales_price", e.target.value)}
                      />
                      <button type="button" className="pe-cat-btn-sm" onClick={() => updatePriceField("sd_rate", priceModal.data.sales_price)}>
                        Discount
                      </button>
                    </div>
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label">Sales Discount (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="pe-control pe-num-right"
                      value={priceModal.data.sales_discount_per}
                      onChange={(e) => updatePriceField("sales_discount_per", e.target.value)}
                    />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label">SD Rate</label>
                    <input
                      type="number"
                      step="0.01"
                      className="pe-control pe-num-right"
                      value={priceModal.data.sd_rate}
                      onChange={(e) => updatePriceField("sd_rate", e.target.value)}
                    />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Fixed Discount (%)</label>
                    <div className="pe-price-inline-2">
                      <input
                        type="number"
                        step="0.01"
                        className="pe-control pe-shaded pe-num-right"
                        disabled={!!priceModal.data.fixed_discount_inherit}
                        value={priceModal.data.fixed_discount_per}
                        onChange={(e) => updatePriceField("fixed_discount_per", e.target.value)}
                      />
                      <label className="pe-check-inline">
                        <input
                          type="checkbox"
                          checked={!!priceModal.data.fixed_discount_inherit}
                          onChange={(e) => updatePriceField("fixed_discount_inherit", e.target.checked)}
                        />
                        <span>Inherit</span>
                      </label>
                    </div>
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">FD Rate</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.data.fd_rate || 0).toFixed(2)} />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label">Size Diff (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="pe-control pe-num-right"
                      value={priceModal.data.size_diff_per}
                      onChange={(e) => updatePriceField("size_diff_per", e.target.value)}
                    />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Amount</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.data.size_diff_amt || 0).toFixed(2)} />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Wholesales Profit (%)</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.data.wholesale_profit_per || 0).toFixed(2)} />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Amount</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.data.wholesale_amt || 0).toFixed(2)} />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">MRP (%)</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.data.mrp_per || 0).toFixed(2)} />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label">MRP</label>
                    <input
                      type="number"
                      step="0.01"
                      className="pe-control pe-num-right"
                      value={priceModal.data.mrp}
                      onChange={(e) => updatePriceField("mrp", e.target.value)}
                    />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Final Price</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.data.final_price || 0).toFixed(2)} />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label pe-label-muted">Final Wholesale Price</label>
                    <input type="text" className="pe-control pe-shaded pe-num-right" readOnly value={Number(priceModal.data.final_wholesale_price || 0).toFixed(2)} />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label">Accepted Rate</label>
                    <input
                      type="number"
                      step="0.01"
                      className="pe-control pe-num-right"
                      value={priceModal.data.accepted_rate}
                      onChange={(e) => updatePriceField("accepted_rate", e.target.value)}
                    />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label">Actual Received Qty</label>
                    <input
                      type="number"
                      className="pe-control pe-num-right"
                      value={priceModal.data.actual_received_qty}
                      onChange={(e) => updatePriceField("actual_received_qty", e.target.value)}
                    />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label">From Season Date</label>
                    <input
                      type="date"
                      className="pe-control"
                      value={priceModal.data.from_season_date}
                      onChange={(e) => updatePriceField("from_season_date", e.target.value)}
                    />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label">To Season Date</label>
                    <input
                      type="date"
                      className="pe-control"
                      value={priceModal.data.to_season_date}
                      onChange={(e) => updatePriceField("to_season_date", e.target.value)}
                    />
                  </div>

                  <div className="pe-price-row">
                    <label className="pe-label">Season Discount (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="pe-control pe-num-right"
                      value={priceModal.data.season_discount_per}
                      onChange={(e) => updatePriceField("season_discount_per", e.target.value)}
                    />
                  </div>
                  <div className="pe-price-row">
                    <label className="pe-label">Season Discount Amt</label>
                    <input
                      type="number"
                      step="0.01"
                      className="pe-control pe-num-right"
                      value={priceModal.data.season_discount_amt}
                      onChange={(e) => updatePriceField("season_discount_amt", e.target.value)}
                    />
                  </div>
                </div>

                <div className="pe-win-actions">
                  <button type="button" className="pe-btn pe-btn-primary" onClick={handleSavePriceModal}>
                    💾 OK
                  </button>
                  <button
                    type="button"
                    className="pe-btn pe-btn-close"
                    onClick={() => setPriceModal({ open: false, rowIdx: -1, data: null })}
                  >
                    <span style={{ color: "#c5221f", fontWeight: 700 }}>✖</span> Close
                  </button>
                </div>
              </fieldset>
            </div>
          </div>
        </div>
      )}

      {/* Popup 3 (Images 5 & 6): GENERAL ITEM CATEGORY */}
      {categoryModal.open && categoryModal.data && categoryModal.config && (
        <div className="pe-modal-backdrop">
          <div className="pe-win-dialog pe-cat-dialog">
            <div className="pe-win-titlebar">
              <span>
                GENERAL ITEM CATEGORY ( {categoryModal.config.product_name || " "} )
              </span>
              <button
                type="button"
                className="pe-win-close-x"
                onClick={() =>
                  setCategoryModal({
                    open: false,
                    rowIdx: -1,
                    config: null,
                    data: null,
                    sizeMethodOpen: false,
                    imageViewOpen: false,
                  })
                }
              >
                ×
              </button>
            </div>

            <div className="pe-win-body">
              <fieldset className="pe-win-fieldset">
                <legend className="pe-win-legend">GENERAL ITEM CATEGORY</legend>

                <div className="pe-cat-3col">
                  {/* Left Column: Category slots 1..8 */}
                  <div className="pe-cat-col">
                    {(categoryModal.config.categories || []).slice(0, 8).map((cat) => (
                      <div className="pe-cat-row" key={cat.index}>
                        <label className={`pe-label ${cat.locked ? "pe-label-muted" : ""}`}>
                          {cat.label}
                        </label>
                        <select
                          className={`pe-control ${cat.locked ? "pe-shaded" : ""}`}
                          disabled={cat.locked}
                          value={categoryModal.data.values?.[cat.index] || ""}
                          onChange={(e) =>
                            setCategoryModal((prev) => ({
                              ...prev,
                              data: {
                                ...prev.data,
                                values: { ...prev.data.values, [cat.index]: e.target.value },
                              },
                            }))
                          }
                        >
                          <option value=""></option>
                          {(cat.options || []).map((opt) => (
                            <option key={opt.code} value={opt.code}>
                              {opt.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  {/* Middle Column: Category 9 + Size Options */}
                  <div className="pe-cat-col">
                    {(categoryModal.config.categories || []).slice(8, 9).map((cat) => (
                      <div className="pe-cat-row" key={cat.index}>
                        <label className={`pe-label ${cat.locked ? "pe-label-muted" : ""}`}>
                          {cat.label}
                        </label>
                        <select
                          className={`pe-control ${cat.locked ? "pe-shaded" : ""}`}
                          disabled={cat.locked}
                          value={categoryModal.data.values?.[cat.index] || ""}
                          onChange={(e) =>
                            setCategoryModal((prev) => ({
                              ...prev,
                              data: {
                                ...prev.data,
                                values: { ...prev.data.values, [cat.index]: e.target.value },
                              },
                            }))
                          }
                        >
                          <option value=""></option>
                          {(cat.options || []).map((opt) => (
                            <option key={opt.code} value={opt.code}>
                              {opt.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}

                    <div className="pe-cat-row">
                      <label className="pe-label">Design No</label>
                      <input
                        type="text"
                        className="pe-control"
                        value={categoryModal.data.design_no}
                        onChange={(e) =>
                          setCategoryModal((p) => ({ ...p, data: { ...p.data, design_no: e.target.value } }))
                        }
                      />
                    </div>

                    <div className="pe-cat-row">
                      <label className="pe-label">From Size</label>
                      <select
                        className="pe-control"
                        value={categoryModal.data.from_size}
                        onChange={(e) =>
                          setCategoryModal((p) => ({ ...p, data: { ...p.data, from_size: e.target.value } }))
                        }
                      >
                        <option value=""></option>
                        {(categoryModal.config.sizes || sizes).map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pe-cat-row">
                      <label className="pe-label">To Size</label>
                      <select
                        className="pe-control"
                        value={categoryModal.data.to_size}
                        onChange={(e) =>
                          setCategoryModal((p) => ({ ...p, data: { ...p.data, to_size: e.target.value } }))
                        }
                      >
                        <option value=""></option>
                        {(categoryModal.config.sizes || sizes).map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pe-cat-row">
                      <label className="pe-label pe-label-muted">Double From Size</label>
                      <select className="pe-control pe-shaded" disabled value={categoryModal.data.double_from_size}>
                        <option value=""></option>
                      </select>
                    </div>

                    <div className="pe-cat-row">
                      <label className={`pe-label ${categoryModal.config.is_fabric ? "pe-label-muted" : ""}`}>Increment</label>
                      <input
                        type="number"
                        disabled={!!categoryModal.config.is_fabric}
                        className={`pe-control pe-num-right ${categoryModal.config.is_fabric ? "pe-shaded" : ""}`}
                        value={categoryModal.data.increment}
                        onChange={(e) =>
                          setCategoryModal((p) => ({ ...p, data: { ...p.data, increment: e.target.value } }))
                        }
                      />
                    </div>

                    <div className="pe-cat-row" style={{ position: "relative" }}>
                      <label className={`pe-label ${categoryModal.config.is_fabric ? "pe-label-muted" : ""}`}>Size Method</label>
                      <div>
                        <button
                          type="button"
                          disabled={!!categoryModal.config.is_fabric}
                          className={`pe-tax-combo-trigger ${categoryModal.config.is_fabric ? "pe-shaded" : ""}`}
                          style={{ border: "1px solid #b8b2a2", height: "22px" }}
                          onClick={() =>
                            !categoryModal.config.is_fabric &&
                            setCategoryModal((p) => ({ ...p, sizeMethodOpen: !p.sizeMethodOpen }))
                          }
                        >
                          <span>{categoryModal.data.size_method || "END"}</span>
                          <span className="pe-tax-combo-arrow">▼</span>
                        </button>
                        {categoryModal.sizeMethodOpen && (
                          <div
                            className="pe-tax-popup"
                            style={{ position: "absolute", top: "23px", left: "100px", width: "160px", zIndex: 3100 }}
                          >
                            <div className="pe-tax-popup-head" style={{ gridTemplateColumns: "1fr" }}>
                              <span>SIZE OPTION</span>
                            </div>
                            <div className="pe-tax-popup-list">
                              {SIZE_METHODS.map((sm) => (
                                <div
                                  key={sm}
                                  className={`pe-tax-popup-row ${categoryModal.data.size_method === sm ? "selected" : ""
                                    }`}
                                  style={{ gridTemplateColumns: "1fr" }}
                                  onClick={() =>
                                    setCategoryModal((p) => ({
                                      ...p,
                                      sizeMethodOpen: false,
                                      data: { ...p.data, size_method: sm },
                                    }))
                                  }
                                >
                                  <span style={{ textAlign: "left" }}>{sm}</span>
                                </div>
                              ))}
                            </div>
                            <div className="pe-tax-popup-foot">
                              <button
                                type="button"
                                className="pe-tax-popup-close"
                                onClick={() => setCategoryModal((p) => ({ ...p, sizeMethodOpen: false }))}
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "18px", paddingTop: "3px" }}>
                      <label className="pe-check-inline pe-label-muted">
                        <input
                          type="checkbox"
                          checked={!!categoryModal.data.guarantee}
                          onChange={(e) =>
                            setCategoryModal((p) => ({
                              ...p,
                              data: { ...p.data, guarantee: e.target.checked },
                            }))
                          }
                        />
                        <span>Guarantee</span>
                      </label>
                      {categoryModal.config.is_product_selected && (
                        <label className="pe-check-inline">
                          <input
                            type="checkbox"
                            checked={!!categoryModal.data.dry_wash}
                            onChange={(e) =>
                              setCategoryModal((p) => ({
                                ...p,
                                data: { ...p.data, dry_wash: e.target.checked },
                              }))
                            }
                          />
                          <span>Dry Wash</span>
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Qty, Rate, Image, Load / Clear, Row Copy */}
                  <div className="pe-cat-col">
                    <div className="pe-cat-row">
                      <label className="pe-label">
                        {categoryModal.config.is_fabric ? "Mtrs" : "Qty"}
                      </label>
                      <input
                        type="number"
                        step={categoryModal.config.is_fabric ? "0.01" : "1"}
                        className="pe-control pe-num-right"
                        value={categoryModal.data.qty}
                        onChange={(e) =>
                          setCategoryModal((p) => ({ ...p, data: { ...p.data, qty: e.target.value } }))
                        }
                      />
                    </div>

                    <div className="pe-cat-row">
                      <label className="pe-label">Rate</label>
                      <input
                        type="number"
                        step="0.01"
                        className="pe-control pe-num-right"
                        value={categoryModal.data.rate}
                        onChange={(e) =>
                          setCategoryModal((p) => ({ ...p, data: { ...p.data, rate: e.target.value } }))
                        }
                      />
                    </div>

                    <div className="pe-cat-row">
                      <label className="pe-label pe-label-muted">Image</label>
                      <div className="pe-cat-inline">
                        <input
                          type="text"
                          className="pe-control pe-shaded"
                          readOnly
                          value={categoryModal.data.image_name || ""}
                        />
                        <input
                          ref={catImageInputRef}
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const url = URL.createObjectURL(file);
                            setCategoryModal((p) => ({
                              ...p,
                              data: { ...p.data, image_name: file.name, image_url: url },
                            }));
                          }}
                        />
                        <button
                          type="button"
                          className="pe-cat-btn-sm"
                          onClick={() => catImageInputRef.current?.click()}
                        >
                          ...
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="pe-cat-btn-sm"
                      style={{ width: "100%", height: "24px" }}
                      onClick={() =>
                        setCategoryModal((p) => ({ ...p, imageViewOpen: !p.imageViewOpen }))
                      }
                    >
                      Image View
                    </button>

                    {categoryModal.imageViewOpen && categoryModal.data.image_url && (
                      <div style={{ border: "1px solid #c0b8a3", background: "#fff", padding: "4px", textAlign: "center" }}>
                        <img
                          src={categoryModal.data.image_url}
                          alt="Selected item"
                          style={{ maxWidth: "100%", maxHeight: "90px", objectFit: "contain" }}
                        />
                      </div>
                    )}

                    <div className="pe-cat-row">
                      <label className="pe-label pe-label-muted">Matrix Column</label>
                      <div className="pe-cat-inline">
                        <input
                          type="text"
                          className="pe-control pe-shaded pe-num-right"
                          readOnly
                          value={categoryModal.data.matrix_col || 0}
                        />
                        <button type="button" className="pe-cat-btn-sm" onClick={handleCatLoadMatrix}>
                          Load
                        </button>
                        <button
                          type="button"
                          className="pe-cat-btn-sm"
                          onClick={() =>
                            setCategoryModal((p) => ({
                              ...p,
                              data: { ...p.data, matrix_col: 0, matrix_rows: [] },
                            }))
                          }
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <label className="pe-check-inline" style={{ marginTop: "2px" }}>
                      <input
                        type="checkbox"
                        checked={!!categoryModal.data.row_copy}
                        onChange={(e) =>
                          setCategoryModal((p) => ({
                            ...p,
                            data: { ...p.data, row_copy: e.target.checked },
                          }))
                        }
                      />
                      <span>Row Copy</span>
                    </label>
                  </div>
                </div>

                {/* Matrix Combination Details */}
                <div className="pe-matrix-title">Matrix Combination Details</div>
                <div className="pe-matrix-box">
                  <table className="pe-dgv">
                    <thead>
                      <tr>
                        <th style={{ width: "30px" }}></th>
                        <th>Size</th>
                        <th>Design No</th>
                        <th>Qty</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(categoryModal.data.matrix_rows || []).map((mr, mi) => (
                        <tr key={mi}>
                          <td className="pe-dgv-idx">{mr.sl}</td>
                          <td style={{ padding: "0 6px" }}>{mr.size}</td>
                          <td style={{ padding: "0 6px" }}>{mr.design_no}</td>
                          <td style={{ padding: "0 6px", textAlign: "right" }}>{mr.qty}</td>
                          <td style={{ padding: "0 6px", textAlign: "right" }}>{Number(mr.rate || 0).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pe-win-actions">
                  <button type="button" className="pe-btn pe-btn-primary" onClick={handleSaveCategoryModal}>
                    💾 OK
                  </button>
                  <button
                    type="button"
                    className="pe-btn pe-btn-close"
                    onClick={() =>
                      setCategoryModal({
                        open: false,
                        rowIdx: -1,
                        config: null,
                        data: null,
                        sizeMethodOpen: false,
                        imageViewOpen: false,
                      })
                    }
                  >
                    <span style={{ color: "#c5221f", fontWeight: 700 }}>✖</span> Close
                  </button>
                </div>
              </fieldset>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
