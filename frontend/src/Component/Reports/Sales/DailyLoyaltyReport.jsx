// frontend/src/Component/Reports/Sales/DailyLoyaltyReport.jsx
import React, { useState, useEffect } from "react";
import "./DailyLoyaltyReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function DailyLoyaltyReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [customerCode, setCustomerCode] = useState("");
  const [customers, setCustomers] = useState([]);

  const [rows, setRows] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/locations/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLocations(data);
      })
      .catch(() => {});

    fetch(`${API_BASE}/customermaster/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setCustomers(data);
      })
      .catch(() => {});
  }, []);

  const handleFetchGrid = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/sales/loyalty/daily/grid-view/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        customer_code: customerCode || 0,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
        } else {
          setRows(data.rows || []);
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
      ["Date,TotalBills,TotalAvailable,TotalRedeemed,TotalBalance"]
        .concat(
          rows.map(
            (r) =>
              `"${r.entry_date}",${r.total_bills},${r.total_available},${r.total_redeemed},${r.total_balance}`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `DailyLoyaltyReport_${fromDate}_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="daily-loyalty-container">
      <div className="dl-filter-box">
        <div className="dl-legend">^ FILTERING SETTINGS</div>

        <div className="dl-form-grid">
          <div className="dl-row">
            <div className="dl-field">
              <span className="dl-label">From Date</span>
              <input
                type="date"
                className="dl-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="dl-field">
              <span className="dl-label">To Date</span>
              <input
                type="date"
                className="dl-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>

          <div className="dl-row">
            <div className="dl-field">
              <span className="dl-label">Location</span>
              <select
                className="dl-select"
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

            <div className="dl-field">
              <span className="dl-label">Customer-Loyalty</span>
              <select
                className="dl-select"
                style={{ width: "200px" }}
                value={customerCode}
                onChange={(e) => setCustomerCode(e.target.value)}
              >
                <option value="">[ALL CUSTOMERS]</option>
                {customers.map((cu) => (
                  <option key={cu.CustomerCode || cu.id} value={cu.CustomerCode || cu.id}>
                    {cu.CustomerName || cu.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="dl-actions">
            <button
              type="button"
              className="dl-btn dl-btn-grid"
              onClick={handleFetchGrid}
              disabled={loading}
            >
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button
              type="button"
              className="dl-btn"
              onClick={handlePrint}
            >
              Print View
            </button>
            <button
              type="button"
              className="dl-btn"
              onClick={handleExport}
            >
              Export
            </button>
            <button
              type="button"
              className="dl-btn dl-btn-close"
              onClick={handleClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="dl-grid-panel">
        <table className="dl-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}>S.No</th>
              <th>Date</th>
              <th style={{ textAlign: "right" }}>Total Bills</th>
              <th style={{ textAlign: "right" }}>Total Available Points</th>
              <th style={{ textAlign: "right" }}>Total Redeemed Points</th>
              <th style={{ textAlign: "right" }}>Total Balance Points</th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((r, idx) => (
                <tr
                  key={idx}
                  className={selectedIdx === idx ? "selected" : ""}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <td>{idx + 1}</td>
                  <td>{r.entry_date}</td>
                  <td style={{ textAlign: "right" }}>{r.total_bills}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.total_available).toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.total_redeemed).toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.total_balance).toFixed(2)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", padding: "30px", color: "#888" }}>
                  {loading ? "Fetching daily summaries..." : "No records to display. Click 'Grid View' to search."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
