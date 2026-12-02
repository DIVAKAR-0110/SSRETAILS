import React, { useState, useEffect } from "react";
import axios from "axios";
import "./ProductWiseSalesTaxReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const ProductWiseSalesTaxReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [companyCode, setCompanyCode] = useState("");
  const [productName, setProductName] = useState("");
  const [locationCode, setLocationCode] = useState("1");
  const [taxCode, setTaxCode] = useState("");
  const [summary, setSummary] = useState(false);
  const [salesInvoice, setSalesInvoice] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [taxes, setTaxes] = useState([]);
  const [rows, setRows] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [compRes, taxRes] = await Promise.all([
        axios.get(`${API_BASE}/company-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/tax-type-mas/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(compRes.data)) setCompanies(compRes.data);
      if (Array.isArray(taxRes.data)) setTaxes(taxRes.data);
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
        company_code: companyCode ? parseInt(companyCode, 10) : 0,
        product_name: productName.trim(),
        location_code: parseInt(locationCode, 10) || 1,
        tax_code: taxCode ? parseInt(taxCode, 10) : 0,
        summary: summary,
        sales_invoice: salesInvoice
      };

      const res = await axios.post(`${API_BASE}/reports/sales/tax/productwise-tax/grid-view/`, payload);
      setRows(res.data.rows || []);
      setReportSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating ProductWise Sales Tax report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Product Name,Tax %,Qty,Sales Amount,Tax Amount,Net Amount\n";
    rows.forEach(r => {
      csv += `"${r.product_name}",${r.tax_percent},${r.qty},${r.sales_amount},${r.tax_amount},${r.net_amount}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ProductWise_Sales_Tax_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="pwstr-container">
      <fieldset className="pwstr-fieldset">
        <legend className="pwstr-legend">Filtering Details</legend>
        <div className="pwstr-grid-inputs">
          <span className="pwstr-label">From Date</span>
          <input
            type="date"
            className="pwstr-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="pwstr-label">Company</span>
          <select
            className="pwstr-select"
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

          <span className="pwstr-label">Location</span>
          <select
            className="pwstr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="pwstr-label">To Date</span>
          <input
            type="date"
            className="pwstr-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="pwstr-label">Product</span>
          <input
            type="text"
            className="pwstr-input"
            placeholder="Search product..."
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
          />

          <span className="pwstr-label">Tax</span>
          <select
            className="pwstr-select"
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
        </div>

        <div className="pwstr-chk-row">
          <label className="pwstr-check-label">
            <input
              type="checkbox"
              checked={summary}
              onChange={(e) => setSummary(e.target.checked)}
            />
            Summary
          </label>
          <label className="pwstr-check-label">
            <input
              type="checkbox"
              checked={salesInvoice}
              onChange={(e) => setSalesInvoice(e.target.checked)}
            />
            SalesInvoice
          </label>
        </div>

        <div className="pwstr-btn-bar">
          <button
            type="button"
            className="pwstr-btn pwstr-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="pwstr-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="pwstr-btn" onClick={handleExportToXL}>
            ExportToXL
          </button>
          <button type="button" className="pwstr-btn pwstr-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </fieldset>

      <div className="pwstr-table-wrapper">
        <table className="pwstr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Product Name</th>
              <th style={{ textAlign: "right" }}>Tax %</th>
              <th style={{ textAlign: "right" }}>Qty</th>
              <th style={{ textAlign: "right" }}>Sales Amount</th>
              <th style={{ textAlign: "right" }}>Tax Amount</th>
              <th style={{ textAlign: "right" }}>Net Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Calculating product taxes..." : "Click 'Grid View' to load product-wise taxes."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.product_name}</td>
                  <td style={{ textAlign: "right" }}>{r.tax_percent?.toFixed(2)}%</td>
                  <td style={{ textAlign: "right" }}>{r.qty}</td>
                  <td style={{ textAlign: "right" }}>{r.sales_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.tax_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {reportSummary && (
        <div className="pwstr-footer-bar">
          <span>Products: {reportSummary.total_records}</span>
          <span>Qty: {reportSummary.total_qty}</span>
          <span>Sales: ₹{reportSummary.total_sales?.toFixed(2)}</span>
          <span>Tax: ₹{reportSummary.total_tax?.toFixed(2)}</span>
          <span>Net: ₹{reportSummary.total_net?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default ProductWiseSalesTaxReport;
