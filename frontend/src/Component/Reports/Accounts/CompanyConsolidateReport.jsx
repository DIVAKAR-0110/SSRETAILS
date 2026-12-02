import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  CompanyChecklistBox,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function CompanyConsolidateReport({ onClose, onExit }) {
  const [toDate, setToDate] = useState("2026-12-01");
  const [groupHeadCode, setGroupHeadCode] = useState("");
  const [reportType, setReportType] = useState("Group"); // Group, Single
  const [isAll, setIsAll] = useState(false);
  const [selectedCompanies, setSelectedCompanies] = useState([]);

  const [companies, setCompanies] = useState([]);
  const [groups, setGroups] = useState([]);
  const [dynamicCompanies, setDynamicCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/company-consolidate/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const compList = data.companies || [];
        setCompanies(compList);
        if (compList.length > 0) {
          setSelectedCompanies([compList[0].Name]);
        }
        setGroups(data.groups || []);
      })
      .catch((err) => console.error("Error loading Company Consolidate lookups:", err));
  }, []);

  const buildPayload = () => ({
    to_date: toDate || null,
    group_head_code: groupHeadCode ? parseInt(groupHeadCode, 10) : null,
    report_type: reportType,
    is_all: isAll,
    company_names: isAll ? [] : selectedCompanies,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/company-consolidate/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setDynamicCompanies(data.selected_companies || []);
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
      "company-consolidate",
      buildPayload(),
      "CompanyConsolidateReport.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  const colCount = 6 + dynamicCompanies.length;

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">COMPANY CONSOLIDATE REPORT</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">FILTERING DETAILS</legend>
        <div className="cmb-filter-split">
          {/* Left Controls */}
          <div className="cmb-left-col">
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
              <label className="cmb-field-label">Group Head</label>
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

            <div className="cmb-radio-box">
              <label className="cmb-field-label">Report Type</label>
              <div className="cmb-radio-group-frame">
                <label className="cmb-radio-label">
                  <input
                    type="radio"
                    name="consolidateReportType"
                    value="Group"
                    checked={reportType === "Group"}
                    onChange={() => setReportType("Group")}
                  />
                  Group
                </label>
                <label className="cmb-radio-label">
                  <input
                    type="radio"
                    name="consolidateReportType"
                    value="Single"
                    checked={reportType === "Single"}
                    onChange={() => setReportType("Single")}
                  />
                  Single
                </label>
              </div>
            </div>

            <div className="cmb-field-row">
              <label className="cmb-check-label">
                <input
                  type="checkbox"
                  checked={isAll}
                  onChange={(e) => setIsAll(e.target.checked)}
                />
                isall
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
                onClick={() => window.print()}
              >
                Print View
              </button>
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                onClick={handleExport}
              >
                Export To XL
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
              <th>Code</th>
              <th>Particulars</th>
              <th>Group</th>
              {dynamicCompanies.map((c) => (
                <th key={c} className="cmb-num">
                  {c}
                </th>
              ))}
              <th className="cmb-num">Total Debit</th>
              <th className="cmb-num">Total Credit</th>
              <th className="cmb-num">Net Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="cmb-empty-cell">
                  {loading ? "Loading consolidated balances..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.code}</td>
                  <td>{r.head_name}</td>
                  <td>{r.group_name}</td>
                  {dynamicCompanies.map((c) => (
                    <td key={c} className="cmb-num">
                      {formatAmount((r.company_balances || {})[c] || 0)}
                    </td>
                  ))}
                  <td className="cmb-num">{formatAmount(r.total_debit)}</td>
                  <td className="cmb-num">{formatAmount(r.total_credit)}</td>
                  <td className="cmb-num">
                    {formatAmount(r.net_balance)} {r.balance_type}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Total Records: {rows.length}</span>
        <span>
          Debit: ₹ {formatAmount(totals.total_debit)} | Credit: ₹ {formatAmount(totals.total_credit)} | Net: ₹ {formatAmount(totals.net_balance)} {totals.balance_type || ""}
        </span>
      </div>
    </div>
  );
}
