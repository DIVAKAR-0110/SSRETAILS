import React, { useState, useEffect } from "react";
import "./LREntryReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function LREntryReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(0);
  const [companyCode, setCompanyCode] = useState(1);
  const [agentCode, setAgentCode] = useState(0);
  const [supplierCode, setSupplierCode] = useState(0);
  const [cityCode, setCityCode] = useState(0);
  const [categoryCode, setCategoryCode] = useState(0);
  const [lrNo, setLrNo] = useState("");
  const [transportCode, setTransportCode] = useState(0);
  const [invoiceWise, setInvoiceWise] = useState(false);
  const [rowDetails, setRowDetails] = useState(false);

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [transports, setTransports] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [cities, setCities] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/lr/entry-report/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.transports) setTransports(data.transports);
        if (data.suppliers) setSuppliers(data.suppliers);
        if (data.cities) setCities(data.cities);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/lr/entry-report/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        agent_code: agentCode,
        supplier_code: supplierCode,
        city_code: cityCode,
        category_code: categoryCode,
        lr_no: lrNo,
        transport_code: transportCode,
        invoice_wise: invoiceWise,
        row_details: rowDetails,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          setRows(data.rows || []);
          setSummary(data.summary || null);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleExportExcel = () => {
    fetch(`${API_BASE}/lr/entry-report/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        lr_no: lrNo,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "LREntryReport.csv";
        a.click();
      })
      .catch((err) => alert(err.message));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="lr-container">
      <div className="lr-panel">
        <div className="lr-title">LR SUMMARY REPORTS</div>

        <div className="lr-filter-box">
          <div className="lr-row">
            <div className="lr-field">
              <span className="lr-label">From Date</span>
              <input
                type="date"
                className="lr-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="lr-field">
              <span className="lr-label">To Date</span>
              <input
                type="date"
                className="lr-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="lr-field">
              <span className="lr-label">Location</span>
              <select
                className="lr-select"
                value={locationCode}
                onChange={(e) => setLocationCode(Number(e.target.value))}
              >
                <option value={0}>[SELECT]</option>
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>
                    {l.LocationName}
                  </option>
                ))}
              </select>
            </div>

            <div className="lr-field">
              <span className="lr-label">Company</span>
              <select
                className="lr-select"
                value={companyCode}
                onChange={(e) => setCompanyCode(Number(e.target.value))}
              >
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>
                    {c.CompanyName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lr-row">
            <div className="lr-field">
              <span className="lr-label">Agent</span>
              <select className="lr-select" value={agentCode} onChange={(e) => setAgentCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
              </select>
            </div>

            <div className="lr-field">
              <span className="lr-label">Supplier</span>
              <select
                className="lr-select"
                value={supplierCode}
                onChange={(e) => setSupplierCode(Number(e.target.value))}
              >
                <option value={0}>[SELECT]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>
                    {s.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lr-field">
              <span className="lr-label">City</span>
              <select className="lr-select" value={cityCode} onChange={(e) => setCityCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {cities.map((ct) => (
                  <option key={ct.Code} value={ct.Code}>
                    {ct.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lr-field">
              <span className="lr-label">Category</span>
              <select className="lr-select" value={categoryCode} onChange={(e) => setCategoryCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
              </select>
            </div>
          </div>

          <div className="lr-row">
            <div className="lr-field">
              <span className="lr-label">LRNo</span>
              <input
                type="text"
                className="lr-input"
                value={lrNo}
                onChange={(e) => setLrNo(e.target.value)}
                style={{ width: "130px" }}
              />
            </div>

            <div className="lr-field">
              <span className="lr-label">Transport</span>
              <select
                className="lr-select"
                value={transportCode}
                onChange={(e) => setTransportCode(Number(e.target.value))}
              >
                <option value={0}>[SELECT]</option>
                {transports.map((t) => (
                  <option key={t.Code} value={t.Code}>
                    {t.Name}
                  </option>
                ))}
              </select>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={invoiceWise}
                onChange={(e) => setInvoiceWise(e.target.checked)}
              />
              Invoice Wise
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={rowDetails}
                onChange={(e) => setRowDetails(e.target.checked)}
              />
              Row Details
            </label>

            <div className="lr-btn-group">
              <button className="lr-btn lr-btn-grid" onClick={handleGridView} disabled={loading}>
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button className="lr-btn lr-btn-print" onClick={() => window.print()}>
                Print View
              </button>
              <button className="lr-btn lr-btn-export" onClick={handleExportExcel}>
                Export To XL
              </button>
              <button className="lr-btn lr-btn-close" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>
        </div>

        <div className="lr-table-wrapper">
          <table className="lr-table">
            <thead>
              <tr>
                <th style={{ width: "24px" }}></th>
                <th>Company</th>
                <th>Supplier</th>
                <th>City</th>
                <th>Transport</th>
                <th>Entry No</th>
                <th>Entry Date</th>
                <th>LR No</th>
                <th>LR Date</th>
                <th style={{ textAlign: "right" }}>Bundles</th>
                <th style={{ textAlign: "right" }}>LR Amount</th>
                <th style={{ textAlign: "right" }}>Freight Amount</th>
                <th style={{ textAlign: "right" }}>Other Amount</th>
                <th style={{ textAlign: "right" }}>Total Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="14" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No LR summary records found.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr
                    key={idx}
                    className={selectedIdx === idx ? "selected" : ""}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    <td style={{ textAlign: "center", color: "#004085" }}>{selectedIdx === idx ? "►" : ""}</td>
                    <td>{r.Company}</td>
                    <td>{r.Supplier}</td>
                    <td>{r.City}</td>
                    <td>{r.Transport}</td>
                    <td>{r.EntryNo}</td>
                    <td>{r.EntryDate}</td>
                    <td>{r.LRNo}</td>
                    <td>{r.LRDate}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Bundles || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.LRAmount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.FreightAmount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.OtherAmount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.TotalAmount || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="lr-footer">
          <div className="lr-footer-shortcut">Press F2 Document Report</div>
          <div style={{ display: "flex", gap: "20px" }}>
            <span>Total Records: {summary?.total_count || rows.length}</span>
            <span>Total Bundles: {Number(summary?.total_bundles || 0).toFixed(2)}</span>
            <span>Total Amount: {Number(summary?.total_amount || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
