import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> LR Setup (ColumnOrderSetup EntryType='LR' / SPCOLUMNORDERSETUP).
 */
export default function LRSetup({ onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [locationCode, setLocationCode] = useState(4);
  const [columns, setColumns] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc) => {
    fetch(`${API_BASE}/setup/lr-setup/by_location/?location_code=${loc}`)
      .then((r) => r.json())
      .then((d) => setColumns(d.columns || []))
      .catch((err) => console.error("LRSetup load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/lr-setup/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        const initLoc = locs[0]?.Code ?? 4;
        setLocationCode(initLoc);
        loadByLocation(initLoc);
      })
      .catch((err) => console.error("LRSetup lookups error:", err));
  }, []);

  const updateCol = (idx, field, val) => {
    setColumns((p) => p.map((c, i) => (i === idx ? { ...c, [field]: val } : c)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/lr-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location_code: locationCode, columns }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Saved ${d.count} LR column(s)` : d.error || "Save failed");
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
      <div className="setup-header">LRENTRY SETUP</div>

      <div className="setup-group" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div className="setup-group-title">Column Order</div>

        <div className="setup-row" style={{ gridTemplateColumns: "65px 280px", marginBottom: 6 }}>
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
            {locations.map((l) => (
              <option key={l.Code} value={l.Code}>{l.Name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
          <span style={{ width: 22, height: 12, backgroundColor: "#ffc2cf", border: "1px solid #d494a3", display: "inline-block" }} />
          Mandatory
        </div>

        <div className="setup-grid-wrap">
          <table className="setup-table">
            <thead>
              <tr>
                <th style={{ width: 32 }}>#</th>
                <th>Column Name</th>
                <th style={{ width: 110, textAlign: "center" }}>Visible?</th>
                <th style={{ width: 150, textAlign: "right" }}>Column Order</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((c, idx) => {
                const isPink = idx >= 1 && idx <= 7;
                return (
                  <tr key={c.column_name} style={{ backgroundColor: isPink ? "#ffc2cf" : "#fff" }}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td>{c.column_name.replace(/^gc/, "")}</td>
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
      </div>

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
