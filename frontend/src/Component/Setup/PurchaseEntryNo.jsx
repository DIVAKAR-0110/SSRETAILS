import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Shared prefix configuration grid for Purchase Entry No & Purchase Group Entry No.
 */
export function PurchaseEntryNoGrid({
  endpoint = "purchase-entry-no",
  title = "PURCHASE ENTRYNO PREFIX DETAILS",
  onClose,
  onExit,
}) {
  const [rows, setRows] = useState([]);
  const [generationTypes, setGenerationTypes] = useState(["", "YEAR", "MONTH", "DAY", "CONTINUOUS"]);
  const [showAll, setShowAll] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadRows = (allFlag) => {
    fetch(`${API_BASE}/setup/${endpoint}/list_all/?all=${allFlag ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => {
        setRows(d.rows || []);
        if (d.generation_types?.length) setGenerationTypes(d.generation_types);
      })
      .catch((err) => console.error(`${endpoint} load error:`, err));
  };

  useEffect(() => {
    loadRows(showAll);
  }, [endpoint, showAll]);

  const updateRow = (idx, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/${endpoint}/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Saved ${d.count} prefix record(s)` : d.error || "Save failed");
        setLoading(false);
        if (d.status === "saved") loadRows(showAll);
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
      <div className="setup-header">{title}</div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 6 }}>
        <button
          type="button"
          className="setup-btn"
          style={{ minWidth: 68, height: 22, fontWeight: showAll ? 700 : 500 }}
          onClick={() => setShowAll((prev) => !prev)}
        >
          {showAll ? "Saved Only" : "All"}
        </button>
      </div>

      <div className="setup-group" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div className="setup-group-title">{title}</div>
        <div className="setup-grid-wrap">
          <table className="setup-table">
            <thead>
              <tr>
                <th style={{ width: 34 }}>#</th>
                <th>Location</th>
                <th>Company</th>
                <th>Purchase Type</th>
                <th style={{ width: 150 }}>Prefix</th>
                <th style={{ width: 170 }}>Number Generation Type</th>
                <th style={{ width: 75, textAlign: "center" }}>Active</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={`${r.location_code}-${r.company_code}-${r.purchase_type_code}-${idx}`}>
                  <td className="setup-row-num">{idx + 1}</td>
                  <td>{r.location_name}</td>
                  <td>{r.company_name}</td>
                  <td>{r.purchase_type_name}</td>
                  <td>
                    <input
                      className="setup-input"
                      maxLength={15}
                      value={r.prefix || ""}
                      onChange={(e) => updateRow(idx, "prefix", e.target.value)}
                    />
                  </td>
                  <td>
                    <select
                      className="setup-select"
                      value={r.no_generation_type || ""}
                      onChange={(e) => updateRow(idx, "no_generation_type", e.target.value)}
                    >
                      {generationTypes.map((gt) => (
                        <option key={gt} value={gt}>
                          {gt}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(r.active)}
                      onChange={(e) => updateRow(idx, "active", e.target.checked)}
                    />
                  </td>
                </tr>
              ))}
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

/**
 * Setup -> Purchase -> Purchase Entry No screen.
 */
export default function PurchaseEntryNo(props) {
  return (
    <PurchaseEntryNoGrid
      endpoint="purchase-entry-no"
      title="PURCHASE ENTRYNO PREFIX DETAILS"
      {...props}
    />
  );
}
