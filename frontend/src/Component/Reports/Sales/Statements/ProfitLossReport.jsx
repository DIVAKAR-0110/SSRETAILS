import React, { useState, useEffect } from "react";
import axios from "axios";
import "./ProfitLossReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const ProfitLossReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("1");
  const [sectionCode, setSectionCode] = useState("");
  const [productName, setProductName] = useState("");
  const [mode, setMode] = useState("Both");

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
        section_code: sectionCode ? parseInt(sectionCode, 10) : 0,
        product_name: productName.trim(),
        mode: mode
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/profit-loss/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating Profit Loss report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "EntryDate,Barcode,Product Name,Total Qty,Cost Amount,Sales Amount,Sold Amount,Sold Profit,Sales Profit,Profit Loss\n";
    rows.forEach(r => {
      csv += `"${r.entry_date}","${r.barcode}","${r.product_name}",${r.total_qty},${r.cost_amount},${r.sales_amount},${r.sold_amount},${r.sold_profit},${r.sales_profit},${r.profit_loss}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Profit_Loss_Report_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="plr-container">
      <fieldset className="plr-fieldset">
        <legend className="plr-legend">Profit Loss</legend>
        <div className="plr-grid-inputs">
          <span className="plr-label">From Date</span>
          <input
            type="date"
            className="plr-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="plr-label">To Date</span>
          <input
            type="date"
            className="plr-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="plr-label">Location</span>
          <select
            className="plr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="plr-label">Company</span>
          <select
            className="plr-select"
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

          <span className="plr-label">Section</span>
          <select
            className="plr-select"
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

          <span className="plr-label">Product Name</span>
          <input
            type="text"
            className="plr-input"
            value={productName}
            placeholder="Search Product..."
            onChange={(e) => setProductName(e.target.value)}
          />
        </div>

        <div className="plr-bottom-row">
          <div className="plr-radio-group">
            <label className="plr-radio-label">
              <input
                type="radio"
                name="plMode"
                value="Cost > Sales"
                checked={mode === "Cost > Sales"}
                onChange={(e) => setMode(e.target.value)}
              />
              Cost &gt; Sales
            </label>
            <label className="plr-radio-label">
              <input
                type="radio"
                name="plMode"
                value="Sales > Cost"
                checked={mode === "Sales > Cost"}
                onChange={(e) => setMode(e.target.value)}
              />
              Sales &gt; Cost
            </label>
            <label className="plr-radio-label">
              <input
                type="radio"
                name="plMode"
                value="Both"
                checked={mode === "Both"}
                onChange={(e) => setMode(e.target.value)}
              />
              Both
            </label>
          </div>

          <div className="plr-btn-bar">
            <button
              type="button"
              className="plr-btn plr-btn-green"
              onClick={() => handleFetchReport(false)}
              disabled={loading}
            >
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button
              type="button"
              className="plr-btn"
              onClick={() => handleFetchReport(true)}
              disabled={loading}
            >
              Print View
            </button>
            <button type="button" className="plr-btn" onClick={handleExportToXL}>
              ExportToXL
            </button>
            <button type="button" className="plr-btn plr-btn-red" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </fieldset>

      <div className="plr-table-wrapper">
        <table className="plr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>EntryDate</th>
              <th>Barcode</th>
              <th>Product Name</th>
              <th style={{ textAlign: "right" }}>Total Qty</th>
              <th style={{ textAlign: "right" }}>Cost Amount</th>
              <th style={{ textAlign: "right" }}>Sales Amount</th>
              <th style={{ textAlign: "right" }}>Sold Amount</th>
              <th style={{ textAlign: "right" }}>Sold Profit</th>
              <th style={{ textAlign: "right" }}>Sales Profit</th>
              <th style={{ textAlign: "right" }}>Profit Loss</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="11" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Analyzing line item profit/loss..." : "Click 'Grid View' to generate line-item profit/loss."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.barcode}</td>
                  <td>{r.product_name}</td>
                  <td style={{ textAlign: "right" }}>{r.total_qty}</td>
                  <td style={{ textAlign: "right" }}>{r.cost_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.sales_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.sold_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.sold_profit?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.sales_profit?.toFixed(2)}</td>
                  <td
                    style={{
                      textAlign: "right",
                      fontWeight: "bold",
                      color: r.profit_loss >= 0 ? "#1a5c28" : "#b22222"
                    }}
                  >
                    {r.profit_loss?.toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="plr-footer-bar">
          <span>Qty: {summary.total_qty}</span>
          <span>Cost: ₹{summary.total_cost?.toFixed(2)}</span>
          <span>Sales: ₹{summary.total_sales?.toFixed(2)}</span>
          <span>Sold: ₹{summary.total_sold?.toFixed(2)}</span>
          <span style={{ color: summary.total_profit_loss >= 0 ? "#1a5c28" : "#b22222" }}>
            Total P/L: ₹{summary.total_profit_loss?.toFixed(2)}
          </span>
        </div>
      )}
    </div>
  );
};

export default ProfitLossReport;
