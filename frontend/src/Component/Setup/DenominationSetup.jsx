import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Sales -> Denomination & Day Book Setup (2 tabs).
 */
export default function DenominationSetup({ adminId = 1, onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("denomination");
  const [locations, setLocations] = useState([]);
  const [locationCode, setLocationCode] = useState(4);
  const [counterType, setCounterType] = useState(0); // 0=Sales, 1=Settlement
  const [denominations, setDenominations] = useState([]);
  const [daybookRows, setDaybookRows] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc, cType) => {
    fetch(`${API_BASE}/setup/denomination-setup/by_location/?location_code=${loc}&counter_type=${cType}`)
      .then((r) => r.json())
      .then((d) => {
        setDenominations(d.denominations || []);
        setDaybookRows(d.daybook_rows || []);
      })
      .catch((err) => console.error("Denomination load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/denomination-setup/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        const initLoc = locs[0]?.Code ?? 4;
        setLocationCode(initLoc);
        loadByLocation(initLoc, 0);
      })
      .catch((err) => console.error("Denomination lookups error:", err));
  }, []);

  const updateDenom = (idx, field, val) => {
    setDenominations((p) => p.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const updateDayBook = (idx, field, val) => {
    setDaybookRows((p) => p.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/denomination-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: locationCode,
        counter_type: counterType,
        user_id: Number(adminId || 1),
        denominations,
        daybook_rows: daybookRows,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "Denomination & Day Book Setup saved" : d.error || "Save failed");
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
      <div className="setup-header">DENOMINATION &amp; DAY BOOK SETUP</div>

      <div style={{ display: "flex", gap: 4, marginBottom: 8, borderBottom: "1px solid #c9c0ae", paddingBottom: 4 }}>
        {[
          ["denomination", "Denomination Setup"],
          ["daybook", "Day Book Setup"],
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

      {activeTab === "denomination" ? (
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div className="setup-row" style={{ gridTemplateColumns: "75px 320px", marginBottom: 8 }}>
            <label style={{ fontWeight: 600 }}>Location</label>
            <select
              className="setup-select"
              value={locationCode}
              onChange={(e) => {
                const loc = Number(e.target.value);
                setLocationCode(loc);
                loadByLocation(loc, counterType);
              }}
            >
              {locations.map((l) => (
                <option key={l.Code} value={l.Code}>{l.Name}</option>
              ))}
            </select>
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "75px 320px", alignItems: "start", marginBottom: 10 }}>
            <label>Based On</label>
            <div className="setup-group" style={{ marginBottom: 0, display: "flex", flexDirection: "column", gap: 8 }}>
              <label className="setup-check">
                <input
                  type="radio"
                  checked={counterType === 0}
                  onChange={() => {
                    setCounterType(0);
                    loadByLocation(locationCode, 0);
                  }}
                />
                Sales
              </label>
              <label className="setup-check">
                <input
                  type="radio"
                  checked={counterType === 1}
                  onChange={() => {
                    setCounterType(1);
                    loadByLocation(locationCode, 1);
                  }}
                />
                Settlement
              </label>
            </div>
          </div>

          <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
            <table className="setup-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th style={{ textAlign: "right" }}>PARTICULARS</th>
                  <th style={{ width: 120, textAlign: "center" }}>SELECT</th>
                  <th style={{ width: 140, textAlign: "right" }}>VISIBLE ORDER</th>
                </tr>
              </thead>
              <tbody>
                {denominations.map((d, idx) => (
                  <tr key={d.particulars}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{d.particulars}</td>
                    <td style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(d.selected)}
                        onChange={(e) => updateDenom(idx, "selected", e.target.checked)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="setup-input"
                        style={{ textAlign: "right" }}
                        value={d.entry_order_id}
                        onChange={(e) => updateDenom(idx, "entry_order_id", Number(e.target.value))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
          <table className="setup-table">
            <thead>
              <tr>
                <th style={{ width: 32 }}>#</th>
                <th>HEAD</th>
                <th style={{ width: 90, textAlign: "center" }}>DEFAULT</th>
                <th>PARTICULARS</th>
                <th style={{ width: 120, textAlign: "right" }}>Visible Order?</th>
              </tr>
            </thead>
            <tbody>
              {daybookRows.map((r, idx) => (
                <tr key={r.income_expense_code}>
                  <td className="setup-row-num">{idx + 1}</td>
                  <td>{r.head_name}</td>
                  <td style={{ textAlign: "center" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(r.default_load)}
                      onChange={(e) => updateDayBook(idx, "default_load", e.target.checked)}
                    />
                  </td>
                  <td>
                    <input
                      className="setup-input"
                      maxLength={25}
                      value={r.particulars || ""}
                      onChange={(e) => updateDayBook(idx, "particulars", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="setup-input"
                      style={{ textAlign: "right" }}
                      value={r.visible_order ?? 0}
                      onChange={(e) => updateDayBook(idx, "visible_order", Number(e.target.value || 0))}
                    />
                  </td>
                </tr>
              ))}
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
