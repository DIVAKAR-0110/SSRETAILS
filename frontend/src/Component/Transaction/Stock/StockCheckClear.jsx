// frontend/src/Component/Transaction/Stock/StockCheckClear.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./StockCheckClear.css";

const API_BASE = "http://localhost:8000";

export default function StockCheckClear({ adminId, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(1);
  const [pendingCount, setPendingCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleClose = onClose || onExit || (() => {});

  useEffect(() => {
    axios.get(`${API_BASE}/locations/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLocations(data);
        if (data.length > 0) {
          const loc = data[0].id || data[0].code || 1;
          setSelectedLocation(loc);
          checkStatus(loc);
        }
      })
      .catch((err) => console.error("Error loading locations:", err));
  }, []);

  const checkStatus = (loc) => {
    axios.get(`${API_BASE}/api/stock-check-clear/query-status/`, {
      params: { location_code: loc }
    })
      .then((res) => {
        if (res.data?.success) setPendingCount(res.data.pending_items_count);
      })
      .catch((err) => console.error("Error checking stock status:", err));
  };

  const handleStart = () => {
    setLoading(true);
    setStatusMsg("");
    axios.post(`${API_BASE}/api/stock-check-clear/start-check/`, {
      location_code: parseInt(selectedLocation) || 1,
      action: "START"
    })
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          checkStatus(selectedLocation);
        }
      })
      .catch((err) => {
        setStatusMsg("Failed to start stock check: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  const handleSubmit = () => {
    setLoading(true);
    setStatusMsg("");
    axios.post(`${API_BASE}/api/stock-check-clear/start-check/`, {
      location_code: parseInt(selectedLocation) || 1,
      action: "CLEAR"
    })
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg("Stock check clear submitted successfully.");
          setIsSuccess(true);
          checkStatus(selectedLocation);
        }
      })
      .catch((err) => {
        setStatusMsg("Error submitting clear: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="scc-root">
      <fieldset className="scc-fieldset">
        <legend className="scc-legend">Stock Check Entry</legend>

        {statusMsg && (
          <div className={`scc-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        {/* Location Row */}
        <div className="scc-form-row">
          <label>Location</label>
          <select
            className="scc-select"
            value={selectedLocation}
            onChange={(e) => {
              setSelectedLocation(e.target.value);
              checkStatus(e.target.value);
            }}
            style={{ width: "350px" }}
          >
            {locations.map((loc) => (
              <option key={loc.id || loc.code} value={loc.id || loc.code}>
                {loc.name || loc.loc_name || "KOLLEGAL"}
              </option>
            ))}
          </select>
        </div>

        {/* Action Buttons */}
        <div className="scc-btn-row">
          <button
            type="button"
            className="scc-btn scc-btn-submit"
            onClick={handleSubmit}
            disabled={loading}
          >
            Submit
          </button>
          <button
            type="button"
            className="scc-btn scc-btn-start"
            onClick={handleStart}
            disabled={loading}
          >
            Start
          </button>
          <button
            type="button"
            className="scc-btn scc-btn-close"
            onClick={handleClose}
          >
            Close
          </button>
        </div>

        {/* Grid Container */}
        <div className="scc-grid-container">
          <table className="scc-table">
            <thead>
              <tr>
                <th style={{ width: "40px" }}>#</th>
                <th>Status / Session Overview</th>
                <th style={{ width: "150px" }}>Pending Count</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1</td>
                <td>Current Active Stock Check Buffer</td>
                <td style={{ fontWeight: "700", color: "#004080" }}>{pendingCount} items</td>
              </tr>
            </tbody>
          </table>
        </div>
      </fieldset>
    </div>
  );
}
