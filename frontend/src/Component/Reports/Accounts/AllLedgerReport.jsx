import React, { useState, useEffect } from "react";
import "./AllLedgerReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function AllLedgerReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2026-11-29");
  const [companyName, setCompanyName] = useState("");
  const [fromLookup, setFromLookup] = useState("");
  const [toLookup, setToLookup] = useState("");
  const [fromHeadName, setFromHeadName] = useState("");
  const [toHeadName, setToHeadName] = useState("");

  const [companies, setCompanies] = useState([]);
  const [heads, setHeads] = useState([]);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/accounts/all-ledger-report/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.companies) {
          setCompanies(data.companies);
          if (data.companies.length > 0 && !companyName) {
            setCompanyName(data.companies[0].CompanyName);
          }
        }
        if (data.heads) {
          setHeads(data.heads);
        }
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleFetchReport = () => {
    setLoading(true);
    fetch(`${API_BASE}/accounts/all-ledger-report/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        from_lookup: fromLookup,
        to_lookup: toLookup,
        from_head_name: fromHeadName,
        to_head_name: toHeadName,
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
    fetch(`${API_BASE}/accounts/all-ledger-report/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        from_lookup: fromLookup,
        to_lookup: toLookup,
        from_head_name: fromHeadName,
        to_head_name: toHeadName,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "AllLedgerReport.csv";
        a.click();
      });
  };

  return (
    <div className="alr-container">
      <div className="alr-title">ALL LEDGER REPORT</div>
      <div className="alr-fieldset">
        <legend className="alr-legend">FILTERING DETAILS</legend>
        <div className="alr-filter-row">
          <div className="alr-field">
            <label>From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="alr-field">
            <label>From Lookup</label>
            <select value={fromLookup} onChange={(e) => setFromLookup(e.target.value)}>
              <option value="">[SELECT]</option>
              {heads.map((h) => (
                <option key={h.Code} value={h.ShortName}>
                  {h.ShortName || h.Name}
                </option>
              ))}
            </select>
          </div>
          <div className="alr-field">
            <label>To Lookup</label>
            <select value={toLookup} onChange={(e) => setToLookup(e.target.value)}>
              <option value="">[SELECT]</option>
              {heads.map((h) => (
                <option key={h.Code} value={h.ShortName}>
                  {h.ShortName || h.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="alr-filter-row">
          <div className="alr-field">
            <label>To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className="alr-field">
            <label>From Head Name</label>
            <select value={fromHeadName} onChange={(e) => setFromHeadName(e.target.value)}>
              <option value="">[SELECT]</option>
              {heads.map((h) => (
                <option key={h.Code} value={h.Name}>
                  {h.Name}
                </option>
              ))}
            </select>
          </div>
          <div className="alr-field">
            <label>To Head Name</label>
            <select value={toHeadName} onChange={(e) => setToHeadName(e.target.value)}>
              <option value="">[SELECT]</option>
              {heads.map((h) => (
                <option key={h.Code} value={h.Name}>
                  {h.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="alr-filter-row alr-bottom-row">
          <div className="alr-field">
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

          <div className="alr-btn-group">
            <button className="alr-btn alr-btn-grid" onClick={handleFetchReport} disabled={loading}>
              GridView
            </button>
            <button className="alr-btn alr-btn-view" onClick={handleFetchReport} disabled={loading}>
              View
            </button>
            <button className="alr-btn alr-btn-export" onClick={handleExport}>
              ExportTOXL
            </button>
            <button className="alr-btn alr-btn-close" onClick={onClose || onExit}>
              Close
            </button>
          </div>
        </div>
      </div>

      <div className="alr-content-area">
        <div className="alr-section-header">Grid Ledger</div>
        <div className="alr-grid-wrapper">
          <table className="alr-table">
            <thead>
              <tr>
                <th style={{ width: "30px" }}></th>
                <th>Account Head</th>
                <th>Entry Date</th>
                <th>Entry No</th>
                <th>Particulars</th>
                <th>Debit</th>
                <th>Credit</th>
                <th>Balance</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="alr-no-data">No data found</td>
                </tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={i % 2 === 1 ? "alr-tr-alt" : ""}>
                    <td style={{ textAlign: "center" }}>{i + 1}</td>
                    <td style={{ fontWeight: "bold" }}>{r.account_head}</td>
                    <td>{r.entry_date}</td>
                    <td>{r.entry_no}</td>
                    <td>{r.particulars}</td>
                    <td className="alr-num">{r.debit.toFixed(2)}</td>
                    <td className="alr-num">{r.credit.toFixed(2)}</td>
                    <td className="alr-num" style={{ fontWeight: "bold", color: r.balance < 0 ? "#c0392b" : "#2e6930" }}>
                      {r.balance.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="alr-footer-summary">
        <div style={{ flex: 4, fontWeight: "bold" }}>Total:</div>
        <div className="alr-total-cell">Debit: {(totals.debit || 0).toFixed(2)}</div>
        <div className="alr-total-cell">Credit: {(totals.credit || 0).toFixed(2)}</div>
        <div style={{ flex: 1 }}></div>
      </div>
    </div>
  );
}
