import React, { useState, useEffect } from "react";
import "./CFormPrintReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function CFormPrintReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2025-06-30");
  const [companyName, setCompanyName] = useState("");
  const [cfEntryNo, setCfEntryNo] = useState("101");
  const [cfToEntryNo, setCfToEntryNo] = useState("105");
  const [isCertificateNeeded, setIsCertificateNeeded] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [certData, setCertData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/cform-print/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.companies && data.companies.length > 0) {
          setCompanies(data.companies);
          setCompanyName(data.companies[0].CompanyName);
        }
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/cform-print/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        cf_entry_no: cfEntryNo,
        cf_to_entry_no: cfToEntryNo,
        is_certificate_needed: isCertificateNeeded,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setCertData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error filtering report:", err);
        setLoading(false);
      });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cform-print-container">
      <div className="cform-print-header">
        <h2>C FROM PRINT REPORT</h2>
      </div>

      <div className="cform-print-filter-panel">
        <div className="cform-print-form-row">
          <div className="cform-print-field">
            <label>From Date</label>
            <input
              type="date"
              className="cform-print-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="cform-print-field">
            <label>To Date</label>
            <input
              type="date"
              className="cform-print-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="cform-print-field">
            <label>Company</label>
            <select
              className="cform-print-select"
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

          <div className="cform-print-field">
            <label>CF Entry No.</label>
            <input
              type="text"
              style={{ width: "80px" }}
              className="cform-print-input"
              value={cfEntryNo}
              onChange={(e) => setCfEntryNo(e.target.value)}
            />
          </div>

          <div className="cform-print-field">
            <label>CF ToEntry No.</label>
            <input
              type="text"
              style={{ width: "80px" }}
              className="cform-print-input"
              value={cfToEntryNo}
              onChange={(e) => setCfToEntryNo(e.target.value)}
            />
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={isCertificateNeeded}
              onChange={(e) => setIsCertificateNeeded(e.target.checked)}
            />
            Is C Certificate need?
          </label>
        </div>

        <div className="cform-print-actions">
          <button
            className="cform-print-btn cform-print-btn-green"
            onClick={handleView}
            disabled={loading}
          >
            {loading ? "Loading..." : "View"}
          </button>
          <button
            className="cform-print-btn cform-print-btn-green"
            onClick={handlePrint}
          >
            Print
          </button>
          <button
            className="cform-print-btn cform-print-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Certificate Area */}
      <div className="cform-certificate-area">
        {certData && certData.rows && certData.rows.length > 0 ? (
          <div className="cform-certificate-box">
            <div className="cert-header">
              <h3>Form 'C' Declaration Form</h3>
              <p>[See Rule 12(1) Central Sales Tax (Registration & Turnover) Rules, 1957]</p>
            </div>

            <div className="cert-grid">
              <span className="cert-grid-label">Issuing Authority:</span>
              <span className="cert-grid-val">{certData.rows[0].authority}</span>

              <span className="cert-grid-label">Place of Issue:</span>
              <span className="cert-grid-val">{certData.rows[0].place}</span>

              <span className="cert-grid-label">Book No:</span>
              <span className="cert-grid-val">{certData.rows[0].book_no}</span>

              <span className="cert-grid-label">Serial No:</span>
              <span className="cert-grid-val">{certData.rows[0].serial_no}</span>

              <span className="cert-grid-label">State:</span>
              <span className="cert-grid-val">{certData.rows[0].issuing_state}</span>

              <span className="cert-grid-label">Purchasing Dealer:</span>
              <span className="cert-grid-val">{certData.rows[0].purchasing_dealer}</span>

              <span className="cert-grid-label">Total Invoice Value:</span>
              <span className="cert-grid-val">₹ {certData.rows[0].total_value}</span>

              <span className="cert-grid-label">Print Status:</span>
              <span className="cert-grid-val" style={{ color: "#2e6930", fontWeight: "bold" }}>
                {certData.rows[0].status}
              </span>
            </div>

            <div className="cert-footer">
              <span>Signature of Issuing Authority</span>
              <span>Authorized Signatory for {companyName || "Purchaser"}</span>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: "center", color: "#888", marginTop: "40px", fontSize: "12px" }}>
            Click 'View' to generate C-Form print layout for Entry Nos {cfEntryNo} to {cfToEntryNo}.
          </div>
        )}
      </div>
    </div>
  );
}
