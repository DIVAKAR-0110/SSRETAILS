import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SectionWiseSales.css";

const API_BASE = "http://127.0.0.1:8000/api";

const SectionWiseSales = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("1");
  const [counterCode, setCounterCode] = useState("");
  const [sectionCode, setSectionCode] = useState("");

  const [isSummary, setIsSummary] = useState(false);
  const [forThermal, setForThermal] = useState(true);

  const [counters, setCounters] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [cntRes, secRes] = await Promise.all([
        axios.get(`${API_BASE}/counter-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/item-category-mas8/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(cntRes.data)) setCounters(cntRes.data);
      if (Array.isArray(secRes.data)) setSections(secRes.data);
    } catch {
      // ignore
    }
  };

  const handlePrintView = async () => {
    setLoading(true);
    try {
      const payload = {
        from_date: fromDate,
        to_date: toDate,
        location_code: parseInt(locationCode, 10) || 1,
        company_code: parseInt(companyCode, 10) || 1,
        counter_code: counterCode ? parseInt(counterCode, 10) : null,
        section_code: sectionCode ? parseInt(sectionCode, 10) : null,
        summary: isSummary,
        for_thermal: forThermal
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/sectionwise-sales/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      setShowPreview(true);
      setTimeout(() => window.print(), 300);
    } catch (err) {
      console.error(err);
      alert("Error generating SectionWise Sales Report.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sws-container">
      <div className="sws-panel">
        <div className="sws-title">SECTIONWISE SALES</div>

        <div className="sws-form">
          <div className="sws-row">
            <span className="sws-label">From Date</span>
            <input
              type="date"
              className="sws-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="sws-row">
            <span className="sws-label">To Date</span>
            <input
              type="date"
              className="sws-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="sws-row">
            <span className="sws-label">Location</span>
            <select
              className="sws-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="1">KOLLEGAL</option>
            </select>
          </div>

          <div className="sws-row">
            <span className="sws-label">Company</span>
            <select
              className="sws-select"
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value)}
            >
              <option value="1">SRI GANESHAA SILKS</option>
            </select>
          </div>

          <div className="sws-row">
            <span className="sws-label">Counter</span>
            <select
              className="sws-select"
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

          <div className="sws-row">
            <span className="sws-label">Section</span>
            <select
              className="sws-select"
              value={sectionCode}
              onChange={(e) => setSectionCode(e.target.value)}
            >
              <option value="">[ALL SECTIONS]</option>
              {sections.map((sec) => (
                <option key={sec.Code || sec.code} value={sec.Code || sec.code}>
                  {sec.Name || sec.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sws-checkboxes">
            <label className="sws-check-label">
              <input
                type="checkbox"
                checked={isSummary}
                onChange={(e) => setIsSummary(e.target.checked)}
              />
              Summary
            </label>
            <label className="sws-check-label">
              <input
                type="checkbox"
                checked={forThermal}
                onChange={(e) => setForThermal(e.target.checked)}
              />
              For Thermal
            </label>
          </div>

          <div className="sws-actions">
            <button
              type="button"
              className="sws-btn sws-btn-print"
              onClick={handlePrintView}
              disabled={loading}
            >
              {loading ? "Loading..." : "Print View"}
            </button>
            <button type="button" className="sws-btn sws-btn-close" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>

      {showPreview && (
        <div style={{ marginTop: "14px", flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ fontWeight: 600, marginBottom: "6px" }}>
            Section Sales Preview ({rows.length} records) {forThermal ? "- [THERMAL FORMAT]" : ""}
          </div>
          <div style={{ overflow: "auto", border: "1px solid #b8b1a2", background: "#fff", maxHeight: "250px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
              <thead style={{ background: "#ede7da", position: "sticky", top: 0 }}>
                <tr>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px" }}>Section</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Total Qty</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Gross Amt</th>
                  <th style={{ border: "1px solid #d5cebf", padding: "4px", textAlign: "right" }}>Net Amt</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: "center", padding: "10px", color: "#666" }}>
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, idx) => (
                    <tr key={idx} style={{ background: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px" }}>{r.section_name}</td>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px", textAlign: "right" }}>{r.total_qty}</td>
                      <td style={{ border: "1px solid #e2ded5", padding: "3px 6px", textAlign: "right" }}>
                        {r.total_amount?.toFixed(2)}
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
              Total Qty: {summary.total_qty} | Total Net: ₹{summary.total_net_amount?.toFixed(2)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SectionWiseSales;
