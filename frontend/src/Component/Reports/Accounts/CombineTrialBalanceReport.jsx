import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  CompanyChecklistBox,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function CombineTrialBalanceReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [balanceType, setBalanceType] = useState("Opening Balance"); // Opening Balance, Closing Balance
  const [headLevel, setHeadLevel] = useState("Ledgerwise"); // Ledgerwise, Groupwise, Summary, Single
  const [selectedCompanies, setSelectedCompanies] = useState([]);

  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/combine-trial-balance/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const compList = data.companies || [];
        setCompanies(compList);
        if (compList.length > 0) {
          setSelectedCompanies([compList[0].Name]);
        }
      })
      .catch((err) => console.error("Error loading Combine Trial Balance lookups:", err));
  }, []);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    balance_type: balanceType,
    head_level: headLevel,
    company_names: selectedCompanies,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/combine-trial-balance/filter/`, {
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
      "combine-trial-balance",
      buildPayload(),
      "CombineTrialBalanceReport.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">COMBINE TRIAL BALANCE REPORT</div>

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

            <div className="cmb-radio-box">
              <label className="cmb-field-label">Balance Type</label>
              <div className="cmb-radio-group-frame">
                {["Opening Balance", "Closing Balance"].map((bt) => (
                  <label key={bt} className="cmb-radio-label">
                    <input
                      type="radio"
                      name="ctbBalanceType"
                      value={bt}
                      checked={balanceType === bt}
                      onChange={() => setBalanceType(bt)}
                    />
                    {bt}
                  </label>
                ))}
              </div>
            </div>

            <div className="cmb-radio-box">
              <label className="cmb-field-label">Head Level</label>
              <div className="cmb-radio-group-frame">
                {["Ledgerwise", "Groupwise", "Summary", "Single"].map((hl) => (
                  <label key={hl} className="cmb-radio-label">
                    <input
                      type="radio"
                      name="ctbHeadLevel"
                      value={hl}
                      checked={headLevel === hl}
                      onChange={() => setHeadLevel(hl)}
                    />
                    {hl}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Right Company Checklist & Buttons */}
          <div className="cmb-right-col">
            <CompanyChecklistBox
              companies={companies}
              selectedCompanies={selectedCompanies}
              onChange={setSelectedCompanies}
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
              <th>Code</th>
              <th>Particulars</th>
              <th>Group</th>
              <th>Company</th>
              <th className="cmb-num">Opening Dr</th>
              <th className="cmb-num">Opening Cr</th>
              <th className="cmb-num">Period Dr</th>
              <th className="cmb-num">Period Cr</th>
              <th className="cmb-num">Closing Dr</th>
              <th className="cmb-num">Closing Cr</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="cmb-empty-cell">
                  {loading ? "Loading combined trial balance..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.code}</td>
                  <td>{r.particulars}</td>
                  <td>{r.group_name}</td>
                  <td>{r.company_name}</td>
                  <td className="cmb-num">{formatAmount(r.opening_debit)}</td>
                  <td className="cmb-num">{formatAmount(r.opening_credit)}</td>
                  <td className="cmb-num">{formatAmount(r.period_debit)}</td>
                  <td className="cmb-num">{formatAmount(r.period_credit)}</td>
                  <td className="cmb-num">{formatAmount(r.closing_debit)}</td>
                  <td className="cmb-num">{formatAmount(r.closing_credit)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Total Records: {rows.length}</span>
        <span>
          Open (Dr/Cr): ₹ {formatAmount(totals.open_dr)} / ₹ {formatAmount(totals.open_cr)} | Close (Dr/Cr): ₹ {formatAmount(totals.closing_dr)} / ₹ {formatAmount(totals.closing_cr)}
        </span>
      </div>
    </div>
  );
}
