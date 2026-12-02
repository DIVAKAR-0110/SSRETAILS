import React, { useState, useEffect } from "react";
import axios from "axios";
import "./CounterSectionSales.css";

const API_BASE = "http://127.0.0.1:8000/api";

const CounterSectionSales = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [companyCode, setCompanyCode] = useState("");
  const [counterCode, setCounterCode] = useState("");
  const [locationCode, setLocationCode] = useState("1");

  const [companies, setCompanies] = useState([]);
  const [counters, setCounters] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [compRes, cntRes] = await Promise.all([
        axios.get(`${API_BASE}/company-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/counter-mas/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(compRes.data)) setCompanies(compRes.data);
      if (Array.isArray(cntRes.data)) setCounters(cntRes.data);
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
        company_code: companyCode ? parseInt(companyCode, 10) : 0,
        counter_code: counterCode ? parseInt(counterCode, 10) : 0
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/counter-section-sales/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error fetching Counter-Section Sales report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Counter,Section,Total Qty,Total Amount,Net Amount\n";
    rows.forEach(r => {
      csv += `"${r.counter}","${r.section}",${r.total_qty},${r.total_amount},${r.net_amount}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Counter_Section_Sales_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="css-container">
      <fieldset className="css-fieldset">
        <legend className="css-legend">FILTERING DETAILS</legend>
        <div className="css-grid-inputs">
          <span className="css-label">From Date</span>
          <input
            type="date"
            className="css-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="css-label">Counter</span>
          <select
            className="css-select"
            value={counterCode}
            onChange={(e) => setCounterCode(e.target.value)}
          >
            <option value="">[SELECT]</option>
            {counters.map((c) => (
              <option key={c.Code || c.code} value={c.Code || c.code}>
                {c.Name || c.name}
              </option>
            ))}
          </select>

          <span className="css-label">Location</span>
          <select
            className="css-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="css-label">To Date</span>
          <input
            type="date"
            className="css-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="css-label">Company</span>
          <select
            className="css-select"
            value={companyCode}
            onChange={(e) => setCompanyCode(e.target.value)}
          >
            <option value="">[SELECT]</option>
            {companies.map((co) => (
              <option key={co.CompanyCode || co.company_code} value={co.CompanyCode || co.company_code}>
                {co.CompanyName || co.company_name}
              </option>
            ))}
          </select>
        </div>

        <div className="css-btn-bar">
          <button
            type="button"
            className="css-btn css-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="css-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="css-btn" onClick={handleExportToXL}>
            Export To XL
          </button>
          <button type="button" className="css-btn css-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </fieldset>

      <div className="css-table-wrapper">
        <table className="css-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Counter</th>
              <th>Section</th>
              <th style={{ textAlign: "right" }}>Total Qty</th>
              <th style={{ textAlign: "right" }}>Total Amount</th>
              <th style={{ textAlign: "right" }}>Net Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Loading data..." : "No records to display. Click 'Grid View' to generate report."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.counter}</td>
                  <td>{r.section}</td>
                  <td style={{ textAlign: "right" }}>{r.total_qty}</td>
                  <td style={{ textAlign: "right" }}>{r.total_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="css-footer-bar">
          <span>Total Records: {summary.total_records}</span>
          <span>Total Qty: {summary.total_qty}</span>
          <span>Total Gross: ₹{summary.total_amount?.toFixed(2)}</span>
          <span>Total Net: ₹{summary.total_net_amount?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default CounterSectionSales;
