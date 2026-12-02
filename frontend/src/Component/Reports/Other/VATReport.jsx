import React, { useState, useEffect } from "react";
import "./VATReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function VATReport({ adminId, onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("vat1"); // vat1, vat2
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-31");
  const [locationCode, setLocationCode] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [groupHeadCode, setGroupHeadCode] = useState("");
  const [reportType, setReportType] = useState("Annex_I (Purchase)");
  const [taxOnly, setTaxOnly] = useState(true);

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [groupHeads, setGroupHeads] = useState([]);

  const [vat1Rows, setVat1Rows] = useState([]);
  const [vat2Rows, setVat2Rows] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalTaxable, setTotalTaxable] = useState("0.00");
  const [totalTax, setTotalTax] = useState("0.00");
  const [totalBillAmount, setTotalBillAmount] = useState("0.00");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/vat-report/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies && data.companies.length > 0) {
          setCompanies(data.companies);
          setCompanyName(data.companies[0].CompanyName);
        }
        if (data.group_heads) setGroupHeads(data.group_heads);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/vat-report/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_name: companyName,
        group_head_code: groupHeadCode ? parseInt(groupHeadCode) : null,
        report_type: reportType,
        tax_only: taxOnly,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setVat1Rows(data.vat1_rows || []);
        setVat2Rows(data.vat2_ledger_rows || []);
        setTotalRecords(data.total_records || 0);
        setTotalTaxable(data.total_taxable || "0.00");
        setTotalTax(data.total_tax || "0.00");
        setTotalBillAmount(data.total_bill_amount || "0.00");
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error filtering report:", err);
        setLoading(false);
      });
  };

  const handleExportToXL = () => {
    fetch(`${API_BASE}/reports/vat-report/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_name: companyName,
        group_head_code: groupHeadCode ? parseInt(groupHeadCode) : null,
        report_type: reportType,
        tax_only: taxOnly,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "VATReport.csv";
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
    <div className="vat-report-container">
      {/* Tabs */}
      <div className="vat-report-tabs">
        <button
          className={`vat-tab-btn ${activeTab === "vat1" ? "active" : ""}`}
          onClick={() => setActiveTab("vat1")}
        >
          Vat 1
        </button>
        <button
          className={`vat-tab-btn ${activeTab === "vat2" ? "active" : ""}`}
          onClick={() => setActiveTab("vat2")}
        >
          Vat Ledger 2
        </button>
      </div>

      <div className="vat-report-filter-panel">
        <div className="vat-report-form-row">
          <div className="vat-report-field">
            <label>From Date</label>
            <input
              type="date"
              className="vat-report-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="vat-report-field">
            <label>To Date</label>
            <input
              type="date"
              className="vat-report-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="vat-report-field">
            <label>Location</label>
            <select
              className="vat-report-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="">-- All Locations --</option>
              {locations.map((l, i) => (
                <option key={i} value={l.LocationCode}>
                  {l.LocationName}
                </option>
              ))}
            </select>
          </div>

          <div className="vat-report-field">
            <label>Company</label>
            <select
              className="vat-report-select"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            >
              <option value="">-- All Companies --</option>
              {companies.map((c, i) => (
                <option key={i} value={c.CompanyName}>
                  {c.CompanyName}
                </option>
              ))}
            </select>
          </div>

          <div className="vat-report-field">
            <label>Group Head</label>
            <select
              className="vat-report-select"
              value={groupHeadCode}
              onChange={(e) => setGroupHeadCode(e.target.value)}
            >
              <option value="">-- All Groups --</option>
              {groupHeads.map((g, i) => (
                <option key={i} value={g.Code}>
                  {g.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Radio Group for Report Type */}
        <div className="vat-report-radio-group">
          <span style={{ fontSize: "11px", fontWeight: "bold" }}>Report Type:</span>
          {[
            "Annex_I (Purchase)",
            "Annex_II (Sales)",
            "Annex_III (Purchase Return)",
            "Annex_IV_Import",
            "Annex_IV_EXport",
          ].map((type) => (
            <label key={type} className="vat-report-radio-label">
              <input
                type="radio"
                name="vatReportType"
                value={type}
                checked={reportType === type}
                onChange={() => setReportType(type)}
              />
              {type}
            </label>
          ))}
          <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", marginLeft: "10px", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={taxOnly}
              onChange={(e) => setTaxOnly(e.target.checked)}
            />
            Tax Only
          </label>
        </div>

        <div className="vat-report-actions">
          <button
            className="vat-report-btn vat-report-btn-green"
            onClick={handleGridView}
            disabled={loading}
          >
            {loading ? "Loading..." : "GridView"}
          </button>
          <button
            className="vat-report-btn vat-report-btn-green"
            onClick={() => window.print()}
          >
            Print View
          </button>
          <button
            className="vat-report-btn vat-report-btn-green"
            onClick={handleExportToXL}
          >
            ExportToXL
          </button>
          <button
            className="vat-report-btn vat-report-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Grid Area */}
      <div className="vat-report-grid-area">
        {activeTab === "vat1" ? (
          <table className="vat-report-table">
            <thead>
              <tr>
                <th>Bill No</th>
                <th>Bill Date</th>
                <th>Party Name</th>
                <th>TIN No</th>
                <th>Commodity Code</th>
                <th style={{ textAlign: "right" }}>Taxable Turnover (₹)</th>
                <th style={{ textAlign: "right" }}>Tax %</th>
                <th style={{ textAlign: "right" }}>Tax Amount (₹)</th>
                <th style={{ textAlign: "right" }}>Total Bill Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {vat1Rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.bill_no}</td>
                  <td>{r.bill_date}</td>
                  <td>{r.party_name}</td>
                  <td>{r.tin_no}</td>
                  <td>{r.commodity_code}</td>
                  <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                    {r.taxable_turnover}
                  </td>
                  <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                    {r.tax_percent}
                  </td>
                  <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                    {r.tax_amount}
                  </td>
                  <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                    {r.total_bill_amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="vat-report-table">
            <thead>
              <tr>
                <th>Account Head</th>
                <th style={{ textAlign: "right" }}>Total Debit (₹)</th>
                <th style={{ textAlign: "right" }}>Total Credit (₹)</th>
                <th style={{ textAlign: "right" }}>Tax Paid (₹)</th>
                <th style={{ textAlign: "right" }}>Tax Collected (₹)</th>
                <th style={{ textAlign: "right" }}>Net Balance</th>
              </tr>
            </thead>
            <tbody>
              {vat2Rows.map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{r.account_head}</td>
                  <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                    {r.total_debit}
                  </td>
                  <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                    {r.total_credit}
                  </td>
                  <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                    {r.tax_paid}
                  </td>
                  <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                    {r.tax_collected}
                  </td>
                  <td style={{ textAlign: "right", fontWeight: "bold", fontFamily: "Consolas, monospace" }}>
                    {r.net_balance}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="vat-report-status-bar">
        <span>Records: {totalRecords}</span>
        <span>Taxable: ₹ {totalTaxable}</span>
        <span>Tax: ₹ {totalTax}</span>
        <span>Total Amount: ₹ {totalBillAmount}</span>
      </div>
    </div>
  );
}
