import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function SectionwiseSalesAnalysis({ onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("Settings"); // Settings | Details
  const [viewMode, setViewMode] = useState("grid"); // grid | dos | chart

  const [locations, setLocations] = useState([]);
  const [selectedLocs, setSelectedLocs] = useState([]);
  const [sections, setSections] = useState([]);

  const [fromDate, setFromDate] = useState("2025-07-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [sectionCode, setSectionCode] = useState("");
  const [cpRange, setCpRange] = useState(false);
  const [spRange, setSpRange] = useState(false);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({
    sales_qty: 0,
    sales_amount: 0,
    profit: 0,
    square_feet: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/sectionwise-sales/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const locs = data.locations || [];
        setLocations(locs);
        if (locs.length > 0) setSelectedLocs([locs[0].Code]);
        setSections(data.sections || []);
      })
      .catch((err) => console.error("Sectionwise lookups error:", err));
  }, []);

  const toggleLocation = (code) => {
    setSelectedLocs((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const buildPayload = () => ({
    location_codes: selectedLocs,
    from_date: fromDate,
    to_date: toDate,
    section_code: sectionCode ? Number(sectionCode) : null,
    cp_range: cpRange,
    sp_range: spRange,
  });

  const handleAnalyze = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/sectionwise-sales/analyze/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotals(
          data.totals || { sales_qty: 0, sales_amount: 0, profit: 0, square_feet: 0 }
        );
        setLoading(false);
        setViewMode("grid");
        setActiveTab("Details");
      })
      .catch((err) => {
        console.error("Sectionwise Sales Analysis error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/sectionwise-sales/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "SectionwiseSalesAnalysis.csv";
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

  const buildDosText = () => {
    const line = "=".repeat(96);
    const header = [
      "LOCATION".padEnd(14),
      "SECTION".padEnd(20),
      "SQ.FT".padStart(8),
      "BILLS".padStart(6),
      "QTY".padStart(10),
      "SALES AMT".padStart(14),
      "SQFT SALE".padStart(12),
      "AMT %".padStart(8),
    ].join(" ");
    const body = rows.map((r) =>
      [
        String(r.location || "").slice(0, 13).padEnd(14),
        String(r.section || "").slice(0, 19).padEnd(20),
        fmtAmt(r.square_feet).padStart(8),
        String(r.bills || 0).padStart(6),
        fmtAmt(r.sales_qty).padStart(10),
        fmtAmt(r.sales_amount).padStart(14),
        fmtAmt(r.sqft_sales).padStart(12),
        fmtAmt(r.amt_pct).padStart(8),
      ].join(" ")
    );
    const footer = [
      "TOTAL".padEnd(35),
      fmtAmt(totals.square_feet).padStart(8),
      "".padStart(6),
      fmtAmt(totals.sales_qty).padStart(10),
      fmtAmt(totals.sales_amount).padStart(14),
    ].join(" ");
    return [
      `SECTION WISE SALES ANALYSIS (${fromDate} to ${toDate})`,
      line,
      header,
      line,
      ...body,
      line,
      footer,
    ].join("\n");
  };

  const maxChartAmt = Math.max(...rows.map((r) => Number(r.sales_amount || 0)), 1);

  return (
    <div className="mis-container">
      <div className="mis-subtabs">
        <button
          type="button"
          className={`mis-subtab ${activeTab === "Settings" ? "active" : ""}`}
          onClick={() => setActiveTab("Settings")}
        >
          Settings
        </button>
        <button
          type="button"
          className={`mis-subtab ${activeTab === "Details" ? "active" : ""}`}
          onClick={() => setActiveTab("Details")}
        >
          Details
        </button>
      </div>

      {activeTab === "Settings" ? (
        <div className="mis-card-frame">
          <div style={{ maxWidth: 680 }}>
            <div className="mis-mini-grid" style={{ height: 155, marginBottom: 12 }}>
              <table className="mis-mini-table">
                <thead>
                  <tr>
                    <th style={{ width: 32 }}></th>
                    <th style={{ width: "55%" }}>Location</th>
                    <th>Select</th>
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

            <div className="mis-form-row">
              <label>From Date</label>
              <input
                type="date"
                className="mis-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="mis-form-row">
              <label>To Date</label>
              <input
                type="date"
                className="mis-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="mis-form-row">
              <label>Section</label>
              <select
                className="mis-select"
                value={sectionCode}
                onChange={(e) => setSectionCode(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {sections.map((sec) => (
                  <option key={sec.Code} value={sec.Code}>
                    {sec.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mis-check-row" style={{ gap: 160, margin: "8px 0 14px 4px" }}>
              <label className="mis-label-ctrl">
                <input
                  type="checkbox"
                  checked={cpRange}
                  onChange={(e) => setCpRange(e.target.checked)}
                />
                Cp Range
              </label>
              <label className="mis-label-ctrl">
                <input
                  type="checkbox"
                  checked={spRange}
                  onChange={(e) => setSpRange(e.target.checked)}
                />
                Sp Range
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
              <button
                type="button"
                className="mis-btn mis-btn-green"
                style={{ minWidth: 160, height: 28 }}
                onClick={handleAnalyze}
                disabled={loading}
              >
                {loading ? "Loading..." : "Ok"}
              </button>
              <button
                type="button"
                className="mis-btn mis-btn-red"
                style={{ minWidth: 160, height: 28 }}
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mis-card-frame" style={{ gap: 8 }}>
          {viewMode === "dos" ? (
            <pre className="mis-dos-pre">{buildDosText()}</pre>
          ) : viewMode === "chart" ? (
            <div className="mis-right-panel">
              <div className="mis-results-toolbar">
                <span>SectionWise Sales Chart ({fromDate} to {toDate})</span>
                <span>Total: {fmtAmt(totals.sales_amount)}</span>
              </div>
              <div className="mis-chart-canvas">
                {rows.length === 0 ? (
                  <div style={{ textAlign: "center", color: "#777", padding: 30 }}>
                    No sales records available to plot.
                  </div>
                ) : (
                  rows.map((r, i) => {
                    const pct = Math.max((Number(r.sales_amount || 0) / maxChartAmt) * 100, 1);
                    return (
                      <div key={i} style={{ display: "grid", gridTemplateColumns: "180px 1fr 120px", gap: 10, alignItems: "center" }}>
                        <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {r.section} ({r.location})
                        </div>
                        <div style={{ background: "#ede7da", height: 18, borderRadius: 2, overflow: "hidden" }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: "100%",
                              background: "linear-gradient(90deg, #2e6930 0%, #4b9c4e 100%)",
                            }}
                          />
                        </div>
                        <div className="mis-num" style={{ fontWeight: 600 }}>
                          {fmtAmt(r.sales_amount)}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="mis-right-panel" style={{ flex: 1 }}>
              <div className="mis-results-scroll">
                <table className="mis-results-table">
                  <thead>
                    <tr>
                      <th>Location</th>
                      <th>Section</th>
                      <th className="mis-num">Square Feet</th>
                      {cpRange && <th>CP Range</th>}
                      {spRange && <th>SP Range</th>}
                      <th className="mis-num">Bills</th>
                      <th className="mis-num">Sales Qty</th>
                      <th className="mis-num">Sales Amount</th>
                      <th className="mis-num">SqFt Sales</th>
                      <th className="mis-num">Profit</th>
                      <th className="mis-num">Amt %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={9 + (cpRange ? 1 : 0) + (spRange ? 1 : 0)} style={{ textAlign: "center", padding: 24, color: "#777" }}>
                          No sectionwise sales records found for the selected filter criteria.
                        </td>
                      </tr>
                    ) : (
                      rows.map((r, idx) => (
                        <tr key={idx}>
                          <td>{r.location}</td>
                          <td>{r.section}</td>
                          <td className="mis-num">{fmtAmt(r.square_feet)}</td>
                          {cpRange && <td>{r.cp_range}</td>}
                          {spRange && <td>{r.sp_range}</td>}
                          <td className="mis-num">{r.bills}</td>
                          <td className="mis-num">{fmtAmt(r.sales_qty)}</td>
                          <td className="mis-num">{fmtAmt(r.sales_amount)}</td>
                          <td className="mis-num">{fmtAmt(r.sqft_sales)}</td>
                          <td className="mis-num">{fmtAmt(r.profit)}</td>
                          <td className="mis-num">{fmtAmt(r.amt_pct)}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="mis-status-footer">
                <span>Rows: {rows.length}</span>
                <span>Total Qty: {fmtAmt(totals.sales_qty)} | Total Sales: {fmtAmt(totals.sales_amount)} | Profit: {fmtAmt(totals.profit)}</span>
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button
              type="button"
              className="mis-btn mis-btn-green"
              style={{ minWidth: 165 }}
              onClick={() => setViewMode(viewMode === "dos" ? "grid" : "dos")}
            >
              {viewMode === "dos" ? "Grid View" : "Dos View"}
            </button>
            <button
              type="button"
              className="mis-btn mis-btn-green"
              style={{ minWidth: 165 }}
              onClick={handleExport}
            >
              Export View
            </button>
            <button
              type="button"
              className="mis-btn mis-btn-green"
              style={{ minWidth: 165 }}
              onClick={() => setViewMode(viewMode === "chart" ? "grid" : "chart")}
            >
              {viewMode === "chart" ? "Grid View" : "Chart View"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
