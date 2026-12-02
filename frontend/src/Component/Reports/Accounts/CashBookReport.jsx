import React, { useState, useEffect } from "react";
import "./CashBookReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function CashBookReport({ adminId, onClose, onExit, onSwitchTab }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState("");
  const [companyName, setCompanyName] = useState("");

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalCredit, setTotalCredit] = useState("0.00");
  const [totalDebit, setTotalDebit] = useState("0.00");
  const [netCash, setNetCash] = useState("0.00");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/cash-book/lookups/`)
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
    fetch(`${API_BASE}/reports/cash-book/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_name: companyName,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalRecords(data.total_records || 0);
        setTotalCredit(data.total_credit || "0.00");
        setTotalDebit(data.total_debit || "0.00");
        setNetCash(data.net_cash || "0.00");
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

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cash-book-container">
      {/* Sub Tabs */}
      <div className="cash-book-tabs">
        <button
          className="cash-book-tab"
          onClick={() => onSwitchTab && onSwitchTab("Daily Transaction Report")}
        >
          Daily Transaction Report
        </button>
        <button className="cash-book-tab active">Daily Cash Transaction</button>
        <button
          className="cash-book-tab"
          onClick={() => onSwitchTab && onSwitchTab("Bank Book")}
        >
          Bank Book
        </button>
      </div>

      <div className="cash-book-header">
        <h2>CASH BOOK REPORT</h2>
      </div>

      <div className="cash-book-filter-panel">
        <div className="cash-book-legend">FILTERING DETAILS</div>
        <div className="cash-book-form-row">
          <div className="cash-book-field">
            <label>From Date</label>
            <input
              type="date"
              className="cash-book-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="cash-book-field">
            <label>To Date</label>
            <input
              type="date"
              className="cash-book-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="cash-book-field">
            <label>Location</label>
            <select
              className="cash-book-select"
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

          <div className="cash-book-field">
            <label>Company</label>
            <select
              className="cash-book-select"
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
        </div>

        <div className="cash-book-actions">
          <button
            className="cash-book-btn cash-book-btn-green"
            onClick={handleGridView}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            className="cash-book-btn cash-book-btn-green"
            onClick={handlePrintView}
          >
            Print View
          </button>
          <button
            className="cash-book-btn cash-book-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="cash-book-grid-area">
        <table className="cash-book-table">
          <thead>
            <tr>
              <th style={{ width: "12%" }}>Entry No</th>
              <th style={{ width: "12%" }}>Entry Date</th>
              <th style={{ width: "26%" }}>TransactionHead</th>
              <th style={{ width: "12%" }}>LookUp</th>
              <th style={{ width: "22%" }}>Naration</th>
              <th style={{ width: "8%", textAlign: "right" }}>Credit</th>
              <th style={{ width: "8%", textAlign: "right" }}>Debit</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.entry_no}</td>
                <td>{r.entry_date}</td>
                <td>{r.transaction_head}</td>
                <td>{r.lookup}</td>
                <td>{r.narration}</td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.credit}
                </td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.debit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="cash-book-status-bar">
        <span>Total Records: {totalRecords}</span>
        <span>Total Receipts (Credit): ₹ {totalCredit}</span>
        <span>Total Payments (Debit): ₹ {totalDebit}</span>
        <span>Net Cash Position: ₹ {netCash}</span>
      </div>
    </div>
  );
}
