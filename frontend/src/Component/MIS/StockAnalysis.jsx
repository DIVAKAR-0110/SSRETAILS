import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

const INWARD_SELECTIONS = [
  "Purchase", "Sales Return", "Festival Inward",
  "San Add", "Stn Inward", "Invoice Return",
  "Open Stk", "Offer",
];

const OUTWARD_SELECTIONS = [
  "Sales", "Purchase Return", "San Less",
  "Festival Outward", "Stn Outward", "Approval",
  "Sales Invoice",
];

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function StockAnalysis({ onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [selectedLocs, setSelectedLocs] = useState([]);
  const [dateType, setDateType] = useState("Purchase Date");
  const [dateRanges, setDateRanges] = useState([
    { from_date: "2025-07-01", to_date: "2026-12-01" },
  ]);

  const [inwardSel, setInwardSel] = useState(["Purchase"]);
  const [outwardSel, setOutwardSel] = useState(["Sales"]);
  const [festivalAnalysis, setFestivalAnalysis] = useState(false);

  const [showQty, setShowQty] = useState(true);
  const [showValue, setShowValue] = useState(false);
  const [showProfit, setShowProfit] = useState(false);
  const [showGp, setShowGp] = useState(false);
  const [showCurrentQty, setShowCurrentQty] = useState(true);
  const [valuation, setValuation] = useState("Cost Price");

  const [viewStockZero, setViewStockZero] = useState(false);
  const [avgHoldDays, setAvgHoldDays] = useState(false);
  const [showPct, setShowPct] = useState(false);
  const [locationWise, setLocationWise] = useState(false);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({
    inward_qty: 0,
    outward_qty: 0,
    current_qty: 0,
    stock_value: 0,
    profit: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/stock-analysis/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        if (locs.length > 0) setSelectedLocs([locs[0].Code]);
      })
      .catch((err) => console.error("Stock Analysis lookups error:", err));
  }, []);

  const toggleArr = (arr, setter, val) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const updateDateRange = (idx, field, val) => {
    setDateRanges((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  const buildPayload = () => ({
    location_codes: selectedLocs,
    date_type: dateType,
    date_ranges: dateRanges.filter((r) => r.from_date && r.to_date),
    inward_selections: inwardSel,
    outward_selections: outwardSel,
    festival_analysis: festivalAnalysis,
    show_qty: showQty,
    show_value: showValue,
    show_profit: showProfit,
    show_gp: showGp,
    show_current_qty: showCurrentQty,
    valuation,
    view_stock_with_zero: viewStockZero,
    avg_stock_hold_days: avgHoldDays,
    percentage: showPct,
    location_wise: locationWise,
  });

  const handleAnalyze = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/stock-analysis/analyze/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((d) => {
        setRows(d.rows || []);
        setTotals(
          d.totals || { inward_qty: 0, outward_qty: 0, current_qty: 0, stock_value: 0, profit: 0 }
        );
        setLoading(false);
      })
      .catch((err) => {
        console.error("Stock Analysis error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/stock-analysis/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "StockAnalysis.csv";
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

  return (
    <div className="mis-container">
      <div className="mis-group-box" style={{ marginTop: 2, marginBottom: 8 }}>
        <span className="mis-group-title">Stock Analysis Filterations</span>

        {/* Top Row: Location Selection & Date Range */}
        <div style={{ display: "grid", gridTemplateColumns: "235px 1fr", gap: 10 }}>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 3 }}>Location Selection</div>
            <div className="mis-mini-grid" style={{ height: 112 }}>
              <table className="mis-mini-table">
                <thead>
                  <tr>
                    <th style={{ width: 24 }}></th>
                    <th>Location</th>
                    <th style={{ width: 46 }}>Select</th>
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
                            onChange={() => toggleArr(selectedLocs, setSelectedLocs, loc.Code)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div className="mis-radio-frame" style={{ justifyContent: "space-between", flex: "none" }}>
              <span style={{ fontWeight: 600 }}>Date Range</span>
              <label className="mis-label-ctrl">
                <input
                  type="radio"
                  name="sa_date_type"
                  checked={dateType === "Purchase Date"}
                  onChange={() => setDateType("Purchase Date")}
                />
                Purchase Date
              </label>
              <label className="mis-label-ctrl">
                <input
                  type="radio"
                  name="sa_date_type"
                  checked={dateType === "Invoice Date"}
                  onChange={() => setDateType("Invoice Date")}
                />
                Invoice Date
              </label>
              <button
                type="button"
                className="mis-btn"
                style={{ minWidth: 74, height: 20, fontSize: 10 }}
                onClick={() =>
                  setDateRanges((prev) => [
                    ...prev,
                    { from_date: "2025-07-01", to_date: "2026-12-01" },
                  ])
                }
              >
                + Add Range
              </button>
            </div>

            <div className="mis-mini-grid" style={{ height: 84 }}>
              <table className="mis-mini-table">
                <thead>
                  <tr>
                    <th style={{ width: 26 }}></th>
                    <th>From</th>
                    <th>To</th>
                    <th style={{ width: 32 }}></th>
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
          </div>
        </div>

        {/* Middle Row: Inward Selection & Outward Selection */}
        <div style={{ display: "grid", gridTemplateColumns: "235px 1fr", gap: 10, marginTop: 8 }}>
          <div className="mis-group-box" style={{ marginTop: 2 }}>
            <span className="mis-group-title">Inward Selection</span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4 }}>
              {INWARD_SELECTIONS.map((item) => (
                <label key={item} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input
                    type="checkbox"
                    checked={inwardSel.includes(item)}
                    onChange={() => toggleArr(inwardSel, setInwardSel, item)}
                  />
                  {item}
                </label>
              ))}
            </div>
          </div>

          <div className="mis-group-box" style={{ marginTop: 2 }}>
            <span className="mis-group-title">Outward Selection</span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 4 }}>
              {OUTWARD_SELECTIONS.map((item) => (
                <label key={item} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input
                    type="checkbox"
                    checked={outwardSel.includes(item)}
                    onChange={() => toggleArr(outwardSel, setOutwardSel, item)}
                  />
                  {item}
                </label>
              ))}
              <label className="mis-label-ctrl" style={{ fontSize: 10, fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={festivalAnalysis}
                  onChange={(e) => setFestivalAnalysis(e.target.checked)}
                />
                FestivalAnalysis
              </label>
            </div>
          </div>
        </div>

        {/* Metrics & Valuation */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 8 }}>
          <div style={{ display: "flex", gap: 12 }}>
            <label className="mis-label-ctrl"><input type="checkbox" checked={showQty} onChange={(e) => setShowQty(e.target.checked)} />Qty</label>
            <label className="mis-label-ctrl"><input type="checkbox" checked={showValue} onChange={(e) => setShowValue(e.target.checked)} />Value</label>
            <label className="mis-label-ctrl"><input type="checkbox" checked={showProfit} onChange={(e) => setShowProfit(e.target.checked)} />Profit</label>
            <label className="mis-label-ctrl"><input type="checkbox" checked={showGp} onChange={(e) => setShowGp(e.target.checked)} />GP</label>
            <label className="mis-label-ctrl"><input type="checkbox" checked={showCurrentQty} onChange={(e) => setShowCurrentQty(e.target.checked)} />Current Qty</label>
          </div>

          <div className="mis-radio-frame" style={{ justifyContent: "space-around" }}>
            <span style={{ fontWeight: 600 }}>Valuation</span>
            {["Cost Price", "Sales Price", "Discount Rate"].map((v) => (
              <label key={v} className="mis-label-ctrl">
                <input
                  type="radio"
                  name="sa_valuation"
                  checked={valuation === v}
                  onChange={() => setValuation(v)}
                />
                {v}
              </label>
            ))}
          </div>
        </div>

        {/* Bottom Checkboxes & Ok / Cancel */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
          <div style={{ display: "flex", gap: 16 }}>
            <label className="mis-label-ctrl"><input type="checkbox" checked={viewStockZero} onChange={(e) => setViewStockZero(e.target.checked)} />View Stock With Zero</label>
            <label className="mis-label-ctrl"><input type="checkbox" checked={avgHoldDays} onChange={(e) => setAvgHoldDays(e.target.checked)} />Avg Stock Hold Days</label>
            <label className="mis-label-ctrl"><input type="checkbox" checked={showPct} onChange={(e) => setShowPct(e.target.checked)} />Percentage</label>
            <label className="mis-label-ctrl"><input type="checkbox" checked={locationWise} onChange={(e) => setLocationWise(e.target.checked)} />Location Wise Analysis</label>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleAnalyze} disabled={loading}>
              {loading ? "Loading..." : "Ok"}
            </button>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleExport}>
              Export CSV
            </button>
            <button type="button" className="mis-btn mis-btn-red" onClick={handleClose}>
              Cancel
            </button>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="mis-right-panel" style={{ flex: 1 }}>
        <div className="mis-results-scroll">
          <table className="mis-results-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Location</th>
                <th>Product</th>
                {showQty && <th className="mis-num">Inward Qty</th>}
                {showQty && <th className="mis-num">Outward Qty</th>}
                {showCurrentQty && <th className="mis-num">Current Qty</th>}
                {showValue && <th className="mis-num">Stock Value ({valuation})</th>}
                {showProfit && <th className="mis-num">Profit</th>}
                {showGp && <th className="mis-num">GP %</th>}
                {avgHoldDays && <th className="mis-num">Avg Hold Days</th>}
                {showPct && <th className="mis-num">Share %</th>}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ textAlign: "center", padding: 30, color: "#777" }}>
                    Configure Stock Analysis selections and click "Ok" to view stock movement & valuation metrics.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr key={idx}>
                    <td>{r.period}</td>
                    <td>{r.location}</td>
                    <td>{r.product}</td>
                    {showQty && <td className="mis-num">{fmtAmt(r.inward_qty)}</td>}
                    {showQty && <td className="mis-num">{fmtAmt(r.outward_qty)}</td>}
                    {showCurrentQty && <td className="mis-num">{fmtAmt(r.current_qty)}</td>}
                    {showValue && <td className="mis-num">{fmtAmt(r.stock_value)}</td>}
                    {showProfit && <td className="mis-num">{fmtAmt(r.profit)}</td>}
                    {showGp && <td className="mis-num">{fmtAmt(r.gp_pct)}%</td>}
                    {avgHoldDays && <td className="mis-num">{r.avg_hold_days}</td>}
                    {showPct && <td className="mis-num">{fmtAmt(r.pct_share)}%</td>}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mis-status-footer">
          <span>Rows: {rows.length}</span>
          <span>
            Inward: {fmtAmt(totals.inward_qty)} | Outward: {fmtAmt(totals.outward_qty)} | Current Stock: {fmtAmt(totals.current_qty)} | Value: {fmtAmt(totals.stock_value)}
          </span>
        </div>
      </div>
    </div>
  );
}
