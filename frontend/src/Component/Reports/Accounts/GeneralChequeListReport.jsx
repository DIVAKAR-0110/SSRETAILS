import React, { useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function GeneralChequeListReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [rows, setRows] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/general-cheque-list/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalAmount(data.total_amount || 0);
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
      <div className="cmb-report-header">GENERAL CHEQUE PRINTING</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">Filtering Details</legend>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "24px",
            marginTop: "4px",
            flexWrap: "wrap",
          }}
        >
          <div className="cmb-left-col" style={{ width: "340px" }}>
            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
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
          </div>

          <div className="cmb-actions-row" style={{ marginLeft: 0 }}>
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
              onClick={handleGridView}
              disabled={loading}
            >
              {loading ? "Loading..." : "Grid View"}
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
      </fieldset>

      <div
        style={{
          backgroundColor: "#eee8dc",
          border: "1px solid #c8c0b0",
          borderBottom: "none",
          padding: "3px 8px",
          fontSize: "10.5px",
          color: "#666",
        }}
      >
        Drag a column header here to group by that column
      </div>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>Name</th>
              <th className="cmb-num">Cheque Amount</th>
              <th>Cheque Date</th>
              <th>Created By</th>
              <th>Created On</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="cmb-empty-cell">
                  {loading ? "Loading general cheques..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.name}</td>
                  <td className="cmb-num">{formatAmount(r.cheque_amount)}</td>
                  <td>{r.cheque_date}</td>
                  <td>{r.created_by}</td>
                  <td>{r.created_on}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Total Records: {rows.length}</span>
        <span>
          Total Amount: ₹ {formatAmount(totalAmount)}{" "}
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            style={{ height: "20px", marginLeft: "10px", fontSize: "10.5px" }}
            onClick={() =>
              downloadCombineCsv(
                "general-cheque-list",
                buildPayload(),
                "GeneralChequeListReport.csv"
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
