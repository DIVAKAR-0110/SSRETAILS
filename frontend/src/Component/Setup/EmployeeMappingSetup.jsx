import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Sales -> Employee Mapping Setup backed by SPEMPLOYEEMAPPINGSETUP.
 */
export default function EmployeeMappingSetup({ onClose, onExit }) {
  const [lookups, setLookups] = useState({ locations: [], departments: [], employees: [] });
  const [locationCode, setLocationCode] = useState(4);
  const [departmentCode, setDepartmentCode] = useState(0);
  const [rows, setRows] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadRows = (loc, dept) => {
    fetch(`${API_BASE}/setup/employee-mapping/by_location/?location_code=${loc}&department_code=${dept}`)
      .then((r) => r.json())
      .then((d) => setRows(d.rows?.length ? d.rows : [{ employee_code: 0, employee_code1: 0, commission_amount: 0 }]))
      .catch((err) => console.error("EmployeeMapping load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/employee-mapping/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setLookups(d || { locations: [], departments: [], employees: [] });
        const initLoc = d.locations?.[0]?.Code ?? 4;
        setLocationCode(initLoc);
        loadRows(initLoc, 0);
      })
      .catch((err) => console.error("EmployeeMapping lookups error:", err));
  }, []);

  const updateRow = (idx, field, val) => {
    setRows((p) => p.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    const validRows = rows.filter((r) => Number(r.employee_code) > 0);
    fetch(`${API_BASE}/setup/employee-mapping/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location_code: locationCode, rows: validRows }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Saved ${d.count} mapping row(s)` : d.error || "Save failed");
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
      <div className="setup-header">EMPLOYEE MAPPING SETUP</div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <label style={{ fontWeight: 600 }}>Location</label>
          <select className="setup-select" style={{ width: 220 }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
            {lookups.locations.map((l) => (
              <option key={l.Code} value={l.Code}>{l.Name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <label style={{ fontWeight: 600 }}>Department</label>
          <select className="setup-select" style={{ width: 220 }} value={departmentCode} onChange={(e) => setDepartmentCode(Number(e.target.value))}>
            <option value={0}>[ALL]</option>
            {lookups.departments.map((d) => (
              <option key={d.Code} value={d.Code}>{d.Name}</option>
            ))}
          </select>
        </div>

        <button type="button" className="setup-btn" onClick={() => loadRows(locationCode, departmentCode)}>Filter</button>
        <button
          type="button"
          className="setup-btn"
          onClick={() => setRows((p) => [...p, { employee_code: 0, employee_code1: 0, commission_amount: 0 }])}
        >
          + Add Row
        </button>
      </div>

      <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th>Employee</th>
              <th>Employee (Suppervisor)</th>
              <th style={{ width: 170 }}>CommissionAmount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={idx}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>
                  <select className="setup-select" value={r.employee_code} onChange={(e) => updateRow(idx, "employee_code", Number(e.target.value))}>
                    <option value={0}>[SELECT]</option>
                    {lookups.employees.map((emp) => (
                      <option key={emp.Code} value={emp.Code}>{emp.Name}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <select className="setup-select" value={r.employee_code1} onChange={(e) => updateRow(idx, "employee_code1", Number(e.target.value))}>
                    <option value={0}>[SELECT]</option>
                    {lookups.employees.map((emp) => (
                      <option key={emp.Code} value={emp.Code}>{emp.Name}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    step="0.01"
                    className="setup-input"
                    value={r.commission_amount ?? 0}
                    onChange={(e) => updateRow(idx, "commission_amount", Number(e.target.value || 0))}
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
