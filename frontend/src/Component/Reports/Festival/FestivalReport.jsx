import React, { useState, useEffect } from "react";
import "../Payment/SupplierPaymentReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function FestivalReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(0);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);

  const [rows, setRows] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/payment-stock-festival/festival-summary/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/payment-stock-festival/festival-summary/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else setRows(data.rows || []);
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/reports/payment-stock-festival/festival-summary/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
      }),
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `FestivalReport_${fromDate}_${toDate}.csv`;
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
        <div className="pay-header-title">FESTIVAL REPORT</div>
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
              <span className="pay-label" style={{ width: "65px" }}>Location</span>
              <select className="pay-select" style={{ width: "200px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                ))}
              </select>
            </div>
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>Company</span>
              <select className="pay-select" style={{ width: "240px" }} value={companyCode} onChange={(e) => setCompanyCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>{c.CompanyName}</option>
                ))}
              </select>
            </div>
            <div className="pay-btn-row">
              <button className="pay-btn pay-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
              <button className="pay-btn" onClick={() => window.print()}>Print View</button>
              <button className="pay-btn" onClick={handleExport}>Export To XL</button>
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
                <th>EntryNo</th>
                <th>EntryDate</th>
                <th>Season From Date</th>
                <th>Season To Date</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.Company}</td>
                    <td>{r.Location}</td>
                    <td>{r.EntryNo}</td>
                    <td>{r.EntryDate}</td>
                    <td>{r.SeasonFromDate}</td>
                    <td>{r.SeasonToDate}</td>
                    <td>{r.Remarks}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pay-footer">
          <div className="pay-footer-shortcuts">Press F2 &gt;&gt; Document Report</div>
        </div>
      </div>
    </div>
  );
}
