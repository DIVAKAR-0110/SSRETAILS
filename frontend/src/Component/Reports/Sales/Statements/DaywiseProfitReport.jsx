import React, { useState, useEffect } from "react";
import axios from "axios";
import "./DaywiseProfitReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const DaywiseProfitReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("");

  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      const res = await axios.get(`${API_BASE}/company-mas/`);
      if (Array.isArray(res.data)) setCompanies(res.data);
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
        company_code: companyCode ? parseInt(companyCode, 10) : 0
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/daywise-profit/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error fetching Daywise Profit report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "EntryDate,Total Sales,Cost Amount,Gross Profit,Expenses,Net Profit\n";
    rows.forEach(r => {
      csv += `"${r.entry_date}",${r.total_sales},${r.cost_amount},${r.gross_profit},${r.expenses},${r.net_profit}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Daywise_Profit_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="dwpr-container">
      <fieldset className="dwpr-fieldset">
        <legend className="dwpr-legend">FILTERING DETAILS</legend>
        <div className="dwpr-grid-inputs">
          <span className="dwpr-label">From Date</span>
          <input
            type="date"
            className="dwpr-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="dwpr-label">To Date</span>
          <input
            type="date"
            className="dwpr-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="dwpr-label">Location</span>
          <select
            className="dwpr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="dwpr-label">Company</span>
          <select
            className="dwpr-select"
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

        <div className="dwpr-btn-bar">
          <button
            type="button"
            className="dwpr-btn dwpr-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid view"}
          </button>
          <button
            type="button"
            className="dwpr-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print view
          </button>
          <button type="button" className="dwpr-btn" onClick={handleExportToXL}>
            ExportToXL
          </button>
          <button type="button" className="dwpr-btn dwpr-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </fieldset>

      <div className="dwpr-table-wrapper">
        <table className="dwpr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Entry Date</th>
              <th style={{ textAlign: "right" }}>Total Sales</th>
              <th style={{ textAlign: "right" }}>Cost Amount</th>
              <th style={{ textAlign: "right" }}>Gross Profit</th>
              <th style={{ textAlign: "right" }}>Expenses</th>
              <th style={{ textAlign: "right" }}>Net Profit</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Loading data..." : "No records to display. Click 'Grid view' to calculate profit."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.entry_date}</td>
                  <td style={{ textAlign: "right" }}>{r.total_sales?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.cost_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.gross_profit?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.expenses?.toFixed(2)}</td>
                  <td
                    style={{
                      textAlign: "right",
                      fontWeight: "bold",
                      color: r.net_profit >= 0 ? "#1a5c28" : "#b22222"
                    }}
                  >
                    {r.net_profit?.toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="dwpr-footer-bar">
          <span>Sales: ₹{summary.total_sales?.toFixed(2)}</span>
          <span>Cost: ₹{summary.total_cost?.toFixed(2)}</span>
          <span>Gross: ₹{summary.total_gross_profit?.toFixed(2)}</span>
          <span>Expenses: ₹{summary.total_expenses?.toFixed(2)}</span>
          <span style={{ color: summary.total_net_profit >= 0 ? "#1a5c28" : "#b22222" }}>
            Net Profit: ₹{summary.total_net_profit?.toFixed(2)}
          </span>
        </div>
      )}
    </div>
  );
};

export default DaywiseProfitReport;
