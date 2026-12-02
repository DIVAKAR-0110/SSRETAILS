import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  CompanyChecklistBox,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function CombineLedgerReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [transactionHeadCode, setTransactionHeadCode] = useState("");
  const [isAll, setIsAll] = useState(false);
  const [selectedCompanies, setSelectedCompanies] = useState([]);

  const [companies, setCompanies] = useState([]);
  const [heads, setHeads] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/combine-ledger/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const compList = data.companies || [];
        setCompanies(compList);
        if (compList.length > 0) {
          setSelectedCompanies([compList[0].Name]);
        }
        setHeads(data.heads || []);
      })
      .catch((err) => console.error("Error loading Combine Ledger lookups:", err));
  }, []);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    transaction_head_code: transactionHeadCode ? parseInt(transactionHeadCode, 10) : null,
    is_all: isAll,
    company_names: isAll ? [] : selectedCompanies,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/combine-ledger/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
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
    downloadCombineCsv(
      "combine-ledger",
      buildPayload(),
      "CombineLedgerReport.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">COMBINE LEDGER REPORT</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">FILTERING DETAILS</legend>
        <div className="cmb-filter-split">
          {/* Left Controls */}
          <div className="cmb-left-col">
            <div className="cmb-field-row">
              <label className="cmb-field-label">From Date</label>
              <input
                type="date"
                className="cmb-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label">To Date</label>
              <input
                type="date"
                className="cmb-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label">Transaction Head</label>
              <select
                className="cmb-select"
                value={transactionHeadCode}
                onChange={(e) => setTransactionHeadCode(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {heads.map((h) => (
                  <option key={h.Code} value={h.Code}>
                    {h.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="cmb-field-row" style={{ marginTop: "4px" }}>
              <label className="cmb-check-label">
                <input
                  type="checkbox"
                  checked={isAll}
                  onChange={(e) => setIsAll(e.target.checked)}
                />
                Is All
              </label>
            </div>
          </div>

          {/* Right Company Checklist & Buttons */}
          <div className="cmb-right-col">
            <CompanyChecklistBox
              companies={companies}
              selectedCompanies={selectedCompanies}
              onChange={setSelectedCompanies}
              disabled={isAll}
            />

            <div className="cmb-actions-row">
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                onClick={handleGridView}
                disabled={loading}
              >
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                onClick={handleExport}
              >
                ExportTOXL
              </button>
              <button
                type="button"
                className="cmb-btn cmb-btn-red"
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </fieldset>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>Entry Date</th>
              <th>V.No</th>
              <th>TransactionHead</th>
              <th>Particulars</th>
              <th className="cmb-num">Debit</th>
              <th className="cmb-num">Credit</th>
              <th className="cmb-num">Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="cmb-empty-cell">
                  {loading ? "Loading ledger entries..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.entry_date}</td>
                  <td>{r.v_no}</td>
                  <td>{r.transaction_head}</td>
                  <td>{r.particulars}</td>
                  <td className="cmb-num">{formatAmount(r.debit)}</td>
                  <td className="cmb-num">{formatAmount(r.credit)}</td>
                  <td className="cmb-num">{formatAmount(r.balance)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Total Records: {rows.length}</span>
        <span>
          Total Debit: ₹ {formatAmount(totals.debit)} | Total Credit: ₹ {formatAmount(totals.credit)} | Closing Balance: ₹ {formatAmount(totals.closing_balance)}
        </span>
      </div>
    </div>
  );
}
