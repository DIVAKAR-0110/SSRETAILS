// frontend/src/Component/Reports/Sales/SalesApprovalReport.jsx
import React, { useState, useEffect } from "react";
import "./SalesApprovalReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SalesApprovalReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [customerCode, setCustomerCode] = useState("");
  const [customers, setCustomers] = useState([]);
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companyCode, setCompanyCode] = useState("");
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);

  // Checkboxes
  const [invoiceFormat, setInvoiceFormat] = useState(false);
  const [bill, setBill] = useState(false);
  const [approvalPending, setApprovalPending] = useState(false);
  const [detailView, setDetailView] = useState(false);

  const [categoryCode, setCategoryCode] = useState("");
  const [categories, setCategories] = useState([
    { Code: 1, Name: "PULLOVER" },
    { Code: 2, Name: "SHIRTS" },
  ]);
  const [printFunction, setPrintFunction] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [discountRateBased, setDiscountRateBased] = useState(false);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/locations/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLocations(data);
      })
      .catch(() => {});

    fetch(`${API_BASE}/customermaster/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setCustomers(data);
      })
      .catch(() => {});
  }, []);

  const handleFetchGrid = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/sales/approval/report/grid-view/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        customer_code: customerCode || 0,
        location_code: locationCode,
        company_code: companyCode || 0,
        category_code: categoryCode || 0,
        print_function: printFunction,
        invoice_no: invoiceNo,
        invoice_format: invoiceFormat,
        bill: bill,
        approval_pending: approvalPending,
        detail_view: detailView,
        discount_rate_based: discountRateBased,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
        } else {
          setRows(data.rows || []);
          setSummary(data.summary || null);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(`Failed to load grid: ${err.message}`);
      });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    const csvContent =
      "data:text/csv;charset=utf-8," +
      ["EntryId,EntryNo,Company,Customer,City,PARTICULARS,Inv No,Inv Date,Adv Amt,Inv Amt"]
        .concat(
          rows.map(
            (r) =>
              `"${r.entry_id}","${r.entry_no}","${r.company}","${r.customer}","${r.city}","${r.particulars}","${r.inv_no}","${r.inv_date}",${r.adv_amt},${r.inv_amt}`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `SalesApprovalReport_${fromDate}_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="sales-approval-rpt-container">
      <div className="sar-filter-box">
        <div className="sar-title">FILTERING DETAILS</div>

        <div className="sar-form-grid">
          {/* Row 1 */}
          <div className="sar-row">
            <div className="sar-field">
              <span className="sar-label">From Date</span>
              <input
                type="date"
                className="sar-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="sar-field">
              <span className="sar-label">To Date</span>
              <input
                type="date"
                className="sar-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            <div className="sar-field">
              <span className="sar-label">Customer</span>
              <select
                className="sar-select"
                style={{ width: "240px" }}
                value={customerCode}
                onChange={(e) => setCustomerCode(e.target.value)}
              >
                <option value="">[ALL CUSTOMERS]</option>
                {customers.map((c) => (
                  <option key={c.CustomerCode || c.id} value={c.CustomerCode || c.id}>
                    {c.CustomerName || c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2 */}
          <div className="sar-row">
            <div className="sar-field">
              <span className="sar-label">Location</span>
              <select
                className="sar-select"
                value={locationCode}
                onChange={(e) => setLocationCode(Number(e.target.value))}
              >
                {locations.map((loc) => (
                  <option key={loc.LocationCode || loc.id} value={loc.LocationCode || loc.id}>
                    {loc.LocationName || loc.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sar-field">
              <span className="sar-label">Company</span>
              <input
                type="text"
                className="sar-input"
                style={{ width: "160px" }}
                value="SRI GANESHAA SILKS"
                readOnly
              />
            </div>

            <div className="sar-checkboxes">
              <label className="sar-check-label">
                <input
                  type="checkbox"
                  checked={invoiceFormat}
                  onChange={(e) => setInvoiceFormat(e.target.checked)}
                />
                Invoice Format
              </label>
              <label className="sar-check-label">
                <input
                  type="checkbox"
                  checked={bill}
                  onChange={(e) => setBill(e.target.checked)}
                />
                Bill
              </label>
              <label className="sar-check-label">
                <input
                  type="checkbox"
                  checked={approvalPending}
                  onChange={(e) => setApprovalPending(e.target.checked)}
                />
                Approval Pending
              </label>
              <label className="sar-check-label">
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
          <div className="sar-row">
            <div className="sar-field">
              <span className="sar-label">Category</span>
              <select
                className="sar-select"
                value={categoryCode}
                onChange={(e) => setCategoryCode(e.target.value)}
              >
                <option value="">[ALL]</option>
                {categories.map((cat) => (
                  <option key={cat.Code} value={cat.Code}>
                    {cat.Name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sar-field">
              <span className="sar-label">Print Function</span>
              <select
                className="sar-select"
                value={printFunction}
                onChange={(e) => setPrintFunction(e.target.value)}
              >
                <option value="">[SELECT]</option>
                <option value="1">Standard Tax Invoice</option>
              </select>
            </div>
            <div className="sar-field">
              <span className="sar-label">Invoice</span>
              <input
                type="text"
                className="sar-input"
                style={{ width: "120px" }}
                value={invoiceNo}
                placeholder="Invoice No"
                onChange={(e) => setInvoiceNo(e.target.value)}
              />
            </div>

            <label className="sar-check-label" style={{ marginLeft: "6px" }}>
              <input
                type="checkbox"
                checked={discountRateBased}
                onChange={(e) => setDiscountRateBased(e.target.checked)}
              />
              Discount Rate Based
            </label>

            <div className="sar-actions">
              <button
                type="button"
                className="sar-btn sar-btn-grid"
                onClick={handleFetchGrid}
                disabled={loading}
              >
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button
                type="button"
                className="sar-btn"
                onClick={handlePrint}
              >
                Print View
              </button>
              <button
                type="button"
                className="sar-btn"
                onClick={handleExport}
              >
                ExportTOXL
              </button>
              <button
                type="button"
                className="sar-btn sar-btn-close"
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="sar-grid-panel">
        <table className="sar-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}>#</th>
              <th>EntryId</th>
              <th>EntryNo</th>
              <th>Company</th>
              <th>Customer</th>
              <th>City</th>
              <th>PARTICULARS</th>
              <th>Inv No</th>
              <th>Inv Date</th>
              <th style={{ textAlign: "right" }}>Adv Amt</th>
              <th style={{ textAlign: "right" }}>Inv Amt</th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((r, i) => (
                <tr
                  key={i}
                  className={selectedIdx === i ? "selected" : ""}
                  onClick={() => setSelectedIdx(i)}
                >
                  <td>{i + 1}</td>
                  <td>{r.entry_id}</td>
                  <td>{r.entry_no}</td>
                  <td>{r.company}</td>
                  <td>{r.customer}</td>
                  <td>{r.city}</td>
                  <td>{r.particulars}</td>
                  <td>{r.inv_no || "-"}</td>
                  <td>{r.inv_date || "-"}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.adv_amt).toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.inv_amt).toFixed(2)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={11} style={{ textAlign: "center", padding: "30px", color: "#888" }}>
                  {loading ? "Fetching approvals..." : "No records to display. Click 'Grid View' to search."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="sar-footer">
        <div className="sar-shortcut-bar">
          F2 &gt;&gt;&gt; Document Report. F8 &lt;&lt;&lt; Sales Invoice F9 &lt;&lt;&lt; Sales Invoice
        </div>
        <div className="sar-totals-bar">
          <span>Adv Amt: {summary ? summary.total_adv_amt.toFixed(2) : "0.00"}</span>
          <span>Inv Amt: {summary ? summary.total_inv_amt.toFixed(2) : "0.00"}</span>
        </div>
      </div>
    </div>
  );
}
