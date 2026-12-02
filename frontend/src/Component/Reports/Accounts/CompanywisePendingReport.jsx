import React, { useCallback, useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function CompanywisePendingReport({ onClose, onExit }) {
  const [asOfDate, setAsOfDate] = useState("2026-12-01");
  const [option, setOption] = useState("Supplier"); // Supplier, Other Creditors
  const [chequeOption, setChequeOption] = useState("IsAllCheque"); // IsAllCheque, PassedChequeOnly
  const [areaWise, setAreaWise] = useState(false);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ ac_wise: 0, bill_wise: 0 });
  const [loading, setLoading] = useState(false);

  const buildPayload = useCallback(
    (overrideAreaWise = areaWise) => ({
      as_of_date: asOfDate || null,
      option,
      cheque_option: chequeOption,
      area_wise: overrideAreaWise,
    }),
    [asOfDate, option, chequeOption, areaWise]
  );

  const handleProcess = useCallback(
    (overrideAreaWise = areaWise) => {
      setLoading(true);
      fetch(`${API_BASE}/reports/companywise-pending/filter/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload(overrideAreaWise)),
      })
        .then((res) => res.json())
        .then((data) => {
          setRows(data.rows || []);
          setTotals(data.totals || { ac_wise: 0, bill_wise: 0 });
          setLoading(false);
        })
        .catch((err) => {
          console.error("Process error:", err);
          setLoading(false);
        });
    },
    [areaWise, buildPayload]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "F2") {
        e.preventDefault();
        handleProcess(areaWise);
      } else if (e.key === "F3") {
        e.preventDefault();
        const nextArea = !areaWise;
        setAreaWise(nextArea);
        handleProcess(nextArea);
      } else if (e.key === "F6") {
        e.preventDefault();
        window.print();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [areaWise, handleProcess]);

  const handleExport = () => {
    downloadCombineCsv(
      "companywise-pending",
      buildPayload(),
      "CompanywisePendingReport.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">COMPANYWISE PENDING</div>

      <div className="cmb-filter-fieldset">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "480px 1fr",
            gap: "12px 24px",
            alignItems: "start",
          }}
        >
          <div className="cmb-left-col">
            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
                Date
              </label>
              <input
                type="date"
                className="cmb-input"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
              />
            </div>

            <div className="cmb-radio-box">
              <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
                Option
              </label>
              <div
                className="cmb-radio-group-frame"
                style={{ flexDirection: "column", alignItems: "flex-start", gap: "4px", padding: "5px 10px" }}
              >
                {["Supplier", "Other Creditors"].map((opt) => (
                  <label key={opt} className="cmb-radio-label">
                    <input
                      type="radio"
                      name="cmpOption"
                      value={opt}
                      checked={option === opt}
                      onChange={() => setOption(opt)}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>

            <div className="cmb-radio-box">
              <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
                Cheque Option
              </label>
              <div
                className="cmb-radio-group-frame"
                style={{ flexDirection: "column", alignItems: "flex-start", gap: "4px", padding: "5px 10px" }}
              >
                {["IsAllCheque", "PassedChequeOnly"].map((co) => (
                  <label key={co} className="cmb-radio-label">
                    <input
                      type="radio"
                      name="cmpChequeOption"
                      value={co}
                      checked={chequeOption === co}
                      onChange={() => setChequeOption(co)}
                    />
                    {co}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "2px" }}>
            <div style={{ color: "#0000cd", fontWeight: "bold", fontSize: "11px" }}>
              F2-&gt;Process,F3-&gt;AreaWise,
              <br />
              F6-&gt;Print
            </div>
            <div className="cmb-actions-row" style={{ marginLeft: 0, justifyContent: "flex-start" }}>
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                onClick={() => handleProcess(areaWise)}
                disabled={loading}
              >
                {loading ? "Processing..." : "F2 Process"}
              </button>
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                onClick={() => {
                  const next = !areaWise;
                  setAreaWise(next);
                  handleProcess(next);
                }}
              >
                {areaWise ? "F3 AreaWise: ON" : "F3 AreaWise"}
              </button>
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                onClick={() => window.print()}
              >
                F6 Print
              </button>
            </div>
          </div>
        </div>
      </div>

      <div style={{ fontSize: "11px", fontWeight: 600, marginBottom: "4px" }}>
        Company List
      </div>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th style={{ width: "42%" }}>Company</th>
              <th className="cmb-num" style={{ width: "29%" }}>A/C Wise</th>
              <th className="cmb-num" style={{ width: "29%" }}>Bill Wise</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={3} className="cmb-empty-cell">
                  {loading
                    ? "Processing companywise balances..."
                    : "Press F2 or click 'F2 Process' to load Companywise Pending totals."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.company_name}</td>
                  <td className="cmb-num">{formatAmount(r.ac_wise)}</td>
                  <td className="cmb-num">{formatAmount(r.bill_wise)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom Total Row + ExportToXL & Close matching Image 4 */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "42% 29% 29%",
          backgroundColor: "#ece6da",
          border: "1px solid #c8c0b0",
          borderTop: "none",
          padding: "4px 8px",
          fontSize: "11px",
          fontWeight: 700,
        }}
      >
        <span>Total Companies: {rows.length}</span>
        <span className="cmb-num" style={{ paddingRight: "8px" }}>
          {formatAmount(totals.ac_wise)}
        </span>
        <span className="cmb-num" style={{ paddingRight: "8px" }}>
          {formatAmount(totals.bill_wise)}
        </span>
      </div>

      <div className="cmb-actions-row" style={{ marginTop: "8px" }}>
        <button
          type="button"
          className="cmb-btn cmb-btn-green"
          onClick={handleExport}
        >
          ExportToXL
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
  );
}
