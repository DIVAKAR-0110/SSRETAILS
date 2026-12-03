import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Tools -> SMS (Sending Text Message).
 */
export default function SmsTool({ onClose, onExit }) {
  const [recipientType, setRecipientType] = useState("supplier");
  const [eventFilter, setEventFilter] = useState("ALL");
  const [senderId, setSenderId] = useState("ATIKLM");
  const [message, setMessage] = useState("");
  const [cityCode, setCityCode] = useState("");
  const [cities, setCities] = useState([]);
  const [rows, setRows] = useState([]);
  const [selectAll, setSelectAll] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/tools/sms/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setCities(d.cities || []);
        if (d.default_sender_id) setSenderId(d.default_sender_id);
      })
      .catch((err) => console.error("SMS lookups error:", err));
  }, []);

  const handleLoadRecipients = () => {
    setLoading(true);
    setStatusMsg("");
    const qs = new URLSearchParams({
      recipient_type: recipientType,
      city_code: cityCode || "0",
      message,
    });
    fetch(`${API_BASE}/tools/sms/recipients/?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setRows(d.rows || []);
        setSelectAll(true);
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleClear = () => {
    setMessage("");
    setCityCode("");
    setRows([]);
    setStatusMsg("");
  };

  const handleToggleSelectAll = (checked) => {
    setSelectAll(checked);
    setRows((prev) => prev.map((r) => ({ ...r, send: checked })));
  };

  const handleSend = () => {
    if (!message.trim()) {
      setStatusMsg("Enter a Message before sending.");
      return;
    }
    const selected = rows.filter((r) => r.send && r.mobile);
    if (selected.length === 0) {
      setStatusMsg("Load and select at least one recipient with a mobile number.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/sms/send_sms/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient_type: recipientType,
        sender_id: (senderId || "ATIKLM").slice(0, 20),
        message: message.slice(0, 300),
        recipients: selected,
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        setStatusMsg(ok ? d.message || `Queued ${d.count} SMS.` : d.error || JSON.stringify(d));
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
      <div className="setup-header">Sending Text Message</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 8 }}>
        <div>
          <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr", gap: 8 }}>
            <label />
            <div style={{ display: "flex", gap: 14 }}>
              {[
                ["supplier", "Supplier"],
                ["customer", "Customer"],
                ["employee", "EMPLOYEE"],
              ].map(([val, lbl]) => (
                <label key={val} className="setup-check">
                  <input
                    type="radio"
                    name="smsRecType"
                    checked={recipientType === val}
                    onChange={() => setRecipientType(val)}
                  />
                  {lbl}
                </label>
              ))}
            </div>
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr", gap: 8 }}>
            <label />
            <div style={{ display: "flex", gap: 18 }}>
              {["DOB", "DOA", "ALL"].map((opt) => (
                <label key={opt} className="setup-check">
                  <input
                    type="radio"
                    name="smsEvent"
                    checked={eventFilter === opt}
                    onChange={() => setEventFilter(opt)}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr" }}>
            <label>Sender ID</label>
            <input
              className="setup-input"
              maxLength={20}
              value={senderId}
              onChange={(e) => setSenderId(e.target.value)}
            />
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr", alignItems: "start" }}>
            <label>Message</label>
            <textarea
              className="setup-input"
              maxLength={300}
              rows={3}
              style={{ height: "auto", padding: 6 }}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div className="setup-row" style={{ gridTemplateColumns: "60px 1fr 75px 75px" }}>
            <label>City</label>
            <select
              className="setup-select"
              value={cityCode}
              onChange={(e) => setCityCode(e.target.value)}
            >
              <option value="">-- All Cities --</option>
              {cities.map((c) => (
                <option key={c.Code} value={c.Code}>{c.Name}</option>
              ))}
            </select>
            <button type="button" className="setup-btn setup-btn-green" onClick={handleLoadRecipients} disabled={loading}>
              Submit
            </button>
            <button type="button" className="setup-btn setup-btn-red" onClick={handleClear}>
              Clear
            </button>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", paddingBottom: 4 }}>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={selectAll}
                onChange={(e) => handleToggleSelectAll(e.target.checked)}
              />
              Select
            </label>
          </div>
        </div>
      </div>

      <div className="setup-grid-wrap" style={{ minHeight: 240, maxHeight: 330 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th>Name</th>
              <th>City</th>
              <th>Mobile No</th>
              <th>Message</th>
              <th style={{ width: 65, textAlign: "center" }}>Send</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.code}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>{r.name}</td>
                <td>{r.city}</td>
                <td>{r.mobile}</td>
                <td>{r.message || message}</td>
                <td style={{ textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(r.send)}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, send: e.target.checked } : row))
                      )
                    }
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "#888", padding: 20 }}>
                  Click Submit to load recipients.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="setup-btn setup-btn-green" onClick={handleSend} disabled={loading}>
          Send
        </button>
        <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
          Close
        </button>
      </div>

      {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
    </div>
  );
}
