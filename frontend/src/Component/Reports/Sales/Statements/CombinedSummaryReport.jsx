import React, { useState } from "react";
import axios from "axios";
import "./CombinedSummaryReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const CombinedSummaryReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");

  const [byCounter, setByCounter] = useState(false);
  const [bySystem, setBySystem] = useState(false);
  const [bySettlement, setBySettlement] = useState(true);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const handlePrintView = async () => {
    setLoading(true);
    try {
      const payload = {
        from_date: fromDate,
        to_date: toDate,
        location_code: parseInt(locationCode, 10) || 1,
        by_counter: byCounter,
        by_system: bySystem,
        by_settlement: bySettlement
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/combined-summary/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      setShowPreview(true);
      setTimeout(() => window.print(), 300);
    } catch (err) {
      console.error(err);
      alert("Error generating Combined Summary Report.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="csr-container">
      <div className="csr-panel">
        <div className="csr-title">Combined Summary Report</div>

        <div className="csr-form">
          <div className="csr-row">
            <span className="csr-label">Date</span>
            <input
              type="date"
              className="csr-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="csr-row">
            <span className="csr-label">To Date</span>
            <input
              type="date"
              className="csr-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="csr-row">
            <span className="csr-label">Location</span>
            <select
              className="csr-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="1">KOLLEGAL</option>
            </select>
          </div>

          <div className="csr-checkboxes-bar">
            <label className="csr-check-label">
              <input
                type="checkbox"
                checked={byCounter}
                onChange={(e) => setByCounter(e.target.checked)}
              />
              Counter
            </label>
            <label className="csr-check-label">
              <input
                type="checkbox"
                checked={bySystem}
                onChange={(e) => setBySystem(e.target.checked)}
              />
              System
            </label>
            <label className="csr-check-label">
              <input
                type="checkbox"
                checked={bySettlement}
                onChange={(e) => setBySettlement(e.target.checked)}
              />
              Settlement
            </label>

            <div className="csr-actions">
              <button
                type="button"
                className="csr-btn csr-btn-print"
                onClick={handlePrintView}
                disabled={loading}
              >
                {loading ? "Loading..." : "Print View"}
              </button>
              <button type="button" className="csr-btn csr-btn-close" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {showPreview && (
        <div className="csr-table-wrapper">
          <table className="csr-table">
            <thead>
              <tr>
                <th style={{ width: "35px" }}></th>
                <th>Counter</th>
                <th>System</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Bills Count</th>
                <th style={{ textAlign: "right" }}>Net Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                    No records found for the selected period.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                    <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                    <td>{r.counter}</td>
                    <td>{r.system}</td>
                    <td>{r.settlement_status}</td>
                    <td style={{ textAlign: "right" }}>{r.bills_count}</td>
                    <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {summary && (
            <div style={{ padding: "6px 12px", background: "#ede7da", fontWeight: "bold", textAlign: "right" }}>
              Total Bills: {summary.total_bills} | Total Net: ₹{summary.total_net_amount?.toFixed(2)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CombinedSummaryReport;
