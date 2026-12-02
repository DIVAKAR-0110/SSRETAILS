import React, { useState, useEffect } from "react";
import axios from "axios";
import "./MonthWiseSales.css";

const API_BASE = "http://127.0.0.1:8000/api";

const MonthWiseSales = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("1");
  const [sectionCode, setSectionCode] = useState("");

  const [companies, setCompanies] = useState([]);
  const [sections, setSections] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [compRes, secRes] = await Promise.all([
        axios.get(`${API_BASE}/company-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/item-category-mas8/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(compRes.data)) setCompanies(compRes.data);
      if (Array.isArray(secRes.data)) setSections(secRes.data);
    } catch {
      // ignore
    }
  };

  const handleFetchReport = async (isPrint = false) => {
    setLoading(true);
    try {
      const payload = {
        from_date: fromDate,
        to_date: toDate,
        location_code: parseInt(locationCode, 10) || 1,
        company_code: parseInt(companyCode, 10) || 1,
        section_code: sectionCode ? parseInt(sectionCode, 10) : 0
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/monthwise-sales/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating MonthWise Sales report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Month/Year,Total Bills,Total Qty,Gross Amount,Discount Amount,Net Amount\n";
    rows.forEach(r => {
      csv += `"${r.month_year}",${r.total_bills},${r.total_qty},${r.gross_amount},${r.discount_amount},${r.net_amount}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MonthWise_Sales_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="mws-container">
      <div className="mws-panel">
        <div className="mws-title">Month Wise Sales Report</div>
        <div className="mws-grid-inputs">
          <span className="mws-label">Location</span>
          <select
            className="mws-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="mws-label">Company</span>
          <select
            className="mws-select"
            value={companyCode}
            onChange={(e) => setCompanyCode(e.target.value)}
          >
            <option value="1">SRI GANESHAA SILKS</option>
            {companies.map((c) => (
              <option key={c.CompanyCode || c.company_code} value={c.CompanyCode || c.company_code}>
                {c.CompanyName || c.company_name}
              </option>
            ))}
          </select>

          <span className="mws-label">From Date</span>
          <input
            type="date"
            className="mws-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="mws-label">To Date</span>
          <input
            type="date"
            className="mws-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="mws-label">Section</span>
          <select
            className="mws-select"
            value={sectionCode}
            onChange={(e) => setSectionCode(e.target.value)}
          >
            <option value="">[ALL SECTIONS]</option>
            {sections.map((s) => (
              <option key={s.Code || s.code} value={s.Code || s.code}>
                {s.Name || s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mws-btn-bar">
          <button
            type="button"
            className="mws-btn mws-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="mws-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="mws-btn" onClick={handleExportToXL}>
            ExportTOXL
          </button>
          <button type="button" className="mws-btn mws-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="mws-table-wrapper">
        <table className="mws-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Month / Year</th>
              <th style={{ textAlign: "right" }}>Total Bills</th>
              <th style={{ textAlign: "right" }}>Total Qty</th>
              <th style={{ textAlign: "right" }}>Gross Amount</th>
              <th style={{ textAlign: "right" }}>Discount Amount</th>
              <th style={{ textAlign: "right" }}>Net Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Aggregating monthly sales..." : "Click 'Grid View' to load month-by-month sales summary."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.month_year}</td>
                  <td style={{ textAlign: "right" }}>{r.total_bills}</td>
                  <td style={{ textAlign: "right" }}>{r.total_qty}</td>
                  <td style={{ textAlign: "right" }}>{r.gross_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.discount_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="mws-footer-bar">
          <span>Total Months: {summary.total_records}</span>
          <span>Bills: {summary.total_bills}</span>
          <span>Qty: {summary.total_qty}</span>
          <span>Gross: ₹{summary.total_gross?.toFixed(2)}</span>
          <span>Net: ₹{summary.total_net_amount?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default MonthWiseSales;
