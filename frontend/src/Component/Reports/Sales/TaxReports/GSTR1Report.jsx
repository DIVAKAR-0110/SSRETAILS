import React, { useState, useEffect } from "react";
import axios from "axios";
import "./GSTR1Report.css";

const API_BASE = "http://127.0.0.1:8000/api";

const GSTR1Report = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("1");
  const [productName, setProductName] = useState("");

  const [hsnSummary, setHsnSummary] = useState(false);
  const [purchaseType, setPurchaseType] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [itemCategory, setItemCategory] = useState("");

  const [isPurchase, setIsPurchase] = useState(false);
  const [isSales, setIsSales] = useState(true);
  const [isSalesInvoice, setIsSalesInvoice] = useState(false);
  const [isSalesInvoiceReturn, setIsSalesInvoiceReturn] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [compRes, catRes] = await Promise.all([
        axios.get(`${API_BASE}/company-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/item-category-mas8/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(compRes.data)) setCompanies(compRes.data);
      if (Array.isArray(catRes.data)) setCategories(catRes.data);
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
        product_name: productName.trim(),
        hsn_summary: hsnSummary,
        purchase_type: purchaseType,
        hsn_code: hsnCode,
        item_category: itemCategory,
        is_purchase: isPurchase,
        is_sales: isSales,
        is_sales_invoice: isSalesInvoice,
        is_sales_invoice_return: isSalesInvoiceReturn
      };

      const res = await axios.post(`${API_BASE}/reports/sales/tax/gst-r1/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating GST R 1 report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "HSN Code,Description,UQC,Total Qty,Total Value,Taxable Value,CGST,SGST,IGST,Total Tax\n";
    rows.forEach(r => {
      csv += `"${r.hsn_code}","${r.description}","${r.uqc}",${r.total_qty},${r.total_value},${r.taxable_value},${r.cgst_amt},${r.sgst_amt},${r.igst_amt},${r.total_tax}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GSTR1_Report_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="gstr1-container">
      <fieldset className="gstr1-fieldset">
        <legend className="gstr1-legend">FILTERING DETAILS</legend>
        <div className="gstr1-row-1">
          <span className="gstr1-label">From Date:</span>
          <input
            type="date"
            className="gstr1-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="gstr1-label">To Date:</span>
          <input
            type="date"
            className="gstr1-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="gstr1-label">Location:</span>
          <select
            className="gstr1-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="gstr1-label">Company:</span>
          <select
            className="gstr1-select"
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
        </div>

        <div className="gstr1-row-2">
          <label className="gstr1-check-label">
            <input
              type="checkbox"
              checked={hsnSummary}
              onChange={(e) => setHsnSummary(e.target.checked)}
            />
            HSN SUMMARY
          </label>

          <span className="gstr1-label">PurchaseType:</span>
          <input
            type="text"
            className="gstr1-input"
            value={purchaseType}
            placeholder="Type"
            onChange={(e) => setPurchaseType(e.target.value)}
            style={{ width: "100px" }}
          />

          <span className="gstr1-label">HSNCODE:</span>
          <input
            type="text"
            className="gstr1-input"
            value={hsnCode}
            placeholder="HSN"
            onChange={(e) => setHsnCode(e.target.value)}
            style={{ width: "120px" }}
          />

          <span className="gstr1-label">Item Category:</span>
          <select
            className="gstr1-select"
            value={itemCategory}
            onChange={(e) => setItemCategory(e.target.value)}
            style={{ width: "140px" }}
          >
            <option value="">[ALL]</option>
            {categories.map((cat) => (
              <option key={cat.Code || cat.code} value={cat.Name || cat.name}>
                {cat.Name || cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="gstr1-row-3">
          <label className="gstr1-check-label">
            <input
              type="checkbox"
              checked={isPurchase}
              onChange={(e) => setIsPurchase(e.target.checked)}
            />
            Purchase
          </label>
          <label className="gstr1-check-label">
            <input
              type="checkbox"
              checked={isSales}
              onChange={(e) => setIsSales(e.target.checked)}
            />
            Sales
          </label>
          <label className="gstr1-check-label">
            <input
              type="checkbox"
              checked={isSalesInvoice}
              onChange={(e) => setIsSalesInvoice(e.target.checked)}
            />
            Sales Invoice
          </label>
          <label className="gstr1-check-label">
            <input
              type="checkbox"
              checked={isSalesInvoiceReturn}
              onChange={(e) => setIsSalesInvoiceReturn(e.target.checked)}
            />
            Sales Invoice Return
          </label>
        </div>

        <div className="gstr1-btn-bar">
          <button
            type="button"
            className="gstr1-btn gstr1-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="gstr1-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="gstr1-btn" onClick={handleExportToXL}>
            ExportTOXL
          </button>
          <button type="button" className="gstr1-btn gstr1-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </fieldset>

      <div className="gstr1-table-wrapper">
        <table className="gstr1-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>HSN Code</th>
              <th>Description</th>
              <th>UQC</th>
              <th style={{ textAlign: "right" }}>Total Qty</th>
              <th style={{ textAlign: "right" }}>Total Value</th>
              <th style={{ textAlign: "right" }}>Taxable Value</th>
              <th style={{ textAlign: "right" }}>CGST</th>
              <th style={{ textAlign: "right" }}>SGST</th>
              <th style={{ textAlign: "right" }}>IGST</th>
              <th style={{ textAlign: "right" }}>Total Tax</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="11" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Formatting GSTR-1 returns..." : "Click 'Grid View' to compile GSTR-1 outward supplies return."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.hsn_code}</td>
                  <td>{r.description}</td>
                  <td>{r.uqc}</td>
                  <td style={{ textAlign: "right" }}>{r.total_qty}</td>
                  <td style={{ textAlign: "right" }}>{r.total_value?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.taxable_value?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.cgst_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.sgst_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.igst_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.total_tax?.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="gstr1-footer-bar">
          <span>HSN Lines: {summary.total_records}</span>
          <span>Qty: {summary.total_qty}</span>
          <span>Taxable: ₹{summary.total_taxable?.toFixed(2)}</span>
          <span>Tax: ₹{summary.total_tax?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default GSTR1Report;
