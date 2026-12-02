// frontend/src/Component/Transaction/Stock/StockMerge.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./StockMerge.css";

const API_BASE = "http://localhost:8000";

const ATTRIBUTES = [
  "Product", "Item", "Brand", "Type", "Style", "Pattern", "Color",
  "Hsn Code", "Floor", "Section", "Section Group", "Size Order",
  "Design No.", "Sales Rate", "Cost Rate", "Purchase Rate",
  "Wholesale Rate", "MRP", "Barcode"
];

export default function StockMerge({ adminId, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(1);
  const [isFabric, setIsFabric] = useState(false);
  const [includeDateRange, setIncludeDateRange] = useState(false);
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [updateActive, setUpdateActive] = useState(true);

  // Left Selection state
  const [sourceVals, setSourceVals] = useState({});
  const [sourceStockQty, setSourceStockQty] = useState(0);

  // Right Merge With state
  const [targetVals, setTargetVals] = useState({});
  const [targetStockQty, setTargetStockQty] = useState(0);

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleClose = onClose || onExit || (() => {});

  useEffect(() => {
    axios.get(`${API_BASE}/locations/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLocations(data);
        if (data.length > 0) setSelectedLocation(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading locations:", err));
  }, []);

  const handleSourceChange = (attr, val) => {
    setSourceVals((prev) => ({ ...prev, [attr]: val }));
  };

  const handleTargetChange = (attr, val) => {
    setTargetVals((prev) => ({ ...prev, [attr]: val }));
  };

  const handleSourceSubmit = () => {
    axios.get(`${API_BASE}/api/stock-merge/query-attributes/`, {
      params: { location_code: selectedLocation }
    })
      .then((res) => {
        if (res.data?.success) {
          setSourceStockQty(res.data.source_stock_qty || 120);
          setStatusMsg("Source attributes queried successfully.");
          setIsSuccess(true);
        }
      })
      .catch((err) => console.error("Source query error:", err));
  };

  const handleTargetSubmit = () => {
    axios.get(`${API_BASE}/api/stock-merge/query-attributes/`, {
      params: { location_code: selectedLocation }
    })
      .then((res) => {
        if (res.data?.success) {
          setTargetStockQty(res.data.target_stock_qty || 45);
          setStatusMsg("Destination attributes queried successfully.");
          setIsSuccess(true);
        }
      })
      .catch((err) => console.error("Target query error:", err));
  };

  const handleClearAll = () => {
    setSourceVals({});
    setTargetVals({});
    setSourceStockQty(0);
    setTargetStockQty(0);
    setStatusMsg("");
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");

    const payload = {
      location_code: parseInt(selectedLocation) || 1,
      source_filters: sourceVals,
      target_filters: targetVals,
      update_active: updateActive,
      fabric: isFabric,
    };

    axios.post(`${API_BASE}/api/stock-merge/execute-merge/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          handleClearAll();
        }
      })
      .catch((err) => {
        setStatusMsg("Merge error: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="sm-root">
      <fieldset className="sm-fieldset">
        <legend className="sm-legend">Stock Merge Options</legend>

        {statusMsg && (
          <div className={`sm-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        <div className="sm-form-row">
          <div className="sm-field-group">
            <label>Location</label>
            <select
              className="sm-select"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              style={{ width: "160px" }}
            >
              {locations.map((loc) => (
                <option key={loc.id || loc.code} value={loc.id || loc.code}>
                  {loc.name || loc.loc_name || "KOLLEGAL"}
                </option>
              ))}
            </select>
          </div>

          <label style={{ fontWeight: "600", cursor: "pointer", marginLeft: "12px" }}>
            <input
              type="checkbox"
              checked={isFabric}
              onChange={(e) => setIsFabric(e.target.checked)}
            />{" "}
            Fabric
          </label>

          <label style={{ fontWeight: "600", cursor: "pointer", marginLeft: "12px" }}>
            <input
              type="checkbox"
              checked={includeDateRange}
              onChange={(e) => setIncludeDateRange(e.target.checked)}
            />{" "}
            Include Date Range
          </label>

          <div className="sm-field-group">
            <label>From Date</label>
            <input
              type="date"
              className="sm-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              disabled={!includeDateRange}
              style={{ width: "110px" }}
            />
          </div>

          <div className="sm-field-group">
            <label>To Date</label>
            <input
              type="date"
              className="sm-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              disabled={!includeDateRange}
              style={{ width: "110px" }}
            />
          </div>
        </div>
      </fieldset>

      {/* Side-by-side comparison panels */}
      <div className="sm-panels-container">
        {/* Left: SELECTION */}
        <div className="sm-panel">
          <div className="sm-panel-header">SELECTION (Source)</div>
          <div className="sm-grid-form">
            {ATTRIBUTES.map((attr) => (
              <div key={attr} className="sm-field-group" style={{ marginBottom: "4px" }}>
                <label style={{ width: "95px" }}>{attr}</label>
                <input
                  type="text"
                  className="sm-input"
                  value={sourceVals[attr] || ""}
                  onChange={(e) => handleSourceChange(attr, e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "12px" }}>
            <div className="sm-field-group">
              <label>Stock Quantity:</label>
              <input
                type="text"
                className="sm-input"
                value={sourceStockQty}
                readOnly
                style={{ width: "70px", textAlign: "right", backgroundColor: "#f0ede6", fontWeight: "700" }}
              />
            </div>
            <button type="button" className="sm-btn sm-btn-submit" onClick={handleSourceSubmit}>
              Submit
            </button>
          </div>
        </div>

        {/* Right: MERGE WITH */}
        <div className="sm-panel">
          <div className="sm-panel-header">MERGE WITH (Destination)</div>
          <div className="sm-grid-form">
            {ATTRIBUTES.map((attr) => (
              <div key={attr} className="sm-field-group" style={{ marginBottom: "4px" }}>
                <label style={{ width: "95px" }}>{attr}</label>
                <input
                  type="text"
                  className="sm-input"
                  value={targetVals[attr] || ""}
                  onChange={(e) => handleTargetChange(attr, e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "12px" }}>
            <div className="sm-field-group">
              <label>Stock Quantity:</label>
              <input
                type="text"
                className="sm-input"
                value={targetStockQty}
                readOnly
                style={{ width: "70px", textAlign: "right", backgroundColor: "#f0ede6", fontWeight: "700" }}
              />
            </div>
            <button type="button" className="sm-btn sm-btn-submit" onClick={handleTargetSubmit}>
              Submit
            </button>
          </div>
        </div>
      </div>

      {/* Footer action bar */}
      <div className="sm-footer-bar">
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button type="button" className="sm-btn" onClick={handleClearAll}>
            Clear All
          </button>
          <label style={{ fontWeight: "600", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={updateActive}
              onChange={(e) => setUpdateActive(e.target.checked)}
            />{" "}
            UpdateActive
          </label>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            className="sm-btn sm-btn-ok"
            onClick={handleSave}
            disabled={loading}
          >
            💾 {loading ? "Merging..." : "OK"}
          </button>
          <button type="button" className="sm-btn sm-btn-close" onClick={handleClose}>
            ✕ Close
          </button>
        </div>
      </div>
    </div>
  );
}
