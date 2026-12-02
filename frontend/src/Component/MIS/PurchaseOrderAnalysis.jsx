import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function PurchaseOrderAnalysis({ onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [selectedLocs, setSelectedLocs] = useState([]);
  const [dateRanges, setDateRanges] = useState([
    { from_date: "2025-04-01", to_date: "2026-12-01" },
  ]);
  const [percentageOn, setPercentageOn] = useState("Qty"); // Qty | Amount | Both

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({
    orders: 0,
    order_qty: 0,
    recvd_qty: 0,
    pending_qty: 0,
    order_amount: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/purchaseorder-analysis/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        if (locs.length > 0) setSelectedLocs([locs[0].Code]);
      })
      .catch((err) => console.error("PurchaseOrder Analysis lookups error:", err));
  }, []);

  const toggleLocation = (code) => {
    setSelectedLocs((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const updateDateRange = (idx, field, val) => {
    setDateRanges((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  const buildPayload = () => ({
    location_codes: selectedLocs,
    date_ranges: dateRanges.filter((r) => r.from_date && r.to_date),
    percentage_on: percentageOn,
  });

  const handleAnalyze = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/purchaseorder-analysis/analyze/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((d) => {
        setRows(d.rows || []);
        setTotals(
          d.totals || { orders: 0, order_qty: 0, recvd_qty: 0, pending_qty: 0, order_amount: 0 }
        );
        setLoading(false);
      })
      .catch((err) => {
        console.error("PurchaseOrder Analysis error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/purchaseorder-analysis/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "PurchaseOrderAnalysis.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      })
      .catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  const showQtyPct = percentageOn === "Qty" || percentageOn === "Both";
  const showAmtPct = percentageOn === "Amount" || percentageOn === "Both";

  return (
    <div className="mis-container">
      <div className="mis-header">PURCHASEORDER ANALYSIS</div>

      <div className="mis-workspace">
        <div className="mis-left-panel">
          <div className="mis-section-label">
            <span>Location</span>
          </div>
          <div className="mis-mini-grid" style={{ height: 180 }}>
            <table className="mis-mini-table">
              <thead>
                <tr>
                  <th style={{ width: 28 }}></th>
                  <th>Location</th>
                  <th style={{ width: 52 }}>Select</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((loc, idx) => {
                  const checked = selectedLocs.includes(loc.Code);
                  return (
                    <tr key={loc.Code}>
                      <td className="mis-row-num">{idx + 1}</td>
                      <td>{loc.Name}</td>
                      <td className={checked ? "mis-select-cell" : ""} style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleLocation(loc.Code)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mis-section-label" style={{ marginTop: 4 }}>
            <span>Period Range</span>
            <button
              type="button"
              className="mis-btn"
              style={{ minWidth: 64, height: 20, fontSize: 10 }}
              onClick={() =>
                setDateRanges((prev) => [
                  ...prev,
                  { from_date: "2025-04-01", to_date: "2026-12-01" },
                ])
              }
            >
              + Add Row
            </button>
          </div>
          <div className="mis-mini-grid" style={{ height: 210 }}>
            <table className="mis-mini-table">
              <thead>
                <tr>
                  <th style={{ width: 28 }}></th>
                  <th>From</th>
                  <th>To</th>
                  <th style={{ width: 28 }}></th>
                </tr>
              </thead>
              <tbody>
                {dateRanges.map((dr, idx) => (
                  <tr key={idx}>
                    <td className="mis-row-num">{idx + 1}</td>
                    <td>
                      <input
                        type="date"
                        className="mis-date-input"
                        value={dr.from_date}
                        onChange={(e) => updateDateRange(idx, "from_date", e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="date"
                        className="mis-date-input"
                        value={dr.to_date}
                        onChange={(e) => updateDateRange(idx, "to_date", e.target.value)}
                      />
                    </td>
                    <td style={{ textAlign: "center" }}>
                      {dateRanges.length > 1 && (
                        <button
                          type="button"
                          style={{ border: "none", background: "transparent", color: "#c0392b", cursor: "pointer" }}
                          onClick={() => setDateRanges((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          ✕
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mis-radio-row">
            <span style={{ fontWeight: 600 }}>Percentage On</span>
            <div className="mis-radio-frame">
              {["Qty", "Amount", "Both"].map((opt) => (
                <label key={opt} className="mis-label-ctrl">
                  <input
                    type="radio"
                    name="po_pct_on"
                    checked={percentageOn === opt}
                    onChange={() => setPercentageOn(opt)}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>

          <div className="mis-bottom-bar">
            <button type="button" className="mis-btn mis-btn-green" onClick={handleAnalyze} disabled={loading}>
              {loading ? "Loading..." : "Ok"}
            </button>
            <button type="button" className="mis-btn mis-btn-red" onClick={handleClose}>
              Close
            </button>
          </div>
        </div>

        {/* Right PO Analysis Grid */}
        <div className="mis-right-panel">
          <div className="mis-results-toolbar">
            <span>Purchase Order Analysis ({rows.length} rows)</span>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleExport}>
              Export CSV
            </button>
          </div>

          <div className="mis-results-scroll">
            <table className="mis-results-table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Location</th>
                  <th>Product</th>
                  <th className="mis-num">Orders</th>
                  <th className="mis-num">Order Qty</th>
                  <th className="mis-num">Recvd Qty</th>
                  <th className="mis-num">Pending Qty</th>
                  <th className="mis-num">Order Amount</th>
                  {showQtyPct && <th className="mis-num">Qty %</th>}
                  {showAmtPct && <th className="mis-num">Amt %</th>}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: "center", padding: 32, color: "#777" }}>
                      Select Locations, Period Range, and click "Ok" to run PurchaseOrder Analysis.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, idx) => (
                    <tr key={idx}>
                      <td>{r.period}</td>
                      <td>{r.location}</td>
                      <td>{r.product}</td>
                      <td className="mis-num">{r.orders}</td>
                      <td className="mis-num">{fmtAmt(r.order_qty)}</td>
                      <td className="mis-num">{fmtAmt(r.recvd_qty)}</td>
                      <td className="mis-num">{fmtAmt(r.pending_qty)}</td>
                      <td className="mis-num">{fmtAmt(r.order_amount)}</td>
                      {showQtyPct && <td className="mis-num">{fmtAmt(r.qty_pct)}%</td>}
                      {showAmtPct && <td className="mis-num">{fmtAmt(r.amt_pct)}%</td>}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mis-status-footer">
            <span>Orders: {totals.orders}</span>
            <span>
              Order Qty: {fmtAmt(totals.order_qty)} | Recvd Qty: {fmtAmt(totals.recvd_qty)} | Pending: {fmtAmt(totals.pending_qty)} | Amount: {fmtAmt(totals.order_amount)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
