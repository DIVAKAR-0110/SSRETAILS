// frontend/src/Component/Transaction/Purchase/PurchaseReturn.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReturn.css";

const API_BASE = "http://localhost:8000";

export default function PurchaseReturn({ adminId, isDC = false, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [selectedLocation, setSelectedLocation] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState(1);
  const [purchaseNo, setPurchaseNo] = useState("");
  const [dcEntryNo, setDcEntryNo] = useState("");
  const [filePath, setFilePath] = useState("");
  const [entryNo, setEntryNo] = useState("");
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [selectedSupplier, setSelectedSupplier] = useState(1);

  const [items, setItems] = useState([]);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [activeBottomTab, setActiveBottomTab] = useState("TAX & ADD / LESS DETAILS");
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
        if (data.length > 0) setSelectedSupplier(data[0].id || data[0].SupplierCode || 1);
      })
      .catch((err) => console.error("Error loading suppliers:", err));

    // 4. Fetch Next Entry No
    fetchNextEntryNo(1);
  }, []);

  const fetchNextEntryNo = (locCode) => {
    axios.get(`${API_BASE}/api/purchase-return/next-entry-no/`, {
      params: { location_code: locCode }
    })
      .then((res) => {
        if (res.data?.next_entry_no) setEntryNo(res.data.next_entry_no);
      })
      .catch((err) => console.error("Error fetching return next entry no:", err));
  };

  const handleLoadPurchaseItems = () => {
    if (!purchaseNo.trim() && !dcEntryNo.trim()) {
      setStatusMsg("Please enter Purchase No. or DC Entry No. to load items.");
      setIsSuccess(false);
      return;
    }
    axios.get(`${API_BASE}/api/purchase-return/lookup-purchase-items/`, {
      params: { purchase_no: purchaseNo.trim(), dc_no: dcEntryNo.trim() }
    })
      .then((res) => {
        if (res.data?.success && res.data?.items) {
          setItems(res.data.items);
          setStatusMsg(`Loaded ${res.data.items.length} items.`);
          setIsSuccess(true);
        } else {
          setStatusMsg("No items found.");
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Failed to load items: " + err.message);
        setIsSuccess(false);
      });
  };

  const handleItemChange = (idx, field, val) => {
    const updated = [...items];
    const num = parseFloat(val) || 0;
    updated[idx][field] = num;
    if (field === "qty" || field === "rate" || field === "discount") {
      const q = updated[idx].qty || 0;
      const r = updated[idx].rate || 0;
      const d = updated[idx].discount || 0;
      updated[idx].amount = (q * r) - d;
    }
    setItems(updated);
  };

  const totalQty = items.reduce((acc, it) => acc + (parseFloat(it.qty) || 0), 0);
  const totalMtrs = items.reduce((acc, it) => acc + (parseFloat(it.meters) || 0), 0);
  const totalAmount = items.reduce((acc, it) => acc + (parseFloat(it.amount) || 0), 0);
  const totalDiscount = items.reduce((acc, it) => acc + (parseFloat(it.discount) || 0), 0);

  const handleSave = () => {
    if (items.length === 0) {
      setStatusMsg("Please add at least one line item to return.");
      setIsSuccess(false);
      return;
    }
    setLoading(true);
    setStatusMsg("");

    const payload = {
      location_code: parseInt(selectedLocation) || 1,
      company_code: parseInt(selectedCompany) || 1,
      supplier_code: parseInt(selectedSupplier) || 1,
      purchase_no: purchaseNo,
      dc_entry_no: dcEntryNo,
      entry_date: entryDate,
      remarks: remarks,
      items: items.map((it) => ({
        barcode: it.barcode,
        particulars: it.particulars,
        product_code: it.product_code || 1,
        qty: parseFloat(it.qty) || 1,
        meters: parseFloat(it.meters) || 0,
        rate: parseFloat(it.rate) || 0,
        amount: parseFloat(it.amount) || 0,
        discount: parseFloat(it.discount) || 0,
        stock_qty: parseFloat(it.stock_qty) || 0,
        reason_code: parseInt(it.reason_code) || 0,
      }))
    };

    axios.post(`${API_BASE}/api/purchase-return/save-return/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setItems([]);
          fetchNextEntryNo(selectedLocation);
        } else {
          setStatusMsg(res.data?.message || "Save failed.");
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Error saving purchase return: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="pr-root">
      <fieldset className="pr-fieldset">
        <legend className="pr-legend">
          {isDC ? "PURCHASE RETURN DC" : "PURCHASE RETURN ENTRY"}
        </legend>

        {statusMsg && (
          <div className={`pr-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        {/* Top Controls */}
        <div className="pr-form-row">
          <div className="pr-field-group">
            <label>Location</label>
            <select
              className="pr-select"
              value={selectedLocation}
              onChange={(e) => {
                setSelectedLocation(e.target.value);
                fetchNextEntryNo(e.target.value);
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

          <div className="pr-field-group">
            <label>Purchase No</label>
            <input
              type="text"
              className="pr-input"
              value={purchaseNo}
              onChange={(e) => setPurchaseNo(e.target.value)}
              placeholder="e.g. PE-00001"
              style={{ width: "120px" }}
            />
          </div>

          <div className="pr-field-group">
            <label>DC Entry No.</label>
            <input
              type="text"
              className="pr-input"
              value={dcEntryNo}
              onChange={(e) => setDcEntryNo(e.target.value)}
              placeholder="e.g. DC-001"
              style={{ width: "110px" }}
            />
          </div>

          <div className="pr-field-group">
            <label>File Path</label>
            <input
              type="text"
              className="pr-input"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              style={{ width: "160px" }}
            />
            <button type="button" className="pr-btn">
              ...
            </button>
            <button type="button" className="pr-btn" onClick={handleLoadPurchaseItems}>
              Load
            </button>
          </div>

          <div className="pr-field-group">
            <label>Entry No.</label>
            <input
              type="text"
              className="pr-input"
              value={entryNo}
              readOnly
              style={{ width: "90px", backgroundColor: "#f0ede6" }}
            />
          </div>

          <div className="pr-field-group">
            <label>Entry Date</label>
            <input
              type="date"
              className="pr-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              style={{ width: "110px" }}
            />
          </div>
        </div>

        {/* Purchase Return Details Grid */}
        <div className="pr-sub-header">
          ▲ PURCHASE RETURN DETAILS
        </div>
        <div className="pr-table-container">
          <table className="pr-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Barcode</th>
                <th>Particulars</th>
                <th>Product</th>
                <th>Size</th>
                <th>Meters</th>
                <th>Qty</th>
                <th>Discount</th>
                <th>Rate</th>
                <th>Amount</th>
                <th>Reason For Return</th>
                <th>StockQty</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={13} style={{ textAlign: "center", color: "#888", padding: "14px" }}>
                    No return items. Enter Purchase No. or DC No. above and click Load, or enter items directly.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>{it.barcode}</td>
                    <td>{it.particulars}</td>
                    <td>{it.product_code || "Textile"}</td>
                    <td>{it.size || "Standard"}</td>
                    <td>
                      <input
                        type="number"
                        className="pr-input"
                        value={it.meters}
                        onChange={(e) => handleItemChange(idx, "meters", e.target.value)}
                        style={{ width: "45px", textAlign: "right" }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="pr-input"
                        value={it.qty}
                        onChange={(e) => handleItemChange(idx, "qty", e.target.value)}
                        style={{ width: "45px", textAlign: "right" }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="pr-input"
                        value={it.discount}
                        onChange={(e) => handleItemChange(idx, "discount", e.target.value)}
                        style={{ width: "55px", textAlign: "right" }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="pr-input"
                        value={it.rate}
                        onChange={(e) => handleItemChange(idx, "rate", e.target.value)}
                        style={{ width: "65px", textAlign: "right" }}
                      />
                    </td>
                    <td style={{ textAlign: "right", fontWeight: "600" }}>
                      {(it.amount || 0).toFixed(2)}
                    </td>
                    <td>
                      <input
                        type="text"
                        className="pr-input"
                        value={it.reason_text || "Damaged / Defect"}
                        onChange={(e) => {
                          const upd = [...items];
                          upd[idx].reason_text = e.target.value;
                          setItems(upd);
                        }}
                        style={{ width: "110px" }}
                      />
                    </td>
                    <td style={{ textAlign: "right" }}>{it.stock_qty || 0}</td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        className="pr-btn pr-btn-close"
                        onClick={() => setItems(items.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {items.length > 0 && (
              <tfoot>
                <tr style={{ background: "#f0ede6", fontWeight: "700" }}>
                  <td colSpan={5} style={{ textAlign: "right" }}>Total:</td>
                  <td style={{ textAlign: "right" }}>{totalMtrs.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{totalQty}</td>
                  <td style={{ textAlign: "right" }}>{totalDiscount.toFixed(2)}</td>
                  <td></td>
                  <td style={{ textAlign: "right" }}>{totalAmount.toFixed(2)}</td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Summary Details Grid */}
        <div className="pr-sub-header">
          ▲ SUMMARY DETAILS
        </div>
        <div className="pr-table-container" style={{ maxHeight: "110px" }}>
          <table className="pr-table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Company</th>
                <th>Amount</th>
                <th>Discount</th>
                <th>Tax Amount</th>
                <th>Net Amount</th>
                <th>RetBillValue</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>SRI GANESHAA SILKS</td>
                <td>SRI GANESHAA SILKS</td>
                <td style={{ textAlign: "right" }}>{totalAmount.toFixed(2)}</td>
                <td style={{ textAlign: "right" }}>{totalDiscount.toFixed(2)}</td>
                <td style={{ textAlign: "right" }}>0.00</td>
                <td style={{ textAlign: "right", fontWeight: "700" }}>{totalAmount.toFixed(2)}</td>
                <td style={{ textAlign: "right", fontWeight: "700", color: "#004080" }}>
                  {totalAmount.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Bottom Split: Tax / Accounts Tab & Remarks */}
        <div className="pr-bottom-split">
          <div className="pr-bottom-left">
            <div className="pr-tab-header">
              {["TAX & ADD / LESS DETAILS", "ACCOUNTS DETAILS"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`pr-tab-btn ${activeBottomTab === tab ? "active" : ""}`}
                  onClick={() => setActiveBottomTab(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>

            {activeBottomTab === "TAX & ADD / LESS DETAILS" && (
              <div className="pr-table-container" style={{ maxHeight: "100px" }}>
                <table className="pr-table">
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
                      <td>GST 5% Reversal</td>
                      <td>-</td>
                      <td>5.00</td>
                      <td>{totalAmount.toFixed(2)}</td>
                      <td>{((totalAmount * 0.05)).toFixed(2)}</td>
                      <td>0.00</td>
                      <td>{((totalAmount * 0.05)).toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {activeBottomTab === "ACCOUNTS DETAILS" && (
              <div style={{ padding: "6px", background: "#fff", border: "1px solid #c9c4b8" }}>
                <table className="pr-table">
                  <thead>
                    <tr>
                      <th>Account Name</th>
                      <th>Debit (₹)</th>
                      <th>Credit (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Supplier Ledger (Debit)</td>
                      <td>{totalAmount.toFixed(2)}</td>
                      <td>0.00</td>
                    </tr>
                    <tr>
                      <td>Purchase Return A/c (Credit)</td>
                      <td>0.00</td>
                      <td>{totalAmount.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="pr-bottom-right">
            <label style={{ fontWeight: "600", marginBottom: "4px" }}>Remarks</label>
            <textarea
              className="pr-textarea"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Reason for return or remarks..."
            />
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pr-footer-bar">
          <div>
            <button type="button" className="pr-btn" onClick={() => window.print()}>
              Print
            </button>
          </div>

          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <span style={{ fontWeight: "700", marginRight: "12px" }}>
              Total Return: {totalAmount.toFixed(2)}
            </span>
            <button
              type="button"
              className="pr-btn pr-btn-ok"
              onClick={handleSave}
              disabled={loading}
            >
              💾 {loading ? "Saving..." : "OK"}
            </button>
            <button type="button" className="pr-btn pr-btn-close" onClick={handleClose}>
              ✕ Close
            </button>
          </div>
        </div>
      </fieldset>
    </div>
  );
}
