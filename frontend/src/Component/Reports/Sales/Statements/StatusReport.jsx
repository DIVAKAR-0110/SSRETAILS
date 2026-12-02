import React, { useState } from "react";
import axios from "axios";
import "./StatusReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const StatusReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [mode, setMode] = useState("View");

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFetchReport = async (isPrint = false) => {
    setLoading(true);
    try {
      const payload = {
        from_date: fromDate,
        to_date: toDate,
        location_code: parseInt(locationCode, 10) || 1,
        mode: mode
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/status-report/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error fetching Status Report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Entryno,EntryDate,EntryType,Employee,System,UserEntryDate,No. Of Copy\n";
    rows.forEach(r => {
      csv += `"${r.entry_no}","${r.entry_date}","${r.entry_type}","${r.employee}","${r.system}","${r.user_entry_date}",${r.no_of_copy}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Status_Report_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="sr-container">
      <div className="sr-filter-bar">
        <div className="sr-filter-group">
          <span className="sr-label">From Date</span>
          <input
            type="date"
            className="sr-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>

        <div className="sr-filter-group">
          <span className="sr-label">To Date</span>
          <input
            type="date"
            className="sr-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>

        <div className="sr-filter-group">
          <span className="sr-label">Location</span>
          <select
            className="sr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>
        </div>

        <div className="sr-filter-group">
          <span className="sr-label">Mode</span>
          <div className="sr-radio-group">
            <label className="sr-radio-label">
              <input
                type="radio"
                name="statusMode"
                value="View"
                checked={mode === "View"}
                onChange={(e) => setMode(e.target.value)}
              />
              View
            </label>
            <label className="sr-radio-label">
              <input
                type="radio"
                name="statusMode"
                value="Print"
                checked={mode === "Print"}
                onChange={(e) => setMode(e.target.value)}
              />
              Print
            </label>
            <label className="sr-radio-label">
              <input
                type="radio"
                name="statusMode"
                value="Both"
                checked={mode === "Both"}
                onChange={(e) => setMode(e.target.value)}
              />
              Both
            </label>
          </div>
        </div>

        <div className="sr-btn-bar">
          <button
            type="button"
            className="sr-btn sr-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="sr-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="sr-btn" onClick={handleExportToXL}>
            ExportToXL
          </button>
          <button type="button" className="sr-btn sr-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="sr-table-wrapper">
        <table className="sr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Entryno</th>
              <th>EntryDate</th>
              <th>EntryType</th>
              <th>Employee</th>
              <th>System</th>
              <th>UserEntryDate</th>
              <th style={{ textAlign: "center" }}>No. Of Copy</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Loading audit log..." : "No records to display. Click 'Grid View' to load audit entries."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.entry_type}</td>
                  <td>{r.employee}</td>
                  <td>{r.system}</td>
                  <td>{r.user_entry_date}</td>
                  <td style={{ textAlign: "center" }}>{r.no_of_copy}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="sr-footer-bar">
          <span>Total Records: {summary.total_records}</span>
        </div>
      )}
    </div>
  );
};

export default StatusReport;
