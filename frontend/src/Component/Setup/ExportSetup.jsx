import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

const DEFAULT_EXPORT = {
  location_code: 4,
  purchase: false,
  purchase_return: false,
  cr_dr_purchase: false,
  cr_dr_sales: false,
  sales: false,
  sales_return: false,
  sales_invoice: false,
  sales_invoice_return: false,
  export_to: "A",
  export_file_path: "",
  export_file_type: "",
  include_settlement_disc: false,
  sales_acc_head_code: 0,
  cash_acc_head_code: 0,
  card_acc_head_code: 0,
  card_commission_acc_head_code: 0,
  allow_import_purchase: false,
  include_acc_master: false,
  allow_group_supplier_payment: false,
  bank_commission_head_code: 0,
  round_off_head_code: 0,
  display_ref_entry_no: false,
};

const MODULE_FLAGS = [
  ["purchase", "Purchase"],
  ["purchase_return", "Purchase Return"],
  ["cr_dr_purchase", "Cr/Dr Purchase"],
  ["cr_dr_sales", "Cr/Dr Sales"],
  ["sales", "Sales"],
  ["sales_return", "Sales Return"],
  ["sales_invoice", "Sales Invoice"],
  ["sales_invoice_return", "Sales Invoice Return"],
];

/**
 * Setup -> General -> Export Setup / Accounts Setup screen backed by ExportSetupMas / SPEXPORTSETUPMAS.
 */
export default function ExportSetup({ onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [heads, setHeads] = useState([]);
  const [form, setForm] = useState(DEFAULT_EXPORT);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc) => {
    fetch(`${API_BASE}/setup/export-setup/by_location/?location_code=${loc}`)
      .then((res) => res.json())
      .then((d) => setForm({ ...DEFAULT_EXPORT, ...d, location_code: loc }))
      .catch((err) => console.error("ExportSetup load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/export-setup/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        setHeads(d.heads || []);
        const initLoc = locs[0]?.Code ?? 4;
        loadByLocation(initLoc);
      })
      .catch((err) => console.error("ExportSetup lookups error:", err));
  }, []);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/export-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
      .then((res) => res.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "Accounts Setup saved" : d.error || "Save failed");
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
      <div className="setup-header">ACCOUNTS SETUP</div>

      <div style={{ maxWidth: 680 }}>
        <div className="setup-row" style={{ gridTemplateColumns: "90px 260px", marginBottom: 12 }}>
          <label style={{ fontWeight: 600 }}>Location</label>
          <select
            className="setup-select"
            value={form.location_code || 4}
            onChange={(e) => {
              const loc = Number(e.target.value);
              setStatusMsg("");
              loadByLocation(loc);
            }}
          >
            {locations.map((loc) => (
              <option key={loc.Code} value={loc.Code}>
                {loc.Name}
              </option>
            ))}
          </select>
        </div>

        <div className="setup-group">
          <div className="setup-group-title">GENERAL</div>
          <div style={{ display: "flex", gap: 28, marginBottom: 10 }}>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={Boolean(form.allow_group_supplier_payment)}
                onChange={(e) => setField("allow_group_supplier_payment", e.target.checked)}
              />
              Allow Group Supplier Payment
            </label>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={Boolean(form.display_ref_entry_no)}
                onChange={(e) => setField("display_ref_entry_no", e.target.checked)}
              />
              Display Ref EntryNo
            </label>
          </div>
          <div className="setup-row">
            <label>Bank Comm. Head</label>
            <select
              className="setup-select"
              value={form.bank_commission_head_code || 0}
              onChange={(e) => setField("bank_commission_head_code", Number(e.target.value))}
            >
              <option value={0}>[SELECT]</option>
              {heads.map((h) => (
                <option key={h.Code} value={h.Code}>
                  {h.Name}
                </option>
              ))}
            </select>
          </div>
          <div className="setup-row" style={{ marginBottom: 0 }}>
            <label>Round Off Head</label>
            <select
              className="setup-select"
              value={form.round_off_head_code || 0}
              onChange={(e) => setField("round_off_head_code", Number(e.target.value))}
            >
              <option value={0}>[SELECT]</option>
              {heads.map((h) => (
                <option key={h.Code} value={h.Code}>
                  {h.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="setup-group">
          <div className="setup-group-title">EXPORT MODULES</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 24px" }}>
            {MODULE_FLAGS.map(([key, label]) => (
              <label key={key} className="setup-check">
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) => setField(key, e.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="setup-group">
          <div className="setup-group-title">EXPORT TO</div>
          <div style={{ display: "flex", gap: 32, marginBottom: 10 }}>
            <label className="setup-check">
              <input
                type="radio"
                name="export_to"
                checked={(form.export_to || "A") === "A"}
                onChange={() => setField("export_to", "A")}
              />
              Accounts
            </label>
            <label className="setup-check">
              <input
                type="radio"
                name="export_to"
                checked={form.export_to === "T"}
                onChange={() => setField("export_to", "T")}
              />
              Tally
            </label>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 22px" }}>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={Boolean(form.include_settlement_disc)}
                onChange={(e) => setField("include_settlement_disc", e.target.checked)}
              />
              Include Settlement Discount in Sales
            </label>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={Boolean(form.include_acc_master)}
                onChange={(e) => setField("include_acc_master", e.target.checked)}
              />
              Include Accounts Master
            </label>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={Boolean(form.allow_import_purchase)}
                onChange={(e) => setField("allow_import_purchase", e.target.checked)}
              />
              Allow Import Purchase
            </label>
          </div>
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "space-between", marginTop: 8 }}>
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
    </div>
  );
}
