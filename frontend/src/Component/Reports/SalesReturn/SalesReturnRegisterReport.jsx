import React, { useState, useEffect } from "react";
import "./SalesReturnRegisterReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SalesReturnRegisterReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(0);
  const [fromRange, setFromRange] = useState("");
  const [toRange, setToRange] = useState("");
  const [reportOption, setReportOption] = useState("All Sales Return");
  const [tax, setTax] = useState(true);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/sales-return/register/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/sales-return/register/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        from_range: fromRange,
        to_range: toRange,
        report_option: reportOption,
        tax: tax,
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
    fetch(`${API_BASE}/sales-return/register/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        from_range: fromRange,
        to_range: toRange,
        report_option: reportOption,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "SalesReturnRegisterReport.csv";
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
        <div className="stn-header-title">SALES RETURN REGISTER REPORT</div>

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
          </div>

          <div className="stn-row">
            <div className="sr-options-box">
              <div style={{ fontWeight: 600, fontSize: "10px" }}>OPTIONS</div>
              <div style={{ display: "flex", gap: "10px" }}>
                <label>
                  <input
                    type="radio"
                    name="regOpt"
                    checked={reportOption === "All Sales Return"}
                    onChange={() => setReportOption("All Sales Return")}
                  />
                  All Sales Return
                </label>
                <label>
                  <input
                    type="radio"
                    name="regOpt"
                    checked={reportOption === "Return to Sales"}
                    onChange={() => setReportOption("Return to Sales")}
                  />
                  Return to Sales
                </label>
                <label>
                  <input
                    type="radio"
                    name="regOpt"
                    checked={reportOption === "Return Cancel Only"}
                    onChange={() => setReportOption("Return Cancel Only")}
                  />
                  Return Cancel Only
                </label>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <label>
                  <input
                    type="radio"
                    name="regOpt"
                    checked={reportOption === "Manual Sales Return"}
                    onChange={() => setReportOption("Manual Sales Return")}
                  />
                  Manual Sales Return
                </label>
                <label>
                  <input
                    type="radio"
                    name="regOpt"
                    checked={reportOption === "Return not to Sales"}
                    onChange={() => setReportOption("Return not to Sales")}
                  />
                  Return not to Sales
                </label>
                <label>
                  <input
                    type="radio"
                    name="regOpt"
                    checked={reportOption === "Return WithOut Cancel On"}
                    onChange={() => setReportOption("Return WithOut Cancel On")}
                  />
                  Return WithOut Cancel On
                </label>
              </div>
            </div>

            <div className="stn-field">
              <span className="stn-label">From Range</span>
              <input
                type="text"
                className="stn-input"
                value={fromRange}
                onChange={(e) => setFromRange(e.target.value)}
                style={{ width: "90px" }}
              />
            </div>

            <div className="stn-field">
              <span className="stn-label">To Range</span>
              <input
                type="text"
                className="stn-input"
                value={toRange}
                onChange={(e) => setToRange(e.target.value)}
                style={{ width: "90px" }}
              />
            </div>

            <div className="sr-canceled-indicator">
              <span className="sr-color-square"></span>
              <span>Cancelled Records</span>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={tax}
                onChange={(e) => setTax(e.target.checked)}
              />
              TAX
            </label>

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
                <th>R.BillNo</th>
                <th>Particulars</th>
                <th style={{ textAlign: "right" }}>Qty</th>
                <th style={{ textAlign: "right" }}>Rate</th>
                <th>Employee Name</th>
                {tax && <th style={{ textAlign: "right" }}>Tax Amt</th>}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={tax ? 7 : 6} style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No sales return register records found.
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
                    <td>{r.R_BillNo}</td>
                    <td>{r.Particulars}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Qty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Rate || 0).toFixed(2)}</td>
                    <td>{r.EmployeeName}</td>
                    {tax && <td style={{ textAlign: "right" }}>{Number(r.TaxAmt || 0).toFixed(2)}</td>}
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
            <span>Total Qty: {Number(summary?.total_qty || 0).toFixed(2)}</span>
            <span>Total Amount: {Number(summary?.total_amount || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
