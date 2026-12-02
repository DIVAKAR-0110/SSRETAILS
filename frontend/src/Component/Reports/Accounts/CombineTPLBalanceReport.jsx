import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  CompanyChecklistBox,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function CombineTPLBalanceReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [reportType, setReportType] = useState("Group"); // Group, Single
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [combineReport, setCombineReport] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [statementData, setStatementData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/combine-tpl-balance/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const compList = data.companies || [];
        setCompanies(compList);
        if (compList.length > 0) {
          setSelectedCompanies([compList[0].Name]);
        }
      })
      .catch((err) => console.error("Error loading Combine T_P_L lookups:", err));
  }, []);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    report_type: reportType,
    company_names: selectedCompanies,
    combine_report: combineReport,
  });

  const handleOk = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/combine-tpl-balance/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setStatementData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    downloadCombineCsv(
      "combine-tpl-balance",
      buildPayload(),
      "CombineTPLBalanceReport.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  const renderSection = (title, items, col1Label, col2Label) => (
    <div className="cmb-statement-card">
      <div className="cmb-statement-title">{title}</div>
      <table className="cmb-table">
        <thead>
          <tr>
            <th style={{ width: "60%" }}>Particulars</th>
            <th className="cmb-num" style={{ width: "20%" }}>{col1Label}</th>
            <th className="cmb-num" style={{ width: "20%" }}>{col2Label}</th>
          </tr>
        </thead>
        <tbody>
          {!items || items.length === 0 ? (
            <tr>
              <td colSpan={3} className="cmb-empty-cell">
                No entries recorded for this section.
              </td>
            </tr>
          ) : (
            items.map((item, idx) => (
              <tr key={idx}>
                <td>{item.particulars}</td>
                <td className="cmb-num">
                  {item.debit > 0 ? formatAmount(item.debit) : ""}
                </td>
                <td className="cmb-num">
                  {item.credit > 0 ? formatAmount(item.credit) : ""}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">
        COMBINE TRADING, PROFITORLOSS and BALANCESHEET REPORT
      </div>

      <div className="cmb-filter-fieldset">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "320px 360px 1fr",
            gap: "20px",
            alignItems: "start",
          }}
        >
          {/* Left Controls */}
          <div className="cmb-left-col">
            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
                From Date 1
              </label>
              <input
                type="date"
                className="cmb-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
                To Date 2
              </label>
              <input
                type="date"
                className="cmb-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="cmb-radio-box">
              <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
                Report TYpe
              </label>
              <div className="cmb-radio-group-frame">
                {["Group", "Single"].map((rt) => (
                  <label key={rt} className="cmb-radio-label">
                    <input
                      type="radio"
                      name="combineTplReportType"
                      value={rt}
                      checked={reportType === rt}
                      onChange={() => setReportType(rt)}
                    />
                    {rt}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Right Company Checklist & Buttons */}
          <div className="cmb-right-col">
            <div style={{ fontSize: "11px", fontWeight: 600 }}>CompanY</div>
            <CompanyChecklistBox
              companies={companies}
              selectedCompanies={selectedCompanies}
              onChange={setSelectedCompanies}
            />

            <label className="cmb-check-label">
              <input
                type="checkbox"
                checked={combineReport}
                onChange={(e) => setCombineReport(e.target.checked)}
              />
              <strong>Combine Report</strong>
            </label>

            <div className="cmb-actions-row" style={{ marginLeft: 0, justifyContent: "flex-start" }}>
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                onClick={handleOk}
                disabled={loading}
              >
                {loading ? "Loading..." : "OK"}
              </button>
              <button
                type="button"
                className="cmb-btn cmb-btn-red"
                onClick={handleClose}
              >
                Close
              </button>
              {statementData && (
                <>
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
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Statement Area */}
      <div className="cmb-statement-area">
        {statementData ? (
          <>
            <div className="cmb-summary-badges">
              <span>
                Gross Profit / (Loss): ₹ {formatAmount(statementData.gross_profit)}
              </span>
              <span
                style={{
                  color: statementData.net_profit >= 0 ? "#1e824c" : "#c0392b",
                }}
              >
                Net Profit / (Loss): ₹ {formatAmount(statementData.net_profit)}
              </span>
            </div>

            {renderSection(
              "Combined Trading Account",
              statementData.trading,
              "Debit (₹)",
              "Credit (₹)"
            )}
            {renderSection(
              "Combined Profit & Loss Account",
              statementData.profit_loss,
              "Debit / Expenses (₹)",
              "Credit / Incomes (₹)"
            )}
            {renderSection(
              "Combined Balance Sheet",
              statementData.balance_sheet,
              "Assets (₹)",
              "Liabilities (₹)"
            )}
          </>
        ) : (
          <div style={{ textAlign: "center", color: "#888", marginTop: "36px" }}>
            Select Date range, Report Type, and Companies, then click <strong>OK</strong> to view Combined Trading, Profit &amp; Loss, and Balance Sheet.
          </div>
        )}
      </div>
    </div>
  );
}
