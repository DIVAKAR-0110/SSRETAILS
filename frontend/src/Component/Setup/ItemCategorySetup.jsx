import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> General -> Item Category screen backed by ItemCategoryMasSetup / SPITEMCATEGORYMASSETUP.
 */
export default function ItemCategorySetup({ onClose, onExit }) {
  const [rows, setRows] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadRows = () => {
    fetch(`${API_BASE}/setup/item-category/list_all/`)
      .then((res) => res.json())
      .then((d) => setRows(d.rows || []))
      .catch((err) => console.error("ItemCategory load error:", err));
  };

  useEffect(() => {
    loadRows();
  }, []);

  const updateRow = (idx, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/item-category/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    })
      .then((res) => res.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Saved ${d.count} item categories` : d.error || "Save failed");
        setLoading(false);
        if (d.status === "saved") loadRows();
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
      <div className="setup-header">ITEM CATEGORY SETUP</div>

      <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th style={{ width: 170 }}>Item Category</th>
              <th>Name</th>
              <th style={{ width: 120 }}>Default Value</th>
              <th style={{ width: 110, textAlign: "center" }}>Allow Incentive</th>
              <th style={{ width: 100, textAlign: "center" }}>Hide Category</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.item_category || idx}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>
                  <input
                    className="setup-input"
                    value={r.item_category || ""}
                    maxLength={50}
                    readOnly
                    style={{ backgroundColor: "#f3efe6" }}
                  />
                </td>
                <td>
                  <input
                    className="setup-input"
                    value={r.item_category_name || ""}
                    maxLength={50}
                    onChange={(e) => updateRow(idx, "item_category_name", e.target.value)}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    className="setup-input"
                    value={r.default_value ?? 0}
                    onChange={(e) => updateRow(idx, "default_value", Number(e.target.value || 0))}
                  />
                </td>
                <td style={{ textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(r.allow_incentive)}
                    onChange={(e) => updateRow(idx, "allow_incentive", e.target.checked)}
                  />
                </td>
                <td style={{ textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(r.hide_category)}
                    onChange={(e) => updateRow(idx, "hide_category", e.target.checked)}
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
  );
}
