import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function ChequeCancelReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [bankCode, setBankCode] = useState("");

  const [banks, setBanks] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/cheque-cancel/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setBanks(data.banks || []);
      })
      .catch((err) => console.error("Error loading Cheque Cancel lookups:", err));
  }, []);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    bank_code: bankCode ? parseInt(bankCode, 10) : null,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/cheque-cancel/filter/`, {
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
      <div className="cmb-report-header">CHEQUE CANCEL</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">Filtering Details</legend>
        <div
          className="cmb-left-col"
          style={{ maxWidth: "330px", marginTop: "4px" }}
        >
          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "74px", minWidth: "74px" }}>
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
            <label className="cmb-field-label" style={{ width: "74px", minWidth: "74px" }}>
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
            <label className="cmb-field-label" style={{ width: "74px", minWidth: "74px" }}>
              Bank
            </label>
            <select
              className="cmb-select"
              value={bankCode}
              onChange={(e) => setBankCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {banks.map((b) => (
                <option key={b.Code} value={b.Code}>
                  {b.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-actions-row" style={{ marginLeft: "78px", justifyContent: "flex-start", marginTop: "4px" }}>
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
              className="cmb-btn cmb-btn-red"
              onClick={handleClose}
            >
              Close
            </button>
          </div>
        </div>
      </fieldset>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>Entry No</th>
              <th>Entry Date</th>
              <th>Cheque No</th>
              <th>Cheque Date</th>
              <th>Supplier / Payee</th>
              <th>Bank</th>
              <th className="cmb-num">Amount</th>
              <th>Cancel Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="cmb-empty-cell">
                  {loading ? "Loading canceled cheques..." : "No canceled cheques found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.cheque_no}</td>
                  <td>{r.cheque_date}</td>
                  <td>{r.supplier_name}</td>
                  <td>{r.bank_name}</td>
                  <td className="cmb-num" style={{ fontWeight: "bold" }}>
                    {formatAmount(r.amount)}
                  </td>
                  <td>{r.cancel_date}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Canceled Cheques: {rows.length}</span>
        <span>
          Total Canceled Amount: ₹ {formatAmount(totalAmount)}
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            style={{ height: "20px", marginLeft: "10px", fontSize: "10.5px" }}
            onClick={() =>
              downloadCombineCsv(
                "cheque-cancel",
                buildPayload(),
                "ChequeCancelReport.csv"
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
