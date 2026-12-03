import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Sales -> Counter/Section Setup mapping CounterMas.SectionCode to ItemCategoryMas8.
 */
export default function CounterSectionSetup({ onClose, onExit }) {
  const [sections, setSections] = useState([]);
  const [rows, setRows] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/setup/counter-section/list_all/`)
      .then((r) => r.json())
      .then((d) => {
        setSections(d.sections || []);
        setRows(d.rows || []);
      })
      .catch((err) => console.error("CounterSection load error:", err));
  }, []);

  const updateSection = (idx, sectionCode) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, section_code: sectionCode } : r)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/counter-section/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows: rows.map((r) => ({ code: r.code, section_code: r.section_code })) }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Updated ${d.count} counters` : d.error || "Save failed");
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
      <div className="setup-header">COUNTER / SECTION SETUP</div>

      <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 34 }}>#</th>
              <th style={{ width: "45%" }}>Counter</th>
              <th>Section</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.code}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>{r.name}</td>
                <td>
                  <select
                    className="setup-select"
                    value={r.section_code ?? 0}
                    onChange={(e) => updateSection(idx, Number(e.target.value))}
                  >
                    <option value={0}></option>
                    {sections.map((s) => (
                      <option key={s.Code} value={s.Code}>{s.Name}</option>
                    ))}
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
