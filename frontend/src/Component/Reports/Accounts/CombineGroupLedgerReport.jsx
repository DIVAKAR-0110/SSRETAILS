import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function CombineGroupLedgerReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [groupHeadCode, setGroupHeadCode] = useState("");
  const [transactionHeadCode, setTransactionHeadCode] = useState("");
  const [isAll, setIsAll] = useState(false);
  const [isNil, setIsNil] = useState(false);

  const [groups, setGroups] = useState([]);
  const [heads, setHeads] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/combine-group-ledger/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setGroups(data.groups || []);
        setHeads(data.heads || []);
      })
      .catch((err) => console.error("Error loading Combine Group Ledger lookups:", err));
  }, []);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    group_head_code: groupHeadCode ? parseInt(groupHeadCode, 10) : null,
    transaction_head_code: transactionHeadCode ? parseInt(transactionHeadCode, 10) : null,
    is_all: isAll,
    is_nil: isNil,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/combine-group-ledger/filter/`, {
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
      "combine-group-ledger",
      buildPayload(),
      "CombineGroupLedgerReport.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">COMBINE GROUP LEDGER REPORT</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">FILTERING DETAILS</legend>
        <div className="cmb-filter-split">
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

            <div className="cmb-field-row" style={{ gap: "24px", marginTop: "2px" }}>
              <label className="cmb-check-label">
                <input
                  type="checkbox"
                  checked={isAll}
                  onChange={(e) => setIsAll(e.target.checked)}
                />
                IsAll
              </label>
              <label className="cmb-check-label">
                <input
                  type="checkbox"
                  checked={isNil}
                  onChange={(e) => setIsNil(e.target.checked)}
                />
                IsNil
              </label>
            </div>
          </div>

          <div className="cmb-right-col">
            <div className="cmb-field-row">
              <label className="cmb-field-label">Group Head</label>
              <select
                className="cmb-select"
                value={groupHeadCode}
                disabled={isAll}
                onChange={(e) => setGroupHeadCode(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {groups.map((g) => (
                  <option key={g.Code} value={g.Code}>
                    {g.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label">Transaction Head</label>
              <select
                className="cmb-select"
                value={transactionHeadCode}
                disabled={isAll}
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

            <div className="cmb-actions-row">
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                onClick={handleGridView}
                disabled={loading}
              >
                {loading ? "Loading..." : "GridView"}
              </button>
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                onClick={() => window.print()}
              >
                Print View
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
              <th>Entry No</th>
              <th>Company Name</th>
              <th>Group Head</th>
              <th>Transaction Head</th>
              <th>Particulars</th>
              <th className="cmb-num">Debit</th>
              <th className="cmb-num">Credit</th>
              <th className="cmb-num">Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="cmb-empty-cell">
                  {loading ? "Loading group ledger..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.entry_date}</td>
                  <td>{r.entry_no}</td>
                  <td>{r.company_name}</td>
                  <td>{r.group_head}</td>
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
          Debit: ₹ {formatAmount(totals.debit)} | Credit: ₹ {formatAmount(totals.credit)} | Closing: ₹ {formatAmount(totals.closing_balance)}
        </span>
      </div>
    </div>
  );
}
