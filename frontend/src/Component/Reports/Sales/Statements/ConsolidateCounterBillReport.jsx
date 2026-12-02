// frontend/src/Component/Reports/Sales/Statements/ConsolidateCounterBillReport.jsx
import React, { useState, useEffect } from "react";
import "./ConsolidateCounterBillReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ConsolidateCounterBillReport({ adminId, onClose, onExit }) {
  const [salesDate, setSalesDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companyCode, setCompanyCode] = useState(1);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [counterCode, setCounterCode] = useState("");
  const [counters, setCounters] = useState([
    { CounterCode: 1, CounterName: "- CASH" },
    { CounterCode: 2, CounterName: "COUNTER 1" },
  ]);
  const [cashierName, setCashierName] = useState("");
  const [userName, setUserName] = useState("");
  const [productWise, setProductWise] = useState(false);
  const [withSettlement, setWithSettlement] = useState(false);

  const [rows, setRows] = useState([]);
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
    fetch(`${API_BASE}/reports/sales/statements/consolidate-counter-bill/grid-view/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: salesDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode || 0,
        counter_code: counterCode || 0,
        cashier_name: cashierName,
        user_name: userName,
        product_wise: productWise,
        with_settlement: withSettlement,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
        } else {
          setRows(data.rows || []);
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
      ["EntryDate,Counter,Company,EntryNoMin,EntryNoMax,Amount"]
        .concat(
          rows.map(
            (r) =>
              `"${r.entry_date}","${r.counter}","${r.company}","${r.entry_no_min}","${r.entry_no_max}",${r.amount}`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ConsolidateCounterBill_${salesDate}_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="ccb-container">
      <div className="ccb-panel">
        <div className="ccb-title">CONSOLIDATE COUNTER BILL REPORT</div>

        <div className="ccb-form">
          <div className="ccb-row">
            <div className="ccb-field">
              <span className="ccb-label">Sales Date:</span>
              <input
                type="date"
                className="ccb-input"
                value={salesDate}
                onChange={(e) => setSalesDate(e.target.value)}
              />
            </div>
            <div className="ccb-field">
              <span className="ccb-label">To Date</span>
              <input
                type="date"
                className="ccb-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            <div className="ccb-field">
              <span className="ccb-label">Location</span>
              <select
                className="ccb-select"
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
          </div>

          <div className="ccb-row">
            <div className="ccb-field">
              <span className="ccb-label">Company:</span>
              <select
                className="ccb-select"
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
            <div className="ccb-field">
              <span className="ccb-label">Counter</span>
              <select
                className="ccb-select"
                value={counterCode}
                onChange={(e) => setCounterCode(e.target.value)}
              >
                <option value="">[ALL COUNTERS]</option>
                {counters.map((cnt) => (
                  <option key={cnt.CounterCode} value={cnt.CounterCode}>
                    {cnt.CounterName}
                  </option>
                ))}
              </select>
            </div>
            <div className="ccb-field">
              <span className="ccb-label">Cashier Name</span>
              <input
                type="text"
                className="ccb-input"
                value={cashierName}
                placeholder="Cashier"
                onChange={(e) => setCashierName(e.target.value)}
              />
            </div>
          </div>

          <div className="ccb-row">
            <div className="ccb-field">
              <span className="ccb-label">User Name</span>
              <input
                type="text"
                className="ccb-input"
                style={{ width: "160px" }}
                value={userName}
                placeholder="User"
                onChange={(e) => setUserName(e.target.value)}
              />
            </div>
            <div className="ccb-field" style={{ gap: "14px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={productWise}
                  onChange={(e) => setProductWise(e.target.checked)}
                />
                Product Wise
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={withSettlement}
                  onChange={(e) => setWithSettlement(e.target.checked)}
                />
                With Settlement
              </label>
            </div>

            <div className="ccb-actions">
              <button
                type="button"
                className="ccb-btn ccb-btn-grid"
                onClick={handleFetchGrid}
                disabled={loading}
              >
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button
                type="button"
                className="ccb-btn"
                onClick={handlePrint}
              >
                Print View
              </button>
              <button
                type="button"
                className="ccb-btn"
                onClick={handleExport}
              >
                ExportTOXL
              </button>
              <button
                type="button"
                className="ccb-btn ccb-btn-close"
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="ccb-grid-panel">
        <table className="ccb-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}>#</th>
              <th>Entry Date</th>
              <th>Counter</th>
              <th>Company</th>
              <th>EntryNo(Min)</th>
              <th>EntryNo(Max)</th>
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
                  <td>{r.counter}</td>
                  <td>{r.company}</td>
                  <td>{r.entry_no_min}</td>
                  <td>{r.entry_no_max}</td>
                  <td style={{ textAlign: "right", fontWeight: 700 }}>{Number(r.amount).toFixed(2)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "30px", color: "#888" }}>
                  {loading ? "Querying counter bills..." : "No records to display. Click 'Grid View' to query."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div style={{ marginTop: "4px", textAlign: "right", fontWeight: 700, color: "#333", fontSize: "11px" }}>
          Total Bills: {summary.total_records} | Total Amount: ₹{summary.total_amount.toFixed(2)}
        </div>
      )}
    </div>
  );
}
