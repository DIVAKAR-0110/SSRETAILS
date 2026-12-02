import React, { useState, useEffect } from "react";
import "./SupplierPaymentReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SupplierPaymentReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [companyCode, setCompanyCode] = useState(0);
  const [locationCode, setLocationCode] = useState(1);
  const [supplierCode, setSupplierCode] = useState(0);

  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [suppliers, setSuppliers] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/payment-stock-festival/supplier-payment/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.companies) setCompanies(data.companies);
        if (data.locations) setLocations(data.locations);
        if (data.suppliers) setSuppliers(data.suppliers);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/payment-stock-festival/supplier-payment/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        company_code: companyCode,
        location_code: locationCode,
        supplier_code: supplierCode,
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

  const handleExport = () => {
    fetch(`${API_BASE}/reports/payment-stock-festival/supplier-payment/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        company_code: companyCode,
        location_code: locationCode,
        supplier_code: supplierCode,
      }),
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `SupplierPaymentReport_${fromDate}_${toDate}.csv`;
        a.click();
      })
      .catch((err) => alert(err.message));
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="pay-report-container">
      <div className="pay-report-panel">
        <div className="pay-header-title">Supplier Payment Report</div>
        <div className="pay-filter-box">
          <div className="pay-row">
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>From Date</span>
              <input type="date" className="pay-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>To Date</span>
              <input type="date" className="pay-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
          <div className="pay-row">
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>Company</span>
              <select className="pay-select" style={{ width: "240px" }} value={companyCode} onChange={(e) => setCompanyCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>{c.CompanyName}</option>
                ))}
              </select>
            </div>
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>Location</span>
              <select className="pay-select" style={{ width: "200px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="pay-row">
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>Supplier</span>
              <select className="pay-select" style={{ width: "240px" }} value={supplierCode} onChange={(e) => setSupplierCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>{s.Name}</option>
                ))}
              </select>
            </div>
            <div className="pay-btn-row">
              <button className="pay-btn pay-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
              <button className="pay-btn" onClick={() => window.print()}>Print View</button>
              <button className="pay-btn" onClick={handleExport}>Export to XL</button>
              <button className="pay-btn pay-btn-red" onClick={handleClose}>Close</button>
            </div>
          </div>
        </div>

        <div className="pay-grid-wrapper">
          <table className="pay-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Location</th>
                <th>Supplier</th>
                <th>EntryNo</th>
                <th>EntryDate</th>
                <th style={{ textAlign: "right" }}>AdvanceAmount</th>
                <th style={{ textAlign: "right" }}>AddLessAmount</th>
                <th style={{ textAlign: "right" }}>TaxAmount</th>
                <th style={{ textAlign: "right" }}>PaidAmount</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.Company}</td>
                    <td>{r.Location}</td>
                    <td>{r.Supplier}</td>
                    <td>{r.EntryNo}</td>
                    <td>{r.EntryDate}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.AdvanceAmount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.AddLessAmount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.TaxAmount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.PaidAmount || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pay-footer">
          <div className="pay-footer-shortcuts">F2 &gt;&gt;&gt; Dos Document Report &nbsp;&nbsp;&nbsp;&nbsp; F3 &gt;&gt;&gt; Windows View</div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <span className="pay-label">Total Paid:</span>
            <span style={{ fontWeight: "bold" }}>{Number(summary?.total_paid || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
