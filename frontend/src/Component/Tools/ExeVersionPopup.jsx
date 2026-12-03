import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Global EXEVersion Popup (displays/saves MAS.GeneralSetupMas.Version on any page).
 */
export default function ExeVersionModal({ isOpen, onClose }) {
  const [version, setVersion] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSavedNotice(false);
    fetch(`${API_BASE}/tools/exe-version/current/`)
      .then((r) => r.json())
      .then((d) => setVersion(d.version || "1.0.0.0"))
      .catch((err) => console.error("EXEVersion load error:", err));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveVersion = () => {
    const val = (version || "").trim();
    if (!val) return;
    setLoading(true);
    fetch(`${API_BASE}/tools/exe-version/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: val }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "saved") {
          setSavedNotice(true);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.25)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2500,
      }}
    >
      {savedNotice ? (
        <div
          style={{
            width: 260,
            background: "#f0efe9",
            border: "2px solid #8a7f74",
            boxShadow: "0 6px 20px rgba(0,0,0,0.35)",
            borderRadius: 4,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              background: "linear-gradient(180deg, #9b887b, #6e5c50)",
              color: "#fff",
              padding: "4px 8px",
              fontSize: 12,
              fontWeight: 600,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>Saved</span>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: "#c94a4a",
                color: "#fff",
                border: "none",
                width: 18,
                height: 18,
                fontSize: 11,
                cursor: "pointer",
                borderRadius: 2,
              }}
            >
              ×
            </button>
          </div>
          <div style={{ padding: "18px 16px 14px", textAlign: "center" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 14 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  background: "#f2c12e",
                  border: "2px solid #8c6a00",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  color: "#111",
                }}
              >
                !
              </span>
              <span style={{ fontSize: 13, color: "#111" }}>Version Saved</span>
            </div>
            <button type="button" className="setup-btn" style={{ minWidth: 74 }} onClick={onClose}>
              OK
            </button>
          </div>
        </div>
      ) : (
        <div
          style={{
            width: 310,
            background: "#f4f2ec",
            border: "2px solid #8a7f74",
            boxShadow: "0 6px 20px rgba(0,0,0,0.35)",
            borderRadius: 4,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              background: "linear-gradient(180deg, #9b887b, #6e5c50)",
              color: "#fff",
              padding: "4px 8px",
              fontSize: 12,
              fontWeight: 600,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>EXEVersion</span>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: "#c94a4a",
                color: "#fff",
                border: "none",
                width: 18,
                height: 18,
                fontSize: 11,
                cursor: "pointer",
                borderRadius: 2,
              }}
            >
              ×
            </button>
          </div>
          <div style={{ padding: 14 }}>
            <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
              <label>EXE Version</label>
              <input
                className="setup-input"
                maxLength={50}
                value={version}
                onChange={(e) => setVersion(e.target.value)}
              />
            </div>
            <div className="setup-btn-bar" style={{ justifyContent: "center", marginTop: 12 }}>
              <button type="button" className="setup-btn setup-btn-green" onClick={handleSaveVersion} disabled={loading}>
                {loading ? "Saving..." : "Save"}
              </button>
              <button type="button" className="setup-btn setup-btn-red" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
