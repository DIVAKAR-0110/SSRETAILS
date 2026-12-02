import React, { useState, useEffect } from "react";
import "./PurchaseLRComparisonReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function PurchaseLRComparisonReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(0);
  const [supplierCode, setSupplierCode] = useState(0);
  const [transportCode, setTransportCode] = useState(0);
  const [supplierPaid, setSupplierPaid] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [transports, setTransports] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/lr/purchase-comparison/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.suppliers) setSuppliers(data.suppliers);
        if (data.transports) setTransports(data.transports);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/lr/purchase-comparison/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        supplier_code: supplierCode,
        transport_code: transportCode,
        supplier_paid: supplierPaid,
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
    fetch(`${API_BASE}/lr/purchase-comparison/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "PurchaseLRComparisonReport.csv";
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
        <div className="lr-title">Filter Details</div>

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
          </div>

          <div className="lr-row">
            <div className="lr-field">
              <span className="lr-label">Location</span>
              <select
                className="lr-select"
                value={locationCode}
                onChange={(e) => setLocationCode(Number(e.target.value))}
              >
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
                <option value={0}>[SELECT]</option>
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
          </div>

          <div className="lr-row">
            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={supplierPaid}
                onChange={(e) => setSupplierPaid(e.target.checked)}
              />
              Supplier Paid
            </label>

            <div className="lr-btn-group">
              <button className="lr-btn lr-btn-grid" onClick={handleGridView} disabled={loading}>
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button className="lr-btn lr-btn-print" onClick={() => window.print()}>
                Print View
              </button>
              <button className="lr-btn lr-btn-export" onClick={handleExportExcel}>
                ExportTo XL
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
                <th>Location</th>
                <th>Supplier</th>
                <th>Purchase No</th>
                <th>Purchase Date</th>
                <th>LR No</th>
                <th>LR Date</th>
                <th>Transport</th>
                <th style={{ textAlign: "right" }}>Bundles</th>
                <th>Inv No</th>
                <th>Inv Date</th>
                <th style={{ textAlign: "right" }}>Inv Amt</th>
                <th style={{ textAlign: "right" }}>LR Amt</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="14" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No purchase-LR comparison records found.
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
                    <td>{r.Location}</td>
                    <td>{r.Supplier}</td>
                    <td>{r.PurchaseNo}</td>
                    <td>{r.PurchaseDate}</td>
                    <td>{r.LRNo}</td>
                    <td>{r.LRDate}</td>
                    <td>{r.Transport}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Bundles || 0).toFixed(2)}</td>
                    <td>{r.InvNo}</td>
                    <td>{r.InvDate}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.InvAmt || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.LRAmt || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="lr-footer">
          <div className="lr-footer-shortcut">F2---&gt;Document Report</div>
          <div style={{ display: "flex", gap: "20px" }}>
            <span>Total Records: {summary?.total_count || rows.length}</span>
            <span>Total Inv Amount: {Number(summary?.total_inv_amt || 0).toFixed(2)}</span>
            <span>Total LR Amount: {Number(summary?.total_lr_amt || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
