// frontend/src/Component/Transaction/Purchase/CreditDebitRateDiff.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./CreditDebitRateDiff.css";

const API_BASE = "http://localhost:8000";

export default function CreditDebitRateDiff({ adminId, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [accountHeads, setAccountHeads] = useState([]);

  const [selectedLocation, setSelectedLocation] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState(1);
  const [noteType, setNoteType] = useState("Debit"); // "Debit", "Credit", "Rate Diff"
  const [selectedSupplier, setSelectedSupplier] = useState(1);
  const [supplierAddress, setSupplierAddress] = useState("");
  const [accountHead, setAccountHead] = useState("");
  const [tallyAccHead, setTallyAccHead] = useState("");
  const [entryNo, setEntryNo] = useState("");
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [recallEntryNo, setRecallEntryNo] = useState("");

  const [activeTab, setActiveTab] = useState("Debit Note Details");

  // Grids
  const [items, setItems] = useState([
    { particulars: "Price Difference on Bill #1024", amount: 250.00 }
  ]);
  const [particularsInput, setParticularsInput] = useState("");
  const [amountInput, setAmountInput] = useState("");

  const [taxAddLess, setTaxAddLess] = useState([
    { particulars: "GST 5%", type: "+", percent: 5, amount_on: 250, amount: 12.5, round_off: 0, net_amount: 12.5 }
  ]);

  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleClose = onClose || onExit || (() => {});

  useEffect(() => {
    // 1. Fetch Locations
    axios.get(`${API_BASE}/locations/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLocations(data);
        if (data.length > 0) setSelectedLocation(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading locations:", err));

    // 2. Fetch Companies
    axios.get(`${API_BASE}/company/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setCompanies(data);
        if (data.length > 0) setSelectedCompany(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading companies:", err));

    // 3. Fetch Suppliers
    axios.get(`${API_BASE}/suppliers/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setSuppliers(data);
        if (data.length > 0) {
          setSelectedSupplier(data[0].id || data[0].SupplierCode || 1);
          setSupplierAddress(data[0].Address || "KOLLEGAL");
        }
      })
      .catch((err) => console.error("Error loading suppliers:", err));

    // 4. Fetch Next Entry No
    fetchNextEntryNo(1, "Debit");
  }, []);

  const fetchNextEntryNo = (locCode, type) => {
    axios.get(`${API_BASE}/api/credit-debit-note/next-entry-no/`, {
      params: { location_code: locCode, note_type: type }
    })
      .then((res) => {
        if (res.data?.next_entry_no) setEntryNo(res.data.next_entry_no);
      })
      .catch((err) => console.error("Error fetching note next entry no:", err));
  };

  const handleTypeChange = (newType) => {
    setNoteType(newType);
    fetchNextEntryNo(selectedLocation, newType);
  };

  const handleAddItem = () => {
    if (!particularsInput.trim() || !amountInput) return;
    const amt = parseFloat(amountInput) || 0;
    setItems((prev) => [...prev, { particulars: particularsInput.trim(), amount: amt }]);
    setParticularsInput("");
    setAmountInput("");
  };

  const subTotal = items.reduce((acc, it) => acc + (parseFloat(it.amount) || 0), 0);
  const taxAmount = taxAddLess.reduce((acc, it) => acc + (parseFloat(it.net_amount) || 0), 0);
  const totalAmount = subTotal + taxAmount;

  const handleSave = () => {
    if (items.length === 0) {
      setStatusMsg("Please add at least one line item.");
      setIsSuccess(false);
      return;
    }
    setLoading(true);
    setStatusMsg("");

    const payload = {
      location_code: parseInt(selectedLocation) || 1,
      company_code: parseInt(selectedCompany) || 1,
      supplier_code: parseInt(selectedSupplier) || 1,
      note_type: noteType,
      account_head_code: 0,
      entry_date: entryDate,
      remarks: remarks,
      items: items.map((it) => ({
        particulars: it.particulars,
        amount: parseFloat(it.amount) || 0,
      })),
      tax_add_less: taxAddLess.map((t) => ({
        particulars: t.particulars,
        tax_type_code: 1,
        add_or_less_type: t.type === "+",
        tax_percent: parseFloat(t.percent) || 0,
        tax_on_amount: subTotal,
        amount: (subTotal * parseFloat(t.percent || 0)) / 100,
        round_off: 0,
        net_amount: (subTotal * parseFloat(t.percent || 0)) / 100,
      }))
    };

    axios.post(`${API_BASE}/api/credit-debit-note/save-note/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setItems([]);
          fetchNextEntryNo(selectedLocation, noteType);
        } else {
          setStatusMsg(res.data?.message || "Save failed.");
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Error saving note: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="cdn-root">
      <fieldset className="cdn-fieldset">
        <legend className="cdn-legend">
          {noteType === "Debit"
            ? "DEBIT NOTE ENTRY"
            : noteType === "Credit"
            ? "CREDIT NOTE ENTRY"
            : "RATE DIFFERENCE NOTE ENTRY"}
        </legend>

        {statusMsg && (
          <div className={`cdn-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        {/* Top Controls */}
        <div className="cdn-form-row">
          <div className="cdn-field-group">
            <label>Location</label>
            <select
              className="cdn-select"
              value={selectedLocation}
              onChange={(e) => {
                setSelectedLocation(e.target.value);
                fetchNextEntryNo(e.target.value, noteType);
              }}
              style={{ width: "130px" }}
            >
              {locations.map((loc) => (
                <option key={loc.id || loc.code} value={loc.id || loc.code}>
                  {loc.name || loc.loc_name || "KOLLEGAL"}
                </option>
              ))}
            </select>
          </div>

          <div className="cdn-field-group">
            <label>Entry No.</label>
            <input
              type="text"
              className="cdn-input"
              value={entryNo}
              readOnly
              style={{ width: "100px", backgroundColor: "#f0ede6" }}
            />
          </div>

          <div className="cdn-field-group">
            <label>Company</label>
            <select
              className="cdn-select"
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              style={{ width: "140px" }}
            >
              {companies.map((c) => (
                <option key={c.id || c.code} value={c.id || c.code}>
                  {c.name || c.comp_name || "SRI GANESHAA SILKS"}
                </option>
              ))}
            </select>
          </div>

          <div className="cdn-field-group">
            <label>Entry Date</label>
            <input
              type="date"
              className="cdn-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              style={{ width: "110px" }}
            />
          </div>

          {/* Radio Type */}
          <div className="cdn-radio-group">
            <label style={{ fontWeight: "600", cursor: "pointer" }}>
              <input
                type="radio"
                name="noteType"
                checked={noteType === "Debit"}
                onChange={() => handleTypeChange("Debit")}
              />{" "}
              Debit
            </label>
            <label style={{ fontWeight: "600", cursor: "pointer" }}>
              <input
                type="radio"
                name="noteType"
                checked={noteType === "Credit"}
                onChange={() => handleTypeChange("Credit")}
              />{" "}
              Credit
            </label>
            <label style={{ fontWeight: "600", cursor: "pointer" }}>
              <input
                type="radio"
                name="noteType"
                checked={noteType === "Rate Diff"}
                onChange={() => handleTypeChange("Rate Diff")}
              />{" "}
              Rate Diff
            </label>
          </div>
        </div>

        <div className="cdn-form-row">
          <div className="cdn-field-group">
            <label>Supplier</label>
            <select
              className="cdn-select"
              value={selectedSupplier}
              onChange={(e) => {
                const code = e.target.value;
                setSelectedSupplier(code);
                const s = suppliers.find((sp) => String(sp.id || sp.SupplierCode) === String(code));
                if (s) setSupplierAddress(s.Address || "");
              }}
              style={{ width: "160px" }}
            >
              {suppliers.map((s) => (
                <option key={s.id || s.SupplierCode} value={s.id || s.SupplierCode}>
                  {s.SupplierName || s.name || `Supplier ${s.id}`}
                </option>
              ))}
            </select>
          </div>

          <div className="cdn-field-group" style={{ flex: 1 }}>
            <label>Address</label>
            <input
              type="text"
              className="cdn-input"
              value={supplierAddress}
              onChange={(e) => setSupplierAddress(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          <div className="cdn-field-group">
            <label>Account Head</label>
            <select
              className="cdn-select"
              value={accountHead}
              onChange={(e) => setAccountHead(e.target.value)}
              style={{ width: "120px" }}
            >
              <option value="">[SELECT]</option>
              <option value="1">Purchase Discount</option>
              <option value="2">Rate Difference A/c</option>
            </select>
          </div>

          <div className="cdn-field-group">
            <label>Tally Head</label>
            <select
              className="cdn-select"
              value={tallyAccHead}
              onChange={(e) => setTallyAccHead(e.target.value)}
              style={{ width: "120px" }}
            >
              <option value="">[SELECT]</option>
            </select>
          </div>
        </div>

        {/* Tab Header */}
        <div className="cdn-tab-header">
          {[`${noteType} Note Details`, "Accounts Details"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`cdn-tab-btn ${activeTab === tab ? "active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab 1: Details */}
        {activeTab !== "Accounts Details" && (
          <div className="cdn-split-layout">
            <div className="cdn-split-left">
              {/* Add item bar */}
              <div style={{ display: "flex", gap: "6px", marginBottom: "6px" }}>
                <input
                  type="text"
                  className="cdn-input"
                  value={particularsInput}
                  onChange={(e) => setParticularsInput(e.target.value)}
                  placeholder="Enter particulars / description"
                  style={{ flex: 1 }}
                />
                <input
                  type="number"
                  className="cdn-input"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="Amount"
                  style={{ width: "90px", textAlign: "right" }}
                />
                <button type="button" className="cdn-btn" onClick={handleAddItem}>
                  Add Row
                </button>
              </div>

              {/* Items Grid */}
              <div className="cdn-table-container">
                <table className="cdn-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Particulars</th>
                      <th style={{ width: "100px", textAlign: "right" }}>Amount</th>
                      <th style={{ width: "50px", textAlign: "center" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: "center", color: "#888", padding: "12px" }}>
                          No particulars added. Enter above and click Add Row.
                        </td>
                      </tr>
                    ) : (
                      items.map((it, idx) => (
                        <tr key={idx}>
                          <td>{idx + 1}</td>
                          <td>{it.particulars}</td>
                          <td style={{ textAlign: "right", fontWeight: "600" }}>
                            {parseFloat(it.amount || 0).toFixed(2)}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <button
                              type="button"
                              className="cdn-btn cdn-btn-close"
                              onClick={() => setItems(items.filter((_, i) => i !== idx))}
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Tax Add / Less Grid */}
              <label style={{ fontWeight: "700", color: "#333", display: "block", marginBottom: "4px" }}>
                TAX ADD / LESS DETAILS
              </label>
              <div className="cdn-table-container" style={{ maxHeight: "80px" }}>
                <table className="cdn-table">
                  <thead>
                    <tr>
                      <th>Particulars</th>
                      <th>Type</th>
                      <th>Percent</th>
                      <th>Amount On</th>
                      <th>Amount</th>
                      <th>Round Off</th>
                      <th>Net Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>GST 5%</td>
                      <td>+</td>
                      <td>5.00</td>
                      <td style={{ textAlign: "right" }}>{subTotal.toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{((subTotal * 0.05)).toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>0.00</td>
                      <td style={{ textAlign: "right" }}>{((subTotal * 0.05)).toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Split Right: Totals and Remarks */}
            <div className="cdn-split-right">
              <div className="cdn-summary-box">
                <div className="cdn-summary-row">
                  <label>Sub Total:</label>
                  <span>{subTotal.toFixed(2)}</span>
                </div>
                <div className="cdn-summary-row">
                  <label>AddLess Tax Amount:</label>
                  <span>{((subTotal * 0.05)).toFixed(2)}</span>
                </div>
                <div className="cdn-summary-row" style={{ borderTop: "1px solid #ccc", paddingTop: "4px" }}>
                  <label style={{ fontWeight: "700", color: "#004080" }}>Total:</label>
                  <strong style={{ fontSize: "14px", color: "#004080" }}>
                    {totalAmount.toFixed(2)}
                  </strong>
                </div>
              </div>

              <label style={{ fontWeight: "600", marginTop: "4px" }}>Remarks</label>
              <textarea
                className="cdn-textarea"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter remarks..."
              />
            </div>
          </div>
        )}

        {/* Tab 2: Accounts Details */}
        {activeTab === "Accounts Details" && (
          <div style={{ padding: "12px", background: "#fff", border: "1px solid #dcd7ce" }}>
            <table className="cdn-table">
              <thead>
                <tr>
                  <th>Account Head</th>
                  <th>Debit (₹)</th>
                  <th>Credit (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{noteType === "Debit" ? "Supplier A/c (Dr)" : "Purchase Adjustment A/c (Dr)"}</td>
                  <td style={{ textAlign: "right" }}>{totalAmount.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>0.00</td>
                </tr>
                <tr>
                  <td>{noteType === "Debit" ? "Purchase Adjustment A/c (Cr)" : "Supplier A/c (Cr)"}</td>
                  <td style={{ textAlign: "right" }}>0.00</td>
                  <td style={{ textAlign: "right" }}>{totalAmount.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        <div className="cdn-footer-bar">
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <label>Previous Entry No.</label>
            <select className="cdn-select" style={{ width: "110px" }}>
              <option value="">[SELECT]</option>
            </select>
            <button type="button" className="cdn-btn" onClick={() => window.print()}>
              Print
            </button>
          </div>

          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <span style={{ fontWeight: "700", marginRight: "12px" }}>
              Total: {totalAmount.toFixed(2)}
            </span>
            <button
              type="button"
              className="cdn-btn cdn-btn-ok"
              onClick={handleSave}
              disabled={loading}
            >
              💾 {loading ? "Saving..." : "OK"}
            </button>
            <button type="button" className="cdn-btn cdn-btn-close" onClick={handleClose}>
              ✕ Close
            </button>
          </div>
        </div>
      </fieldset>
    </div>
  );
}
