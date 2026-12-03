import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Sales -> Employee Commision setup screen.
 */
export default function EmployeeCommissionSetup({ onClose, onExit }) {
  const [commisionType, setCommisionType] = useState(1);
  const [roundOffOption, setRoundOffOption] = useState(2);
  const [roundoffOptions, setRoundoffOptions] = useState([
    { Code: 0, Name: "None" },
    { Code: 1, Name: "Normal" },
    { Code: 2, Name: "Upper" },
    { Code: 3, Name: "Lower" },
  ]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/setup/employee-commission/current/`)
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.commision_type === "number") setCommisionType(d.commision_type);
        if (typeof d.round_off_option === "number") setRoundOffOption(d.round_off_option);
        if (d.roundoff_options?.length) setRoundoffOptions(d.roundoff_options);
      })
      .catch((err) => console.error("EmployeeCommission load error:", err));
  }, []);

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/employee-commission/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commision_type: commisionType, round_off_option: roundOffOption }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "Employee Commission Setup saved" : d.error || "Save failed");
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
      <div className="setup-header">EMPLOYEE COMISSION SETUP</div>
      <div style={{ maxWidth: 420, padding: 10 }}>
        <div className="setup-row" style={{ gridTemplateColumns: "115px 1fr 1fr", marginBottom: 10 }}>
          <label style={{ fontWeight: 600 }}>Commission Type</label>
          <label className="setup-check">
            <input type="radio" checked={commisionType === 0} onChange={() => setCommisionType(0)} />
            Employee Master
          </label>
          <label className="setup-check">
            <input type="radio" checked={commisionType === 1} onChange={() => setCommisionType(1)} />
            Product Master
          </label>
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "115px 1fr", marginBottom: 14 }}>
          <label style={{ fontWeight: 600 }}>Round Off Option</label>
          <select
            className="setup-select"
            value={roundOffOption}
            onChange={(e) => setRoundOffOption(Number(e.target.value))}
          >
            {roundoffOptions.map((o) => (
              <option key={o.Code} value={o.Code}>{o.Name}</option>
            ))}
          </select>
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>

        {statusMsg && <div className="setup-status-msg" style={{ marginTop: 10 }}>{statusMsg}</div>}
      </div>
    </div>
  );
}
