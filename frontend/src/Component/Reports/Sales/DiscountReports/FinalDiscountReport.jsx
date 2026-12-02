import React, { useState, useEffect } from "react";
import axios from "axios";
import "./FinalDiscountReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const FinalDiscountReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("");
  const [counterCode, setCounterCode] = useState("");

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

      const res = await axios.post(`${API_BASE}/reports/sales/discount/final-discount/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating Final Discount report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Bill No,Bill Date,Counter,Amount,Final Disc %,Final Disc Amt,Net Amount,Approved User\n";
    rows.forEach(r => {
      csv += `"${r.bill_no}","${r.bill_date}","${r.counter}",${r.amount},${r.final_disc_per},${r.final_disc_amt},${r.net_amount},"${r.approved_user}"\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Final_Discount_Report_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="fdr-container">
      <div className="fdr-panel">
        <div className="fdr-title">FINAL DISCOUNT REPORT</div>
        <div className="fdr-grid-inputs">
          <span className="fdr-label">From Date:</span>
          <input
            type="date"
            className="fdr-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="fdr-label">Location:</span>
          <select
            className="fdr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="fdr-label">To Date:</span>
          <input
            type="date"
            className="fdr-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="fdr-label">Company:</span>
          <select
            className="fdr-select"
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

          <span className="fdr-label">Counter:</span>
          <select
            className="fdr-select"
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

        <div className="fdr-btn-bar">
          <button
            type="button"
            className="fdr-btn fdr-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="fdr-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="fdr-btn" onClick={handleExportToXL}>
            ExportToXL
          </button>
          <button type="button" className="fdr-btn fdr-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="fdr-table-wrapper">
        <table className="fdr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Bill No</th>
              <th>Bill Date</th>
              <th>Counter</th>
              <th style={{ textAlign: "right" }}>Amount</th>
              <th style={{ textAlign: "right" }}>Final Disc %</th>
              <th style={{ textAlign: "right" }}>Final Disc Amt</th>
              <th style={{ textAlign: "right" }}>Net Amount</th>
              <th>Approved User</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Filtering final discount bills..." : "Click 'Grid View' to load final discount bills."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.bill_no}</td>
                  <td>{r.bill_date}</td>
                  <td>{r.counter}</td>
                  <td style={{ textAlign: "right" }}>{r.amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.final_disc_per?.toFixed(2)}%</td>
                  <td style={{ textAlign: "right" }}>{r.final_disc_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                  <td>{r.approved_user}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="fdr-footer-bar">
          <span>Bills: {summary.total_records}</span>
          <span>Amount: ₹{summary.total_amount?.toFixed(2)}</span>
          <span>Final Discount: ₹{summary.total_final_disc?.toFixed(2)}</span>
          <span>Net: ₹{summary.total_net?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default FinalDiscountReport;
