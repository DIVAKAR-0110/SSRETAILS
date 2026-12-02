import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  CompanyChecklistBox,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function CombineGroupBalanceReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [groupCode, setGroupCode] = useState("");
  const [headLevel, setHeadLevel] = useState("Group"); // Group, Single
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [isAll, setIsAll] = useState(false);
  const [companyBased, setCompanyBased] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [groups, setGroups] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/combine-group-balance/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const compList = data.companies || [];
        setCompanies(compList);
        if (compList.length > 0) {
          setSelectedCompanies([compList[0].Name]);
        }
        setGroups(data.groups || []);
      })
      .catch((err) => console.error("Error loading Combine Group Balance lookups:", err));
  }, []);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    group_code: groupCode ? parseInt(groupCode, 10) : null,
    head_level: headLevel,
    company_names: isAll ? [] : selectedCompanies,
    is_all: isAll,
    company_based: companyBased,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/combine-group-balance/filter/`, {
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
      "combine-group-balance",
      buildPayload(),
      "CombineGroupBalanceReport.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">COMBINE GROUP BALANCE REPORT</div>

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
              <label className="cmb-field-label">Group</label>
              <select
                className="cmb-select"
                value={groupCode}
                onChange={(e) => setGroupCode(e.target.value)}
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
              <label className="cmb-field-label">Head Level</label>
              <div className="cmb-radio-group-frame">
                <label className="cmb-radio-label">
                  <input
                    type="radio"
                    name="cgbHeadLevel"
                    value="Group"
                    checked={headLevel === "Group"}
                    onChange={() => setHeadLevel("Group")}
                  />
                  Group
                </label>
                <label className="cmb-radio-label">
                  <input
                    type="radio"
                    name="cgbHeadLevel"
                    value="Single"
                    checked={headLevel === "Single"}
                    onChange={() => setHeadLevel("Single")}
                  />
                  Single
                </label>
              </div>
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

            <div className="cmb-right-footer-row">
              <div className="cmb-checks-inline">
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
                    checked={companyBased}
                    onChange={(e) => setCompanyBased(e.target.checked)}
                  />
                  Company Based
                </label>
              </div>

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
        </div>
      </fieldset>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Particulars</th>
              <th>Group</th>
              <th>Company</th>
              <th className="cmb-num">Opening</th>
              <th className="cmb-num">Debit</th>
              <th className="cmb-num">Credit</th>
              <th className="cmb-num">Closing</th>
              <th>Dr/Cr</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="cmb-empty-cell">
                  {loading ? "Loading group balances..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.code}</td>
                  <td>{r.head_name}</td>
                  <td>{r.group_name}</td>
                  <td>{r.company_name}</td>
                  <td className="cmb-num">{formatAmount(r.opening_balance)}</td>
                  <td className="cmb-num">{formatAmount(r.debit)}</td>
                  <td className="cmb-num">{formatAmount(r.credit)}</td>
                  <td className="cmb-num">{formatAmount(r.closing_balance)}</td>
                  <td>{r.balance_type}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Total Records: {rows.length}</span>
        <span>
          Debit: ₹ {formatAmount(totals.debit)} | Credit: ₹ {formatAmount(totals.credit)} | Closing: ₹ {formatAmount(totals.closing_balance)} {totals.balance_type || ""}
        </span>
      </div>
    </div>
  );
}
