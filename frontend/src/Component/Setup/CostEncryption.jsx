import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Purchase -> Cost Encryption screen backed by NumberEncrypt / SPTRANS_NUMBERENCRYPT_SETUP_MAS.
 */
export default function CostEncryption({ onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [locationCode, setLocationCode] = useState(4);
  const [displayChar, setDisplayChar] = useState("");
  const [rows, setRows] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc) => {
    fetch(`${API_BASE}/setup/cost-encryption/by_location/?location_code=${loc}`)
      .then((r) => r.json())
      .then((d) => {
        setDisplayChar(d.display_char || "");
        setRows(d.rows || []);
      })
      .catch((err) => console.error("CostEncryption load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/cost-encryption/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        const initLoc = locs[0]?.Code ?? 4;
        setLocationCode(initLoc);
        loadByLocation(initLoc);
      })
      .catch((err) => console.error("CostEncryption lookups error:", err));
  }, []);

  const updateRow = (idx, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, string: value.slice(0, 1) } : r)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/cost-encryption/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: locationCode,
        display_char: displayChar.slice(0, 1),
        rows,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "Cost Encryption mapping saved" : d.error || "Save failed");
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
      <div className="setup-header">COST ENCRYTION SETUP</div>

      <div style={{ maxWidth: 360 }}>
        <div className="setup-row" style={{ gridTemplateColumns: "110px 1fr" }}>
          <label style={{ fontWeight: 600 }}>Location</label>
          <select
            className="setup-select"
            value={locationCode}
            onChange={(e) => {
              const loc = Number(e.target.value);
              setLocationCode(loc);
              setStatusMsg("");
              loadByLocation(loc);
            }}
          >
            {locations.map((loc) => (
              <option key={loc.Code} value={loc.Code}>
                {loc.Name}
              </option>
            ))}
          </select>
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "110px 70px", marginBottom: 10 }}>
          <label style={{ fontWeight: 600 }}>Password Character</label>
          <input
            className="setup-input"
            maxLength={1}
            value={displayChar}
            onChange={(e) => setDisplayChar(e.target.value.slice(0, 1))}
          />
        </div>

        <div className="setup-grid-wrap" style={{ minHeight: 280, marginBottom: 12 }}>
          <table className="setup-table">
            <thead>
              <tr>
                <th style={{ width: 32 }}>#</th>
                <th style={{ width: 90, textAlign: "right" }}>Number</th>
                <th>Alphabets</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={r.number}>
                  <td className="setup-row-num">{idx + 1}</td>
                  <td style={{ textAlign: "right", fontWeight: 600, paddingRight: 10 }}>{r.number}</td>
                  <td>
                    <input
                      className="setup-input"
                      maxLength={1}
                      value={r.string || ""}
                      onChange={(e) => updateRow(idx, e.target.value)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
    </div>
  );
}
