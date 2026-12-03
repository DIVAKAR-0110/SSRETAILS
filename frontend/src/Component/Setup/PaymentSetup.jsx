import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Payment -> Payment Setup (General Setup & Column Order Setup tabs).
 */
export default function PaymentSetup({ adminId = 1, onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("general");
  const [locations, setLocations] = useState([]);
  const [locationCode, setLocationCode] = useState(4);
  const [allowSupplierAdvance, setAllowSupplierAdvance] = useState(false);
  const [columns, setColumns] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc) => {
    fetch(`${API_BASE}/setup/payment-setup/by_location/?location_code=${loc}`)
      .then((r) => r.json())
      .then((d) => {
        setAllowSupplierAdvance(Boolean(d.allow_supplier_advance));
        setColumns(d.columns || []);
      })
      .catch((err) => console.error("PaymentSetup load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/payment-setup/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        const initLoc = locs[0]?.Code ?? 4;
        setLocationCode(initLoc);
        loadByLocation(initLoc);
      })
      .catch((err) => console.error("PaymentSetup lookups error:", err));
  }, []);

  const updateCol = (idx, field, val) => {
    setColumns((p) => p.map((c, i) => (i === idx ? { ...c, [field]: val } : c)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/payment-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: locationCode,
        allow_supplier_advance: allowSupplierAdvance,
        user_id: Number(adminId || 1),
        columns,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "Payment Setup saved" : d.error || "Save failed");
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
      <div className="setup-header">PAYMENT SETUP</div>

      <div className="setup-row" style={{ gridTemplateColumns: "65px 1fr", marginBottom: 8 }}>
        <label style={{ fontWeight: 600 }}>Location</label>
        <select
          className="setup-select"
          value={locationCode}
          onChange={(e) => {
            const loc = Number(e.target.value);
            setLocationCode(loc);
            loadByLocation(loc);
          }}
        >
          {locations.map((l) => <option key={l.Code} value={l.Code}>{l.Name}</option>)}
        </select>
      </div>

      <div style={{ display: "flex", gap: 4, marginBottom: 8, borderBottom: "1px solid #c9c0ae", paddingBottom: 4 }}>
        {[
          ["general", "General Setup"],
          ["columns", "Column Order Setup"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="setup-btn"
            style={{
              height: 23,
              background: activeTab === id ? "#fff" : "#ebe5d8",
              fontWeight: activeTab === id ? 700 : 500,
              borderBottom: activeTab === id ? "2px solid #2e6930" : undefined,
            }}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "general" ? (
        <div style={{ flex: 1, padding: "8px 4px" }}>
          <label className="setup-check">
            <input
              type="checkbox"
              checked={allowSupplierAdvance}
              onChange={(e) => setAllowSupplierAdvance(e.target.checked)}
            />
            Supplier Advance
          </label>
        </div>
      ) : (
        <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
          <table className="setup-table">
            <thead>
              <tr>
                <th style={{ width: 32 }}>#</th>
                <th>Column Name</th>
                <th style={{ width: 120, textAlign: "center" }}>Visible?</th>
                <th style={{ width: 150, textAlign: "right" }}>Column Order</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((c, idx) => {
                const isPink = idx >= 1 && idx <= 8;
                return (
                  <tr key={c.column_name} style={{ backgroundColor: isPink ? "#ffc2cf" : "#fff" }}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td>{c.column_name}</td>
                    <td style={{ textAlign: "center" }}>
                      <input type="checkbox" checked={Boolean(c.visible)} onChange={(e) => updateCol(idx, "visible", e.target.checked)} />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="setup-input"
                        style={{ textAlign: "right" }}
                        value={c.column_order}
                        onChange={(e) => updateCol(idx, "column_order", Number(e.target.value))}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="setup-btn-bar" style={{ justifyContent: "space-between" }}>
        <div className="setup-status-msg">{statusMsg}</div>
        <div className="setup-btn-bar">
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
