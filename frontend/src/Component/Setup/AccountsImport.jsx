import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Accounts -> Accounts Import (Accounts Posting From SSRetail).
 */
export default function AccountsImport({ onClose, onExit }) {
  const [lookups, setLookups] = useState({ databases: [], entry_types: [], heads: [] });
  const [form, setForm] = useState({
    database_name: "GANESHSSRETAILTRAN",
    from_date: "2025-08-01",
    to_date: "2025-08-02",
    entry_type: "Sales",
    with_add_or_less: true,
  });
  const [mismatches, setMismatches] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/setup/accounts-import/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setLookups(d || { databases: [], entry_types: [], heads: [] });
        if (d.databases?.length) {
          setForm((p) => ({
            ...p,
            database_name: d.databases.includes("GANESHSSRETAILTRAN") ? "GANESHSSRETAILTRAN" : d.databases[0],
          }));
        }
      })
      .catch((err) => console.error("AccountsImport lookups error:", err));
  }, []);

  const handleRun = (actionLabel) => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/accounts-import/import_records/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
      .then((r) => r.json())
      .then((d) => {
        setMismatches(d.mismatches || []);
        setStatusMsg(`${actionLabel}: ${d.message || d.error || "Done"}`);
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
      <div className="setup-header">ACCOUNTS POSTING FROM SSRETAIL</div>

      <div style={{ maxWidth: 680 }}>
        <div className="setup-row" style={{ gridTemplateColumns: "95px 240px" }}>
          <label>Database</label>
          <select className="setup-select" value={form.database_name} onChange={(e) => setForm((p) => ({ ...p, database_name: e.target.value }))}>
            {lookups.databases.map((db) => <option key={db} value={db}>{db}</option>)}
          </select>
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "95px 240px" }}>
          <label>From Date</label>
          <input type="date" className="setup-input" value={form.from_date} onChange={(e) => setForm((p) => ({ ...p, from_date: e.target.value }))} />
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "95px 240px" }}>
          <label>To Date</label>
          <input type="date" className="setup-input" value={form.to_date} onChange={(e) => setForm((p) => ({ ...p, to_date: e.target.value }))} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "95px 240px", alignItems: "center", gap: 8 }}>
            <label>Entry Type</label>
            <select className="setup-select" value={form.entry_type} onChange={(e) => setForm((p) => ({ ...p, entry_type: e.target.value }))}>
              {lookups.entry_types.map((et) => <option key={et} value={et}>{et}</option>)}
            </select>
          </div>
          <label className="setup-check">
            <input type="checkbox" checked={form.with_add_or_less} onChange={(e) => setForm((p) => ({ ...p, with_add_or_less: e.target.checked }))} />
            Account With Add Or Less
          </label>
        </div>
      </div>

      <div style={{ fontWeight: 700, marginBottom: 4 }}>Details for MisMatch Head</div>
      <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th>Source Head</th>
              <th style={{ width: 280 }}>Mapped Head</th>
            </tr>
          </thead>
          <tbody>
            {mismatches.map((m, idx) => (
              <tr key={idx}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>{m.source_head}</td>
                <td>
                  <select
                    className="setup-select"
                    value={m.target_head_code}
                    onChange={(e) =>
                      setMismatches((p) =>
                        p.map((x, i) => (i === idx ? { ...x, target_head_code: Number(e.target.value) } : x))
                      )
                    }
                  >
                    <option value={0}>[SELECT]</option>
                    {lookups.heads.map((h) => <option key={h.Code} value={h.Code}>{h.Name}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="setup-btn-bar" style={{ justifyContent: "space-between" }}>
        <div className="setup-status-msg">{statusMsg}</div>
        <div className="setup-btn-bar">
          <button type="button" className="setup-btn setup-btn-green" onClick={() => handleRun("Import")} disabled={loading}>
            Import
          </button>
          <button type="button" className="setup-btn setup-btn-green" onClick={() => handleRun("Insert")} disabled={loading}>
            Insert
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
