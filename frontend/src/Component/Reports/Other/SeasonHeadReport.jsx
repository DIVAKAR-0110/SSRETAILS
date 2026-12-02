import React, { useState, useEffect } from "react";
import "./SeasonHeadReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SeasonHeadReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-31");
  const [companyName, setCompanyName] = useState("");
  const [seasonHeadCode, setSeasonHeadCode] = useState("");

  const [cashPayment, setCashPayment] = useState(true);
  const [cashReceipt, setCashReceipt] = useState(false);
  const [bankPayment, setBankPayment] = useState(false);
  const [bankReceipt, setBankReceipt] = useState(false);
  const [journalEntry, setJournalEntry] = useState(false);
  const [otherCreditBill, setOtherCreditBill] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [seasonHeads, setSeasonHeads] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalAmount, setTotalAmount] = useState("0.00");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/season-head/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.companies && data.companies.length > 0) {
          setCompanies(data.companies);
          setCompanyName(data.companies[0].CompanyName);
        }
        if (data.season_heads) setSeasonHeads(data.season_heads);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/season-head/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        season_head_code: seasonHeadCode ? parseInt(seasonHeadCode) : null,
        cash_payment: cashPayment,
        cash_receipt: cashReceipt,
        bank_payment: bankPayment,
        bank_receipt: bankReceipt,
        journal_entry: journalEntry,
        other_credit_bill: otherCreditBill,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalRecords(data.total_records || 0);
        setTotalAmount(data.total_amount || "0.00");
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
    <div className="season-head-container">
      <div className="season-head-filter-panel">
        <div className="season-head-legend">FILTERING DETAILS</div>
        <div className="season-head-layout">
          {/* Left Form */}
          <div className="season-head-left-form">
            <span className="season-head-label">FromDate</span>
            <input
              type="date"
              className="season-head-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />

            <span className="season-head-label">ToDate</span>
            <input
              type="date"
              className="season-head-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />

            <span className="season-head-label">Company</span>
            <select
              className="season-head-select"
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

            <span className="season-head-label">SeasonHead</span>
            <select
              className="season-head-select"
              value={seasonHeadCode}
              onChange={(e) => setSeasonHeadCode(e.target.value)}
            >
              <option value="">-- All Season Heads --</option>
              {seasonHeads.map((s, i) => (
                <option key={i} value={s.Code}>
                  {s.Name}
                </option>
              ))}
            </select>
          </div>

          {/* Right Entry Types */}
          <div className="season-head-right-checks">
            <label className="season-head-check-label">
              <input
                type="checkbox"
                checked={cashPayment}
                onChange={(e) => setCashPayment(e.target.checked)}
              />
              Cash Payment
            </label>
            <label className="season-head-check-label">
              <input
                type="checkbox"
                checked={cashReceipt}
                onChange={(e) => setCashReceipt(e.target.checked)}
              />
              Cash Receipt
            </label>
            <label className="season-head-check-label">
              <input
                type="checkbox"
                checked={bankPayment}
                onChange={(e) => setBankPayment(e.target.checked)}
              />
              Bank Payment
            </label>
            <label className="season-head-check-label">
              <input
                type="checkbox"
                checked={bankReceipt}
                onChange={(e) => setBankReceipt(e.target.checked)}
              />
              Bank Receipt
            </label>
            <label className="season-head-check-label">
              <input
                type="checkbox"
                checked={journalEntry}
                onChange={(e) => setJournalEntry(e.target.checked)}
              />
              Journal Entry
            </label>
            <label className="season-head-check-label">
              <input
                type="checkbox"
                checked={otherCreditBill}
                onChange={(e) => setOtherCreditBill(e.target.checked)}
              />
              Other Credit Bill
            </label>
          </div>
        </div>

        <div className="season-head-actions">
          <button
            className="season-head-btn season-head-btn-green"
            onClick={handleGridView}
            disabled={loading}
          >
            {loading ? "Loading..." : "GridView"}
          </button>
          <button
            className="season-head-btn season-head-btn-green"
            onClick={handlePrintView}
          >
            PrintView
          </button>
          <button
            className="season-head-btn season-head-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="season-head-grid-area">
        <table className="season-head-table">
          <thead>
            <tr>
              <th>Entry Date</th>
              <th>Entry No</th>
              <th>Season Head</th>
              <th>Entry Type</th>
              <th>Account Head</th>
              <th>Narration</th>
              <th style={{ textAlign: "right" }}>Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.entry_date}</td>
                <td>{r.entry_no}</td>
                <td>{r.season_head}</td>
                <td>{r.entry_type}</td>
                <td>{r.account_head}</td>
                <td>{r.narration}</td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.amount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="season-head-status-bar">
        <span>Total Records: {totalRecords}</span>
        <span>Total Amount: ₹ {totalAmount}</span>
      </div>
    </div>
  );
}
