import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function SupplierPaymentSlipPrintReport({ onClose, onExit }) {
  const [filterType, setFilterType] = useState("Entry No"); // Entry No, Bank
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [companyCode, setCompanyCode] = useState("");
  const [fromEntryNo, setFromEntryNo] = useState("");
  const [toEntryNo, setToEntryNo] = useState("");
  const [useFilter, setUseFilter] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [entryNos, setEntryNos] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalPaid, setTotalPaid] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/supplier-payment-slip/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setCompanies(data.companies || []);
        setEntryNos(data.entry_nos || []);
      })
      .catch((err) => console.error("Error loading Payment Slip lookups:", err));
  }, []);

  const buildPayload = () => ({
    filter_type: filterType,
    from_date: fromDate || null,
    to_date: toDate || null,
    company_code: companyCode ? parseInt(companyCode, 10) : null,
    from_entry_no: fromEntryNo,
    to_entry_no: toEntryNo,
    use_filter: useFilter,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/supplier-payment-slip/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalPaid(data.total_paid || 0);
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
      <div className="cmb-report-header">SUPPLIER PAYMENT SLIP PRINT</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">Filtering Details</legend>
        <div className="cmb-left-col" style={{ maxWidth: "320px", marginTop: "4px" }}>
          <div className="cmb-radio-box">
            <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
              Filter Type
            </label>
            <div className="cmb-radio-group-frame" style={{ gap: "20px", padding: "3px 10px" }}>
              {["Entry No", "Bank"].map((ft) => (
                <label key={ft} className="cmb-radio-label">
                  <input
                    type="radio"
                    name="slipFilterType"
                    value={ft}
                    checked={filterType === ft}
                    onChange={() => setFilterType(ft)}
                  />
                  {ft}
                </label>
              ))}
            </div>
          </div>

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
            <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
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

          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
              From EntryNo:
            </label>
            <select
              className="cmb-select"
              value={fromEntryNo}
              onChange={(e) => setFromEntryNo(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {entryNos.map((en) => (
                <option key={en} value={en}>
                  {en}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "86px", minWidth: "86px" }}>
              To Entry No:
            </label>
            <select
              className="cmb-select"
              value={toEntryNo}
              onChange={(e) => setToEntryNo(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {entryNos.map((en) => (
                <option key={en} value={en}>
                  {en}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row" style={{ gap: "10px", marginTop: "4px" }}>
            <label className="cmb-check-label">
              <input
                type="checkbox"
                checked={useFilter}
                onChange={(e) => setUseFilter(e.target.checked)}
              />
              Filter
            </label>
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
              <th>Inv No</th>
              <th>Inv Date</th>
              <th className="cmb-num">Inv Amount</th>
              <th className="cmb-num">Paid Amount</th>
              <th>Cheque No</th>
              <th>Bank</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="cmb-empty-cell">
                  {loading ? "Loading payment slips..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.company_name}</td>
                  <td>{r.supplier_name}</td>
                  <td>{r.inv_no}</td>
                  <td>{r.inv_date}</td>
                  <td className="cmb-num">{formatAmount(r.inv_amount)}</td>
                  <td className="cmb-num">{formatAmount(r.paid_amount)}</td>
                  <td>{r.cheque_no}</td>
                  <td>{r.bank_name}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Total Records: {rows.length}</span>
        <span>
          Total Paid: ₹ {formatAmount(totalPaid)}
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            style={{ height: "20px", marginLeft: "10px", fontSize: "10.5px" }}
            onClick={() =>
              downloadCombineCsv(
                "supplier-payment-slip",
                buildPayload(),
                "SupplierPaymentSlipPrint.csv"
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
