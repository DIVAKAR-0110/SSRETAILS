import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function CustomHeadAnalysisReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [companyName, setCompanyName] = useState("SRI GANESHAA SILKS");
  const [groupHeadCode, setGroupHeadCode] = useState("");
  const [transactionHeadCode, setTransactionHeadCode] = useState("");

  const [companies, setCompanies] = useState([]);
  const [groups, setGroups] = useState([]);
  const [heads, setHeads] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ debit: 0, credit: 0, closing_balance: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/custom-head-analysis/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const compList = data.companies || [];
        setCompanies(compList);
        if (compList.length > 0 && !companyName) {
          setCompanyName(compList[0].Name);
        }
        setGroups(data.groups || []);
        setHeads(data.heads || []);
      })
      .catch((err) => console.error("Error loading Custom Head Analysis lookups:", err));
  }, []);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    company_name: companyName,
    group_head_code: groupHeadCode ? parseInt(groupHeadCode, 10) : null,
    transaction_head_code: transactionHeadCode ? parseInt(transactionHeadCode, 10) : null,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/custom-head-analysis/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotals(data.totals || { debit: 0, credit: 0, closing_balance: 0 });
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">FILTERING DETAILS</legend>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "340px 390px",
            gap: "6px 16px",
            marginTop: "4px",
          }}
        >
          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "102px", minWidth: "102px" }}>
              From Date
            </label>
            <input
              type="date"
              className="cmb-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
              To Date
            </label>
            <input
              type="date"
              className="cmb-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "102px", minWidth: "102px" }}>
              Company
            </label>
            <select
              className="cmb-select"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {companies.map((c) => (
                <option key={c.Code} value={c.Name}>
                  {c.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
              Group Head
            </label>
            <select
              className="cmb-select"
              value={groupHeadCode}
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
            <label className="cmb-field-label" style={{ width: "102px", minWidth: "102px" }}>
              Transaction Head
            </label>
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
        </div>

        <div
          className="cmb-actions-row"
          style={{ marginTop: "8px", marginLeft: "356px", justifyContent: "flex-start" }}
        >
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
            onClick={() => window.print()}
          >
            Print
          </button>
          <button
            type="button"
            className="cmb-btn cmb-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </fieldset>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Entry No</th>
              <th>Company</th>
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
                  {loading ? "Loading custom head analysis..." : "No records found."}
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
          Debit: ₹ {formatAmount(totals.debit)} | Credit: ₹ {formatAmount(totals.credit)} | Balance: ₹ {formatAmount(totals.closing_balance)}
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            style={{ height: "20px", marginLeft: "10px", fontSize: "10.5px" }}
            onClick={() =>
              downloadCombineCsv(
                "custom-head-analysis",
                buildPayload(),
                "CustomHeadAnalysisReport.csv"
              ).catch((err) => console.error("Export error:", err))
            }
          >
            Export CSV
          </button>
        </span>
      </div>
    </div>
  );
}
