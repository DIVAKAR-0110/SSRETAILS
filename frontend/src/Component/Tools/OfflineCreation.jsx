import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Tools -> OffLine -> Offline Creation.
 */
export default function OfflineCreation({ adminId, onClose, onExit }) {
  const [form, setForm] = useState({
    system_name: "",
    authentication: "SQL",
    user_name: "",
    password: "",
    location_code: 4,
  });
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/tools/offline-creation/defaults/`)
      .then((r) => r.json())
      .then((d) => {
        setForm((p) => ({
          ...p,
          system_name: d.system_name || p.system_name,
          authentication: d.authentication || "SQL",
          location_code: d.locations?.[0]?.Code || 4,
        }));
      })
      .catch((err) => console.error("OfflineCreation defaults error:", err));
  }, []);

  const callEndpoint = (endpoint) => {
    if (!form.system_name.trim()) {
      setStatusMsg("System Name is required.");
      return;
    }
    if (form.authentication === "SQL" && !form.user_name.trim()) {
      setStatusMsg("User Name is required for SQL authentication.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/offline-creation/${endpoint}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        user_id: Number(adminId || 1),
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        setStatusMsg(ok ? d.message || "Success." : d.user_name?.[0] || d.error || JSON.stringify(d));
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
      <div className="setup-group" style={{ maxWidth: 340 }}>
        <div className="setup-group-title">Offline Creation</div>

        <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
          <label>System Name</label>
          <input
            className="setup-input"
            maxLength={50}
            value={form.system_name}
            onChange={(e) => setForm((p) => ({ ...p, system_name: e.target.value }))}
          />
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
          <label>Authentication</label>
          <div style={{ display: "flex", gap: 18 }}>
            {["SQL", "Windows"].map((auth) => (
              <label key={auth} className="setup-check">
                <input
                  type="radio"
                  name="offAuth"
                  checked={form.authentication === auth}
                  onChange={() => setForm((p) => ({ ...p, authentication: auth }))}
                />
                {auth}
              </label>
            ))}
          </div>
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
          <label>User Name</label>
          <input
            className="setup-input"
            maxLength={50}
            disabled={form.authentication === "Windows"}
            value={form.user_name}
            onChange={(e) => setForm((p) => ({ ...p, user_name: e.target.value }))}
          />
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
          <label>Password</label>
          <input
            type="password"
            className="setup-input"
            maxLength={50}
            disabled={form.authentication === "Windows"}
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
          />
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 10 }}>
          <button type="button" className="setup-btn" style={{ color: "#9a6c00" }} onClick={() => callEndpoint("validate")} disabled={loading}>
            Valid
          </button>
          <button type="button" className="setup-btn setup-btn-green" onClick={() => callEndpoint("create")} disabled={loading}>
            Ok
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
