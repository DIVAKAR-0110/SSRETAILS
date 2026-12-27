// frontend/src/Component/Transaction/Sales/SalesEntry.jsx
import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./SalesEntry.css";

const API_BASE = "http://localhost:8000";

const HELP_SHORTCUTS = [
  { label: "Manual Selection", key: "- Shift + F4" },
  { label: "Paymode", key: "- Ctrl  + P" },
  { label: "Mark And Unmark", key: "- F5" },
  { label: "Apply WholeSales Rate", key: "- Alt + W" },
  { label: "Apply Sales Rate", key: "- Alt + P" },
  { label: "Template Save", key: "- F9" },
  { label: "Template Display", key: "- F10" },
  { label: "Manual To Billing Mode", key: "- F11" },
  { label: "Call Sales Return", key: "- Ctrl + F12" },
  { label: "Final Discount", key: "- Alt + F" },
  { label: "Sales Settlement", key: "- Alt + A" },
  { label: "Show Profit From Cost Option", key: "- Alt + V" },
  { label: "Profit From Cost Option Hide", key: "- Alt + B" },
  { label: "Last Bit Focus", key: "- Ctrl + F1" },
  { label: "Option Focus", key: "- Alt + Z" },
  { label: "Grid Focus", key: "- Alt + X" },
  { label: "Call Sales Approval", key: "- Ctrl + F11" },
];

const createEmptyRow = () => ({
  barcode: "",
  description: "",
  product_code: 1,
  salesman1_code: "",
  salesman_name: "",
  mcm: 0,
  qty: 0,
  rate: 0,
  amount: 0,
  last_bit: 0,
  sale_disc_per: 0,
  sale_disc_amt: 0,
});

const formatTimeNow = () => {
  const now = new Date();
  let hours = now.getHours();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  const mins = String(now.getMinutes()).padStart(2, "0");
  const secs = String(now.getSeconds()).padStart(2, "0");
  return `${hours}:${mins}:${secs} ${ampm}`;
};

export default function SalesEntry({ adminId, onClose, onExit }) {
  // Dock Rail & Pinnable Sidebars ("help" | "sivasakthi" | null)
  const [activePanel, setActivePanel] = useState(null);
  const [pinnedPanel, setPinnedPanel] = useState(null);
  const sidebarRef = useRef(null);
  const railRef = useRef(null);

  // Master Lookups
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [counters, setCounters] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [salesmen, setSalesmen] = useState([]);
  const [lastBills, setLastBills] = useState([
    { company_code: 1, company_name: "SRI GANESHAA SILKS", last_bill_no: "", amount: 0 },
  ]);

  // Billing Header State
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedCompany, setSelectedCompany] = useState(1);
  const [counterName, setCounterName] = useState("GROUND - CASH");
  const [counterCode, setCounterCode] = useState(1);
  const [scheme, setScheme] = useState(false);
  const [sms, setSms] = useState(false);
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [clockText, setClockText] = useState(formatTimeNow());
  const [activeBillIdx, setActiveBillIdx] = useState(0);

  // Siva Sakthi Sidebar State
  const [previousRow, setPreviousRow] = useState(false);
  const [printBill, setPrintBill] = useState(true);
  const [customerCode, setCustomerCode] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [salesReturnNo, setSalesReturnNo] = useState("");
  const [giftVoucher, setGiftVoucher] = useState("");
  const [approvalUser, setApprovalUser] = useState("");
  const [approvalPassword, setApprovalPassword] = useState("");

  // Billing Grid State
  const [rows, setRows] = useState([createEmptyRow()]);
  const [activeRowIdx, setActiveRowIdx] = useState(0);

  // Footer State
  const [excelPath, setExcelPath] = useState("");
  const excelInputRef = useRef(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleClose = onClose || onExit || (() => { });

  // Live ticking clock for TIME field
  useEffect(() => {
    const timer = setInterval(() => setClockText(formatTimeNow()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Sales Entry lookups from SQL Server
  useEffect(() => {
    axios
      .get(`${API_BASE}/api/sales/sales-entry/lookups/`)
      .then((res) => {
        const d = res.data || {};
        if (Array.isArray(d.locations) && d.locations.length > 0) {
          setLocations(d.locations);
          setSelectedLocation(d.locations[0].code);
        }
        if (Array.isArray(d.companies) && d.companies.length > 0) {
          setCompanies(d.companies);
          setSelectedCompany(d.companies[0].code);
        }
        if (Array.isArray(d.counters) && d.counters.length > 0) {
          setCounters(d.counters);
          setCounterCode(d.counters[0].code);
        }
        if (d.default_counter) {
          setCounterName(d.default_counter);
        }
        setCustomers(d.customers || []);
        setSalesmen(d.salesmen || []);
        if (Array.isArray(d.last_bills) && d.last_bills.length > 0) {
          setLastBills(d.last_bills);
        }
      })
      .catch((err) => console.error("Error loading sales entry lookups:", err));
  }, []);

  // Collapse unpinned overlay sidebar when clicking outside
  useEffect(() => {
    if (!activePanel || pinnedPanel === activePanel) return;
    const handleOutsideClick = (e) => {
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target) &&
        railRef.current &&
        !railRef.current.contains(e.target)
      ) {
        setActivePanel(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [activePanel, pinnedPanel]);

  const handleRailClick = (panelName) => {
    if (pinnedPanel === panelName) return;
    setActivePanel((prev) => (prev === panelName ? null : panelName));
  };

  const handleTogglePin = (panelName) => {
    if (pinnedPanel === panelName) {
      // Unpin -> becomes overlay (still visible until clicked away or closed)
      setPinnedPanel(null);
      setActivePanel(panelName);
    } else {
      // Pin -> docks side-by-side permanently
      setPinnedPanel(panelName);
      setActivePanel(panelName);
    }
  };

  const handleCustomerChange = (e) => {
    const code = e.target.value;
    setCustomerCode(code);
    const cust = customers.find((c) => String(c.code) === String(code));
    setCustomerAddress(cust ? cust.address || "" : "");
  };

  const recalcRow = (row) => {
    const q = parseFloat(row.qty) || 0;
    const r = parseFloat(row.rate) || 0;
    const dPer = parseFloat(row.sale_disc_per) || 0;
    const gross = q * r;
    const dAmt = (gross * dPer) / 100;
    return {
      ...row,
      amount: Number(gross.toFixed(2)),
      sale_disc_amt: Number(dAmt.toFixed(2)),
    };
  };

  const handleRowChange = (idx, field, val) => {
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        if (field === "salesman1_code") {
          const sm = salesmen.find((s) => String(s.code) === String(val));
          return { ...r, salesman1_code: val, salesman_name: sm ? sm.name : "" };
        }
        const next = { ...r, [field]: val };
        if (field === "qty" || field === "rate" || field === "sale_disc_per") {
          return recalcRow(next);
        }
        return next;
      })
    );
  };

  const handleBarcodeLookup = (idx, rawCode) => {
    const bc = (rawCode || "").trim();
    if (!bc) return;
    axios
      .get(`${API_BASE}/api/sales/sales-entry/lookup-barcode/`, {
        params: { barcode: bc },
      })
      .then((res) => {
        if (res.data?.success && res.data?.item) {
          const it = res.data.item;
          setRows((prev) => {
            const updated = prev.map((r, i) =>
              i === idx
                ? recalcRow({
                  ...r,
                  barcode: it.barcode,
                  description: it.description,
                  product_code: it.product_code || 1,
                  qty: r.qty > 0 ? r.qty : 1,
                  rate: it.rate || 0,
                  sale_disc_per: it.sale_disc_per || 0,
                })
                : r
            );
            if (idx === updated.length - 1) {
              updated.push(createEmptyRow());
            }
            return updated;
          });
          setActiveRowIdx(idx + 1);
          setStatusMsg("");
        } else {
          setStatusMsg(res.data?.message || `Barcode "${bc}" not found.`);
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Barcode lookup error: " + err.message);
        setIsSuccess(false);
      });
  };

  const totalQty = rows.reduce((sum, r) => sum + (parseFloat(r.qty) || 0), 0);
  const totalMcm = rows.reduce((sum, r) => sum + (parseFloat(r.mcm) || 0), 0);
  const grandTotal = rows.reduce(
    (sum, r) => sum + ((parseFloat(r.amount) || 0) - (parseFloat(r.sale_disc_amt) || 0)),
    0
  );

  const formattedGrandTotal =
    grandTotal === 0 ? ".00" : grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleSave = () => {
    const validRows = rows.filter((r) => (r.barcode || r.description) && (parseFloat(r.qty) || 0) > 0);
    if (validRows.length === 0) {
      setStatusMsg("Please enter at least one item with Qty > 0.");
      setIsSuccess(false);
      return;
    }
    setSaving(true);
    setStatusMsg("");
    axios
      .post(`${API_BASE}/api/sales/sales-entry/save-bill/`, {
        location_code: parseInt(selectedLocation, 10) || 4,
        company_code: parseInt(selectedCompany, 10) || 1,
        counter_code: parseInt(counterCode, 10) || 1,
        entry_date: entryDate,
        scheme,
        sms,
        print_bill: printBill,
        previous_row: previousRow,
        customer_code: parseInt(customerCode, 10) || 0,
        sales_return_no: salesReturnNo,
        gift_voucher: giftVoucher,
        approval_user: approvalUser,
        user_id: adminId || 1,
        items: validRows.map((r) => ({
          barcode: r.barcode,
          description: r.description,
          product_code: parseInt(r.product_code, 10) || 1,
          salesman1_code: parseInt(r.salesman1_code, 10) || 0,
          salesman_name: r.salesman_name || "",
          mcm: parseFloat(r.mcm) || 0,
          qty: parseFloat(r.qty) || 0,
          rate: parseFloat(r.rate) || 0,
          amount: parseFloat(r.amount) || 0,
          last_bit: parseFloat(r.last_bit) || 0,
          sale_disc_per: parseFloat(r.sale_disc_per) || 0,
          sale_disc_amt: parseFloat(r.sale_disc_amt) || 0,
        })),
      })
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setRows([createEmptyRow()]);
          setActiveRowIdx(0);
          axios
            .get(`${API_BASE}/api/sales/sales-entry/lookups/`)
            .then((lr) => {
              if (Array.isArray(lr.data?.last_bills)) setLastBills(lr.data.last_bills);
            })
            .catch(() => { });
        } else {
          setStatusMsg(res.data?.message || "Save failed.");
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Save failed: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setSaving(false));
  };

  // Determine which tabs appear in the left rail (hide the currently pinned panel tab from rail)
  const renderHelpPanel = activePanel === "help" || pinnedPanel === "help";
  const renderSivaPanel = activePanel === "sivasakthi" || pinnedPanel === "sivasakthi";

  const helpIsPinned = pinnedPanel === "help";
  const sivaIsPinned = pinnedPanel === "sivasakthi";

  const showHelpTabInRail = pinnedPanel !== "help";
  const showSivaTabInRail = pinnedPanel !== "sivasakthi";

  return (
    <div className="se-root">
      {/* Far-left vertical rail (Screenshot 1, 3, 5) */}
      <div className="se-rail" ref={railRef}>
        {showHelpTabInRail && (
          <button
            type="button"
            className={`se-rail-tab ${activePanel === "help" && !helpIsPinned ? "active" : ""}`}
            onClick={() => handleRailClick("help")}
          >
            Help
          </button>
        )}
        {showSivaTabInRail && (
          <button
            type="button"
            className={`se-rail-tab ${activePanel === "sivasakthi" && !sivaIsPinned ? "active" : ""}`}
            onClick={() => handleRailClick("sivasakthi")}
          >
            Siva Sakthi
          </button>
        )}
      </div>

      {/* Help Sidebar (Screenshot 2 = Unpinned Overlay, Screenshot 3 = Pinned Docked) */}
      {renderHelpPanel && (
        <aside
          ref={!helpIsPinned ? sidebarRef : null}
          className={`se-sidebar is-help ${helpIsPinned ? "is-pinned" : "is-overlay"}`}
        >
          <div className="se-sidebar-header">
            <span>Help</span>
            <button
              type="button"
              className="se-pin-btn"
              title={helpIsPinned ? "Unpin" : "Pin"}
              onClick={() => handleTogglePin("help")}
            >
              <span className={helpIsPinned ? "se-pin-icon-pinned" : "se-pin-icon-unpinned"}>
                📌
              </span>
            </button>
          </div>
          <div className="se-sidebar-body">
            <div className="se-help-title">Keys To Remember</div>
            {HELP_SHORTCUTS.map((sc) => (
              <div className="se-help-row" key={sc.label}>
                <span>{sc.label}</span>
                <span className="se-help-key">{sc.key}</span>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* Siva Sakthi Sidebar (Screenshot 4 = Unpinned Overlay, Screenshot 5 = Pinned Docked) */}
      {renderSivaPanel && (
        <aside
          ref={!sivaIsPinned ? sidebarRef : null}
          className={`se-sidebar is-siva ${sivaIsPinned ? "is-pinned" : "is-overlay"}`}
        >
          <div className="se-sidebar-header">
            <span>Siva Sakthi</span>
            <button
              type="button"
              className="se-pin-btn"
              title={sivaIsPinned ? "Unpin" : "Pin"}
              onClick={() => handleTogglePin("sivasakthi")}
            >
              <span className={sivaIsPinned ? "se-pin-icon-pinned" : "se-pin-icon-unpinned"}>
                📌
              </span>
            </button>
          </div>
          <div className="se-sidebar-body">
            <fieldset className="se-siva-fieldset">
              <legend className="se-siva-legend">GENERAL</legend>

              <div className="se-siva-row-loc">
                <label className="se-label se-label-muted">Location</label>
                <select
                  className="se-control se-shaded"
                  disabled
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                >
                  {locations.length === 0 ? (
                    <option value="">KOLLEGAL</option>
                  ) : (
                    locations.map((loc) => (
                      <option key={loc.code} value={loc.code}>
                        {loc.name}
                      </option>
                    ))
                  )}
                </select>
                <label className="se-check-inline" title="Previous Row">
                  <input
                    type="checkbox"
                    checked={previousRow}
                    onChange={(e) => setPreviousRow(e.target.checked)}
                  />
                  <span>Previous Row</span>
                </label>
                <label className="se-check-inline">
                  <input
                    type="checkbox"
                    checked={printBill}
                    onChange={(e) => setPrintBill(e.target.checked)}
                  />
                  <span>Print Bill</span>
                </label>
              </div>

              <div className="se-siva-row">
                <label className="se-label">Customer</label>
                <select
                  className="se-control"
                  value={customerCode}
                  onChange={handleCustomerChange}
                >
                  <option value=""></option>
                  {customers.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="se-siva-row se-siva-row-top">
                <label className="se-label se-label-muted">Address</label>
                <textarea
                  className="se-siva-textarea"
                  readOnly
                  value={customerAddress}
                />
              </div>

              <div className="se-siva-row">
                <label className="se-label">Sales Return No</label>
                <input
                  type="text"
                  className="se-control"
                  value={salesReturnNo}
                  onChange={(e) => setSalesReturnNo(e.target.value)}
                />
              </div>

              <div className="se-siva-row" style={{ marginBottom: 0 }}>
                <label className="se-label">GiftVoucher</label>
                <input
                  type="text"
                  className="se-control"
                  value={giftVoucher}
                  onChange={(e) => setGiftVoucher(e.target.value)}
                />
              </div>
            </fieldset>

            <fieldset className="se-siva-fieldset" style={{ marginBottom: 0 }}>
              <legend className="se-siva-legend">APPROVAL USER</legend>

              <div className="se-siva-row">
                <label className="se-label">User Name</label>
                <input
                  type="text"
                  className="se-control"
                  value={approvalUser}
                  onChange={(e) => setApprovalUser(e.target.value)}
                />
              </div>

              <div className="se-siva-row" style={{ marginBottom: 0 }}>
                <label className="se-label">Password</label>
                <input
                  type="password"
                  className="se-control"
                  value={approvalPassword}
                  onChange={(e) => setApprovalPassword(e.target.value)}
                />
              </div>
            </fieldset>
          </div>
        </aside>
      )}

      {/* Main SALES BILL Workspace */}
      <div className="se-main">
        <fieldset className="se-fieldset">
          <legend className="se-legend">SALES BILL</legend>

          {/* Header Area */}
          <div className="se-header-grid">
            <div className="se-billing-title">BILLING</div>

            <div className="se-header-mid">
              <div className="se-counter-row">
                <label className="se-label">COUNTER</label>
                <input
                  type="text"
                  className="se-control"
                  style={{ textAlign: "center", fontWeight: 500 }}
                  value={counterName}
                  onChange={(e) => setCounterName(e.target.value)}
                  disabled="True"
                />
                <label className="se-check-inline">
                  <input
                    type="checkbox"
                    checked={scheme}
                    onChange={(e) => setScheme(e.target.checked)}
                  />
                  <span>Scheme</span>
                </label>
                <label className="se-check-inline">
                  <input
                    type="checkbox"
                    checked={sms}
                    onChange={(e) => setSms(e.target.checked)}
                  />
                  <span>sms</span>
                </label>
              </div>

              <div className="se-entry-row">
                <label className="se-label se-label-muted">EntryDate</label>
                <input
                  type="date"
                  className="se-control se-shaded"
                  value={entryDate}
                  readOnly
                />
              </div>

              <div className="se-entry-row">
                <label className="se-label">TIME</label>
                <input
                  type="text"
                  className="se-control"
                  value={clockText}
                  readOnly
                />
              </div>
            </div>

            {/* Top-Right Company | Last Bill No | Amount mini-grid */}
            <div className="se-lastbill-box">
              <table className="se-lastbill-table">
                <thead>
                  <tr>
                    <th style={{ width: "24px" }}></th>
                    <th style={{ width: "44%" }}>Company</th>
                    <th style={{ width: "28%" }}>Last Bill No</th>
                    <th style={{ width: "28%" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lastBills.map((lb, idx) => (
                    <tr
                      key={lb.company_code || idx}
                      className={activeBillIdx === idx ? "is-active" : ""}
                      onClick={() => {
                        setActiveBillIdx(idx);
                        setSelectedCompany(lb.company_code);
                      }}
                    >
                      <td className="se-idx-cell">{activeBillIdx === idx ? `▶ ${idx + 1}` : idx + 1}</td>
                      <td className="se-comp-cell">{lb.company_name}</td>
                      <td>{lb.last_bill_no}</td>
                      <td className="se-num-right">{grandTotal.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="se-lastbill-footer">
                <span className="se-lastbill-total" style={{ visibility: "hidden" }}>.</span>
                <span className="se-lastbill-total">{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Central Billing DataGridView */}
          <div className="se-grid-box">
            <div className="se-grid-scroll">
              <table className="se-dgv">
                <thead>
                  <tr>
                    <th style={{ width: "30px" }}></th>
                    <th style={{ width: "9%" }}>Barcode</th>
                    <th style={{ width: "27%" }}>Description</th>
                    <th style={{ width: "11%" }}>Salesman</th>
                    <th style={{ width: "8%" }}>Mcm</th>
                    <th style={{ width: "8%" }}>Qty</th>
                    <th style={{ width: "10%" }}>Rate</th>
                    <th style={{ width: "10%" }}>Amount</th>
                    <th style={{ width: "8%" }}>Last Bit</th>
                    <th style={{ width: "9%" }}>
                      Sales Discount
                      <br />
                      (%)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => (
                    <tr
                      key={idx}
                      className={activeRowIdx === idx ? "is-active" : ""}
                      onClick={() => setActiveRowIdx(idx)}
                    >
                      <td className="se-idx">{activeRowIdx === idx ? `▶ ${idx + 1}` : idx + 1}</td>
                      <td className={activeRowIdx === idx ? "se-cell-focus" : ""}>
                        <input
                          type="text"
                          className="se-cell-input"
                          value={r.barcode}
                          onChange={(e) => handleRowChange(idx, "barcode", e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleBarcodeLookup(idx, r.barcode);
                            }
                          }}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="se-cell-input"
                          value={r.description}
                          onChange={(e) => handleRowChange(idx, "description", e.target.value)}
                        />
                      </td>
                      <td>
                        <select
                          className="se-cell-select"
                          value={r.salesman1_code}
                          onChange={(e) => handleRowChange(idx, "salesman1_code", e.target.value)}
                        >
                          <option value=""></option>
                          {salesmen.map((sm) => (
                            <option key={sm.code} value={sm.code}>
                              {sm.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="se-cell-input se-num-right"
                          value={r.mcm === 0 ? "0.00" : r.mcm}
                          onChange={(e) => handleRowChange(idx, "mcm", e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="se-cell-input se-num-right"
                          value={r.qty}
                          onChange={(e) => handleRowChange(idx, "qty", e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="se-cell-input se-num-right"
                          value={r.rate === 0 ? "0.00" : r.rate}
                          onChange={(e) => handleRowChange(idx, "rate", e.target.value)}
                        />
                      </td>
                      <td className="se-num-right" style={{ paddingRight: "6px" }}>
                        {Number(r.amount || 0).toFixed(2)}
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="se-cell-input se-num-right"
                          value={r.last_bit === 0 ? "0.00" : r.last_bit}
                          onChange={(e) => handleRowChange(idx, "last_bit", e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          className="se-cell-input se-num-right"
                          value={r.sale_disc_per}
                          onChange={(e) => handleRowChange(idx, "sale_disc_per", e.target.value)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bold Summary Counter Boxes */}
            <div className="se-grid-summary-bar">
              <div className="se-big-counter">{totalMcm}</div>
              <div className="se-big-counter">{totalQty}</div>
            </div>
          </div>
        </fieldset>

        {/* Bottom Footer Area */}
        <div className="se-footer-wrap">
          <div className="se-footer-top-actions">
            {statusMsg && (
              <span className={`se-status-bar ${isSuccess ? "ok" : "err"}`} style={{ marginRight: "auto" }}>
                {statusMsg}
              </span>
            )}
            <button type="button" className="se-btn" onClick={handleSave} disabled={saving}>
              💾 {saving ? "Saving..." : "OK"}
            </button>
            <button type="button" className="se-btn" onClick={handleClose}>
              <span style={{ color: "#c5221f", fontWeight: 700 }}>✖</span> Close
            </button>
          </div>

          <div className="se-footer-bottom-row">
            <div className="se-grand-total">{formattedGrandTotal}</div>
            <label className="se-label">FilePath</label>
            <input
              type="text"
              className="se-control"
              value={excelPath}
              onChange={(e) => setExcelPath(e.target.value)}
            />
            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setExcelPath(f.name);
                  setStatusMsg(`Selected Excel file: ${f.name}`);
                  setIsSuccess(true);
                }
              }}
            />
            <button
              type="button"
              className="se-dots-btn"
              onClick={() => excelInputRef.current?.click()}
            >
              ...
            </button>
            <button
              type="button"
              className="se-btn se-btn-excel"
              onClick={() => excelInputRef.current?.click()}
            >
              Load Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
