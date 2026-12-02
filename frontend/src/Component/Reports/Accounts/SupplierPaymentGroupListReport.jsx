import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function SupplierPaymentGroupListReport({ onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [companyCode, setCompanyCode] = useState("");

  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalPaid, setTotalPaid] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/supplier-payment-group-list/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setCompanies(data.companies || []);
      })
      .catch((err) => console.error("Error loading Group List lookups:", err));
  }, []);

  const buildPayload = () => ({
    from_date: fromDate || null,
    to_date: toDate || null,
    company_code: companyCode ? parseInt(companyCode, 10) : null,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/supplier-payment-group-list/filter/`, {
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
      <div className="cmb-report-header">SUPPLIER GROUP LIST PRINT</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">Filtering Details</legend>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "320px 340px 1fr",
            gap: "8px 16px",
            alignItems: "center",
            marginTop: "4px",
          }}
        >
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
            <label className="cmb-field-label" style={{ width: "74px", minWidth: "74px" }}>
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

          <div />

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

          <div className="cmb-actions-row" style={{ marginLeft: 0, justifyContent: "flex-start" }}>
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
        Supplier Payment Group List
      </div>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>Group Name</th>
              <th>Supplier Name</th>
              <th>Company</th>
              <th className="cmb-num">Payments</th>
              <th className="cmb-num">Advance Amt</th>
              <th className="cmb-num">Add/Less</th>
              <th className="cmb-num">Tax Amt</th>
              <th className="cmb-num">Paid Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="cmb-empty-cell">
                  {loading ? "Loading group payment list..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.group_name}</td>
                  <td>{r.supplier_name}</td>
                  <td>{r.company_name}</td>
                  <td className="cmb-num">{r.payment_count}</td>
                  <td className="cmb-num">{formatAmount(r.advance_amount)}</td>
                  <td className="cmb-num">{formatAmount(r.add_less_amount)}</td>
                  <td className="cmb-num">{formatAmount(r.tax_amount)}</td>
                  <td className="cmb-num" style={{ fontWeight: "bold" }}>
                    {formatAmount(r.paid_amount)}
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
          Total Paid: ₹ {formatAmount(totalPaid)}
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            style={{ height: "20px", marginLeft: "10px", fontSize: "10.5px" }}
            onClick={() =>
              downloadCombineCsv(
                "supplier-payment-group-list",
                buildPayload(),
                "SupplierPaymentGroupList.csv"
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
