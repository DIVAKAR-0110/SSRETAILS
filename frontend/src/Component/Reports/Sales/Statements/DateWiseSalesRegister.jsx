import React, { useState, useEffect } from "react";
import axios from "axios";
import "./DateWiseSalesRegister.css";

const API_BASE = "http://127.0.0.1:8000/api";

const DateWiseSalesRegister = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("1");
  const [counterCode, setCounterCode] = useState("");
  const [filePath, setFilePath] = useState("C:\\Reports\\DateWiseSalesRegister.xlsx");

  const [isBackup, setIsBackup] = useState(false);
  const [removePrintDate, setRemovePrintDate] = useState(false);
  const [groupBill, setGroupBill] = useState(false);

  const [counters, setCounters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchCounters();
  }, []);

  const fetchCounters = async () => {
    try {
      const res = await axios.get(`${API_BASE}/counter-mas/`);
      if (Array.isArray(res.data)) {
        setCounters(res.data);
      }
    } catch {
      // ignore
    }
  };

  const handleFetchReport = async (isPrint = false) => {
    setLoading(true);
    setMessage("");
    try {
      const payload = {
        from_date: fromDate,
        to_date: toDate,
        location_code: parseInt(locationCode, 10) || 1,
        company_code: parseInt(companyCode, 10) || 1,
        counter_code: counterCode ? parseInt(counterCode, 10) : null,
        file_path: filePath,
        backup: isBackup,
        remove_print_date: removePrintDate,
        group_bill: groupBill
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/datewise-register/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      setShowPreview(true);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      setMessage("Error fetching DateWise Sales Register.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!filePath.trim()) {
      alert("Please enter a valid File Path for export.");
      return;
    }
    handleFetchReport(false);
    setMessage(`Register report queued for export to ${filePath}`);
  };

  const handleBrowse = () => {
    const customPath = prompt("Enter File Path for Export:", filePath);
    if (customPath) {
      setFilePath(customPath);
    }
  };

  return (
    <div className="dwsr-container">
      <div className="dwsr-panel">
        <div className="dwsr-title">DATEWISE SALES REGISTER</div>

        <div className="dwsr-form">
          <div className="dwsr-row">
            <span className="dwsr-label">From Date</span>
            <input
              type="date"
              className="dwsr-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="dwsr-row">
            <span className="dwsr-label">To Date</span>
            <input
              type="date"
              className="dwsr-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="dwsr-row">
            <span className="dwsr-label">Location</span>
            <select
              className="dwsr-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="1">KOLLEGAL</option>
            </select>
          </div>

          <div className="dwsr-row">
            <span className="dwsr-label">Company</span>
            <select
              className="dwsr-select"
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value)}
            >
              <option value="1">SRI GANESHAA SILKS</option>
            </select>
          </div>

          <div className="dwsr-row">
            <span className="dwsr-label">Counter</span>
            <select
              className="dwsr-select"
              value={counterCode}
              onChange={(e) => setCounterCode(e.target.value)}
            >
              <option value="">[ALL COUNTERS]</option>
              {counters.map((cnt) => (
                <option key={cnt.Code || cnt.code} value={cnt.Code || cnt.code}>
                  {cnt.Name || cnt.name}
                </option>
              ))}
            </select>
          </div>

          <div className="dwsr-file-row">
            <span className="dwsr-label">File Path</span>
            <input
              type="text"
              className="dwsr-input"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
            />
            <button type="button" className="dwsr-btn-browse" onClick={handleBrowse}>
              ...
            </button>
          </div>

          <div className="dwsr-checkboxes">
            <label className="dwsr-check-label">
              <input
                type="checkbox"
                checked={isBackup}
                onChange={(e) => setIsBackup(e.target.checked)}
              />
              BackUp
            </label>
            <label className="dwsr-check-label">
              <input
                type="checkbox"
                checked={removePrintDate}
                onChange={(e) => setRemovePrintDate(e.target.checked)}
              />
              RemovePrintDate
            </label>
            <label className="dwsr-check-label">
              <input
                type="checkbox"
                checked={groupBill}
                onChange={(e) => setGroupBill(e.target.checked)}
              />
              GroupBill
            </label>
          </div>

          {message && <div style={{ color: "green", paddingLeft: "88px", fontWeight: "bold" }}>{message}</div>}

          <div className="dwsr-actions">
            <button type="button" className="dwsr-btn dwsr-btn-save" onClick={handleSave} disabled={loading}>
              Save
            </button>
            <button
              type="button"
              className="dwsr-btn dwsr-btn-print"
              onClick={() => handleFetchReport(true)}
              disabled={loading}
            >
              {loading ? "Loading..." : "Print View"}
            </button>
            <button type="button" className="dwsr-btn dwsr-btn-close" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>

      {showPreview && (
        <div style={{ marginTop: "14px", flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ fontWeight: 600, marginBottom: "6px" }}>
            Register Preview ({rows.length} records)
          </div>
          <div style={{ overflow: "auto", border: "1px solid #b8b1a2", background: "#fff", maxHeight: "250px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
              <thead style={{ background: "#ede7da", position: "sticky", top: 0 }}>
                <tr>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px" }}>Date</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px" }}>Bill No</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px" }}>Counter</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px" }}>Customer</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Total Amt</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Disc Amt</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Net Amt</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center", padding: "10px", color: "#666" }}>
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, idx) => (
                    <tr key={idx} style={{ background: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px" }}>{r.entry_date}</td>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px" }}>{r.bill_no}</td>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px" }}>{r.counter}</td>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px" }}>{r.customer}</td>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px", textAlign: "right" }}>
                        {r.total_amount?.toFixed(2)}
                      </td>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px", textAlign: "right" }}>
                        {r.disc_amt?.toFixed(2)}
                      </td>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px", textAlign: "right", fontWeight: "bold" }}>
                        {r.net_amount?.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {summary && (
            <div style={{ marginTop: "6px", fontWeight: "bold", textAlign: "right", paddingRight: "10px" }}>
              Total Records: {summary.total_records} | Total Net: ₹{summary.total_net_amount?.toFixed(2)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DateWiseSalesRegister;
