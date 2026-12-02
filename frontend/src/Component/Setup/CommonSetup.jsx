import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function CommonSetup({ onClose, onExit }) {
  const [lookups, setLookups] = useState({ locations: [], discount_types: [] });
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    location_code: 4,
    approval_max_allowed: 0,
    lr_service_amount: 0,
    auto_increment_qty: false,
    allow_fes_autoincrement: false,
    return_against_single_purchase: false,
    discount_code: 3,
    sales_print_based: "N",
    allow_spl_discount: false,
    lock_all_discount: true,
    allow_loyalty_scan_type: false,
    allow_salesman_scan_barcode: false,
    check_user_access_time: false,
    calc_loyalty_for_disc_zero: false,
    barcode_star_prefix: "",
  });

  const loadForLocation = (loc) => {
    fetch(`${API_BASE}/setup/common-setup/by_location/?location_code=${loc}`)
      .then((res) => res.json())
      .then((d) => {
        if (d) {
          setForm((prev) => ({
            ...prev,
            ...d,
            location_code: loc,
          }));
        }
      })
      .catch((err) => console.error("Common setup load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/common-setup/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        setLookups(d || { locations: [], discount_types: [] });
        const firstLoc = d?.locations?.[0]?.Code || 4;
        loadForLocation(firstLoc);
      })
      .catch((err) => console.error("Common setup lookups error:", err));
  }, []);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/common-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
      .then((res) => res.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "Common Setup saved successfully." : d.error || "Save failed");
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
      <div className="setup-header">COMMON SETUP</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.25fr", gap: 12 }}>
        {/* Left Column */}
        <div>
          <div className="setup-row">
            <label>Location</label>
            <select
              className="setup-select"
              value={form.location_code}
              onChange={(e) => {
                const v = Number(e.target.value);
                setField("location_code", v);
                loadForLocation(v);
              }}
            >
              {(lookups.locations || []).map((l) => (
                <option key={l.Code} value={l.Code}>{l.Name}</option>
              ))}
            </select>
          </div>
          <div className="setup-row">
            <label>Approval Max Count</label>
            <input type="number" className="setup-input" value={form.approval_max_allowed} onChange={(e) => setField("approval_max_allowed", Number(e.target.value))} />
          </div>
          <div className="setup-row">
            <label>Service Amount</label>
            <input type="number" step="0.01" className="setup-input" value={form.lr_service_amount} onChange={(e) => setField("lr_service_amount", e.target.value)} />
          </div>

          <div className="setup-group" style={{ marginTop: 10 }}>
            <span className="setup-group-title">STN</span>
            <label className="setup-check">
              <input type="checkbox" checked={form.auto_increment_qty} onChange={(e) => setField("auto_increment_qty", e.target.checked)} />
              Auto Increment Qty
            </label>
          </div>

          <div className="setup-group">
            <span className="setup-group-title">Festival Discount</span>
            <label className="setup-check">
              <input type="checkbox" checked={form.allow_fes_autoincrement} onChange={(e) => setField("allow_fes_autoincrement", e.target.checked)} />
              Auto Increment Qty
            </label>
          </div>

          <div className="setup-group">
            <span className="setup-group-title">PURCHASE RETURN</span>
            <div style={{ marginBottom: 8 }}>
              <label className="setup-check">
                <input type="checkbox" checked={form.return_against_single_purchase} onChange={(e) => setField("return_against_single_purchase", e.target.checked)} />
                PR Against Single Purchase
              </label>
            </div>
            <div className="setup-row" style={{ marginBottom: 0 }}>
              <label>Purchase Discount</label>
              <select className="setup-select" value={form.discount_code} onChange={(e) => setField("discount_code", Number(e.target.value))}>
                {(lookups.discount_types || []).map((dt) => (
                  <option key={dt.Code} value={dt.Code}>{dt.Name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div>
          <div className="setup-group">
            <span className="setup-group-title">Sales</span>
            <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr" }}>
              <label>Print Based</label>
              <select className="setup-select" value={form.sales_print_based || "N"} onChange={(e) => setField("sales_print_based", e.target.value)}>
                <option value="N">N</option>
                <option value="Y">Y</option>
              </select>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 8 }}>
              <label className="setup-check"><input type="checkbox" checked={form.allow_spl_discount} onChange={(e) => setField("allow_spl_discount", e.target.checked)} />Allow SPL Discount</label>
              <label className="setup-check"><input type="checkbox" checked={form.lock_all_discount} onChange={(e) => setField("lock_all_discount", e.target.checked)} />Lock All Discount</label>
              <label className="setup-check"><input type="checkbox" checked={form.allow_loyalty_scan_type} onChange={(e) => setField("allow_loyalty_scan_type", e.target.checked)} />Allow Loyalty Card Scan Type</label>
              <label className="setup-check"><input type="checkbox" checked={form.allow_salesman_scan_barcode} onChange={(e) => setField("allow_salesman_scan_barcode", e.target.checked)} />Allow Sales Man Scan In Barcode</label>
              <label className="setup-check"><input type="checkbox" checked={form.check_user_access_time} onChange={(e) => setField("check_user_access_time", e.target.checked)} />Check User Access Time</label>
              <label className="setup-check"><input type="checkbox" checked={form.calc_loyalty_for_disc_zero} onChange={(e) => setField("calc_loyalty_for_disc_zero", e.target.checked)} />Call Loyalty For Disc 0</label>
            </div>
          </div>

          <div className="setup-group">
            <span className="setup-group-title">Sticker</span>
            <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr", marginBottom: 0 }}>
              <label>Star Prefix</label>
              <input className="setup-input" maxLength={10} value={form.barcode_star_prefix || ""} onChange={(e) => setField("barcode_star_prefix", e.target.value)} />
            </div>
          </div>

          <div className="setup-btn-bar" style={{ justifyContent: "space-between", marginTop: 12 }}>
            <span className="setup-status-msg">{statusMsg}</span>
            <div style={{ display: "flex", gap: 8 }}>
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
    </div>
  );
}
