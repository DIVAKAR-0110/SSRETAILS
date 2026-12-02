import React, { useState, useEffect } from "react";
import "./AccountsDayBookReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function AccountsDayBookReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [includePurchase, setIncludePurchase] = useState(true);

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalDebit, setTotalDebit] = useState("0.00");
  const [totalCredit, setTotalCredit] = useState("0.00");
  const [finalBalance, setFinalBalance] = useState("0.00");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/day-book/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations && data.locations.length > 0) {
          setLocations(data.locations);
          setLocationCode(data.locations[0].LocationCode);
        }
        if (data.companies && data.companies.length > 0) {
          setCompanies(data.companies);
          setCompanyName(data.companies[0].CompanyName);
        }
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/day-book/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_name: companyName,
        include_purchase: includePurchase,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalRecords(data.total_records || 0);
        setTotalDebit(data.total_debit || "0.00");
        setTotalCredit(data.total_credit || "0.00");
        setFinalBalance(data.final_balance || "0.00");
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error filtering report:", err);
        setLoading(false);
      });
  };

  const handlePrintView = () => {
    window.print();
  };

  const handleExportXL = () => {
    fetch(`${API_BASE}/reports/day-book/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_name: companyName,
        include_purchase: includePurchase,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "DayBookReport.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="daily-tx-container">
      <div className="daily-tx-header">
        <h2>DAY BOOK REPORT</h2>
      </div>

      <div className="daily-tx-filter-panel">
        <div className="daily-tx-legend">FILTERING DETAILS</div>
        <div className="daily-tx-form-row">
          <div className="daily-tx-field">
            <label>From Date</label>
            <input
              type="date"
              className="daily-tx-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="daily-tx-field">
            <label>To Date</label>
            <input
              type="date"
              className="daily-tx-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="daily-tx-field">
            <label>Location</label>
            <select
              className="daily-tx-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="">-- All Locations --</option>
              {locations.map((l, i) => (
                <option key={i} value={l.LocationCode}>
                  {l.LocationName}
                </option>
              ))}
            </select>
          </div>

          <div className="daily-tx-field">
            <label>Company</label>
            <select
              className="daily-tx-select"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            >
              <option value="">-- All Companies --</option>
              {companies.map((c, i) => (
                <option key={i} value={c.CompanyName}>
                  {c.CompanyName}
                </option>
              ))}
            </select>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={includePurchase}
              onChange={(e) => setIncludePurchase(e.target.checked)}
            />
            Include Purchase
          </label>
        </div>

        <div className="daily-tx-actions">
          <button
            className="daily-tx-btn daily-tx-btn-green"
            onClick={handleGridView}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            className="daily-tx-btn daily-tx-btn-green"
            onClick={handlePrintView}
          >
            Print View
          </button>
          <button
            className="daily-tx-btn daily-tx-btn-green"
            onClick={handleExportXL}
          >
            Export XL
          </button>
          <button
            className="daily-tx-btn daily-tx-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="daily-tx-grid-area">
        <table className="daily-tx-table">
          <thead>
            <tr>
              <th style={{ width: "12%" }}>EntryNo</th>
              <th style={{ width: "28%" }}>TransactionHead</th>
              <th style={{ width: "24%" }}>Naration</th>
              <th style={{ width: "12%", textAlign: "right" }}>Debit</th>
              <th style={{ width: "12%", textAlign: "right" }}>Credit</th>
              <th style={{ width: "12%", textAlign: "right" }}>Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.entry_no}</td>
                <td>{r.transaction_head}</td>
                <td>{r.narration}</td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.debit}
                </td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.credit}
                </td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace", fontWeight: "bold" }}>
                  {r.balance}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="daily-tx-status-bar">
        <span>Total Records: {totalRecords}</span>
        <span>Total Debit: ₹ {totalDebit}</span>
        <span>Total Credit: ₹ {totalCredit}</span>
        <span>Closing Balance: ₹ {finalBalance}</span>
      </div>
    </div>
  );
}
