import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Accounts -> C Form setup screen backed by CFormSetup.
 */
export default function CFormSetup({ onClose, onExit }) {
  const [form, setForm] = useState({ authority: "", place: "", book_no: "", book_s_no: "" });
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/setup/c-form/current/`)
      .then((r) => r.json())
      .then((d) => setForm((p) => ({ ...p, ...d })))
      .catch((err) => console.error("CForm load error:", err));
  }, []);

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/c-form/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "C Form Setup saved" : d.error || "Save failed");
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
      <div className="setup-header">C FORM SETUP</div>
      <div style={{ maxWidth: 340, padding: 6 }}>
        {[
          ["Authority", "authority"],
          ["Place", "place"],
          ["BookNo", "book_no"],
          ["BookSNo", "book_s_no"],
        ].map(([label, key]) => (
          <div key={key} className="setup-row" style={{ gridTemplateColumns: "75px 1fr" }}>
            <label>{label}</label>
            <input
              className="setup-input"
              maxLength={50}
              value={form[key] || ""}
              onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
            />
          </div>
        ))}

        <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 12 }}>
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Ok"}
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
