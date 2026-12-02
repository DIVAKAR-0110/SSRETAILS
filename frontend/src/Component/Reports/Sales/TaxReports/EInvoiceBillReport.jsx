import React, { useState, useEffect } from "react";
import axios from "axios";
import "./EInvoiceBillReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const EInvoiceBillReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [companyCode, setCompanyCode] = useState("1");
  const [locationCode, setLocationCode] = useState("1");
  const [customerName, setCustomerName] = useState("");
  const [invoiceType, setInvoiceType] = useState("All");
  const [summary, setSummary] = useState(false);
  const [filePath, setFilePath] = useState("C:\\EInvoice\\einvoice.json");

  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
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
        company_code: parseInt(companyCode, 10) || 1,
        location_code: parseInt(locationCode, 10) || 1,
        customer_name: customerName.trim(),
        invoice_type: invoiceType,
        summary: summary,
        file_path: filePath
      };

      const res = await axios.post(`${API_BASE}/reports/sales/tax/einvoice/grid-view/`, payload);
      setRows(res.data.rows || []);
      setReportSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating E-Invoice report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Invoice No,Invoice Date,Customer Name,GSTIN,Items Count,Total Qty,Taxable Amount,GST Amount,Total Amount,IRN Status\n";
    rows.forEach(r => {
      csv += `"${r.invoice_no}","${r.invoice_date}","${r.customer_name}","${r.gstin}",${r.items_count},${r.total_qty},${r.taxable_amount},${r.gst_amount},${r.total_amount},"${r.irn_status}"\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `EInvoice_Report_${fromDate}.csv`;
    a.click();
  };

  const handleGenerateEInvoice = (type) => {
    alert(`Generating ${type} for ${rows.length} invoices into ${filePath}...`);
  };

  return (
    <div className="eir-container">
      <div className="eir-panel">
        <div className="eir-title">Sales - Detail Report</div>
        <div className="eir-grid-inputs">
          <span className="eir-label">From Date:</span>
          <input
            type="date"
            className="eir-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="eir-label">Company:</span>
          <select
            className="eir-select"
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

          <span className="eir-label">Location:</span>
          <select
            className="eir-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="eir-label">To Date:</span>
          <input
            type="date"
            className="eir-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="eir-label">Customer:</span>
          <input
            type="text"
            className="eir-input"
            placeholder="Search customer..."
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
        </div>

        <div className="eir-radios-row">
          <span className="eir-label">Type:</span>
          {["All", "Retail", "WholeSale", "WH RETURN"].map((t) => (
            <label key={t} className="eir-radio-label">
              <input
                type="radio"
                name="eirType"
                value={t}
                checked={invoiceType === t}
                onChange={(e) => setInvoiceType(e.target.value)}
              />
              {t}
            </label>
          ))}
          <label className="eir-radio-label" style={{ marginLeft: "14px" }}>
            <input
              type="checkbox"
              checked={summary}
              onChange={(e) => setSummary(e.target.checked)}
            />
            Summary
          </label>
        </div>

        <div className="eir-btn-bar">
          <button
            type="button"
            className="eir-btn eir-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="eir-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="eir-btn" onClick={handleExportToXL}>
            ExportToXL
          </button>
          <button type="button" className="eir-btn eir-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="eir-table-wrapper">
        <table className="eir-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Invoice No</th>
              <th>Invoice Date</th>
              <th>Customer Name</th>
              <th>GSTIN</th>
              <th style={{ textAlign: "right" }}>Items</th>
              <th style={{ textAlign: "right" }}>Total Qty</th>
              <th style={{ textAlign: "right" }}>Taxable Amount</th>
              <th style={{ textAlign: "right" }}>GST Amount</th>
              <th style={{ textAlign: "right" }}>Total Amount</th>
              <th style={{ textAlign: "center" }}>IRN Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="11" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Fetching sales invoice details..." : "Click 'Grid View' to load e-Invoice bills."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.invoice_no}</td>
                  <td>{r.invoice_date}</td>
                  <td>{r.customer_name}</td>
                  <td>{r.gstin}</td>
                  <td style={{ textAlign: "right" }}>{r.items_count}</td>
                  <td style={{ textAlign: "right" }}>{r.total_qty}</td>
                  <td style={{ textAlign: "right" }}>{r.taxable_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.gst_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.total_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "center", fontWeight: "bold", color: r.irn_status === "GENERATED" ? "#1a5c28" : "#d9534f" }}>
                    {r.irn_status}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="eir-bottom-bar">
        <span className="eir-label">FilePath:</span>
        <input
          type="text"
          className="eir-input"
          value={filePath}
          onChange={(e) => setFilePath(e.target.value)}
          style={{ width: "240px" }}
        />
        <button
          type="button"
          style={{ height: "22px", padding: "0 6px", cursor: "pointer" }}
          onClick={() => {
            const p = prompt("Enter File Path:", filePath);
            if (p) setFilePath(p);
          }}
        >
          ...
        </button>

        <span className="eir-shortcuts">
          F2 &gt;&gt;&gt; Document Report &nbsp;&nbsp;&nbsp;&nbsp; F3 &gt;&gt;&gt; E - Way Bill
        </span>

        <button
          type="button"
          className="eir-action-btn"
          onClick={() => handleGenerateEInvoice("E-INVOICEBSC")}
        >
          E-INVOICEBSC
        </button>
        <button
          type="button"
          className="eir-action-btn"
          onClick={() => handleGenerateEInvoice("E-INVOICE OTHER")}
        >
          E-INVOICE OTHER
        </button>
        <button
          type="button"
          className="eir-action-btn"
          onClick={() => handleGenerateEInvoice("E-Invoice")}
        >
          E-Invoice
        </button>
      </div>
    </div>
  );
};

export default EInvoiceBillReport;
