import React, { useState, useEffect } from "react";
import "./PartywiseStatementReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function PartywiseStatementReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2026-11-29");
  const [companyName, setCompanyName] = useState("");
  const [accHeadCode, setAccHeadCode] = useState("");
  const [accHeadName, setAccHeadName] = useState("");
  const [isAll, setIsAll] = useState(false);
  const [orderByCredit, setOrderByCredit] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [transactionHeads, setTransactionHeads] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/accounts/partywise-statement/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.companies) {
          setCompanies(data.companies);
          if (data.companies.length > 0) setCompanyName(data.companies[0].CompanyName);
        }
        if (data.transaction_heads) setTransactionHeads(data.transaction_heads);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleHeadChange = (val) => {
    setAccHeadCode(val);
    const found = transactionHeads.find((h) => String(h.Code) === String(val));
    if (found) {
      setAccHeadName(found.Name);
    } else {
      setAccHeadName("");
    }
  };

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/accounts/partywise-statement/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        acc_head_code: accHeadCode ? parseInt(accHeadCode) : null,
        acc_head_name: accHeadName,
        is_all: isAll,
        order_by_credit: orderByCredit,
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
    fetch(`${API_BASE}/accounts/partywise-statement/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        acc_head_code: accHeadCode ? parseInt(accHeadCode) : null,
        acc_head_name: accHeadName,
        is_all: isAll,
        order_by_credit: orderByCredit,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "PartywiseStatementReport.csv";
        a.click();
      });
  };

  return (
    <div className="pws-container">
      <div className="pws-title">PARTYWISE STATEMENT REPORT</div>
      <div className="pws-fieldset">
        <legend className="pws-legend">FILTERING DETAILS</legend>
        <div className="pws-filter-row">
          <div className="pws-field">
            <label>From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="pws-field">
            <label>TransactionHead Acc No</label>
            <select value={accHeadCode} onChange={(e) => handleHeadChange(e.target.value)}>
              <option value="">[SELECT]</option>
              {transactionHeads.map((h) => (
                <option key={h.Code} value={h.Code}>
                  {h.Code} - {h.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pws-filter-row">
          <div className="pws-field">
            <label>To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className="pws-field">
            <label>TransactionHead</label>
            <select value={accHeadCode} onChange={(e) => handleHeadChange(e.target.value)}>
              <option value="">[SELECT]</option>
              {transactionHeads.map((h) => (
                <option key={h.Code} value={h.Code}>
                  {h.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pws-filter-row pws-bottom-row">
          <div className="pws-field">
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

          <div className="pws-checkbox-group">
            <span className="pws-edit-hint">F2 for Edit</span>
            <label>
              <input type="checkbox" checked={isAll} onChange={(e) => setIsAll(e.target.checked)} />
              IsAll
            </label>
            <label>
              <input type="checkbox" checked={orderByCredit} onChange={(e) => setOrderByCredit(e.target.checked)} />
              Order BY Credit
            </label>
          </div>

          <div className="pws-btn-group">
            <button className="pws-btn pws-btn-grid" onClick={handleGridView} disabled={loading}>
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button className="pws-btn pws-btn-print" onClick={() => window.print()}>Print View</button>
            <button className="pws-btn pws-btn-export" onClick={handleExport}>ExportToXL</button>
            <button className="pws-btn pws-btn-close" onClick={onClose || onExit}>Close</button>
          </div>
        </div>
      </div>

      <div className="pws-grid-wrapper">
        <table className="pws-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>Passed Date</th>
              <th>Entry Date</th>
              <th>Entry No</th>
              <th>TransactionHead</th>
              <th>Particulars</th>
              <th>Debit</th>
              <th>Credit</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="pws-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "pws-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.passed_date}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.entry_no}</td>
                  <td>{r.transaction_head}</td>
                  <td>{r.particulars}</td>
                  <td className="pws-num">{r.debit.toFixed(2)}</td>
                  <td className="pws-num">{r.credit.toFixed(2)}</td>
                  <td className="pws-num" style={{ fontWeight: "bold", color: r.balance < 0 ? "#c0392b" : "#2e6930" }}>
                    {r.balance.toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="pws-footer-summary">
        <div style={{ flex: 5, fontWeight: "bold" }}>Total:</div>
        <div className="pws-total-cell">Debit: {(totals.debit || 0).toFixed(2)}</div>
        <div className="pws-total-cell">Credit: {(totals.credit || 0).toFixed(2)}</div>
        <div className="pws-total-cell" style={{ fontWeight: "bold" }}>
          Closing Balance: {(totals.closing_balance || 0).toFixed(2)}
        </div>
      </div>
    </div>
  );
}
