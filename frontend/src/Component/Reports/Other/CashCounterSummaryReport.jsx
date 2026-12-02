import React, { useState, useEffect } from "react";
import "../PurchaseOrder/PurchaseOrderReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function CashCounterSummaryReport({ adminId, onClose, onExit }) {
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [counterCode, setCounterCode] = useState(0);
  const [userId, setUserId] = useState(0);
  const [headCode, setHeadCode] = useState(0);
  const [denomination, setDenomination] = useState(false);
  const [reportType, setReportType] = useState("Summary");
  const [denomType, setDenomType] = useState("Cash Drawer");
  const [isFinal, setIsFinal] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [counters, setCounters] = useState([]);
  const [expenseHeads, setExpenseHeads] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/inventory-other/cash-counter-summary/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.counters) setCounters(data.counters);
        if (data.expense_heads) setExpenseHeads(data.expense_heads);
      })
      .catch(() => {});
  }, []);

  const handlePrint = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/inventory-other/cash-counter-summary/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entry_date: entryDate,
        location_code: locationCode,
        counter_code: counterCode,
        user_id: userId,
        head_code: headCode,
        denomination: denomination,
        report_type: reportType,
        denomination_type: denomType,
        is_final: isFinal,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          setRows(data.rows || []);
          setSummary(data.summary || null);
          window.print();
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="erp-report-container">
      <div className="erp-report-panel" style={{ padding: "16px", maxWidth: "800px" }}>
        <div className="erp-header-title" style={{ marginBottom: "12px", borderBottom: "1px solid #d5cebf" }}>
          Cash Counter Summary Report
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxWidth: "600px" }}>
          <div className="erp-row">
            <span className="erp-label" style={{ width: "120px" }}>Entry Date</span>
            <input type="date" className="erp-input" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
          </div>

          <div className="erp-row">
            <span className="erp-label" style={{ width: "120px" }}>Location</span>
            <select className="erp-select" style={{ width: "240px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
              {locations.map((l) => (
                <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
              ))}
            </select>
          </div>

          <div className="erp-row">
            <span className="erp-label" style={{ width: "120px" }}>Counter</span>
            <select className="erp-select" style={{ width: "240px" }} value={counterCode} onChange={(e) => setCounterCode(Number(e.target.value))}>
              <option value={0}>[SELECT]</option>
              {counters.map((c) => (
                <option key={c.CounterCode} value={c.CounterCode}>{c.CounterName}</option>
              ))}
            </select>
          </div>

          <div className="erp-row">
            <span className="erp-label" style={{ width: "120px" }}>User Name</span>
            <select className="erp-select" style={{ width: "240px" }} value={userId} onChange={(e) => setUserId(Number(e.target.value))}>
              <option value={0}>[SELECT]</option>
            </select>
          </div>

          <div className="erp-row">
            <span className="erp-label" style={{ width: "120px" }}>Inc Or Exp Head</span>
            <select className="erp-select" style={{ width: "240px" }} value={headCode} onChange={(e) => setHeadCode(Number(e.target.value))}>
              <option value={0}>[SELECT]</option>
              {expenseHeads.map((h) => (
                <option key={h.Code} value={h.Code}>{h.Name}</option>
              ))}
            </select>
          </div>

          <div className="erp-row" style={{ marginTop: "4px" }}>
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={denomination} onChange={(e) => setDenomination(e.target.checked)} />
              <span className="erp-label">Denomination</span>
            </label>
          </div>

          <div style={{ border: "1px solid #d5cebf", background: denomination ? "#fff" : "#eee", padding: "8px", borderRadius: "2px" }}>
            <span className="erp-label" style={{ fontWeight: "bold", display: "block", marginBottom: "4px" }}>Report Type</span>
            <div style={{ display: "flex", gap: "16px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "4px", opacity: denomination ? 1 : 0.5 }}>
                <input type="radio" name="rpt_type" disabled={!denomination} checked={reportType === "Details"} onChange={() => setReportType("Details")} />
                Details
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "4px", opacity: denomination ? 1 : 0.5 }}>
                <input type="radio" name="rpt_type" disabled={!denomination} checked={reportType === "Summary"} onChange={() => setReportType("Summary")} />
                Summary
              </label>
            </div>
          </div>

          <div style={{ border: "1px solid #d5cebf", background: denomination ? "#fff" : "#eee", padding: "8px", borderRadius: "2px" }}>
            <span className="erp-label" style={{ fontWeight: "bold", display: "block", marginBottom: "4px" }}>Denomination Type</span>
            <div style={{ display: "flex", gap: "16px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "4px", opacity: denomination ? 1 : 0.5 }}>
                <input type="radio" name="denom_type" disabled={!denomination} checked={denomType === "Cash Drawer"} onChange={() => setDenomType("Cash Drawer")} />
                Cash Drawer
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "4px", opacity: denomination ? 1 : 0.5 }}>
                <input type="radio" name="denom_type" disabled={!denomination} checked={denomType === "Final Denomination"} onChange={() => setDenomType("Final Denomination")} />
                Final Denomination
              </label>
            </div>
          </div>

          <div className="erp-row">
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={isFinal} onChange={(e) => setIsFinal(e.target.checked)} />
              <span className="erp-label">Final</span>
            </label>
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
            <button className="erp-btn erp-btn-green" style={{ minWidth: "90px" }} onClick={handlePrint}>
              {loading ? "Loading..." : "Print View"}
            </button>
            <button className="erp-btn erp-btn-red" style={{ minWidth: "90px" }} onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
