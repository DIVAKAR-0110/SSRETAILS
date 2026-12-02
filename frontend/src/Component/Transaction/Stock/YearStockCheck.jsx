// frontend/src/Component/Transaction/Stock/YearStockCheck.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./YearStockCheck.css";

const API_BASE = "http://localhost:8000";

export default function YearStockCheck({ adminId, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);

  const [selectedLocation, setSelectedLocation] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState(1);
  const [entryNo, setEntryNo] = useState("");
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [notVerified, setNotVerified] = useState(false);

  const [barcodeInput, setBarcodeInput] = useState("");
  const [items, setItems] = useState([]);
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleClose = onClose || onExit || (() => {});

  useEffect(() => {
    // 1. Locations
    axios.get(`${API_BASE}/locations/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLocations(data);
        if (data.length > 0) setSelectedLocation(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading locations:", err));

    // 2. Companies
    axios.get(`${API_BASE}/company/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setCompanies(data);
        if (data.length > 0) setSelectedCompany(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading companies:", err));

    // 3. Next Entry No
    fetchNextEntryNo(1);
  }, []);

  const fetchNextEntryNo = (loc) => {
    axios.get(`${API_BASE}/api/year-stock-check/next-entry-no/`, {
      params: { location_code: loc }
    })
      .then((res) => {
        if (res.data?.next_entry_no) setEntryNo(res.data.next_entry_no);
      })
      .catch((err) => console.error("Error fetching entry no:", err));
  };

  const handleFilterStock = () => {
    axios.get(`${API_BASE}/api/year-stock-check/filter-stock/`, {
      params: { location_code: selectedLocation }
    })
      .then((res) => {
        if (res.data?.success && res.data?.items) {
          setItems(res.data.items);
          setStatusMsg(`Loaded ${res.data.items.length} items for year audit.`);
          setIsSuccess(true);
        }
      })
      .catch((err) => console.error("Filter error:", err));
  };

  const handleItemChange = (idx, field, val) => {
    const updated = [...items];
    updated[idx][field] = parseFloat(val) || 0;
    setItems(updated);
  };

  const totalAddQty = items.reduce((acc, it) => acc + (parseFloat(it.add_qty) || 0), 0);
  const totalLessQty = items.reduce((acc, it) => acc + (parseFloat(it.less_qty) || 0), 0);

  const handleSave = () => {
    if (items.length === 0) {
      setStatusMsg("Please load or add items for year-end check.");
      setIsSuccess(false);
      return;
    }
    setLoading(true);
    setStatusMsg("");

    const payload = {
      location_code: parseInt(selectedLocation) || 1,
      company_code: parseInt(selectedCompany) || 1,
      entry_date: entryDate,
      reason: reason,
      items: items.map((it) => ({
        barcode: it.barcode,
        stock_qty: parseFloat(it.stock_qty) || 0,
        add_qty: parseFloat(it.add_qty) || 0,
        less_qty: parseFloat(it.less_qty) || 0,
      }))
    };

    axios.post(`${API_BASE}/api/year-stock-check/save-year-check/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setItems([]);
          fetchNextEntryNo(selectedLocation);
        }
      })
      .catch((err) => {
        setStatusMsg("Error saving year check: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="ysc-root">
      <fieldset className="ysc-fieldset">
        <legend className="ysc-legend">Option</legend>

        {statusMsg && (
          <div className={`ysc-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        <div className="ysc-form-row">
          <div className="ysc-field-group">
            <label>Location</label>
            <select
              className="ysc-select"
              value={selectedLocation}
              onChange={(e) => {
                setSelectedLocation(e.target.value);
                fetchNextEntryNo(e.target.value);
              }}
              style={{ width: "160px" }}
            >
              {locations.map((loc) => (
                <option key={loc.id || loc.code} value={loc.id || loc.code}>
                  {loc.name || loc.loc_name || "KOLLEGAL"}
                </option>
              ))}
            </select>
          </div>

          <div className="ysc-field-group">
            <label>Company</label>
            <select
              className="ysc-select"
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              style={{ width: "160px" }}
            >
              {companies.map((c) => (
                <option key={c.id || c.code} value={c.id || c.code}>
                  {c.name || c.comp_name || "SRI GANESHAA SILKS"}
                </option>
              ))}
            </select>
          </div>

          <div className="ysc-field-group">
            <label>Entry No.</label>
            <input
              type="text"
              className="ysc-input"
              value={entryNo}
              readOnly
              style={{ width: "100px", backgroundColor: "#f0ede6" }}
            />
          </div>

          <div className="ysc-field-group">
            <label>Entry Date</label>
            <input
              type="date"
              className="ysc-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              style={{ width: "110px" }}
            />
          </div>

          <label style={{ fontWeight: "600", cursor: "pointer", marginLeft: "12px" }}>
            <input
              type="checkbox"
              checked={notVerified}
              onChange={(e) => setNotVerified(e.target.checked)}
            />{" "}
            Not Verified
          </label>

          <button type="button" className="ysc-btn" onClick={handleFilterStock}>
            Filter
          </button>
        </div>
      </fieldset>

      {/* Stock Details Grid */}
      <fieldset className="ysc-fieldset" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <legend className="ysc-legend">Stock Details</legend>

        <div className="ysc-table-container">
          <table className="ysc-table">
            <thead>
              <tr>
                <th style={{ width: "40px" }}>#</th>
                <th>Barcode</th>
                <th>Particulars</th>
                <th style={{ width: "100px", textAlign: "right" }}>Stock Qty</th>
                <th style={{ width: "100px", textAlign: "right" }}>Add Qty</th>
                <th style={{ width: "100px", textAlign: "right" }}>Less Qty</th>
                <th style={{ width: "60px", textAlign: "center" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "#888", padding: "16px" }}>
                    No audit records loaded. Click 'Filter' above to load current book stock for year-end check.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>{it.barcode}</td>
                    <td>{it.particulars}</td>
                    <td style={{ textAlign: "right" }}>{it.stock_qty}</td>
                    <td>
                      <input
                        type="number"
                        className="ysc-input"
                        value={it.add_qty}
                        onChange={(e) => handleItemChange(idx, "add_qty", e.target.value)}
                        style={{ width: "70px", textAlign: "right" }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="ysc-input"
                        value={it.less_qty}
                        onChange={(e) => handleItemChange(idx, "less_qty", e.target.value)}
                        style={{ width: "70px", textAlign: "right" }}
                      />
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        className="ysc-btn ysc-btn-close"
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
                  <td colSpan={4} style={{ textAlign: "right" }}>TOTAL:</td>
                  <td style={{ textAlign: "right" }}>{totalAddQty}</td>
                  <td style={{ textAlign: "right" }}>{totalLessQty}</td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Reason */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
          <label style={{ fontWeight: "600", width: "60px" }}>Reason</label>
          <input
            type="text"
            className="ysc-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{ flex: 1 }}
          />
        </div>

        {/* Bottom Actions */}
        <div className="ysc-footer-bar">
          <button
            type="button"
            className="ysc-btn ysc-btn-ok"
            onClick={handleSave}
            disabled={loading}
          >
            💾 {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="ysc-btn ysc-btn-close" onClick={handleClose}>
            ✕ Close
          </button>
        </div>
      </fieldset>
    </div>
  );
}
