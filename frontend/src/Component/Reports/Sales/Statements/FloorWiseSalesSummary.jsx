import React, { useState } from "react";
import axios from "axios";
import "./FloorWiseSalesSummary.css";

const API_BASE = "http://127.0.0.1:8000/api";

const ALL_FLOORS = [
  "FIRST",
  "GFL1",
  "GFL2",
  "GROUND",
  "RETURN",
  "SECOND",
  "THIRD"
];

const FloorWiseSalesSummary = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");

  const [byCounter, setByCounter] = useState(false);
  const [byFloor, setByFloor] = useState(false);
  const [byTotAmt, setByTotAmt] = useState(false);

  const [selectedFloors, setSelectedFloors] = useState(["FIRST"]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const toggleFloor = (floor) => {
    if (selectedFloors.includes(floor)) {
      setSelectedFloors(selectedFloors.filter(f => f !== floor));
    } else {
      setSelectedFloors([...selectedFloors, floor]);
    }
  };

  const handlePrintView = async () => {
    setLoading(true);
    try {
      const payload = {
        from_date: fromDate,
        to_date: toDate,
        location_code: parseInt(locationCode, 10) || 1,
        by_counter: byCounter,
        by_floor: byFloor,
        by_totamt: byTotAmt,
        selected_floors: selectedFloors
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/floorwise-sales/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      setTimeout(() => window.print(), 300);
    } catch (err) {
      console.error(err);
      alert("Error generating Floor Wise Sales Summary.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fwss-container">
      <div className="fwss-top-panel">
        <fieldset className="fwss-fieldset">
          <legend className="fwss-legend">FILTERING DETAILS</legend>
          <div className="fwss-grid-inputs">
            <span className="fwss-label">From Date</span>
            <input
              type="date"
              className="fwss-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />

            <span className="fwss-label">To Date</span>
            <input
              type="date"
              className="fwss-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />

            <span className="fwss-label">Location</span>
            <select
              className="fwss-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="1">KOLLEGAL</option>
            </select>
          </div>
        </fieldset>

        <div className="fwss-actions">
          <button
            type="button"
            className="fwss-btn"
            onClick={handlePrintView}
            disabled={loading}
          >
            {loading ? "Loading..." : "Print View"}
          </button>
          <button type="button" className="fwss-btn fwss-btn-close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="fwss-content-split">
        <fieldset className="fwss-options-fieldset">
          <legend className="fwss-legend">SELECTION OPTIONS</legend>
          <div className="fwss-chk-row">
            <label className="fwss-chk-label">
              <input
                type="checkbox"
                checked={byCounter}
                onChange={(e) => setByCounter(e.target.checked)}
              />
              Counter
            </label>
            <label className="fwss-chk-label">
              <input
                type="checkbox"
                checked={byFloor}
                onChange={(e) => setByFloor(e.target.checked)}
              />
              Floor
            </label>
            <label className="fwss-chk-label">
              <input
                type="checkbox"
                checked={byTotAmt}
                onChange={(e) => setByTotAmt(e.target.checked)}
              />
              TotAmt
            </label>
          </div>

          <div className="fwss-floors-list">
            {ALL_FLOORS.map((floor) => {
              const isSel = selectedFloors.includes(floor);
              return (
                <div
                  key={floor}
                  className={`fwss-floor-item ${isSel ? "selected" : ""}`}
                  onClick={() => toggleFloor(floor)}
                >
                  <input
                    type="checkbox"
                    checked={isSel}
                    onChange={() => {}}
                  />
                  <span>{floor}</span>
                </div>
              );
            })}
          </div>
        </fieldset>

        <div className="fwss-table-wrapper">
          <table className="fwss-table">
            <thead>
              <tr>
                <th style={{ width: "35px" }}></th>
                <th>Floor</th>
                <th>Counter</th>
                <th style={{ textAlign: "right" }}>Total Qty</th>
                <th style={{ textAlign: "right" }}>Gross Amount</th>
                <th style={{ textAlign: "right" }}>Net Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                    Select floors and click 'Print View' to generate report.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                    <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                    <td>{r.floor}</td>
                    <td>{r.counter}</td>
                    <td style={{ textAlign: "right" }}>{r.total_qty}</td>
                    <td style={{ textAlign: "right" }}>{r.gross_amount?.toFixed(2)}</td>
                    <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {summary && (
        <div className="fwss-footer-bar">
          <span>Records: {summary.total_records}</span>
          <span>Total Qty: {summary.total_qty}</span>
          <span>Total Net: ₹{summary.total_net_amount?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default FloorWiseSalesSummary;
