import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Tools -> Pay Mode Change (TRAN.SalesPaymentModeChange / SPSALESPAYMENTMODECHANGE).
 */
export default function PayModeChange({ adminId, onClose, onExit }) {
  const today = new Date().toISOString().slice(0, 10);
  const [locations, setLocations] = useState([]);
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [entryDate, setEntryDate] = useState(today);
  const [locationCode, setLocationCode] = useState("4");
  const [sourcePayModeType, setSourcePayModeType] = useState("0"); // 0=Cash, 1=Card
  const [targetMode, setTargetMode] = useState("CARD");
  const [rows, setRows] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/tools/pay-mode-change/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        if (locs.length > 0) setLocationCode(String(locs[0].Code));
      })
      .catch((err) => console.error("PayModeChange lookups error:", err));
  }, []);

  const handleLoadBills = () => {
    setLoading(true);
    setStatusMsg("");
    const qs = new URLSearchParams({
      from_date: fromDate,
      to_date: toDate,
      location_code: locationCode || "4",
      pay_mode_type: sourcePayModeType,
    });
    fetch(`${API_BASE}/tools/pay-mode-change/bills/?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setRows(d.rows || []);
        setSelectAll(false);
        if ((d.rows || []).length === 0) setStatusMsg("No bills found for the selected criteria.");
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleToggleAll = (checked) => {
    setSelectAll(checked);
    setRows((prev) => prev.map((r) => ({ ...r, selected: checked })));
  };

  const handleSave = () => {
    const selected = rows.filter((r) => r.selected);
    if (selected.length === 0) {
      setStatusMsg("Select at least one bill row to update.");
      return;
    }
    const fromMode = sourcePayModeType === "0" ? "CASH" : "CARD";
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/pay-mode-change/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entry_date: entryDate,
        location_code: Number(locationCode || 4),
        to_mode: targetMode,
        user_id: Number(adminId || 1),
        rows: selected.map((r) => ({
          bill_entry_id: String(r.bill_entry_id),
          bill_entry_no: String(r.bill_no).slice(0, 15),
          bill_entry_date: r.bill_entry_date || entryDate,
          from_mode: fromMode,
        })),
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok && d.status === "saved") {
          setStatusMsg(`Updated pay mode for ${d.count || selected.length} bill(s).`);
          handleLoadBills();
        } else {
          setStatusMsg(d.error || JSON.stringify(d));
          setLoading(false);
        }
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
      <div className="setup-header">PAY MODE CHANGE</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 8 }}>
        <div>
          <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
            <label>From Date</label>
            <input type="date" className="setup-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
            <label>To Date</label>
            <input type="date" className="setup-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
            <label>Bill Type</label>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <label className="setup-check">
                <input
                  type="radio"
                  name="srcPayMode"
                  checked={sourcePayModeType === "0"}
                  onChange={() => {
                    setSourcePayModeType("0");
                    setTargetMode("CARD");
                  }}
                />
                In Cash
              </label>
              <label className="setup-check">
                <input
                  type="radio"
                  name="srcPayMode"
                  checked={sourcePayModeType === "1"}
                  onChange={() => {
                    setSourcePayModeType("1");
                    setTargetMode("CASH");
                  }}
                />
                In Card
              </label>
              <button type="button" className="setup-btn" onClick={handleLoadBills} disabled={loading}>
                Load
              </button>
            </div>
          </div>
        </div>

        <div>
          <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
            <label>Entry Date</label>
            <input type="date" className="setup-input" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
          </div>
          <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
            <label>Location</label>
            <select className="setup-select" value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
              {locations.map((loc) => (
                <option key={loc.Code} value={loc.Code}>{loc.Name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="setup-grid-wrap" style={{ minHeight: 260, maxHeight: 350 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th>Prefix</th>
              <th>Billno</th>
              <th>BillDate</th>
              <th style={{ textAlign: "right" }}>Bill Amount</th>
              <th style={{ width: 70, textAlign: "center" }}>
                <label className="setup-check" style={{ justifyContent: "center" }}>
                  <input type="checkbox" checked={selectAll} onChange={(e) => handleToggleAll(e.target.checked)} />
                  View
                </label>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.bill_entry_id}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>{r.prefix}</td>
                <td>{r.bill_no}</td>
                <td>{r.bill_entry_date}</td>
                <td style={{ textAlign: "right" }}>{Number(r.bill_amount || 0).toFixed(2)}</td>
                <td style={{ textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(r.selected)}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, selected: e.target.checked } : row))
                      )
                    }
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "#888", padding: 20 }}>
                  Click Load to fetch bills matching date range, location, and Bill Type.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center", fontSize: 12 }}>
          <span>Bill Type (Target):</span>
          <label className="setup-check">
            <input type="radio" name="tgtPayMode" checked={targetMode === "CASH"} onChange={() => setTargetMode("CASH")} />
            Cash
          </label>
          <label className="setup-check">
            <input type="radio" name="tgtPayMode" checked={targetMode === "CARD"} onChange={() => setTargetMode("CARD")} />
            Card
          </label>
        </div>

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
