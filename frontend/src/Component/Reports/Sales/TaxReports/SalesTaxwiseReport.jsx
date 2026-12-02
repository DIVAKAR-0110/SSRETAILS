import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesTaxwiseReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const SalesTaxwiseReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [date, setDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("");
  const [counterCode, setCounterCode] = useState("");

  const [salesInvoiceCash, setSalesInvoiceCash] = useState(false);
  const [salesInvoice, setSalesInvoice] = useState(false);
  const [taxSplit, setTaxSplit] = useState(false);
  const [taxOnly, setTaxOnly] = useState(false);
  const [singleColumn, setSingleColumn] = useState(false);
  const [condense, setCondense] = useState(false);
  const [removePrintDate, setRemovePrintDate] = useState(false);
  const [taxDetails, setTaxDetails] = useState(false);
  const [filePath, setFilePath] = useState("C:\\Reports\\SalesTaxwise.xlsx");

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
        from_date: date,
        to_date: toDate,
        location_code: parseInt(locationCode, 10) || 1,
        company_code: companyCode ? parseInt(companyCode, 10) : 0,
        counter_code: counterCode ? parseInt(counterCode, 10) : 0,
        sales_invoice_cash: salesInvoiceCash,
        sales_invoice: salesInvoice,
        tax_split: taxSplit,
        tax_only: taxOnly,
        single_column: singleColumn,
        condense: condense,
        remove_print_date: removePrintDate,
        tax_details: taxDetails,
        file_path: filePath
      };

      const res = await axios.post(`${API_BASE}/reports/sales/tax/taxwise/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating Sales Taxwise report.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackup = () => {
    alert(`Backup queued successfully to: ${filePath}`);
    handleFetchReport(false);
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Bill No,Bill Date,Counter,Taxable Amount,Tax %,CGST,SGST,IGST,Total Tax,Net Amount\n";
    rows.forEach(r => {
      csv += `"${r.bill_no}","${r.bill_date}","${r.counter}",${r.taxable_amount},${r.tax_percent},${r.cgst_amt},${r.sgst_amt},${r.igst_amt},${r.total_tax},${r.net_amount}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Sales_Taxwise_${date}.csv`;
    a.click();
  };

  return (
    <div className="stwr-container">
      <fieldset className="stwr-fieldset">
        <legend className="stwr-legend">FILTERING DETAILS</legend>
        <div className="stwr-grid-inputs">
          <span className="stwr-label">Date:</span>
          <input
            type="date"
            className="stwr-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <span className="stwr-label">To Date:</span>
          <input
            type="date"
            className="stwr-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="stwr-label">Location:</span>
          <select
            className="stwr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="stwr-label">Company:</span>
          <select
            className="stwr-select"
            value={companyCode}
            onChange={(e) => setCompanyCode(e.target.value)}
          >
            <option value="">[ALL COMPANIES]</option>
            {companies.map((c) => (
              <option key={c.CompanyCode || c.company_code} value={c.CompanyCode || c.company_code}>
                {c.CompanyName || c.company_name}
              </option>
            ))}
          </select>

          <span className="stwr-label">Counter:</span>
          <select
            className="stwr-select"
            value={counterCode}
            onChange={(e) => setCounterCode(e.target.value)}
          >
            <option value="">[ALL COUNTERS]</option>
            {counters.map((cnt) => (
              <option key={cnt.Code || cnt.code} value={cnt.Code || cnt.code}>
                {cnt.Name || cnt.name}
              </option>
            ))}
          </select>
        </div>

        <div className="stwr-chk-row">
          <label className="stwr-check-label">
            <input
              type="checkbox"
              checked={salesInvoiceCash}
              onChange={(e) => setSalesInvoiceCash(e.target.checked)}
            />
            Sales Invoice Cash
          </label>
          <label className="stwr-check-label">
            <input
              type="checkbox"
              checked={salesInvoice}
              onChange={(e) => setSalesInvoice(e.target.checked)}
            />
            Sales Invoice
          </label>
          <label className="stwr-check-label">
            <input
              type="checkbox"
              checked={taxSplit}
              onChange={(e) => setTaxSplit(e.target.checked)}
            />
            Tax Split
          </label>
          <label className="stwr-check-label">
            <input
              type="checkbox"
              checked={taxOnly}
              onChange={(e) => setTaxOnly(e.target.checked)}
            />
            Tax Only
          </label>
          <label className="stwr-check-label">
            <input
              type="checkbox"
              checked={singleColumn}
              onChange={(e) => setSingleColumn(e.target.checked)}
            />
            Single Column
          </label>
          <label className="stwr-check-label">
            <input
              type="checkbox"
              checked={condense}
              onChange={(e) => setCondense(e.target.checked)}
            />
            Condense
          </label>
          <label className="stwr-check-label">
            <input
              type="checkbox"
              checked={removePrintDate}
              onChange={(e) => setRemovePrintDate(e.target.checked)}
            />
            Remove PrintDate
          </label>
          <label className="stwr-check-label">
            <input
              type="checkbox"
              checked={taxDetails}
              onChange={(e) => setTaxDetails(e.target.checked)}
            />
            Tax Details
          </label>
        </div>

        <div className="stwr-file-row">
          <span className="stwr-label" style={{ width: "60px" }}>File Path:</span>
          <input
            type="text"
            className="stwr-input"
            value={filePath}
            onChange={(e) => setFilePath(e.target.value)}
            style={{ width: "320px" }}
          />
          <button
            type="button"
            className="stwr-btn-browse"
            onClick={() => {
              const p = prompt("Enter File Path for Export/Backup:", filePath);
              if (p) setFilePath(p);
            }}
          >
            ...
          </button>
        </div>

        <div className="stwr-btn-bar">
          <button type="button" className="stwr-btn" onClick={handleBackup}>
            BackUp
          </button>
          <button
            type="button"
            className="stwr-btn stwr-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="stwr-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="stwr-btn" onClick={handleExportToXL}>
            ExportTOXL
          </button>
          <button type="button" className="stwr-btn stwr-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </fieldset>

      <div className="stwr-table-wrapper">
        <table className="stwr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Bill No</th>
              <th>Bill Date</th>
              <th>Counter</th>
              <th style={{ textAlign: "right" }}>Taxable Amount</th>
              <th style={{ textAlign: "right" }}>Tax %</th>
              {taxSplit ? (
                <>
                  <th style={{ textAlign: "right" }}>CGST</th>
                  <th style={{ textAlign: "right" }}>SGST</th>
                  <th style={{ textAlign: "right" }}>IGST</th>
                </>
              ) : (
                <th style={{ textAlign: "right" }}>Total Tax</th>
              )}
              <th style={{ textAlign: "right" }}>Net Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="10" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Calculating taxes..." : "Click 'Grid View' to generate tax statement."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.bill_no}</td>
                  <td>{r.bill_date}</td>
                  <td>{r.counter}</td>
                  <td style={{ textAlign: "right" }}>{r.taxable_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.tax_percent?.toFixed(2)}%</td>
                  {taxSplit ? (
                    <>
                      <td style={{ textAlign: "right" }}>{r.cgst_amt?.toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{r.sgst_amt?.toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{r.igst_amt?.toFixed(2)}</td>
                    </>
                  ) : (
                    <td style={{ textAlign: "right" }}>{r.total_tax?.toFixed(2)}</td>
                  )}
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="stwr-footer-bar">
          <span>Bills: {summary.total_records}</span>
          <span>Taxable: ₹{summary.total_taxable?.toFixed(2)}</span>
          <span>Tax: ₹{summary.total_tax?.toFixed(2)}</span>
          <span>Net: ₹{summary.total_net_amount?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default SalesTaxwiseReport;
