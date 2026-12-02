import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> General -> Entry Setup screen backed by SetupDocumentMas / SPSETUPDOCUMENTMAS.
 */
export default function EntrySetup({ adminId = 1, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [generationTypes, setGenerationTypes] = useState(["YEARLY", "MONTHLY", "DAILY", "CONTINUOUS"]);
  const [locationCode, setLocationCode] = useState(4);
  const [updateLastNo, setUpdateLastNo] = useState(false);
  const [rows, setRows] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc) => {
    fetch(`${API_BASE}/setup/entry-setup/by_location/?location_code=${loc}`)
      .then((res) => res.json())
      .then((d) => setRows(d.rows || []))
      .catch((err) => console.error("EntrySetup load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/entry-setup/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        setCompanies(d.companies || []);
        if (d.generation_types?.length) setGenerationTypes(d.generation_types);
        const initLoc = locs[0]?.Code ?? 4;
        setLocationCode(initLoc);
        loadByLocation(initLoc);
      })
      .catch((err) => console.error("EntrySetup lookups error:", err));
  }, []);

  const handleLocationChange = (e) => {
    const loc = Number(e.target.value);
    setLocationCode(loc);
    setStatusMsg("");
    loadByLocation(loc);
  };

  const updateRow = (idx, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/entry-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: locationCode,
        update_last_no: updateLastNo,
        user_id: Number(adminId || 1),
        rows,
      }),
    })
      .then((res) => res.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Saved ${d.count} entry setup rows` : d.error || "Save failed");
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
      <div className="setup-header">ENTRY SETUP</div>

      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label style={{ fontWeight: 600 }}>Location</label>
          <select className="setup-select" style={{ width: 220 }} value={locationCode} onChange={handleLocationChange}>
            {locations.map((loc) => (
              <option key={loc.Code} value={loc.Code}>
                {loc.Name}
              </option>
            ))}
          </select>
        </div>

        <label className="setup-check">
          <input type="checkbox" checked={updateLastNo} onChange={(e) => setUpdateLastNo(e.target.checked)} />
          Update Last No
        </label>
      </div>

      <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th style={{ width: 180 }}>Company</th>
              <th style={{ width: 170 }}>DocumentType</th>
              <th style={{ width: 95 }}>Prefix</th>
              <th style={{ width: 65 }}>Length</th>
              <th style={{ width: 70 }}>Seperator</th>
              <th style={{ width: 120 }}>GenerationType</th>
              <th style={{ width: 80 }}>Last No</th>
              <th style={{ width: 80, textAlign: "center" }}>DirectPrint</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={`${r.company_code}-${r.document_code}-${idx}`}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>
                  <select
                    className="setup-select"
                    value={r.company_code ?? 0}
                    onChange={(e) => updateRow(idx, "company_code", Number(e.target.value))}
                  >
                    <option value={0}></option>
                    {companies.map((c) => (
                      <option key={c.Code} value={c.Code}>
                        {c.Name}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <input className="setup-input" value={r.document_type || ""} readOnly style={{ backgroundColor: "#f3efe6" }} />
                </td>
                <td>
                  <input
                    className="setup-input"
                    value={r.prefix || ""}
                    maxLength={15}
                    onChange={(e) => updateRow(idx, "prefix", e.target.value)}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    className="setup-input"
                    value={r.no_length ?? 6}
                    onChange={(e) => updateRow(idx, "no_length", Number(e.target.value || 1))}
                  />
                </td>
                <td>
                  <input
                    className="setup-input"
                    value={r.seperator || "/"}
                    maxLength={1}
                    onChange={(e) => updateRow(idx, "seperator", e.target.value.slice(0, 1))}
                  />
                </td>
                <td>
                  <select
                    className="setup-select"
                    value={r.no_generation_type || "YEARLY"}
                    onChange={(e) => updateRow(idx, "no_generation_type", e.target.value)}
                  >
                    {generationTypes.map((gt) => (
                      <option key={gt} value={gt}>
                        {gt}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    className="setup-input"
                    disabled={!updateLastNo}
                    value={r.last_no ?? 0}
                    onChange={(e) => updateRow(idx, "last_no", Number(e.target.value || 0))}
                  />
                </td>
                <td style={{ textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(r.direct_print)}
                    onChange={(e) => updateRow(idx, "direct_print", e.target.checked)}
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
