// frontend/src/Component/Reports/Sales/Statements/ConsolidateSystemBillReport.jsx
import React, { useState, useEffect } from "react";
import "./ConsolidateSystemBillReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ConsolidateSystemBillReport({ adminId, onClose, onExit }) {
  const [groupBy, setGroupBy] = useState("System Wise");
  const [salesDate, setSalesDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companyCode, setCompanyCode] = useState(1);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [systemName, setSystemName] = useState("");
  const [cancel, setCancel] = useState(false);

  const [rows, setRows] = useState([]);
  const [groupLabel, setGroupLabel] = useState("System Name");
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
  }, []);

  const handleFetchGrid = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/sales/statements/consolidate-system-bill/grid-view/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: salesDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode || 0,
        system_name: systemName,
        group_by: groupBy,
        cancel: cancel,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
        } else {
          setRows(data.rows || []);
          setGroupLabel(data.group_label || "Group Header");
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
      [`EntryDate,${groupLabel},EntryNoMin,EntryNoMax,BillsCount,Amount`]
        .concat(
          rows.map(
            (r) =>
              `"${r.entry_date}","${r.group_header}","${r.entry_no_min}","${r.entry_no_max}",${r.bills_count},${r.amount}`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ConsolidateSystemBill_${salesDate}_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="csb-container">
      <div className="csb-panel">
        <div className="csb-title">CONSOLIDATE SYSTEM BILL REPORT</div>

        <div className="csb-form">
          {/* Row 1 */}
          <div className="csb-row">
            <div className="csb-radio-group">
              <label className="csb-radio-label">
                <input
                  type="radio"
                  name="groupBy"
                  checked={groupBy === "System Wise"}
                  onChange={() => setGroupBy("System Wise")}
                />
                System Wise
              </label>
              <label className="csb-radio-label">
                <input
                  type="radio"
                  name="groupBy"
                  checked={groupBy === "Counter Wise"}
                  onChange={() => setGroupBy("Counter Wise")}
                />
                Counter Wise
              </label>
              <label className="csb-radio-label">
                <input
                  type="radio"
                  name="groupBy"
                  checked={groupBy === "User Wise"}
                  onChange={() => setGroupBy("User Wise")}
                />
                User Wise
              </label>
            </div>

            <div className="csb-field">
              <span className="csb-label">Location</span>
              <select
                className="csb-select"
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

            <div className="csb-field">
              <span className="csb-label">Sales Date</span>
              <input
                type="date"
                className="csb-input"
                value={salesDate}
                onChange={(e) => setSalesDate(e.target.value)}
              />
            </div>
            <div className="csb-field">
              <span className="csb-label">To Date</span>
              <input
                type="date"
                className="csb-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>

          {/* Row 2 */}
          <div className="csb-row">
            <div className="csb-field">
              <span className="csb-label">Company</span>
              <select
                className="csb-select"
                style={{ width: "160px" }}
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

            <div className="csb-field">
              <span className="csb-label">System</span>
              <input
                type="text"
                className="csb-input"
                placeholder="POS System"
                value={systemName}
                onChange={(e) => setSystemName(e.target.value)}
              />
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer", fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={cancel}
                onChange={(e) => setCancel(e.target.checked)}
              />
              Cancel
            </label>

            <div className="csb-actions">
              <button
                type="button"
                className="csb-btn csb-btn-grid"
                onClick={handleFetchGrid}
                disabled={loading}
              >
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button
                type="button"
                className="csb-btn"
                onClick={handlePrint}
              >
                Print View
              </button>
              <button
                type="button"
                className="csb-btn"
                onClick={handleExport}
              >
                ExportTOXL
              </button>
              <button
                type="button"
                className="csb-btn csb-btn-close"
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="csb-grid-panel">
        <table className="csb-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}>#</th>
              <th>Entry Date</th>
              <th>{groupLabel}</th>
              <th>EntryNo(Min)</th>
              <th>EntryNo(Max)</th>
              <th style={{ textAlign: "right" }}>Bills Count</th>
              <th style={{ textAlign: "right" }}>Amount</th>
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
                  <td>{r.entry_date}</td>
                  <td>{r.group_header}</td>
                  <td>{r.entry_no_min}</td>
                  <td>{r.entry_no_max}</td>
                  <td style={{ textAlign: "right" }}>{r.bills_count}</td>
                  <td style={{ textAlign: "right", fontWeight: 700 }}>{Number(r.amount).toFixed(2)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "30px", color: "#888" }}>
                  {loading ? "Querying system bills..." : "No records to display. Click 'Grid View' to query."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div style={{ marginTop: "4px", textAlign: "right", fontWeight: 700, color: "#333", fontSize: "11px" }}>
          Total Bills: {summary.total_bills} | Total Amount: ₹{summary.total_amount.toFixed(2)}
        </div>
      )}
    </div>
  );
}
