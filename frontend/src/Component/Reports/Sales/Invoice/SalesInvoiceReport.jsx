import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesInvoiceReport.css";

const API_BASE = "http://localhost:8000/api/reports/sales/invoice/sales-invoice";

export default function SalesInvoiceReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("01/08/2025");
  const [toDate, setToDate] = useState("02/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [company, setCompany] = useState("SRI GANESHAA SILKS");
  const [customer, setCustomer] = useState("");
  const [category, setCategory] = useState("");
  const [printFunction, setPrintFunction] = useState("");
  const [invoice, setInvoice] = useState("");

  const [invoiceFormat, setInvoiceFormat] = useState(false);
  const [bill, setBill] = useState(false);
  const [detailView, setDetailView] = useState(false);
  const [discountRateBased, setDiscountRateBased] = useState(false);

  const [customersList, setCustomersList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.customers) setCustomersList(res.data.customers);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    axios
      .post(`${API_BASE}/filter/`, {
        from_date: fromDate,
        to_date: toDate,
        location,
        company,
        customer,
        category,
        print_function: printFunction,
        invoice,
        invoice_format: invoiceFormat,
        bill,
        detail_view: detailView,
        discount_rate_based: discountRateBased,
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

  const totalAdv = gridData.reduce((acc, r) => acc + (parseFloat(r["Adv Amt"]) || 0), 0);
  const totalInv = gridData.reduce((acc, r) => acc + (parseFloat(r["Inv Amt"]) || 0), 0);

  return (
    <div className="sir-root">
      {/* Filtering Details Box */}
      <div className="sir-filter-box">
        <div className="sir-box-header">FILTERING DETAILS</div>

        {/* Row 1 */}
        <div className="sir-row">
          <div className="sir-col">
            <label>From Date</label>
            <input
              type="text"
              className="sir-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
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
          <div className="sir-col sir-col-wide">
            <label>Customer</label>
            <select
              className="sir-select"
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
            >
              <option value="">[ALL]</option>
              {customersList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2 */}
        <div className="sir-row">
          <div className="sir-col">
            <label>Location</label>
            <select
              className="sir-select"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="KOLLEGAL">KOLLEGAL</option>
              <option value="HEAD OFFICE">HEAD OFFICE</option>
            </select>
          </div>
          <div className="sir-col">
            <label>Company</label>
            <input
              type="text"
              className="sir-input sir-disabled"
              disabled
              value={company}
            />
          </div>
          <div className="sir-checks-group">
            <label className="sir-chk">
              <input
                type="checkbox"
                checked={invoiceFormat}
                onChange={(e) => setInvoiceFormat(e.target.checked)}
              />
              Invoice Format
            </label>
            <label className="sir-chk">
              <input
                type="checkbox"
                checked={bill}
                onChange={(e) => setBill(e.target.checked)}
              />
              Bill
            </label>
            <label className="sir-chk">
              <input
                type="checkbox"
                checked={detailView}
                onChange={(e) => setDetailView(e.target.checked)}
              />
              Detail View
            </label>
          </div>
        </div>

        {/* Row 3 */}
        <div className="sir-row">
          <div className="sir-col">
            <label>Category</label>
            <select
              className="sir-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">[SELECT]</option>
              <option value="SILK">SILK</option>
              <option value="COTTON">COTTON</option>
            </select>
          </div>
          <div className="sir-col">
            <label>Print Function</label>
            <select
              className="sir-select"
              value={printFunction}
              onChange={(e) => setPrintFunction(e.target.value)}
            >
              <option value="">[SELECT]</option>
              <option value="NORMAL">NORMAL</option>
              <option value="DETAILED">DETAILED</option>
            </select>
          </div>
          <div className="sir-col">
            <label>Invoice</label>
            <select
              className="sir-select"
              value={invoice}
              onChange={(e) => setInvoice(e.target.value)}
            >
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sir-checks-group">
            <label className="sir-chk">
              <input
                type="checkbox"
                checked={discountRateBased}
                onChange={(e) => setDiscountRateBased(e.target.checked)}
              />
              Discount Rate Based
            </label>
          </div>
        </div>

        {/* Button Bar */}
        <div className="sir-actions">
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

      {/* Grid Table */}
      <div className="sir-grid-container">
        <table className="sir-table">
          <thead>
            <tr>
              <th className="sir-th-sel"></th>
              <th>EntryId</th>
              <th>EntryNo</th>
              <th>Company</th>
              <th>Customer</th>
              <th>City</th>
              <th>PARTICULARS</th>
              <th>Inv No</th>
              <th>Inv Date</th>
              <th className="sir-num">Adv Amt</th>
              <th className="sir-num">Inv Amt</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="11" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="11" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="sir-td-sel">▶</td>
                  <td>{r.EntryId}</td>
                  <td>{r.EntryNo}</td>
                  <td>{r.Company}</td>
                  <td>{r.Customer}</td>
                  <td>{r.City}</td>
                  <td>{r.PARTICULARS}</td>
                  <td>{r["Inv No"]}</td>
                  <td>{r["Inv Date"]}</td>
                  <td className="sir-num">{(parseFloat(r["Adv Amt"]) || 0).toFixed(2)}</td>
                  <td className="sir-num">{(parseFloat(r["Inv Amt"]) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Totals Footer */}
      <div className="sir-footer-bar">
        <div className="sir-footer-spacer"></div>
        <div className="sir-footer-box">
          <span className="sir-f-val">{totalAdv.toFixed(2)}</span>
        </div>
        <div className="sir-footer-box">
          <span className="sir-f-val">{totalInv.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
