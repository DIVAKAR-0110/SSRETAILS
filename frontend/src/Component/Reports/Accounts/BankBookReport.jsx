import React, { useState, useEffect } from "react";
import "./BankBookReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function BankBookReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [bankAccNo, setBankAccNo] = useState("");

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [banks, setBanks] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalDebit, setTotalDebit] = useState("0.00");
  const [totalCredit, setTotalCredit] = useState("0.00");
  const [finalBalance, setFinalBalance] = useState("0.00");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/bank-book/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.banks) setBanks(data.banks);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/bank-book/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_name: companyName,
        bank_code: bankCode ? parseInt(bankCode) : null,
        bank_acc_no: bankAccNo,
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

  const handleExportTOXL = () => {
    fetch(`${API_BASE}/reports/bank-book/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_name: companyName,
        bank_code: bankCode ? parseInt(bankCode) : null,
        bank_acc_no: bankAccNo,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "BankBookReport.csv";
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
    <div className="bank-book-container">
      <div className="bank-book-header">
        <h2>BANK BOOK REPORT</h2>
      </div>

      <div className="bank-book-filter-panel">
        <div className="bank-book-legend">FILTERING DETAILS</div>
        <div className="bank-book-form-row">
          <div className="bank-book-field">
            <label>From Date:</label>
            <input
              type="date"
              className="bank-book-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="bank-book-field">
            <label>To Date:</label>
            <input
              type="date"
              className="bank-book-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="bank-book-field">
            <label>Location</label>
            <select
              className="bank-book-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {locations.map((l, i) => (
                <option key={i} value={l.LocationCode}>
                  {l.LocationName}
                </option>
              ))}
            </select>
          </div>

          <div className="bank-book-field">
            <label>Company</label>
            <select
              className="bank-book-select"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {companies.map((c, i) => (
                <option key={i} value={c.CompanyName}>
                  {c.CompanyName}
                </option>
              ))}
            </select>
          </div>

          <div className="bank-book-field">
            <label>Bank:</label>
            <select
              className="bank-book-select"
              value={bankCode}
              onChange={(e) => setBankCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {banks.map((b, i) => (
                <option key={i} value={b.Code}>
                  {b.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="bank-book-field">
            <label>Bank Acc No:</label>
            <input
              type="text"
              style={{ width: "130px" }}
              className="bank-book-input"
              value={bankAccNo}
              placeholder="e.g. CA-04891"
              onChange={(e) => setBankAccNo(e.target.value)}
            />
          </div>
        </div>

        <div className="bank-book-actions">
          <button
            className="bank-book-btn bank-book-btn-green"
            onClick={handleGridView}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            className="bank-book-btn bank-book-btn-green"
            onClick={() => window.print()}
          >
            Print View
          </button>
          <button
            className="bank-book-btn bank-book-btn-green"
            onClick={handleExportTOXL}
          >
            ExportTOXL
          </button>
          <button
            className="bank-book-btn bank-book-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="bank-book-grid-area">
        <table className="bank-book-table">
          <thead>
            <tr>
              <th style={{ width: "8%" }}>ID</th>
              <th style={{ width: "10%" }}>EntryDate</th>
              <th style={{ width: "12%" }}>Accno</th>
              <th style={{ width: "18%" }}>AccName</th>
              <th style={{ width: "10%" }}>Place</th>
              <th style={{ width: "18%" }}>Naration</th>
              <th style={{ width: "8%", textAlign: "right" }}>Debit</th>
              <th style={{ width: "8%", textAlign: "right" }}>Credit</th>
              <th style={{ width: "8%", textAlign: "right" }}>Balance</th>
              <th style={{ width: "10%" }}>Group</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.id}</td>
                <td>{r.entry_date}</td>
                <td>{r.acc_no}</td>
                <td>{r.acc_name}</td>
                <td>{r.place}</td>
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
                <td>{r.group}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bank-book-status-bar">
        <span>Total Records: {totalRecords}</span>
        <span>Total Debit: ₹ {totalDebit}</span>
        <span>Total Credit: ₹ {totalCredit}</span>
        <span>Bank Balance: ₹ {finalBalance}</span>
      </div>
    </div>
  );
}
