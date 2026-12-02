import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function SalesAnalysis({ onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [selectedLocs, setSelectedLocs] = useState([]);
  const [dateRanges, setDateRanges] = useState([
    { from_date: "2025-04-01", to_date: "2026-12-01" },
  ]);
  const [percentageOn, setPercentageOn] = useState("Qty"); // Qty, Amount, Both
  const [includeProfit, setIncludeProfit] = useState(false);
  const [includeCoverDays, setIncludeCoverDays] = useState(false);
  const [locationWise, setLocationWise] = useState(false);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ sales_qty: 0, sale_amount: 0, profit: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/sales-analysis/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const locs = data.locations || [];
        setLocations(locs);
        if (locs.length > 0) {
          setSelectedLocs([locs[0].Code]);
        }
      })
      .catch((err) => console.error("Error loading MIS Sales Analysis lookups:", err));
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

  const addDateRangeRow = () => {
    setDateRanges((prev) => [
      ...prev,
      { from_date: "2025-04-01", to_date: "2026-12-01" },
    ]);
  };

  const removeDateRangeRow = (idx) => {
    if (dateRanges.length <= 1) return;
    setDateRanges((prev) => prev.filter((_, i) => i !== idx));
  };

  const buildPayload = () => ({
    location_codes: selectedLocs,
    date_ranges: dateRanges.filter((r) => r.from_date && r.to_date),
    percentage_on: percentageOn,
    include_profit: includeProfit,
    include_cover_days: includeCoverDays,
    location_wise: locationWise,
  });

  const handleAnalyze = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/sales-analysis/analyze/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotals(data.totals || { sales_qty: 0, sale_amount: 0, profit: 0 });
        setLoading(false);
      })
      .catch((err) => {
        console.error("Sales Analysis error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/sales-analysis/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "MISSalesAnalysis.csv";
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
      <div className="mis-header">SALES ANALYSIS</div>

      <div className="mis-workspace">
        {/* Left Filter Panel matching Image 5 */}
        <div className="mis-left-panel">
          <div className="mis-section-label">
            <span>Location</span>
          </div>

          <div className="mis-mini-grid">
            <table className="mis-mini-table">
              <thead>
                <tr>
                  <th style={{ width: "28px" }}></th>
                  <th>Location</th>
                  <th style={{ width: "70px" }}>Select</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((loc, idx) => {
                  const checked = selectedLocs.includes(loc.Code);
                  return (
                    <tr key={loc.Code}>
                      <td className="mis-row-num">
                        {idx === 0 ? "▶ " : ""}
                        {idx + 1}
                      </td>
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

          <div className="mis-section-label">
            <span>Comparison Date Ranges</span>
            <button
              type="button"
              className="mis-btn"
              style={{ minWidth: "60px", height: "19px", fontSize: "10px", padding: "0 6px" }}
              onClick={addDateRangeRow}
            >
              + Add Row
            </button>
          </div>

          <div className="mis-mini-grid">
            <table className="mis-mini-table">
              <thead>
                <tr>
                  <th style={{ width: "28px" }}></th>
                  <th>From</th>
                  <th>To</th>
                  <th style={{ width: "26px" }}></th>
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
                          onClick={() => removeDateRangeRow(idx)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#c0392b",
                            cursor: "pointer",
                            fontWeight: "bold",
                          }}
                          title="Remove row"
                        >
                          ×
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
                    name="misPctOn"
                    value={opt}
                    checked={percentageOn === opt}
                    onChange={() => setPercentageOn(opt)}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>

          <div className="mis-check-row">
            <label className="mis-label-ctrl">
              <input
                type="checkbox"
                checked={includeProfit}
                onChange={(e) => setIncludeProfit(e.target.checked)}
              />
              Profit
            </label>
            <label className="mis-label-ctrl">
              <input
                type="checkbox"
                checked={includeCoverDays}
                onChange={(e) => setIncludeCoverDays(e.target.checked)}
              />
              Cover Days
            </label>
          </div>

          <div className="mis-bottom-bar">
            <label className="mis-label-ctrl">
              <input
                type="checkbox"
                checked={locationWise}
                onChange={(e) => setLocationWise(e.target.checked)}
              />
              Location Wise Analysis
            </label>

            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                className="mis-btn mis-btn-green"
                onClick={handleAnalyze}
                disabled={loading}
              >
                {loading ? "Loading..." : "Ok"}
              </button>
              <button
                type="button"
                className="mis-btn mis-btn-red"
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        </div>

        {/* Right Comparative Output Area */}
        <div className="mis-right-panel">
          <div className="mis-results-toolbar">
            <span>Sales Analysis Results (SPSALESANALYSIS / SPSALESANALYSISCOVERDAYS)</span>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                className="mis-btn mis-btn-green"
                style={{ height: "21px" }}
                onClick={() => window.print()}
              >
                Print View
              </button>
              <button
                type="button"
                className="mis-btn mis-btn-green"
                style={{ height: "21px" }}
                onClick={handleExport}
              >
                ExportToXL
              </button>
            </div>
          </div>

          <div className="mis-results-scroll">
            <table className="mis-results-table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Location</th>
                  <th className="mis-num">Bills</th>
                  <th className="mis-num">Sales Qty</th>
                  {showQtyPct && <th className="mis-num">Qty %</th>}
                  <th className="mis-num">Sale Amount</th>
                  {showAmtPct && <th className="mis-num">Amount %</th>}
                  {includeProfit && (
                    <>
                      <th className="mis-num">Profit</th>
                      <th className="mis-num">Profit %</th>
                    </>
                  )}
                  {includeCoverDays && (
                    <>
                      <th className="mis-num">Stock Qty</th>
                      <th className="mis-num">Cover Days</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={
                        5 +
                        (showQtyPct ? 1 : 0) +
                        (showAmtPct ? 1 : 0) +
                        (includeProfit ? 2 : 0) +
                        (includeCoverDays ? 2 : 0)
                      }
                      style={{ textAlign: "center", padding: "28px", color: "#777" }}
                    >
                      Select Locations and Date Ranges, then click <strong>Ok</strong> to run Sales Analysis.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, idx) => (
                    <tr key={idx}>
                      <td>{r.period}</td>
                      <td>{r.location}</td>
                      <td className="mis-num">{r.bill_count}</td>
                      <td className="mis-num">{fmtAmt(r.sales_qty)}</td>
                      {showQtyPct && <td className="mis-num">{r.qty_percent.toFixed(2)}%</td>}
                      <td className="mis-num">{fmtAmt(r.sale_amount)}</td>
                      {showAmtPct && <td className="mis-num">{r.amount_percent.toFixed(2)}%</td>}
                      {includeProfit && (
                        <>
                          <td className="mis-num">{fmtAmt(r.profit)}</td>
                          <td className="mis-num">{r.profit_percent.toFixed(2)}%</td>
                        </>
                      )}
                      {includeCoverDays && (
                        <>
                          <td className="mis-num">{fmtAmt(r.stock_qty)}</td>
                          <td className="mis-num">{r.cover_days.toFixed(1)}</td>
                        </>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mis-status-footer">
            <span>Rows: {rows.length}</span>
            <span>
              Total Qty: {fmtAmt(totals.sales_qty)} | Total Sales: ₹ {fmtAmt(totals.sale_amount)}
              {includeProfit ? ` | Profit: ₹ ${fmtAmt(totals.profit)}` : ""}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
