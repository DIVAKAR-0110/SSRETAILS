import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

const NOTE_MULTIPLIERS = {
  "1000": 1000,
  "500": 500,
  "100": 100,
  "50": 50,
  "20": 20,
  "10": 10,
  "5": 5,
  "2": 2,
  "1": 1,
  "0.50": 0.5,
  "0.25": 0.25,
};

/**
 * Tools -> Denomination (TRAN.Denomination / TRAN.SPDENOMINATION).
 */
export default function DenominationTool({ adminId, onClose, onExit }) {
  const today = new Date().toISOString().slice(0, 10);
  const [locations, setLocations] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [locationCode, setLocationCode] = useState("4");
  const [entryDate, setEntryDate] = useState(today);
  const [basedOn, setBasedOn] = useState("Counter");
  const [postedBy, setPostedBy] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadMatrix = (loc = locationCode, dt = entryDate, mode = basedOn) => {
    setLoading(true);
    const qs = new URLSearchParams({
      location_code: loc || "4",
      entry_date: dt,
      based_on: mode,
    });
    fetch(`${API_BASE}/tools/denomination/load/?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setColumns(d.columns || []);
        setRows(d.rows || []);
        setConfirmed(Boolean(d.confirmed));
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  useEffect(() => {
    fetch(`${API_BASE}/tools/denomination/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        const locs = d.locations || [];
        const emps = d.employees || [];
        setLocations(locs);
        setEmployees(emps);
        const defaultLoc = locs[0]?.Code ? String(locs[0].Code) : "4";
        setLocationCode(defaultLoc);
        if (emps.length > 0) setPostedBy(String(emps[0].Code));
        loadMatrix(defaultLoc, today, "Counter");
      })
      .catch((err) => console.error("Denomination lookups error:", err));
  }, []);

  const handleCellChange = (rowIdx, colCode, val) => {
    if (confirmed) return;
    const num = Number(val || 0);
    setRows((prev) =>
      prev.map((r, i) =>
        i === rowIdx ? { ...r, values: { ...r.values, [String(colCode)]: num } } : r
      )
    );
  };

  const getRowTotal = (row) =>
    columns.reduce((sum, col) => sum + Number(row.values?.[String(col.code)] || 0), 0);

  const actualSalesTotal = rows
    .filter((r) => r.particulars !== "Net Total" && r.particulars !== "Expenses")
    .reduce((sum, r) => {
      const mult = NOTE_MULTIPLIERS[r.particulars] || 1;
      return sum + getRowTotal(r) * mult;
    }, 0);

  const handleSave = () => {
    const payloadRows = [];
    rows.forEach((r) => {
      columns.forEach((col) => {
        const v = Number(r.values?.[String(col.code)] || 0);
        if (v !== 0) {
          const isNote = r.particulars in NOTE_MULTIPLIERS;
          payloadRows.push({
            particulars: r.particulars,
            amount: isNote ? v * NOTE_MULTIPLIERS[r.particulars] : v,
            counter_code: Number(col.code),
            amt_count: isNote ? Math.round(v) : 0,
            entry_type: basedOn,
          });
        }
      });
    });

    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/denomination/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: Number(locationCode || 4),
        entry_date: entryDate,
        user_id: Number(postedBy || adminId || 1),
        confirmed,
        based_on: basedOn,
        rows: payloadRows,
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        setStatusMsg(ok && d.status === "saved" ? "Denomination saved." : d.error || JSON.stringify(d));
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
      <div className="setup-header">DENOMINATION</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 8 }}>
        <div>
          <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
            <label>Location</label>
            <select
              className="setup-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              {locations.map((l) => (
                <option key={l.Code} value={l.Code}>{l.Name}</option>
              ))}
            </select>
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "85px 180px 80px" }}>
            <label>Entry Date</label>
            <input
              type="date"
              className="setup-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
            <button type="button" className="setup-btn" onClick={() => loadMatrix(locationCode, entryDate, basedOn)} disabled={loading}>
              Load
            </button>
          </div>
        </div>

        <div>
          <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
            <label>Based On</label>
            <div style={{ display: "flex", gap: 16 }}>
              {["System", "Counter"].map((opt) => (
                <label key={opt} className="setup-check">
                  <input
                    type="radio"
                    name="denomBasedOn"
                    checked={basedOn === opt}
                    onChange={() => {
                      setBasedOn(opt);
                      loadMatrix(locationCode, entryDate, opt);
                    }}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "85px 120px 75px 1fr" }}>
            <label>Actual Sales</label>
            <input
              readOnly
              className="setup-input"
              style={{ textAlign: "right", background: "#f5f5f5", fontWeight: 600 }}
              value={actualSalesTotal.toFixed(2)}
            />
            <label>Posted By</label>
            <select className="setup-select" value={postedBy} onChange={(e) => setPostedBy(e.target.value)}>
              {employees.map((emp) => (
                <option key={emp.Code} value={emp.Code}>{emp.Name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="setup-grid-wrap" style={{ minHeight: 300, maxHeight: 400 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th style={{ minWidth: 95 }}>Particulars</th>
              {columns.map((col) => (
                <th key={col.code} style={{ minWidth: 85, textAlign: "right" }}>{col.name}</th>
              ))}
              <th style={{ minWidth: 90, textAlign: "right" }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, rowIdx) => (
              <tr key={r.particulars}>
                <td className="setup-row-num">{rowIdx + 1}</td>
                <td style={{ fontWeight: 600 }}>{r.particulars}</td>
                {columns.map((col) => (
                  <td key={col.code} style={{ padding: 2 }}>
                    <input
                      type="number"
                      className="setup-input"
                      disabled={confirmed}
                      style={{ textAlign: "right", height: 22 }}
                      value={r.values?.[String(col.code)] ?? 0}
                      onChange={(e) => handleCellChange(rowIdx, col.code, e.target.value)}
                    />
                  </td>
                ))}
                <td style={{ textAlign: "right", fontWeight: 600 }}>{getRowTotal(r).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
        <label className="setup-check">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
          No edit after confirmation
        </label>

        <div className="setup-btn-bar">
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            OK
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>
      </div>

      {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
    </div>
  );
}
