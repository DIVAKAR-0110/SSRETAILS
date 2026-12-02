import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function PeriodAnalysisBase({
  legendText,
  endpoint,
  csvFilename,
  periodColumnHeader,
  defaultFromDate = "2025-04-01",
  defaultToDate = "2026-12-01",
  exportFirst = false,
  showDrillHint = false,
  onDrillToDaywise,
  onClose,
  onExit,
}) {
  const [fromDate, setFromDate] = useState(defaultFromDate);
  const [toDate, setToDate] = useState(defaultToDate);
  const [companyName, setCompanyName] = useState("");
  const [transactionHeadCode, setTransactionHeadCode] = useState("");

  const [companies, setCompanies] = useState([]);
  const [heads, setHeads] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ debit: 0, credit: 0, closing_balance: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/${endpoint}/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setCompanies(data.companies || []);
        setHeads(data.heads || []);
      })
      .catch((err) => console.error(`Error loading ${endpoint} lookups:`, err));
  }, [endpoint]);

  useEffect(() => {
    if (!showDrillHint || !onDrillToDaywise) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "F2") {
        e.preventDefault();
        onDrillToDaywise();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showDrillHint, onDrillToDaywise]);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    company_name: companyName,
    transaction_head_code: transactionHeadCode ? parseInt(transactionHeadCode, 10) : null,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/${endpoint}/filter/`, {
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

  const handleExport = () => {
    downloadCombineCsv(endpoint, buildPayload(), csvFilename).catch((err) =>
      console.error("Export error:", err)
    );
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  const gridViewBtn = (
    <button
      key="grid"
      type="button"
      className="cmb-btn cmb-btn-green"
      onClick={handleGridView}
      disabled={loading}
    >
      {loading ? "Loading..." : "Grid View"}
    </button>
  );
  const printBtn = (
    <button
      key="print"
      type="button"
      className="cmb-btn cmb-btn-green"
      onClick={() => window.print()}
    >
      Print
    </button>
  );
  const exportBtn = (
    <button
      key="export"
      type="button"
      className="cmb-btn cmb-btn-green"
      onClick={handleExport}
    >
      ExportToExcel
    </button>
  );
  const closeBtn = (
    <button
      key="close"
      type="button"
      className="cmb-btn cmb-btn-red"
      onClick={handleClose}
    >
      Close
    </button>
  );

  return (
    <div className="cmb-report-container">
      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">{legendText}</legend>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "330px 380px",
            gap: "6px 16px",
            marginTop: "4px",
          }}
        >
          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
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
            <label className="cmb-field-label" style={{ width: "106px", minWidth: "106px" }}>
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
            <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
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
            <label className="cmb-field-label" style={{ width: "106px", minWidth: "106px" }}>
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
          style={{ marginTop: "8px", marginLeft: "346px", justifyContent: "flex-start" }}
        >
          {exportFirst
            ? [gridViewBtn, exportBtn, printBtn, closeBtn]
            : [gridViewBtn, printBtn, exportBtn, closeBtn]}
        </div>
      </fieldset>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th style={{ width: "20%" }}>{periodColumnHeader}</th>
              <th className="cmb-num" style={{ width: "20%" }}>Opening Balance</th>
              <th className="cmb-num" style={{ width: "20%" }}>Debit</th>
              <th className="cmb-num" style={{ width: "20%" }}>Credit</th>
              <th className="cmb-num" style={{ width: "20%" }}>Closing Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="cmb-empty-cell">
                  {loading ? "Loading analysis..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr
                  key={idx}
                  onDoubleClick={() => showDrillHint && onDrillToDaywise && onDrillToDaywise()}
                  style={{ cursor: showDrillHint ? "pointer" : "default" }}
                >
                  <td>{r.period}</td>
                  <td className="cmb-num">{formatAmount(r.opening_balance)}</td>
                  <td className="cmb-num">{formatAmount(r.debit)}</td>
                  <td className="cmb-num">{formatAmount(r.credit)}</td>
                  <td className="cmb-num" style={{ fontWeight: "bold" }}>
                    {formatAmount(r.closing_balance)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Totals footer matching Images 1-3 */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "40% 20% 20% 20%",
          backgroundColor: "#ece6da",
          border: "1px solid #c8c0b0",
          borderTop: "none",
          padding: "4px 8px",
          fontSize: "11px",
          fontWeight: 700,
        }}
      >
        <span>Total Records: {rows.length}</span>
        <span className="cmb-num" style={{ paddingRight: "8px" }}>
          {formatAmount(totals.debit)}
        </span>
        <span className="cmb-num" style={{ paddingRight: "8px" }}>
          {formatAmount(totals.credit)}
        </span>
        <span className="cmb-num" style={{ paddingRight: "8px" }}>
          {formatAmount(totals.closing_balance)}
        </span>
      </div>

      {showDrillHint && (
        <div
          style={{
            color: "#0000cd",
            fontWeight: "bold",
            fontSize: "11px",
            marginTop: "4px",
            cursor: "pointer",
          }}
          onClick={() => onDrillToDaywise && onDrillToDaywise()}
        >
          Double Click / F2 For Daywise Statement
        </div>
      )}
    </div>
  );
}
