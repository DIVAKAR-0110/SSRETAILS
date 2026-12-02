import React, { useState, useEffect } from "react";
import "./CFormPreparationReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function CFormPreparationReport({ adminId, onClose, onExit }) {
  const [period, setPeriod] = useState("First Quarter");
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2025-06-30");
  const [companyName, setCompanyName] = useState("");
  const [printLikeCform, setPrintLikeCform] = useState(true);

  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalGross, setTotalGross] = useState("0.00");
  const [totalCst, setTotalCst] = useState("0.00");
  const [totalNet, setTotalNet] = useState("0.00");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/cform-preparation/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.companies && data.companies.length > 0) {
          setCompanies(data.companies);
          setCompanyName(data.companies[0].CompanyName);
        }
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handlePeriodChange = (val) => {
    setPeriod(val);
    if (val === "First Quarter") {
      setFromDate("2025-04-01");
      setToDate("2025-06-30");
    } else if (val === "Second Quarter") {
      setFromDate("2025-07-01");
      setToDate("2025-09-30");
    } else if (val === "Third Quarter") {
      setFromDate("2025-10-01");
      setToDate("2025-12-31");
    } else if (val === "Fourth Quarter") {
      setFromDate("2026-01-01");
      setToDate("2026-03-31");
    }
  };

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/cform-preparation/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        period: period,
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        print_like_cform: printLikeCform,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalRecords(data.total_records || 0);
        setTotalGross(data.total_gross || "0.00");
        setTotalCst(data.total_cst || "0.00");
        setTotalNet(data.total_net || "0.00");
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error filtering report:", err);
        setLoading(false);
      });
  };

  const handleExportToXL = () => {
    fetch(`${API_BASE}/reports/cform-preparation/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        period: period,
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        print_like_cform: printLikeCform,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "CFormPreparationReport.csv";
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
    <div className="cform-prep-container">
      <div className="cform-prep-header">
        <h2>CFORM PREPARATION REPORT</h2>
      </div>

      <div className="cform-prep-filter-panel">
        <div className="cform-prep-form-row">
          <div className="cform-prep-field">
            <label>Period</label>
            <select
              className="cform-prep-select"
              value={period}
              onChange={(e) => handlePeriodChange(e.target.value)}
            >
              <option value="First Quarter">First Quarter</option>
              <option value="Second Quarter">Second Quarter</option>
              <option value="Third Quarter">Third Quarter</option>
              <option value="Fourth Quarter">Fourth Quarter</option>
            </select>
          </div>

          <div className="cform-prep-field">
            <label>From Date</label>
            <input
              type="date"
              className="cform-prep-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="cform-prep-field">
            <label>To Date</label>
            <input
              type="date"
              className="cform-prep-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="cform-prep-field">
            <label>Company</label>
            <select
              className="cform-prep-select"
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

          <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={printLikeCform}
              onChange={(e) => setPrintLikeCform(e.target.checked)}
            />
            Print Like C-Form
          </label>
        </div>

        <div className="cform-prep-actions">
          <button
            className="cform-prep-btn cform-prep-btn-green"
            onClick={handleGridView}
            disabled={loading}
          >
            {loading ? "Loading..." : "GridView"}
          </button>
          <button
            className="cform-prep-btn cform-prep-btn-green"
            onClick={() => window.print()}
          >
            Print View
          </button>
          <button
            className="cform-prep-btn cform-prep-btn-green"
            onClick={handleExportToXL}
          >
            ExportToXL
          </button>
          <button
            className="cform-prep-btn cform-prep-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="cform-prep-grid-area">
        <table className="cform-prep-table">
          <thead>
            <tr>
              <th>Invoice No</th>
              <th>Invoice Date</th>
              <th>Supplier / Customer</th>
              <th>TIN / CST No</th>
              <th>Commodity</th>
              <th style={{ textAlign: "right" }}>Gross Amount (₹)</th>
              <th style={{ textAlign: "right" }}>CST Amount (₹)</th>
              <th style={{ textAlign: "right" }}>Total Amount (₹)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.invoice_no}</td>
                <td>{r.invoice_date}</td>
                <td>{r.party_name}</td>
                <td>{r.cst_no}</td>
                <td>{r.commodity}</td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.gross_amount}
                </td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.cst_amount}
                </td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.total_amount}
                </td>
                <td>
                  <span
                    style={{
                      padding: "2px 6px",
                      borderRadius: "3px",
                      fontSize: "10px",
                      backgroundColor:
                        r.cform_status === "Issued"
                          ? "#d4edda"
                          : r.cform_status === "Received"
                          ? "#cce5ff"
                          : "#fff3cd",
                      color:
                        r.cform_status === "Issued"
                          ? "#155724"
                          : r.cform_status === "Received"
                          ? "#004085"
                          : "#856404",
                    }}
                  >
                    {r.cform_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="cform-prep-status-bar">
        <span>Records: {totalRecords}</span>
        <span>Total Gross: ₹ {totalGross}</span>
        <span>Total CST: ₹ {totalCst}</span>
        <span>Net Value: ₹ {totalNet}</span>
      </div>
    </div>
  );
}
