import React, { useState, useEffect } from "react";
import "./ManualVoucherReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ManualVoucherReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [cashierCode, setCashierCode] = useState("");
  const [voucherType, setVoucherType] = useState("Manual Voucher");
  const [statusMode, setStatusMode] = useState("Issue");

  const [locations, setLocations] = useState([]);
  const [cashiers, setCashiers] = useState([]);

  const [rows, setRows] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/manual-voucher/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) {
          setLocations(data.locations);
          if (data.locations.length > 0) setLocationCode(data.locations[0].LocationCode);
        }
        if (data.cashiers) setCashiers(data.cashiers);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/manual-voucher/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        cashier_code: cashierCode ? parseInt(cashierCode) : null,
        voucher_type: voucherType,
        status_mode: statusMode,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalAmount(data.total_amount || 0);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/manual-voucher/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        cashier_code: cashierCode ? parseInt(cashierCode) : null,
        voucher_type: voucherType,
        status_mode: statusMode,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "ManualVoucherReport.csv";
        a.click();
      });
  };

  return (
    <div className="mvr-container">
      <div className="mvr-fieldset">
        <legend className="mvr-legend">Voucher Detail</legend>
        <div className="mvr-filter-row">
          <div className="mvr-field">
            <label>From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="mvr-field">
            <label>ToDate</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        </div>

        <div className="mvr-filter-row">
          <div className="mvr-field">
            <label>Location</label>
            <select value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
              {locations.map((loc) => (
                <option key={loc.LocationCode} value={loc.LocationCode}>
                  {loc.LocationName}
                </option>
              ))}
            </select>
          </div>
          <div className="mvr-field">
            <label>Cashier</label>
            <select value={cashierCode} onChange={(e) => setCashierCode(e.target.value)}>
              <option value="">[SELECT]</option>
              {cashiers.map((c) => (
                <option key={c.Code} value={c.Code}>
                  {c.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mvr-type-box">
          <span className="mvr-type-title">Voucher Type</span>
          <div className="mvr-type-radios">
            <label>
              <input type="radio" value="Manual Voucher" checked={voucherType === "Manual Voucher"} onChange={(e) => setVoucherType(e.target.value)} />
              Manual Voucher
            </label>
            <label>
              <input type="radio" value="Gift Voucher" checked={voucherType === "Gift Voucher"} onChange={(e) => setVoucherType(e.target.value)} />
              Gift Voucher
            </label>
          </div>
        </div>

        <div className="mvr-status-action-row">
          <div className="mvr-status-radios">
            {["Issue", "Received", "Pending", "Cancel"].map((mode) => (
              <label key={mode}>
                <input type="radio" value={mode} checked={statusMode === mode} onChange={(e) => setStatusMode(e.target.value)} />
                {mode}
              </label>
            ))}
          </div>

          <div className="mvr-btn-group">
            <button className="mvr-btn mvr-btn-grid" onClick={handleGridView} disabled={loading}>
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button className="mvr-btn mvr-btn-print" onClick={() => window.print()}>Print View</button>
            <button className="mvr-btn mvr-btn-export" onClick={handleExport}>Export To XL</button>
            <button className="mvr-btn mvr-btn-close" onClick={onClose || onExit}>Close</button>
          </div>
        </div>
      </div>

      <div className="mvr-grid-wrapper">
        <table className="mvr-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>Voucher No</th>
              <th>Date</th>
              <th>Issue Cashier</th>
              <th>Received Cashier</th>
              <th>Amount</th>
              <th>Days</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="mvr-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "mvr-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.voucher_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.issue_cashier}</td>
                  <td>{r.received_cashier}</td>
                  <td className="mvr-num">{r.amount.toFixed(2)}</td>
                  <td style={{ textAlign: "center" }}>{r.days}</td>
                  <td>{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mvr-footer-summary">
        <span style={{ fontWeight: "bold" }}>Total Amount: </span>
        <span className="mvr-num" style={{ fontWeight: "bold", marginLeft: "10px" }}>{totalAmount.toFixed(2)}</span>
      </div>
    </div>
  );
}
