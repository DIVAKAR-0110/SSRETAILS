import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function OpeningBalance({ adminId = 1, onClose, onExit }) {
  const [lookups, setLookups] = useState({ companies: [], counters: [] });
  const [recentRows, setRecentRows] = useState([]);
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [companyCode, setCompanyCode] = useState("");
  const [counterCode, setCounterCode] = useState("");
  const [openingBalance, setOpeningBalance] = useState("0.00");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadRecent = () => {
    fetch(`${API_BASE}/setup/opening-balance/recent/`)
      .then((res) => res.json())
      .then((d) => setRecentRows(d.rows || []))
      .catch((err) => console.error("OpeningBalance recent error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/opening-balance/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        setLookups(d || { companies: [], counters: [] });
        if (d?.companies?.length > 0) setCompanyCode(String(d.companies[0].Code));
        if (d?.counters?.length > 0) setCounterCode(String(d.counters[0].Code));
      })
      .catch((err) => console.error("OpeningBalance lookups error:", err));
    loadRecent();
  }, []);

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/opening-balance/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: 4,
        entry_date: entryDate,
        company_code: Number(companyCode || 1),
        counter_code: Number(counterCode || 1),
        opening_balance: Number(openingBalance || 0),
        user_id: Number(adminId || 1),
      }),
    })
      .then((res) => res.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "Opening Balance saved via SPDAILYOPENINGBALANCE." : d.error || "Save failed");
        setLoading(false);
        loadRecent();
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="setup-container">
      <div className="setup-header">OPENING BALANCE</div>

      <div style={{ maxWidth: 420, marginBottom: 16 }}>
        <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr" }}>
          <label>Entry Date</label>
          <input type="date" className="setup-input" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr" }}>
          <label>Company</label>
          <select className="setup-select" value={companyCode} onChange={(e) => setCompanyCode(e.target.value)}>
            <option value="">[SELECT]</option>
            {(lookups.companies || []).map((c) => (
              <option key={c.Code} value={c.Code}>{c.Name}</option>
            ))}
          </select>
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr" }}>
          <label>Counter</label>
          <select className="setup-select" value={counterCode} onChange={(e) => setCounterCode(e.target.value)}>
            <option value="">[SELECT]</option>
            {(lookups.counters || []).map((cnt) => (
              <option key={cnt.Code} value={cnt.Code}>{cnt.Name}</option>
            ))}
          </select>
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr" }}>
          <label>Opening Bal.</label>
          <input
            type="number"
            step="0.01"
            className="setup-input"
            style={{ textAlign: "right" }}
            value={openingBalance}
            onChange={(e) => setOpeningBalance(e.target.value)}
          />
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 10 }}>
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>
        {statusMsg && <div className="setup-status-msg" style={{ marginTop: 8 }}>{statusMsg}</div>}
      </div>

      {recentRows.length > 0 && (
        <div className="setup-grid-wrap" style={{ maxHeight: 240 }}>
          <table className="setup-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Entry Date</th>
                <th>Company</th>
                <th>Counter</th>
                <th style={{ textAlign: "right" }}>Opening Balance</th>
              </tr>
            </thead>
            <tbody>
              {recentRows.map((r, idx) => (
                <tr key={idx}>
                  <td className="setup-row-num">{idx + 1}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.company_name}</td>
                  <td>{r.counter_name}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.opening_balance).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
