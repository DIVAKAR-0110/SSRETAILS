import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Sales -> Bulk Sales screen.
 */
export default function BulkSalesSetup({ onClose, onExit }) {
  const [lookups, setLookups] = useState({ locations: [], companies: [], counters: [], tax_types: [] });
  const [form, setForm] = useState({
    sales_date: "2025-08-01",
    entry_date: "2025-08-01",
    location_code: 4,
    company_code: 1,
    counter_code: 0,
    tax_type_code: 0,
    required_amount: 0,
    possible_amount: 0,
  });
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/setup/bulk-sales/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setLookups(d || { locations: [], companies: [], counters: [], tax_types: [] });
        setForm((p) => ({
          ...p,
          location_code: d.locations?.[0]?.Code ?? 4,
          company_code: d.companies?.[0]?.Code ?? 1,
        }));
      })
      .catch((err) => console.error("BulkSales lookups error:", err));
  }, []);

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleProcess = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/bulk-sales/process/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.possible_amount === "number") {
          setField("possible_amount", d.possible_amount);
          setStatusMsg(`Processed: Existing bills=${d.existing_bills} (₹${d.existing_amount}), Stock value=₹${d.possible_amount}`);
        } else {
          setStatusMsg(d.error || "Process failed");
        }
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleSave = () => {
    setLoading(true);
    fetch(`${API_BASE}/setup/bulk-sales/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.message || d.status || "Saved");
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
      <div className="setup-btn-bar" style={{ background: "#efeae0", padding: "4px 6px", border: "1px solid #cfc6b4", marginBottom: 8 }}>
        <button type="button" className="setup-btn" onClick={() => setForm((p) => ({ ...p, required_amount: 0, possible_amount: 0 }))}>Add {"{F2}"}</button>
        <button type="button" className="setup-btn">Edit {"{F3}"}</button>
        <button type="button" className="setup-btn setup-btn-red">Cancel {"{F6}"}</button>
        <button type="button" className="setup-btn">View {"{F7}"}</button>
        <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>Exit {"{Ctrl+F4}"}</button>
      </div>

      <div className="setup-header">BULK SALES</div>

      <div style={{ maxWidth: 640, padding: "6px 10px" }}>
        <div className="setup-row" style={{ gridTemplateColumns: "120px 1fr" }}>
          <label>Sales Date</label>
          <input type="date" className="setup-input" value={form.sales_date} onChange={(e) => setField("sales_date", e.target.value)} />
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "120px 1fr" }}>
          <label>Entry Date</label>
          <input type="date" className="setup-input" value={form.entry_date} onChange={(e) => setField("entry_date", e.target.value)} />
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "120px 1fr" }}>
          <label>Location</label>
          <select className="setup-select" value={form.location_code} onChange={(e) => setField("location_code", Number(e.target.value))}>
            {lookups.locations.map((l) => <option key={l.Code} value={l.Code}>{l.Name}</option>)}
          </select>
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "120px 1fr" }}>
          <label>Company</label>
          <select className="setup-select" value={form.company_code} onChange={(e) => setField("company_code", Number(e.target.value))}>
            {lookups.companies.map((c) => <option key={c.Code} value={c.Code}>{c.Name}</option>)}
          </select>
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "120px 1fr" }}>
          <label>Counter</label>
          <select className="setup-select" value={form.counter_code} onChange={(e) => setField("counter_code", Number(e.target.value))}>
            <option value={0}>[SELECT]</option>
            {lookups.counters.map((c) => <option key={c.Code} value={c.Code}>{c.Name}</option>)}
          </select>
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "120px 1fr" }}>
          <label>TaxName</label>
          <select className="setup-select" value={form.tax_type_code} onChange={(e) => setField("tax_type_code", Number(e.target.value))}>
            <option value={0}>[SELECT]</option>
            {lookups.tax_types.map((t) => <option key={t.Code} value={t.Code}>{t.Name}</option>)}
          </select>
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "120px 1fr" }}>
          <label>Required Amount</label>
          <input type="number" step="0.01" className="setup-input" style={{ textAlign: "right" }} value={form.required_amount} onChange={(e) => setField("required_amount", Number(e.target.value || 0))} />
        </div>
        <div className="setup-row" style={{ gridTemplateColumns: "120px 1fr", marginBottom: 14 }}>
          <label>Possible Amount</label>
          <input type="number" step="0.01" readOnly className="setup-input" style={{ textAlign: "right", backgroundColor: "#f3efe6" }} value={form.possible_amount} />
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "center" }}>
          <button type="button" className="setup-btn" style={{ color: "#b56900" }} onClick={handleProcess} disabled={loading}>
            Process
          </button>
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            Ok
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
