import React, { useState, useEffect } from "react";
import axios from "axios";
import "./GSTTaxReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const GSTTaxReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [reportType, setReportType] = useState("Date Wise");
  const [dateVal, setDateVal] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("");
  const [counterCode, setCounterCode] = useState("");

  const [taxSplit, setTaxSplit] = useState(false);
  const [taxOnly, setTaxOnly] = useState(false);
  const [cashAndCard, setCashAndCard] = useState(false);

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
        report_type: reportType,
        date_val: dateVal,
        location_code: parseInt(locationCode, 10) || 1,
        company_code: companyCode ? parseInt(companyCode, 10) : 0,
        counter_code: counterCode ? parseInt(counterCode, 10) : 0,
        tax_split: taxSplit,
        tax_only: taxOnly,
        cash_and_card: cashAndCard
      };

      const res = await axios.post(`${API_BASE}/reports/sales/tax/gst-tax/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating GST Tax report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "GST Rate,Taxable Value,CGST,SGST,IGST,Total GST,Invoice Value\n";
    rows.forEach(r => {
      csv += `"${r.gst_rate}",${r.taxable_value},${r.cgst},${r.sgst},${r.igst},${r.total_gst},${r.invoice_value}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GST_Tax_Report_${dateVal}.csv`;
    a.click();
  };

  return (
    <div className="gsttr-container">
      <div className="gsttr-panel">
        <div className="gsttr-title">GST TAX REPORT</div>
        <div className="gsttr-grid-inputs">
          <span className="gsttr-label">Report Type:</span>
          <div className="gsttr-radios">
            <label className="gsttr-radio-label">
              <input
                type="radio"
                name="gstRepType"
                value="Date Wise"
                checked={reportType === "Date Wise"}
                onChange={(e) => setReportType(e.target.value)}
              />
              Date Wise
            </label>
            <label className="gsttr-radio-label">
              <input
                type="radio"
                name="gstRepType"
                value="Month wise"
                checked={reportType === "Month wise"}
                onChange={(e) => setReportType(e.target.value)}
              />
              Month wise
            </label>
          </div>

          <span className="gsttr-label">Location:</span>
          <select
            className="gsttr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="gsttr-label">Company:</span>
          <select
            className="gsttr-select"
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

          <span className="gsttr-label">Date:</span>
          <input
            type={reportType === "Date Wise" ? "date" : "month"}
            className="gsttr-input"
            value={dateVal}
            onChange={(e) => setDateVal(e.target.value)}
          />

          <span className="gsttr-label">Counter:</span>
          <select
            className="gsttr-select"
            value={counterCode}
            onChange={(e) => setCounterCode(e.target.value)}
          >
            <option value="">[SELECT]</option>
            {counters.map((cnt) => (
              <option key={cnt.Code || cnt.code} value={cnt.Code || cnt.code}>
                {cnt.Name || cnt.name}
              </option>
            ))}
          </select>
        </div>

        <div className="gsttr-chk-row">
          <label className="gsttr-check-label">
            <input
              type="checkbox"
              checked={taxSplit}
              onChange={(e) => setTaxSplit(e.target.checked)}
            />
            Tax Split
          </label>
          <label className="gsttr-check-label">
            <input
              type="checkbox"
              checked={taxOnly}
              onChange={(e) => setTaxOnly(e.target.checked)}
            />
            Tax Only
          </label>
          <label className="gsttr-check-label">
            <input
              type="checkbox"
              checked={cashAndCard}
              onChange={(e) => setCashAndCard(e.target.checked)}
            />
            Cash And Card
          </label>
        </div>

        <div className="gsttr-btn-bar">
          <button
            type="button"
            className="gsttr-btn gsttr-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="gsttr-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="gsttr-btn" onClick={handleExportToXL}>
            ExportToXL
          </button>
          <button type="button" className="gsttr-btn gsttr-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="gsttr-table-wrapper">
        <table className="gsttr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>GST Rate</th>
              <th style={{ textAlign: "right" }}>Taxable Value</th>
              <th style={{ textAlign: "right" }}>CGST</th>
              <th style={{ textAlign: "right" }}>SGST</th>
              <th style={{ textAlign: "right" }}>IGST</th>
              <th style={{ textAlign: "right" }}>Total GST</th>
              <th style={{ textAlign: "right" }}>Invoice Value</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Calculating GST slabs..." : "Click 'Grid View' to load GST tax slab summary."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.gst_rate}</td>
                  <td style={{ textAlign: "right" }}>{r.taxable_value?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.cgst?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.sgst?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.igst?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.total_gst?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.invoice_value?.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="gsttr-footer-bar">
          <span>Taxable: ₹{summary.total_taxable?.toFixed(2)}</span>
          <span>CGST: ₹{summary.total_cgst?.toFixed(2)}</span>
          <span>SGST: ₹{summary.total_sgst?.toFixed(2)}</span>
          <span>Total GST: ₹{summary.total_gst?.toFixed(2)}</span>
          <span>Invoice Value: ₹{summary.total_invoice_value?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default GSTTaxReport;
