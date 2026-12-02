import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> General -> Master Export Setup screen backed by DataTable / SPDATATABLE.
 */
export default function MasterExportSetup({ onClose, onExit }) {
  const [rows, setRows] = useState([]);
  const [tranOnly, setTranOnly] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadRows = (onlyTran) => {
    fetch(`${API_BASE}/setup/master-export-setup/list_all/?tran_only=${onlyTran ? 1 : 0}`)
      .then((res) => res.json())
      .then((d) => setRows(d.rows || []))
      .catch((err) => console.error("MasterExportSetup load error:", err));
  };

  useEffect(() => {
    loadRows(tranOnly);
  }, [tranOnly]);

  const toggleField = (idx, field, val) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/master-export-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    })
      .then((res) => res.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Updated ${d.count} tables` : d.error || "Save failed");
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
      <div className="setup-header">MASTER EXPORT SETUP</div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <label className="setup-check" style={{ fontWeight: 600 }}>
          <input type="checkbox" checked={tranOnly} onChange={(e) => setTranOnly(e.target.checked)} />
          Tran Table
        </label>
        <span style={{ color: "#555" }}>Tables: {rows.length}</span>
      </div>

      <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 38 }}>#</th>
              <th>Tablename</th>
              <th style={{ width: 90, textAlign: "center" }}>Active</th>
              <th style={{ width: 95, textAlign: "center" }}>Trantable</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.entry_order_id}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>{r.table_name}</td>
                <td style={{ textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(r.active)}
                    onChange={(e) => toggleField(idx, "active", e.target.checked)}
                  />
                </td>
                <td style={{ textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(r.tran_table)}
                    onChange={(e) => toggleField(idx, "tran_table", e.target.checked)}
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
