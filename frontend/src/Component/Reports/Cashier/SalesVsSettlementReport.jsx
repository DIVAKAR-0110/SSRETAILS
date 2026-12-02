import React, { useState, useEffect } from "react";
import "./SalesVsSettlementReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SalesVsSettlementReport({ adminId, onClose, onExit }) {
  const [date, setDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [general, setGeneral] = useState(false);

  const [locations, setLocations] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/sales-vs-settlement/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) {
          setLocations(data.locations);
          if (data.locations.length > 0) setLocationCode(data.locations[0].LocationCode);
        }
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/sales-vs-settlement/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: date || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        general: general,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotals(data.totals || {});
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/sales-vs-settlement/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: date || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        general: general,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "SalesVsSettlementReport.csv";
        a.click();
      });
  };

  return (
    <div className="svs-container">
      <div className="svs-title">Sales Vs Settlement Report</div>
      <div className="svs-fieldset">
        <div className="svs-form-row">
          <label>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div className="svs-form-row">
          <label>Location</label>
          <select value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
            {locations.map((loc) => (
              <option key={loc.LocationCode} value={loc.LocationCode}>
                {loc.LocationName}
              </option>
            ))}
          </select>
        </div>

        <div className="svs-checkbox-row">
          <label>
            <input type="checkbox" checked={general} onChange={(e) => setGeneral(e.target.checked)} />
            General
          </label>
        </div>

        <div className="svs-btn-row">
          <button className="svs-btn svs-btn-grid" onClick={handleGridView} disabled={loading}>
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button className="svs-btn svs-btn-print" onClick={() => window.print()}>Print View</button>
          <button className="svs-btn svs-btn-export" onClick={handleExport}>Export To XL</button>
          <button className="svs-btn svs-btn-close" onClick={onClose || onExit}>Close</button>
        </div>
      </div>

      <div className="svs-grid-wrapper">
        <table className="svs-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>Bill No</th>
              <th>Counter</th>
              <th>Sales Amount</th>
              <th>Settlement No</th>
              <th>Settlement Amount</th>
              <th>Variance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="svs-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "svs-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.bill_no}</td>
                  <td>{r.counter_name}</td>
                  <td className="svs-num">{r.sales_amount.toFixed(2)}</td>
                  <td>{r.settlement_no}</td>
                  <td className="svs-num">{r.settlement_amount.toFixed(2)}</td>
                  <td className="svs-num" style={{ color: r.variance !== 0 ? "#c0392b" : "#2e6930" }}>
                    {r.variance.toFixed(2)}
                  </td>
                  <td>{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="svs-footer-summary">
        <div style={{ flex: 3, fontWeight: "bold" }}>Total Comparison:</div>
        <div className="svs-total-cell">Sales: {(totals.sales_amount || 0).toFixed(2)}</div>
        <div className="svs-total-cell">Settled: {(totals.settlement_amount || 0).toFixed(2)}</div>
        <div className="svs-total-cell" style={{ color: (totals.variance || 0) !== 0 ? "#c0392b" : "#2e6930" }}>
          Variance: {(totals.variance || 0).toFixed(2)}
        </div>
        <div style={{ flex: 1 }}></div>
      </div>
    </div>
  );
}
