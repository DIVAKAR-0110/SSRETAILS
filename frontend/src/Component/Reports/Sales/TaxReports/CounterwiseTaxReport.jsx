import React, { useState, useEffect } from "react";
import axios from "axios";
import "./CounterwiseTaxReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const CounterwiseTaxReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [entryDate, setEntryDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [counterCode, setCounterCode] = useState("");
  const [taxCode, setTaxCode] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [taxSplit, setTaxSplit] = useState(false);
  const [settlementSummary, setSettlementSummary] = useState(false);

  const [counters, setCounters] = useState([]);
  const [taxes, setTaxes] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [cntRes, taxRes, compRes] = await Promise.all([
        axios.get(`${API_BASE}/counter-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/tax-type-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/company-mas/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(cntRes.data)) setCounters(cntRes.data);
      if (Array.isArray(taxRes.data)) setTaxes(taxRes.data);
      if (Array.isArray(compRes.data)) setCompanies(compRes.data);
    } catch {
      // ignore
    }
  };

  const handleFetchReport = async (isPrint = false) => {
    setLoading(true);
    try {
      const payload = {
        entry_date: entryDate,
        location_code: parseInt(locationCode, 10) || 1,
        counter_code: counterCode ? parseInt(counterCode, 10) : 0,
        tax_code: taxCode ? parseInt(taxCode, 10) : 0,
        company_code: companyCode ? parseInt(companyCode, 10) : 0,
        tax_split: taxSplit,
        settlement_summary: settlementSummary
      };

      const res = await axios.post(`${API_BASE}/reports/sales/tax/counterwise-tax/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating Counterwise Tax report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Counter,Tax Name,Tax %,Taxable Value,Tax Amount,Net Value\n";
    rows.forEach(r => {
      csv += `"${r.counter}","${r.tax_name}",${r.tax_percent},${r.taxable_value},${r.tax_amount},${r.net_value}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Counterwise_Tax_${entryDate}.csv`;
    a.click();
  };

  return (
    <div className="cwtr-container">
      <div className="cwtr-panel">
        <div className="cwtr-title">COUNTERWISE TAX REPORT</div>
        <div className="cwtr-grid-inputs">
          <span className="cwtr-label">Entry Date:</span>
          <input
            type="date"
            className="cwtr-input"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
          />

          <span className="cwtr-label">Location:</span>
          <select
            className="cwtr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="cwtr-label">Counter:</span>
          <select
            className="cwtr-select"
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

          <span className="cwtr-label">Tax:</span>
          <select
            className="cwtr-select"
            value={taxCode}
            onChange={(e) => setTaxCode(e.target.value)}
          >
            <option value="">[SELECT]</option>
            {taxes.map((t) => (
              <option key={t.Code || t.code} value={t.Code || t.code}>
                {t.Name || t.name}
              </option>
            ))}
          </select>

          <span className="cwtr-label">Company:</span>
          <select
            className="cwtr-select"
            value={companyCode}
            onChange={(e) => setCompanyCode(e.target.value)}
          >
            <option value="">[SELECT]</option>
            {companies.map((c) => (
              <option key={c.CompanyCode || c.company_code} value={c.CompanyCode || c.company_code}>
                {c.CompanyName || c.company_name}
              </option>
            ))}
          </select>
        </div>

        <div className="cwtr-chk-row">
          <label className="cwtr-check-label">
            <input
              type="checkbox"
              checked={taxSplit}
              onChange={(e) => setTaxSplit(e.target.checked)}
            />
            Tax Split
          </label>
          <label className="cwtr-check-label">
            <input
              type="checkbox"
              checked={settlementSummary}
              onChange={(e) => setSettlementSummary(e.target.checked)}
            />
            Settlement Summary
          </label>
        </div>

        <div className="cwtr-btn-bar">
          <button
            type="button"
            className="cwtr-btn cwtr-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="cwtr-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="cwtr-btn" onClick={handleExportXL}>
            Export XL
          </button>
          <button type="button" className="cwtr-btn cwtr-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="cwtr-table-wrapper">
        <table className="cwtr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Counter</th>
              <th>Tax Name</th>
              <th style={{ textAlign: "right" }}>Tax %</th>
              <th style={{ textAlign: "right" }}>Taxable Value</th>
              <th style={{ textAlign: "right" }}>Tax Amount</th>
              <th style={{ textAlign: "right" }}>Net Value</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Calculating counter taxes..." : "Click 'Grid View' to load counter-wise taxes."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.counter}</td>
                  <td>{r.tax_name}</td>
                  <td style={{ textAlign: "right" }}>{r.tax_percent?.toFixed(2)}%</td>
                  <td style={{ textAlign: "right" }}>{r.taxable_value?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.tax_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_value?.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="cwtr-footer-bar">
          <span>Records: {summary.total_records}</span>
          <span>Taxable: ₹{summary.total_taxable?.toFixed(2)}</span>
          <span>Tax: ₹{summary.total_tax?.toFixed(2)}</span>
          <span>Net: ₹{summary.total_net?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default CounterwiseTaxReport;
