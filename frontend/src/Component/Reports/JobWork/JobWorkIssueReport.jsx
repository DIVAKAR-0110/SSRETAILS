import React, { useState, useEffect } from "react";
import "../PurchaseOrder/PurchaseOrderReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function JobWorkIssueReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(0);
  const [supplierCode, setSupplierCode] = useState(0);
  const [tailorCode, setTailorCode] = useState(0);
  const [type, setType] = useState("Active");

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [suppliers, setSuppliers] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/inventory-other/job-work-issue/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.suppliers) setSuppliers(data.suppliers);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/inventory-other/job-work-issue/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        supplier_code: supplierCode,
        tailor_code: tailorCode,
        type: type,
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
    fetch(`${API_BASE}/reports/inventory-other/job-work-issue/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        supplier_code: supplierCode,
        tailor_code: tailorCode,
        type: type,
      }),
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `JobWorkIssueReport_${fromDate}_${toDate}.csv`;
        a.click();
      })
      .catch((err) => alert(err.message));
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="erp-report-container">
      <div className="erp-report-panel">
        <div className="erp-header-title">JOB WORK ISSUE REPORT</div>
        <div className="erp-filter-box">
          <div className="erp-filter-legend">▲ FILTERING DETAILS</div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label">From Date</span>
              <input type="date" className="erp-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="erp-field">
              <span className="erp-label">To Date</span>
              <input type="date" className="erp-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
            <div className="erp-field">
              <span className="erp-label">Location</span>
              <select className="erp-select" value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                ))}
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label">Job Worker</span>
              <select className="erp-select" style={{ width: "160px" }} value={supplierCode} onChange={(e) => setSupplierCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>{s.Name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label">Company</span>
              <select className="erp-select" style={{ width: "160px" }} value={companyCode} onChange={(e) => setCompanyCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>{c.CompanyName}</option>
                ))}
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label">Tailor</span>
              <select className="erp-select" style={{ width: "160px" }} value={tailorCode} onChange={(e) => setTailorCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>{s.Name}</option>
                ))}
              </select>
            </div>
            <div className="erp-field" style={{ gap: "10px" }}>
              <span className="erp-label">Type</span>
              <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                <input type="radio" name="jw_type" checked={type === "Active"} onChange={() => setType("Active")} />
                Active
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                <input type="radio" name="jw_type" checked={type === "Canceled"} onChange={() => setType("Canceled")} />
                Canceled
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                <input type="radio" name="jw_type" checked={type === "Both"} onChange={() => setType("Both")} />
                Both
              </label>
            </div>
            <div className="erp-btn-row">
              <button className="erp-btn erp-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
              <button className="erp-btn" onClick={() => window.print()}>Print View</button>
              <button className="erp-btn" onClick={handleExport}>ExportTOXL</button>
              <button className="erp-btn erp-btn-red" onClick={handleClose}>Close</button>
            </div>
          </div>
        </div>

        <div className="erp-grid-wrapper">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Entry No</th>
                <th>Entry Date</th>
                <th>Job Worker</th>
                <th>Tailor</th>
                <th>Delivery Date</th>
                <th style={{ textAlign: "right" }}>Total Qty</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.Company}</td>
                    <td>{r.EntryNo}</td>
                    <td>{r.EntryDate}</td>
                    <td>{r.JobWorker}</td>
                    <td>{r.Tailor}</td>
                    <td>{r.DeliveryDate}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.TotalQty || 0).toFixed(2)}</td>
                    <td>{r.Remarks}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="erp-footer">
          <div className="erp-footer-shortcuts">F2 &gt;&gt;&gt; Document Report</div>
          <div className="erp-footer-totals">
            <span className="erp-label">Total Qty:</span>
            <div className="erp-total-box">{Number(summary?.total_qty || 0).toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
