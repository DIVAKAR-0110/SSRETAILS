import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function SupplierPaymentDetailsReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [companyCode, setCompanyCode] = useState("");
  const [lookup, setLookup] = useState("");
  const [transactionHeadCode, setTransactionHeadCode] = useState("");
  const [onlyCheque, setOnlyCheque] = useState(true);
  const [bankCheque, setBankCheque] = useState(true);

  const [companies, setCompanies] = useState([]);
  const [lookupsList, setLookupsList] = useState([]);
  const [heads, setHeads] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/supplier-payment-details/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setCompanies(data.companies || []);
        setLookupsList(data.lookups || []);
        setHeads(data.heads || []);
      })
      .catch((err) => console.error("Error loading Payment Details lookups:", err));
  }, []);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    company_code: companyCode ? parseInt(companyCode, 10) : null,
    lookup,
    transaction_head_code: transactionHeadCode ? parseInt(transactionHeadCode, 10) : null,
    only_cheque: onlyCheque,
    bank_cheque: bankCheque,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/supplier-payment-details/filter/`, {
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
      <div className="cmb-report-header">SUPPLIER PAYMENT DETAILS</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">Filtering Details</legend>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            maxWidth: "560px",
            marginTop: "4px",
          }}
        >
          <div className="cmb-field-row" style={{ maxWidth: "330px" }}>
            <label className="cmb-field-label" style={{ width: "106px", minWidth: "106px" }}>
              From Date
            </label>
            <input
              type="date"
              className="cmb-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="cmb-field-row" style={{ maxWidth: "330px" }}>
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

          <div className="cmb-field-row" style={{ maxWidth: "330px" }}>
            <label className="cmb-field-label" style={{ width: "106px", minWidth: "106px" }}>
              Company
            </label>
            <select
              className="cmb-select"
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {companies.map((c) => (
                <option key={c.Code} value={c.Code}>
                  {c.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row" style={{ maxWidth: "330px" }}>
            <label className="cmb-field-label" style={{ width: "106px", minWidth: "106px" }}>
              Look Up
            </label>
            <select
              className="cmb-select"
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {lookupsList.map((lk) => (
                <option key={lk} value={lk}>
                  {lk}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row" style={{ gap: "12px" }}>
            <label className="cmb-field-label" style={{ width: "106px", minWidth: "106px" }}>
              Transaction Head
            </label>
            <select
              className="cmb-select"
              style={{ maxWidth: "212px" }}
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

            <label className="cmb-check-label">
              <input
                type="checkbox"
                checked={onlyCheque}
                onChange={(e) => setOnlyCheque(e.target.checked)}
              />
              Only Cheque
            </label>
            <label className="cmb-check-label">
              <input
                type="checkbox"
                checked={bankCheque}
                onChange={(e) => setBankCheque(e.target.checked)}
              />
              Bank Cheque
            </label>
          </div>

          <div className="cmb-actions-row" style={{ marginLeft: 0, justifyContent: "flex-start", marginTop: "4px" }}>
            <button
              type="button"
              className="cmb-btn cmb-btn-green"
              onClick={handleGridView}
              disabled={loading}
            >
              {loading ? "Loading..." : "GridView"}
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

      <div style={{ fontSize: "11px", fontWeight: 600, marginBottom: "4px" }}>
        Payment Details
      </div>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>Entry No</th>
              <th>Entry Date</th>
              <th>Company</th>
              <th>Supplier</th>
              <th>Look Up</th>
              <th>Transaction Head</th>
              <th>Pay Mode</th>
              <th>Cheque No</th>
              <th>Cheque Date</th>
              <th>Bank</th>
              <th className="cmb-num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={11} className="cmb-empty-cell">
                  {loading ? "Loading payment details..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.company_name}</td>
                  <td>{r.supplier_name}</td>
                  <td>{r.lookup}</td>
                  <td>{r.transaction_head}</td>
                  <td>{r.pay_mode}</td>
                  <td>{r.cheque_no}</td>
                  <td>{r.cheque_date}</td>
                  <td>{r.bank_name}</td>
                  <td className="cmb-num" style={{ fontWeight: "bold" }}>
                    {formatAmount(r.amount)}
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
          Total Amount: ₹ {formatAmount(totalAmount)}
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            style={{ height: "20px", marginLeft: "10px", fontSize: "10.5px" }}
            onClick={() =>
              downloadCombineCsv(
                "supplier-payment-details",
                buildPayload(),
                "SupplierPaymentDetails.csv"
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
