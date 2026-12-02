import React, { useState, useEffect } from "react";
import "./FinalAccountsReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function FinalAccountsReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-03-31");
  const [companyName, setCompanyName] = useState("");
  const [companies, setCompanies] = useState([]);

  // Checkboxes
  const [includeTrading, setIncludeTrading] = useState(true);
  const [includeProfitLoss, setIncludeProfitLoss] = useState(true);
  const [includeBalanceSheet, setIncludeBalanceSheet] = useState(true);

  // Radio
  const [reportType, setReportType] = useState("Group"); // Group, Single

  // Dropdown
  const [reportFormat, setReportFormat] = useState("L Format"); // L Format, T Format

  // Report Data
  const [statementData, setStatementData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/final-accounts/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.companies && data.companies.length > 0) {
          setCompanies(data.companies);
          setCompanyName(data.companies[0].CompanyName);
        }
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/final-accounts/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        include_trading: includeTrading,
        include_profit_loss: includeProfitLoss,
        include_balance_sheet: includeBalanceSheet,
        report_type: reportType,
        report_format: reportFormat,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setStatementData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error filtering report:", err);
        setLoading(false);
      });
  };

  const handleExportToXL = () => {
    fetch(`${API_BASE}/reports/final-accounts/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        include_trading: includeTrading,
        include_profit_loss: includeProfitLoss,
        include_balance_sheet: includeBalanceSheet,
        report_type: reportType,
        report_format: reportFormat,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "FinalAccountsReport.csv";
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
    <div className="final-accounts-container">
      <div className="final-accounts-header">
        <h2>Trading Profit & Loss And Balance Sheet Report</h2>
      </div>

      <div className="final-accounts-filter-panel">
        <div className="final-accounts-form-row">
          <label>From Date</label>
          <input
            type="date"
            className="final-accounts-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>

        <div className="final-accounts-form-row">
          <label>To Date</label>
          <input
            type="date"
            className="final-accounts-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>

        <div className="final-accounts-form-row">
          <label>Company</label>
          <select
            className="final-accounts-select"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          >
            <option value="">-- Select Company --</option>
            {companies.map((c, i) => (
              <option key={i} value={c.CompanyName}>
                {c.CompanyName}
              </option>
            ))}
          </select>
        </div>

        {/* Checkbox Group */}
        <div className="final-accounts-box-group">
          <label className="final-accounts-check-label">
            <input
              type="checkbox"
              checked={includeTrading}
              onChange={(e) => setIncludeTrading(e.target.checked)}
            />
            Trading
          </label>
          <label className="final-accounts-check-label">
            <input
              type="checkbox"
              checked={includeProfitLoss}
              onChange={(e) => setIncludeProfitLoss(e.target.checked)}
            />
            Profit & Loss
          </label>
          <label className="final-accounts-check-label">
            <input
              type="checkbox"
              checked={includeBalanceSheet}
              onChange={(e) => setIncludeBalanceSheet(e.target.checked)}
            />
            Balance Sheet
          </label>
        </div>

        {/* Radio Group: Report Type */}
        <div className="final-accounts-box-group-radio">
          <span style={{ fontSize: "11px", fontWeight: "bold" }}>Report Type:</span>
          <label className="final-accounts-radio-label">
            <input
              type="radio"
              name="reportType"
              value="Group"
              checked={reportType === "Group"}
              onChange={() => setReportType("Group")}
            />
            Group
          </label>
          <label className="final-accounts-radio-label">
            <input
              type="radio"
              name="reportType"
              value="Single"
              checked={reportType === "Single"}
              onChange={() => setReportType("Single")}
            />
            Single
          </label>
        </div>

        {/* Report Format */}
        <div className="final-accounts-form-row">
          <label>Report Format</label>
          <select
            className="final-accounts-select"
            value={reportFormat}
            onChange={(e) => setReportFormat(e.target.value)}
          >
            <option value="L Format">L Format</option>
            <option value="T Format">T Format</option>
          </select>
        </div>

        {/* Buttons */}
        <div className="final-accounts-actions">
          <button
            className="final-accounts-btn final-accounts-btn-green"
            onClick={handleView}
            disabled={loading}
          >
            {loading ? "Loading..." : "View"}
          </button>
          <button
            className="final-accounts-btn final-accounts-btn-green"
            onClick={handleExportToXL}
          >
            ExportToXL
          </button>
          <button
            className="final-accounts-btn final-accounts-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Statement Area */}
      <div className="final-accounts-statement-area">
        {statementData && (
          <div className="summary-badges">
            <span>
              Gross Profit / (Loss): ₹{" "}
              {Number(statementData.gross_profit || 0).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
              })}
            </span>
            <span style={{ color: statementData.net_profit >= 0 ? "#1e824c" : "#c0392b" }}>
              Net Profit / (Loss): ₹{" "}
              {Number(statementData.net_profit || 0).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
              })}
            </span>
          </div>
        )}

        {/* 1. Trading Account */}
        {includeTrading && statementData?.trading && (
          <div className="statement-card">
            <div className="statement-card-title">Trading Account for the Period</div>
            <table className="statement-table">
              <thead>
                <tr>
                  <th style={{ width: "60%" }}>Particulars</th>
                  <th style={{ width: "20%", textAlign: "right" }}>Debit (₹)</th>
                  <th style={{ width: "20%", textAlign: "right" }}>Credit (₹)</th>
                </tr>
              </thead>
              <tbody>
                {statementData.trading.map((item, idx) => (
                  <tr key={idx}>
                    <td>{item.particulars}</td>
                    <td className="statement-amount">
                      {item.debit > 0
                        ? item.debit.toLocaleString("en-IN", { minimumFractionDigits: 2 })
                        : ""}
                    </td>
                    <td className="statement-amount">
                      {item.credit > 0
                        ? item.credit.toLocaleString("en-IN", { minimumFractionDigits: 2 })
                        : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. Profit & Loss Account */}
        {includeProfitLoss && statementData?.profit_loss && (
          <div className="statement-card">
            <div className="statement-card-title">Profit & Loss Account for the Period</div>
            <table className="statement-table">
              <thead>
                <tr>
                  <th style={{ width: "60%" }}>Particulars</th>
                  <th style={{ width: "20%", textAlign: "right" }}>Debit / Expenses (₹)</th>
                  <th style={{ width: "20%", textAlign: "right" }}>Credit / Incomes (₹)</th>
                </tr>
              </thead>
              <tbody>
                {statementData.profit_loss.map((item, idx) => (
                  <tr key={idx}>
                    <td>{item.particulars}</td>
                    <td className="statement-amount">
                      {item.debit > 0
                        ? item.debit.toLocaleString("en-IN", { minimumFractionDigits: 2 })
                        : ""}
                    </td>
                    <td className="statement-amount">
                      {item.credit > 0
                        ? item.credit.toLocaleString("en-IN", { minimumFractionDigits: 2 })
                        : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. Balance Sheet */}
        {includeBalanceSheet && statementData?.balance_sheet && (
          <div className="statement-card">
            <div className="statement-card-title">Balance Sheet As At Period End</div>
            <table className="statement-table">
              <thead>
                <tr>
                  <th style={{ width: "60%" }}>Liabilities & Assets</th>
                  <th style={{ width: "20%", textAlign: "right" }}>Assets (₹)</th>
                  <th style={{ width: "20%", textAlign: "right" }}>Liabilities (₹)</th>
                </tr>
              </thead>
              <tbody>
                {statementData.balance_sheet.map((item, idx) => (
                  <tr key={idx}>
                    <td>{item.particulars}</td>
                    <td className="statement-amount">
                      {item.side === "Assets" && item.debit > 0
                        ? item.debit.toLocaleString("en-IN", { minimumFractionDigits: 2 })
                        : ""}
                    </td>
                    <td className="statement-amount">
                      {item.side === "Liabilities" && item.credit > 0
                        ? item.credit.toLocaleString("en-IN", { minimumFractionDigits: 2 })
                        : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
