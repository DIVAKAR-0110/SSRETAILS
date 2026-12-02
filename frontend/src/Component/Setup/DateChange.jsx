import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function DateChange({ adminId = 1, onClose, onExit }) {
  const [lastDate, setLastDate] = useState("2025-08-03");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/setup/date-change/current/`)
      .then((res) => res.json())
      .then((d) => {
        if (d?.last_date) setLastDate(d.last_date);
      })
      .catch((err) => console.error("DateChange load error:", err));
  }, []);

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/date-change/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ last_date: lastDate, user_id: Number(adminId || 1) }),
    })
      .then((res) => res.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Date updated to ${d.last_date}` : d.error || "Save failed");
        setLoading(false);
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
      <div className="setup-header">DATE CHANGE</div>
      <div style={{ maxWidth: 460, padding: "12px 14px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "52px 1fr", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <label style={{ fontWeight: 600 }}>Date</label>
          <input
            type="date"
            className="setup-input"
            value={lastDate}
            onChange={(e) => setLastDate(e.target.value)}
          />
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>

        {statusMsg && <div className="setup-status-msg" style={{ marginTop: 10 }}>{statusMsg}</div>}
      </div>
    </div>
  );
}
