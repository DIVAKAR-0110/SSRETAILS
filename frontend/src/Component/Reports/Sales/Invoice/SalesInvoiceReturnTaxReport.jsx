import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesInvoiceReport.css";

const API_BASE = "http://localhost:8000/api/reports/sales/invoice/sales-invoice-return-tax";

export default function SalesInvoiceReturnTaxReport({ onExit, onClose }) {
  const [date, setDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("02/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [company, setCompany] = useState("");
  const [counter, setCounter] = useState("");

  const [salesInvoiceCash, setSalesInvoiceCash] = useState(false);
  const [salesInvoice, setSalesInvoice] = useState(false);
  const [taxSplit, setTaxSplit] = useState(false);
  const [taxOnly, setTaxOnly] = useState(false);
  const [singleColumn, setSingleColumn] = useState(false);
  const [condense, setCondense] = useState(false);
  const [removePrintDate, setRemovePrintDate] = useState(false);
  const [taxDetails, setTaxDetails] = useState(false);
  const [filePath, setFilePath] = useState("");

  const [companiesList, setCompaniesList] = useState([]);
  const [countersList, setCountersList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.companies) setCompaniesList(res.data.companies);
        if (res.data.counters) setCountersList(res.data.counters);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    axios
      .post(`${API_BASE}/filter/`, {
        from_date: date,
        to_date: toDate,
        location,
        company,
        counter,
        sales_invoice_cash: salesInvoiceCash,
        sales_invoice: salesInvoice,
        tax_split: taxSplit,
        tax_only: taxOnly,
        single_column: singleColumn,
        condense,
        remove_print_date: removePrintDate,
        tax_details: taxDetails,
        file_path: filePath,
      })
      .then((res) => {
        setGridData(res.data || []);
      })
      .catch((err) => {
        console.error("Filter error:", err);
      })
      .finally(() => setLoading(false));
  };

  const handleExport = () => {
    window.open(`${API_BASE}/export_excel/`, "_blank");
  };

  return (
    <div className="sir-root">
      <div className="sir-box-header" style={{ marginBottom: "4px" }}>
        SALES TAXWISE REPORT
      </div>

      <div className="sir-filter-box">
        <div className="sir-box-header">^ FILTERING DETAILS</div>

        {/* Row 1 */}
        <div className="sir-row">
          <div className="sir-col">
            <label>Date</label>
            <input
              type="text"
              className="sir-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="sir-col">
            <label>To Date</label>
            <input
              type="text"
              className="sir-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div className="sir-col">
            <label>Location</label>
            <select
              className="sir-select"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="KOLLEGAL">KOLLEGAL</option>
            </select>
          </div>
          <div className="sir-col">
            <label>Company</label>
            <select
              className="sir-select"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {companiesList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sir-col">
            <label>Counter</label>
            <select
              className="sir-select"
              value={counter}
              onChange={(e) => setCounter(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {countersList.map((cnt) => (
                <option key={cnt.id} value={cnt.id}>
                  {cnt.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Checkboxes Row */}
        <div className="sir-row" style={{ marginTop: "6px" }}>
          <label className="sir-chk">
            <input
              type="checkbox"
              checked={salesInvoiceCash}
              onChange={(e) => setSalesInvoiceCash(e.target.checked)}
            />
            Sales Invoice Cash
          </label>
          <label className="sir-chk">
            <input
              type="checkbox"
              checked={salesInvoice}
              onChange={(e) => setSalesInvoice(e.target.checked)}
            />
            Sales Invoice
          </label>
          <label className="sir-chk">
            <input
              type="checkbox"
              checked={taxSplit}
              onChange={(e) => setTaxSplit(e.target.checked)}
            />
            Tax Split
          </label>
          <label className="sir-chk">
            <input
              type="checkbox"
              checked={taxOnly}
              onChange={(e) => setTaxOnly(e.target.checked)}
            />
            Tax Only
          </label>
          <label className="sir-chk">
            <input
              type="checkbox"
              checked={singleColumn}
              onChange={(e) => setSingleColumn(e.target.checked)}
            />
            Single Column
          </label>
          <label className="sir-chk">
            <input
              type="checkbox"
              checked={condense}
              onChange={(e) => setCondense(e.target.checked)}
            />
            Condense
          </label>
          <label className="sir-chk">
            <input
              type="checkbox"
              checked={removePrintDate}
              onChange={(e) => setRemovePrintDate(e.target.checked)}
            />
            Remove PrintDate
          </label>
          <label className="sir-chk">
            <input
              type="checkbox"
              checked={taxDetails}
              onChange={(e) => setTaxDetails(e.target.checked)}
            />
            Tax Details
          </label>
        </div>

        {/* File Path Row */}
        <div className="sir-row" style={{ marginTop: "6px" }}>
          <div className="sir-col" style={{ width: "100%" }}>
            <label>File Path</label>
            <input
              type="text"
              className="sir-input"
              style={{ flex: 1 }}
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
            />
            <button className="sir-btn sir-btn-tan" style={{ padding: "0 8px" }}>
              ...
            </button>
          </div>
        </div>

        {/* Button Bar */}
        <div className="sir-actions">
          <button className="sir-btn sir-btn-tan">BackUp</button>
          <button className="sir-btn sir-btn-green" onClick={handleGridView}>
            Grid View
          </button>
          <button className="sir-btn sir-btn-tan" onClick={() => window.print()}>
            Print View
          </button>
          <button className="sir-btn sir-btn-tan" onClick={handleExport}>
            ExportTOXL
          </button>
          <button className="sir-btn sir-btn-red" onClick={onClose || onExit}>
            Close
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="sir-grid-container">
        <table className="sir-table">
          <thead>
            <tr>
              <th className="sir-th-sel"></th>
              <th>EntryID</th>
              <th>EntryNo</th>
              <th>EntryDate</th>
              <th>TaxName</th>
              <th className="sir-num">TaxableAmt</th>
              <th className="sir-num">TaxPercent</th>
              <th className="sir-num">TaxAmt</th>
              <th className="sir-num">NetAmount</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="9" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="sir-td-sel">▶</td>
                  <td>{r.EntryID}</td>
                  <td>{r.EntryNo}</td>
                  <td>{r.EntryDate}</td>
                  <td>{r.TaxName}</td>
                  <td className="sir-num">{(parseFloat(r.TaxableAmt) || 0).toFixed(2)}</td>
                  <td className="sir-num">{(parseFloat(r.TaxPercent) || 0).toFixed(2)}</td>
                  <td className="sir-num">{(parseFloat(r.TaxAmt) || 0).toFixed(2)}</td>
                  <td className="sir-num">{(parseFloat(r.NetAmount) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
