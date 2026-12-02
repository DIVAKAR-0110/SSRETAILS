import React, { useState, useEffect } from "react";
import axios from "axios";
import "./DailySalesReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const DailySalesReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [salesDate, setSalesDate] = useState(today);
  const [rateWise, setRateWise] = useState(false);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("1");
  const [counterCode, setCounterCode] = useState("");
  const [userName, setUserName] = useState("");

  const [billPass, setBillPass] = useState(false);
  const [billPassOtherFormat, setBillPassOtherFormat] = useState(false);

  const [counters, setCounters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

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

  const handlePrintView = async () => {
    setLoading(true);
    try {
      const payload = {
        sales_date: salesDate,
        rate_wise: rateWise,
        location_code: parseInt(locationCode, 10) || 1,
        company_code: parseInt(companyCode, 10) || 1,
        counter_code: counterCode ? parseInt(counterCode, 10) : null,
        user_name: userName.trim(),
        bill_pass: billPass,
        bill_pass_other_format: billPassOtherFormat
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/daily-sales/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      setShowPreview(true);
      setTimeout(() => window.print(), 300);
    } catch (err) {
      console.error(err);
      alert("Error generating Daily Sales Report.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dsr-container">
      <div className="dsr-panel">
        <div className="dsr-title">DAILY SALES REPORT</div>

        <div className="dsr-form">
          <div className="dsr-row-inline">
            <span className="dsr-label">Sales Date</span>
            <input
              type="date"
              className="dsr-input"
              value={salesDate}
              onChange={(e) => setSalesDate(e.target.value)}
            />
            <label className="dsr-check-label" style={{ marginLeft: "6px" }}>
              <input
                type="checkbox"
                checked={rateWise}
                onChange={(e) => setRateWise(e.target.checked)}
              />
              Rate Wise
            </label>
          </div>

          <div className="dsr-row">
            <span className="dsr-label">Location</span>
            <select
              className="dsr-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="1">KOLLEGAL</option>
            </select>
          </div>

          <div className="dsr-row">
            <span className="dsr-label">Company</span>
            <select
              className="dsr-select"
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value)}
            >
              <option value="1">SRI GANESHAA SILKS</option>
            </select>
          </div>

          <div className="dsr-row">
            <span className="dsr-label">Counter</span>
            <select
              className="dsr-select"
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

          <div className="dsr-row">
            <span className="dsr-label">UserName</span>
            <input
              type="text"
              className="dsr-input"
              value={userName}
              placeholder="All Users"
              onChange={(e) => setUserName(e.target.value)}
            />
          </div>

          <div className="dsr-checkboxes">
            <label className="dsr-check-label">
              <input
                type="checkbox"
                checked={billPass}
                onChange={(e) => setBillPass(e.target.checked)}
              />
              BillPass
            </label>
            <label className="dsr-check-label">
              <input
                type="checkbox"
                checked={billPassOtherFormat}
                onChange={(e) => setBillPassOtherFormat(e.target.checked)}
              />
              BillPassOtherFormat
            </label>
          </div>

          <div className="dsr-actions">
            <button
              type="button"
              className="dsr-btn sws-btn-print"
              onClick={handlePrintView}
              disabled={loading}
            >
              {loading ? "Loading..." : "Print View"}
            </button>
            <button type="button" className="dsr-btn sws-btn-close" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>

      {showPreview && (
        <div style={{ marginTop: "14px", flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ fontWeight: 600, marginBottom: "6px" }}>
            Daily Sales Preview ({rows.length} counters)
          </div>
          <div style={{ overflow: "auto", border: "1px solid #b8b1a2", background: "#fff", maxHeight: "250px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
              <thead style={{ background: "#ede7da", position: "sticky", top: 0 }}>
                <tr>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px" }}>Counter</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Bills Count</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Total Amt</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Disc Amt</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Net Amt</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", padding: "10px", color: "#666" }}>
                      No records found for {salesDate}.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, idx) => (
                    <tr key={idx} style={{ background: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px" }}>{r.counter}</td>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px", textAlign: "right" }}>{r.bills_count}</td>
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
              Total Bills: {summary.total_bills} | Total Net: ₹{summary.total_net_amount?.toFixed(2)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DailySalesReport;
