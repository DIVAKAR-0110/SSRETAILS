import React, { useState, useEffect } from "react";
import "../PurchaseOrder/PurchaseOrderReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function CashBalanceReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [counterCode, setCounterCode] = useState(0);
  const [companyCode, setCompanyCode] = useState(0);
  const [isSales, setIsSales] = useState(false);
  const [isSectionGpSales, setIsSectionGpSales] = useState(false);
  const [isGroupBased, setIsGroupBased] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [counters, setCounters] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/inventory-other/cash-balance/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.counters) setCounters(data.counters);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/inventory-other/cash-balance/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        counter_code: counterCode,
        company_code: companyCode,
        is_sales: isSales,
        is_section_gp_sales: isSectionGpSales,
        is_group_based: isGroupBased,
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
    fetch(`${API_BASE}/reports/inventory-other/cash-balance/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        counter_code: counterCode,
        company_code: companyCode,
      }),
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `CashBalanceReport_${fromDate}_${toDate}.csv`;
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
        <div className="erp-header-title">CASH BALANCE REPORT</div>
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
              <span className="erp-label">Counter</span>
              <select className="erp-select" style={{ width: "160px" }} value={counterCode} onChange={(e) => setCounterCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {counters.map((c) => (
                  <option key={c.CounterCode} value={c.CounterCode}>{c.CounterName}</option>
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
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={isSales} onChange={(e) => setIsSales(e.target.checked)} />
              <span className="erp-label">Sales</span>
            </label>
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={isSectionGpSales} onChange={(e) => setIsSectionGpSales(e.target.checked)} />
              <span className="erp-label">Section Gp Sales</span>
            </label>
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={isGroupBased} onChange={(e) => setIsGroupBased(e.target.checked)} />
              <span className="erp-label">Group Based</span>
            </label>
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
                <th>Entry Date</th>
                <th>Location</th>
                <th>Company</th>
                <th>Counter</th>
                <th>Expence...</th>
                <th>Particulars</th>
                <th style={{ textAlign: "right" }}>Credit</th>
                <th style={{ textAlign: "right" }}>Debit</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.EntryDate}</td>
                    <td>{r.Location}</td>
                    <td>{r.Company}</td>
                    <td>{r.Counter}</td>
                    <td>{r.ExpenseHead}</td>
                    <td>{r.Particulars}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Credit || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Debit || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="erp-footer">
          <div className="erp-footer-shortcuts">CASH BALANCE SUMMARY</div>
          <div className="erp-footer-totals">
            <span className="erp-label">Credit:</span>
            <div className="erp-total-box">{Number(summary?.total_credit || 0).toFixed(2)}</div>
            <span className="erp-label">Debit:</span>
            <div className="erp-total-box">{Number(summary?.total_debit || 0).toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
