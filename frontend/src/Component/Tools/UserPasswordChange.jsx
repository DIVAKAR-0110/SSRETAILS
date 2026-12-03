import React, { useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Tools -> User Password Change (EmployeeMas.Password).
 */
export default function UserPasswordChange({ adminId, onClose, onExit }) {
  const [form, setForm] = useState({
    old_password: "",
    new_password: "",
    retype_password: "",
  });
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSave = () => {
    if (!form.new_password) {
      setStatusMsg("New Password is required.");
      return;
    }
    if (form.new_password !== form.retype_password) {
      setStatusMsg("New Password and Retype Password must match.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/password-change/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: Number(adminId || 1),
        old_password: form.old_password,
        new_password: form.new_password,
        retype_password: form.retype_password,
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok && d.status === "saved") {
          setStatusMsg("Password updated successfully.");
          setForm({ old_password: "", new_password: "", retype_password: "" });
        } else {
          const err = d.old_password?.[0] || d.retype_password?.[0] || d.error || JSON.stringify(d);
          setStatusMsg(err);
        }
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
      <div className="setup-header">Change User Password</div>
      <div style={{ maxWidth: 340, padding: 10 }}>
        {[
          ["Old Password", "old_password"],
          ["New Password", "new_password"],
          ["Retype Password", "retype_password"],
        ].map(([label, key]) => (
          <div key={key} className="setup-row" style={{ gridTemplateColumns: "110px 1fr" }}>
            <label>{label}</label>
            <input
              type="password"
              className="setup-input"
              maxLength={50}
              value={form[key]}
              onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
            />
          </div>
        ))}

        <div className="setup-btn-bar" style={{ justifyContent: "center", marginTop: 14 }}>
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>

        {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
      </div>
    </div>
  );
}
