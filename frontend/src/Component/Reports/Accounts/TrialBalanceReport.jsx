import React, { useState, useEffect } from "react";
import "./TrialBalanceReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function TrialBalanceReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2026-11-29");
  const [companyName, setCompanyName] = useState("SRI GANESHAA SILKS");
  const [headLevel, setHeadLevel] = useState("LedgerWise");
  const [reportType, setReportType] = useState("Opening");

  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/accounts/trial-balance/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.companies) {
          setCompanies(data.companies);
          if (data.companies.length > 0 && !companyName) {
            setCompanyName(data.companies[0].CompanyName);
          }
        }
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/accounts/trial-balance/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        head_level: headLevel,
        report_type: reportType,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotals(data.totals || {});
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/accounts/trial-balance/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        head_level: headLevel,
        report_type: reportType,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "TrialBalanceReport.csv";
        a.click();
      });
  };

  return (
    <div className="tbr-container">
      <div className="tbr-title">TRIAL BALANCE REPORT</div>
      <div className="tbr-fieldset">
        <legend className="tbr-legend">FILTERING DETAILS</legend>
        <div className="tbr-top-section">
          <div className="tbr-dates-col">
            <div className="tbr-field">
              <label>From Date</label>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="tbr-field">
              <label>To Date</label>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
            <div className="tbr-field">
              <label>Company</label>
              <select value={companyName} onChange={(e) => setCompanyName(e.target.value)}>
                <option value="">[SELECT]</option>
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyName}>
                    {c.CompanyName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="tbr-radios-col">
            <div className="tbr-radio-row">
              <span className="tbr-radio-label">Head Level:</span>
              <div className="tbr-radio-options">
                <label>
                  <input type="radio" value="LedgerWise" checked={headLevel === "LedgerWise"} onChange={(e) => setHeadLevel(e.target.value)} />
                  LedgerWise
                </label>
                <label>
                  <input type="radio" value="GroupWise" checked={headLevel === "GroupWise"} onChange={(e) => setHeadLevel(e.target.value)} />
                  GroupWise
                </label>
                <label>
                  <input type="radio" value="Summary" checked={headLevel === "Summary"} onChange={(e) => setHeadLevel(e.target.value)} />
                  Summary
                </label>
                <label>
                  <input type="radio" value="Single" checked={headLevel === "Single"} onChange={(e) => setHeadLevel(e.target.value)} />
                  Single
                </label>
                <label>
                  <input type="radio" value="Headwise or Single" checked={headLevel === "Headwise or Single"} onChange={(e) => setHeadLevel(e.target.value)} />
                  Headwise or Single
                </label>
              </div>
            </div>

            <div className="tbr-radio-row">
              <span className="tbr-radio-label">Report Type:</span>
              <div className="tbr-radio-options">
                <label>
                  <input type="radio" value="Opening" checked={reportType === "Opening"} onChange={(e) => setReportType(e.target.value)} />
                  Opening
                </label>
                <label>
                  <input type="radio" value="Closing" checked={reportType === "Closing"} onChange={(e) => setReportType(e.target.value)} />
                  Closing
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="tbr-btn-row">
          <button className="tbr-btn tbr-btn-grid" onClick={handleGridView} disabled={loading}>
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button className="tbr-btn tbr-btn-print" onClick={() => window.print()}>Print View</button>
          <button className="tbr-btn tbr-btn-export" onClick={handleExport}>ExportTOXL</button>
          <button className="tbr-btn tbr-btn-close" onClick={onClose || onExit}>Close</button>
        </div>
      </div>

      <div className="tbr-grid-wrapper">
        <table className="tbr-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>Code</th>
              <th>Account Head Name</th>
              <th>Group Name</th>
              <th>Opening Dr</th>
              <th>Opening Cr</th>
              <th>Period Dr</th>
              <th>Period Cr</th>
              <th>Closing Dr</th>
              <th>Closing Cr</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="tbr-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "tbr-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.code}</td>
                  <td>{r.name}</td>
                  <td>{r.group_name}</td>
                  <td className="tbr-num">{r.opening_debit.toFixed(2)}</td>
                  <td className="tbr-num">{r.opening_credit.toFixed(2)}</td>
                  <td className="tbr-num">{r.period_debit.toFixed(2)}</td>
                  <td className="tbr-num">{r.period_credit.toFixed(2)}</td>
                  <td className="tbr-num" style={{ fontWeight: "bold" }}>{r.closing_debit.toFixed(2)}</td>
                  <td className="tbr-num" style={{ fontWeight: "bold" }}>{r.closing_credit.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="tbr-footer-summary">
        <div style={{ flex: 3, fontWeight: "bold" }}>Total:</div>
        <div className="tbr-total-cell">{(totals.open_dr || 0).toFixed(2)}</div>
        <div className="tbr-total-cell">{(totals.open_cr || 0).toFixed(2)}</div>
        <div className="tbr-total-cell">{(totals.period_dr || 0).toFixed(2)}</div>
        <div className="tbr-total-cell">{(totals.period_cr || 0).toFixed(2)}</div>
        <div className="tbr-total-cell" style={{ fontWeight: "bold" }}>{(totals.closing_dr || 0).toFixed(2)}</div>
        <div className="tbr-total-cell" style={{ fontWeight: "bold" }}>{(totals.closing_cr || 0).toFixed(2)}</div>
      </div>

      <div className="tbr-status-bar">
        <span>Double Click/F2 for Ledger, Ctrl + Right Arrow for Expand, Ctrl + Left Arrow for Shrink</span>
      </div>
    </div>
  );
}
