import React, { useState, useEffect } from "react";
import "./SalesReturnBillWiseReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SalesReturnBillWiseReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(0);

  // Options
  const [viewOption, setViewOption] = useState("Multi Column"); // Multi Column, Single Column, Only Cancel, WithCancel
  const [returnOption, setReturnOption] = useState("All");       // All, Return to Sales, Return not to Sale

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/sales-return/bill-wise/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/sales-return/bill-wise/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        view_option: viewOption,
        return_option: returnOption,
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
    fetch(`${API_BASE}/sales-return/bill-wise/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        view_option: viewOption,
        return_option: returnOption,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "SalesReturnBillWiseReport.csv";
        a.click();
      })
      .catch((err) => alert(err.message));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="stn-report-container">
      <div className="stn-report-panel">
        <div className="stn-header-title">SALES RETURN BILL WISE REPORT</div>

        <div className="stn-filter-box">
          <div className="stn-row">
            <div className="stn-field">
              <span className="stn-label">From Date</span>
              <input
                type="date"
                className="stn-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="stn-field">
              <span className="stn-label">To Date</span>
              <input
                type="date"
                className="stn-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="sr-options-box">
              <div style={{ fontWeight: 600, fontSize: "10px" }}>OPTIONS</div>
              <div style={{ display: "flex", gap: "10px" }}>
                <label>
                  <input
                    type="radio"
                    name="viewOpt"
                    checked={viewOption === "Multi Column"}
                    onChange={() => setViewOption("Multi Column")}
                  />
                  Multi Column
                </label>
                <label>
                  <input
                    type="radio"
                    name="viewOpt"
                    checked={viewOption === "Single Column"}
                    onChange={() => setViewOption("Single Column")}
                  />
                  Single Column
                </label>
                <label>
                  <input
                    type="radio"
                    name="viewOpt"
                    checked={viewOption === "Only Cancel"}
                    onChange={() => setViewOption("Only Cancel")}
                  />
                  Only Cancel
                </label>
                <label>
                  <input
                    type="radio"
                    name="viewOpt"
                    checked={viewOption === "WithCancel"}
                    onChange={() => setViewOption("WithCancel")}
                  />
                  WithCancel
                </label>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <label>
                  <input
                    type="radio"
                    name="retOpt"
                    checked={returnOption === "All"}
                    onChange={() => setReturnOption("All")}
                  />
                  All
                </label>
                <label>
                  <input
                    type="radio"
                    name="retOpt"
                    checked={returnOption === "Return to Sales"}
                    onChange={() => setReturnOption("Return to Sales")}
                  />
                  Return to Sales
                </label>
                <label>
                  <input
                    type="radio"
                    name="retOpt"
                    checked={returnOption === "Return not to Sale"}
                    onChange={() => setReturnOption("Return not to Sale")}
                  />
                  Return not to Sale
                </label>
              </div>
            </div>
          </div>

          <div className="stn-row">
            <div className="stn-field">
              <span className="stn-label">Location</span>
              <select
                className="stn-select"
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

            <div className="stn-field">
              <span className="stn-label">Company</span>
              <select
                className="stn-select"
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

            <div className="sr-canceled-indicator">
              <span className="sr-color-square"></span>
              <span>Cancelled Records</span>
            </div>

            <div className="stn-btn-group">
              <button className="stn-btn stn-btn-grid" onClick={handleGridView} disabled={loading}>
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button className="stn-btn stn-btn-print" onClick={() => window.print()}>
                Print View
              </button>
              <button className="stn-btn stn-btn-export" onClick={handleExportExcel}>
                ExportTOXL
              </button>
              <button className="stn-btn stn-btn-close" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>
        </div>

        <div className="stn-grid-wrapper">
          <table className="stn-table">
            <thead>
              <tr>
                <th style={{ width: "24px" }}></th>
                <th>EntryNo</th>
                <th style={{ textAlign: "right" }}>Amount</th>
                <th>EntryDate</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No sales return bill wise records found.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr
                    key={idx}
                    className={`${selectedIdx === idx ? "selected" : ""} ${r.IsCancel ? "sr-row-canceled" : ""}`}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    <td className="stn-row-indicator">{selectedIdx === idx ? "►" : ""}</td>
                    <td>{r.EntryNo}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Amount || 0).toFixed(2)}</td>
                    <td>{r.EntryDate}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="stn-footer">
          <div></div>
          <div className="stn-footer-values">
            <span>Total Records: {summary?.total_count || rows.length}</span>
            <span>Total Amount: {Number(summary?.total_amount || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
