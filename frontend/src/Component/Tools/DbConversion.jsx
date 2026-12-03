import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Tools -> DB Conversion (Database connection profile details & verification).
 */
export default function DbConversion({ onClose, onExit }) {
  const [profiles, setProfiles] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/tools/db-conversion/current/`)
      .then((r) => r.json())
      .then((d) => setProfiles(d.profiles || []))
      .catch((err) => console.error("DbConversion load error:", err));
  }, []);

  const handleTestConnection = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/db-conversion/test_connection/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profiles }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        setStatusMsg(ok ? d.message || "Connected." : d.error || "Connection failed.");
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
      <div className="setup-header">DataBase Details</div>

      <div className="setup-grid-wrap" style={{ minHeight: 150, marginTop: 6 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th>PARTICULARS</th>
              <th>SERVER</th>
              <th>DATABASE</th>
              <th>AUTHENTICATION</th>
              <th>PROTOCOL</th>
              <th>USER</th>
              <th>PASSWORD</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p, idx) => (
              <tr key={p.particulars}>
                <td className="setup-row-num">{idx + 1}</td>
                <td style={{ fontWeight: 600 }}>{p.particulars}</td>
                <td>{p.server}</td>
                <td>{p.database}</td>
                <td>{p.authentication}</td>
                <td>{p.protocol}</td>
                <td>{p.user}</td>
                <td>{p.password}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="setup-btn setup-btn-green" onClick={handleTestConnection} disabled={loading}>
          {loading ? "Testing..." : "Ok"}
        </button>
        <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
          Close
        </button>
      </div>

      {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
    </div>
  );
}
