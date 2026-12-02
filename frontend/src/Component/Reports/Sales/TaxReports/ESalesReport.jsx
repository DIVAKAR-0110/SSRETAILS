import React, { useState, useEffect } from "react";
import axios from "axios";
import "./ESalesReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const ESalesReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [salesDate, setSalesDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("1");
  const [monthView, setMonthView] = useState(false);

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
        from_date: salesDate,
        to_date: toDate,
        location_code: parseInt(locationCode, 10) || 1,
        company_code: parseInt(companyCode, 10) || 1,
        month_view: monthView
      };

      const res = await axios.post(`${API_BASE}/reports/sales/tax/e-sales/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating E-Sales report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Invoice Number,Invoice Date,Buyer Reg Number,Buyer Dealer Name,Buyer Dealer Adrs,Value of Goods,Vat Amount Paid,Total Invoice Amount\n";
    rows.forEach(r => {
      csv += `"${r.invoice_number}","${r.invoice_date}","${r.buyer_reg_number}","${r.buyer_dealer_name}","${r.buyer_dealer_adrs}",${r.value_of_goods},${r.vat_amount_paid},${r.total_invoice_amount}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ESales_Report_${salesDate}.csv`;
    a.click();
  };

  return (
    <div className="esr-container">
      <div className="esr-panel">
        <div className="esr-title">E-SALES REPORT</div>
        <div className="esr-grid-inputs">
          <span className="esr-label">Sales Date:</span>
          <input
            type="date"
            className="esr-input"
            value={salesDate}
            onChange={(e) => setSalesDate(e.target.value)}
          />

          <span className="esr-label">To Date:</span>
          <input
            type="date"
            className="esr-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="esr-label">Location:</span>
          <select
            className="esr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="esr-label">Company:</span>
          <select
            className="esr-select"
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

          <label className="esr-check-label">
            <input
              type="checkbox"
              checked={monthView}
              onChange={(e) => setMonthView(e.target.checked)}
            />
            Month View
          </label>
        </div>

        <div className="esr-btn-bar">
          <button
            type="button"
            className="esr-btn esr-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="esr-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="esr-btn" onClick={handleExportToXL}>
            ExportTOXL
          </button>
          <button type="button" className="esr-btn esr-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="esr-section-title">Sales Details</div>

      <div className="esr-table-wrapper">
        <table className="esr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Invoice Number</th>
              <th>Invoice Date</th>
              <th>Buyer Reg Number</th>
              <th>Buyer Dealer Name</th>
              <th>Buyer Dealer Adrs</th>
              <th style={{ textAlign: "right" }}>Value of Goods</th>
              <th style={{ textAlign: "right" }}>Vat Amount Paid</th>
              <th style={{ textAlign: "right" }}>Total Invoice Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Executing SPESALESREPORT..." : "Click 'Grid View' to generate E-Sales VAT statement."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.invoice_number}</td>
                  <td>{r.invoice_date}</td>
                  <td>{r.buyer_reg_number}</td>
                  <td>{r.buyer_dealer_name}</td>
                  <td>{r.buyer_dealer_adrs}</td>
                  <td style={{ textAlign: "right" }}>{r.value_of_goods?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.vat_amount_paid?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.total_invoice_amount?.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="esr-footer-bar">
          <span>Invoices: {summary.total_records}</span>
          <span>Goods Value: ₹{summary.total_value_of_goods?.toFixed(2)}</span>
          <span>VAT Paid: ₹{summary.total_vat_amount_paid?.toFixed(2)}</span>
          <span>Total Inv Amount: ₹{summary.total_invoice_amount?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default ESalesReport;
