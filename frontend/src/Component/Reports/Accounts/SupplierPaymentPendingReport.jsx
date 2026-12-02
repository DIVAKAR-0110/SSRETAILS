import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function SupplierPaymentPendingReport({ onClose, onExit }) {
  const [toDate, setToDate] = useState("2026-12-01");
  const [companyCode, setCompanyCode] = useState("");
  const [cityCode, setCityCode] = useState("");
  const [accNo, setAccNo] = useState("");
  const [supplierCode, setSupplierCode] = useState("");
  const [agingFrom, setAgingFrom] = useState(0);
  const [agingTo, setAgingTo] = useState(0);
  const [dateFilter, setDateFilter] = useState("Credit Date"); // Inv Date, Entry Date, Credit Date
  const [billFilter, setBillFilter] = useState("Purchase Bill"); // Purchase Bill, All

  const [companies, setCompanies] = useState([]);
  const [cities, setCities] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [accNos, setAccNos] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/supplier-payment-pending/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setCompanies(data.companies || []);
        setCities(data.cities || []);
        setSuppliers(data.suppliers || []);
        setAccNos(data.acc_nos || []);
      })
      .catch((err) => console.error("Error loading Payment Pending lookups:", err));
  }, []);

  const buildPayload = () => ({
    to_date: toDate || null,
    company_code: companyCode ? parseInt(companyCode, 10) : null,
    city_code: cityCode ? parseInt(cityCode, 10) : null,
    acc_no: accNo,
    supplier_code: supplierCode ? parseInt(supplierCode, 10) : null,
    aging_from: parseInt(agingFrom || 0, 10) || 0,
    aging_to: parseInt(agingTo || 0, 10) || 0,
    date_filter: dateFilter,
    bill_filter: billFilter,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/supplier-payment-pending/filter/`, {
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
      "supplier-payment-pending",
      buildPayload(),
      "SupplierPaymentPending.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">SUPPLIER PAYMENT PENDING</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">Filtering Details</legend>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "290px 260px 300px",
            gap: "8px 16px",
            alignItems: "start",
            marginTop: "4px",
          }}
        >
          {/* Col 1 */}
          <div className="cmb-left-col">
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
              <label className="cmb-field-label" style={{ width: "74px", minWidth: "74px" }}>
                City Name
              </label>
              <select
                className="cmb-select"
                value={cityCode}
                onChange={(e) => setCityCode(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {cities.map((c) => (
                  <option key={c.Code} value={c.Code}>
                    {c.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "74px", minWidth: "74px" }}>
                Acc.No
              </label>
              <select
                className="cmb-select"
                value={accNo}
                onChange={(e) => setAccNo(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {accNos.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Col 2 */}
          <div className="cmb-left-col">
            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "54px", minWidth: "54px" }}>
                Supplier
              </label>
              <select
                className="cmb-select"
                value={supplierCode}
                onChange={(e) => setSupplierCode(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>
                    {s.Name}
                  </option>
                ))}
              </select>
            </div>

            <fieldset
              style={{
                border: "1px solid #d0c8b8",
                padding: "6px 8px",
                margin: 0,
                backgroundColor: "#fdfcf9",
              }}
            >
              <legend style={{ fontSize: "10.5px", fontWeight: 600 }}>Aging:</legend>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "11px" }}>From</span>
                <input
                  type="number"
                  min={0}
                  className="cmb-input"
                  style={{ width: "68px", textAlign: "right" }}
                  value={agingFrom}
                  onChange={(e) => setAgingFrom(e.target.value)}
                />
                <span style={{ fontSize: "11px" }}>To</span>
                <input
                  type="number"
                  min={0}
                  className="cmb-input"
                  style={{ width: "68px", textAlign: "right" }}
                  value={agingTo}
                  onChange={(e) => setAgingTo(e.target.value)}
                />
              </div>
            </fieldset>
          </div>

          {/* Col 3 */}
          <div className="cmb-left-col">
            <div className="cmb-radio-box">
              <label className="cmb-field-label" style={{ width: "44px", minWidth: "44px" }}>
                Filter :
              </label>
              <div className="cmb-radio-group-frame" style={{ gap: "10px", padding: "5px 8px" }}>
                {["Inv Date", "Entry Date", "Credit Date"].map((df) => (
                  <label key={df} className="cmb-radio-label">
                    <input
                      type="radio"
                      name="sppDateFilter"
                      value={df}
                      checked={dateFilter === df}
                      onChange={() => setDateFilter(df)}
                    />
                    {df}
                  </label>
                ))}
              </div>
            </div>

            <div className="cmb-radio-box">
              <label className="cmb-field-label" style={{ width: "44px", minWidth: "44px" }}>
                Filter :
              </label>
              <div className="cmb-radio-group-frame" style={{ gap: "18px", padding: "5px 8px" }}>
                {["Purchase Bill", "All"].map((bf) => (
                  <label key={bf} className="cmb-radio-label">
                    <input
                      type="radio"
                      name="sppBillFilter"
                      value={bf}
                      checked={billFilter === bf}
                      onChange={() => setBillFilter(bf)}
                    />
                    {bf}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="cmb-actions-row" style={{ marginTop: "8px", marginLeft: "78px", justifyContent: "flex-start" }}>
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
              <th>Company</th>
              <th>Supplier</th>
              <th>City</th>
              <th>Acc No</th>
              <th>Entry No</th>
              <th>Entry Date</th>
              <th>Inv No</th>
              <th>Inv Date</th>
              <th className="cmb-num">Credit Days</th>
              <th className="cmb-num">Aging Days</th>
              <th className="cmb-num">Bill Amount</th>
              <th className="cmb-num">Paid Amount</th>
              <th className="cmb-num">Pending Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={13} className="cmb-empty-cell">
                  {loading ? "Loading pending balances..." : "No pending bills found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.company_name}</td>
                  <td>{r.supplier_name}</td>
                  <td>{r.city_name}</td>
                  <td>{r.acc_no}</td>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.inv_no}</td>
                  <td>{r.inv_date}</td>
                  <td className="cmb-num">{r.credit_days}</td>
                  <td className="cmb-num">{r.aging_days}</td>
                  <td className="cmb-num">{formatAmount(r.bill_amount)}</td>
                  <td className="cmb-num">{formatAmount(r.paid_amount)}</td>
                  <td className="cmb-num" style={{ fontWeight: "bold" }}>
                    {formatAmount(r.balance_amount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Total Pending Records: {rows.length}</span>
        <span>
          Bill Amt: ₹ {formatAmount(totals.bill_amount)} | Paid Amt: ₹ {formatAmount(totals.paid_amount)} | Pending Balance: ₹ {formatAmount(totals.balance_amount)}
        </span>
      </div>
    </div>
  );
}
