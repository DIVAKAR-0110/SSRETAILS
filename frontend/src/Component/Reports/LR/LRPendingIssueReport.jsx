import React, { useState, useEffect } from "react";
import "./LRPendingIssueReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function LRPendingIssueReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [companyCode, setCompanyCode] = useState(0);
  const [locationCode, setLocationCode] = useState(1);
  const [supplierCode, setSupplierCode] = useState(0);
  const [agentCode, setAgentCode] = useState(0);
  const [transportCode, setTransportCode] = useState(0);
  const [cityCode, setCityCode] = useState(0);
  const [categoryCode, setCategoryCode] = useState(0);

  const [summary, setSummary] = useState(false);
  const [onlyPurchasePending, setOnlyPurchasePending] = useState(false);
  const [onlyIssuePending, setOnlyIssuePending] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([]);
  const [transports, setTransports] = useState([]);
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/lr/pending-issue-report/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.transports) setTransports(data.transports);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/lr/pending-issue-report/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        company_code: companyCode,
        location_code: locationCode,
        supplier_code: supplierCode,
        agent_code: agentCode,
        transport_code: transportCode,
        city_code: cityCode,
        category_code: categoryCode,
        summary,
        only_purchase_pending: onlyPurchasePending,
        only_issue_pending: onlyIssuePending,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          setRows(data.rows || []);
          setStats(data.summary || null);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleExportExcel = () => {
    fetch(`${API_BASE}/lr/pending-issue-report/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        only_issue_pending: onlyIssuePending,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "LRPendingIssueReport.csv";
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
        <div className="lr-title">LR PENDING ISSUE REPORT</div>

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
              <span className="lr-label">Supplier</span>
              <select className="lr-select" value={supplierCode} onChange={(e) => setSupplierCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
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

            <div className="lr-field">
              <span className="lr-label">City</span>
              <select className="lr-select" value={cityCode} onChange={(e) => setCityCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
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
            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={summary}
                onChange={(e) => setSummary(e.target.checked)}
              />
              Summary
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={onlyPurchasePending}
                onChange={(e) => setOnlyPurchasePending(e.target.checked)}
              />
              Only Purchase Pending
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={onlyIssuePending}
                onChange={(e) => setOnlyIssuePending(e.target.checked)}
              />
              Only Issue Pending
            </label>

            <div className="lr-btn-group">
              <button className="lr-btn lr-btn-grid" onClick={handleGridView} disabled={loading}>
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button className="lr-btn lr-btn-print" onClick={() => window.print()}>
                Print View
              </button>
              <button className="lr-btn lr-btn-export" onClick={handleExportExcel}>
                ExportTOXL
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
                <th>LR No</th>
                <th>LR Date</th>
                <th style={{ textAlign: "right" }}>LR Amount</th>
                <th style={{ textAlign: "right" }}>ActualWgt</th>
                <th style={{ textAlign: "right" }}>Bundles</th>
                <th style={{ textAlign: "right" }}>Frei. Amt</th>
                <th style={{ textAlign: "right" }}>Oth.Charge</th>
                <th>INVDATE</th>
                <th>INVNO</th>
                <th style={{ textAlign: "right" }}>INVAMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="15" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No LR pending issue records found.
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
                    <td>{r["LR No"]}</td>
                    <td>{r["LR Date"]}</td>
                    <td style={{ textAlign: "right" }}>{Number(r["LR Amount"] || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.ActualWgt || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Bundles || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r["Frei. Amt"] || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r["Oth.Charge"] || 0).toFixed(2)}</td>
                    <td>{r.INVDATE}</td>
                    <td>{r.INVNO}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.INVAMOUNT || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="lr-footer">
          <div></div>
          <div style={{ display: "flex", gap: "20px" }}>
            <span>Total Records: {stats?.total_count || rows.length}</span>
            <span>Total Bundles: {Number(stats?.total_bundles || 0).toFixed(2)}</span>
            <span>Total Amount: {Number(stats?.total_amount || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
