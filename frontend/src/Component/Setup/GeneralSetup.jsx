import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function GeneralSetup({ onClose, onExit }) {
  const [lookups, setLookups] = useState({ locations: [], companies: [], tailor_groups: [] });
  const [showEmail, setShowEmail] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    location_code: 4,
    company_code: 1,
    mdi_header_name: "GANESH TEXTILES",
    image_save_location: "",
    product_img_save_location: "",
    company_based: false,
    allow_edit_entry_date: false,
    message_status: true,
    counter_based_petty_cash: false,
    petty_cash_setup_based: false,
    petty_cash_direct_print: false,
    bspin: false,
    set_only_in_temp_sales: true,
    allow_scheme: false,
    xml_export: false,
    petty_cash_user_based: true,
    petty_cash_company_based: false,
    allow_loyalty_card: false,
    loyalty_card_type: 0,
    company_based_barcode: true,
    link_item_with_lr: true,
    purchase_tax_compulsory: true,
    allow_edit_tax_in_pur_ret: true,
    short_date_format: "dd/MM/yyyy",
    date_seperator: "/",
    long_date_format: "dd MMMM, yyyy",
    accounts: false,
    accounts_type: 0,
    tray_icon_option: 0,
    date_change_verification: false,
    allow_sales_cancel: false,
    allow_date_change: true,
    unsettlement_verify: false,
    delete_temp_sales_days: 2,
    delete_return_bill_cancel_days: 0,
    tailor_group_code: 1,
    enable_email: false,
    email_id: "",
    smtp_provider: "",
    port_no: 587,
    to_mail_id: "",
  });

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/setup/general-setup/lookups/`).then((r) => r.json()),
      fetch(`${API_BASE}/setup/general-setup/current/`).then((r) => r.json()),
    ])
      .then(([lk, cur]) => {
        setLookups(lk || { locations: [], companies: [], tailor_groups: [] });
        if (cur && cur.code) {
          setForm((prev) => ({
            ...prev,
            ...cur,
            date_seperator: (cur.date_seperator || "/").trim() || "/",
          }));
        }
      })
      .catch((err) => console.error("General Setup load error:", err));
  }, []);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/general-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
      .then((res) => res.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "General Setup saved successfully." : d.error || "Save failed");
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

  const sep = form.date_seperator || "/";
  const today = new Date();
  const dd = String(today.getDate()).padStart(2, "0");
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const yyyy = today.getFullYear();
  const monthName = today.toLocaleString("en-US", { month: "long" });

  return (
    <div className="setup-container">
      <div className="setup-header">GENERAL SETUP</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.15fr", gap: 10 }}>
        {/* Left Column */}
        <div>
          <div className="setup-group">
            <span className="setup-group-title">GENERAL</span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 6 }}>
              <div className="setup-row" style={{ gridTemplateColumns: "82px 1fr", marginBottom: 0 }}>
                <label>Default Location</label>
                <select className="setup-select" value={form.location_code} onChange={(e) => setField("location_code", Number(e.target.value))}>
                  {(lookups.locations || []).map((l) => (
                    <option key={l.Code} value={l.Code}>{l.Name}</option>
                  ))}
                </select>
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "86px 1fr", marginBottom: 0 }}>
                <label>Default Company</label>
                <select className="setup-select" value={form.company_code} onChange={(e) => setField("company_code", Number(e.target.value))}>
                  {(lookups.companies || []).map((c) => (
                    <option key={c.Code} value={c.Code}>{c.Name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="setup-row">
              <label>MDI Header Name</label>
              <input className="setup-input" maxLength={50} value={form.mdi_header_name || ""} onChange={(e) => setField("mdi_header_name", e.target.value)} />
            </div>
            <div className="setup-row">
              <label>Image Saving Path</label>
              <input className="setup-input" maxLength={500} value={form.image_save_location || ""} onChange={(e) => setField("image_save_location", e.target.value)} />
            </div>
            <div className="setup-row">
              <label>Product Image Save Location</label>
              <input className="setup-input" maxLength={500} value={form.product_img_save_location || ""} onChange={(e) => setField("product_img_save_location", e.target.value)} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginTop: 8 }}>
              <label className="setup-check"><input type="checkbox" checked={form.company_based} onChange={(e) => setField("company_based", e.target.checked)} />Company Based</label>
              <label className="setup-check"><input type="checkbox" checked={form.allow_edit_entry_date} onChange={(e) => setField("allow_edit_entry_date", e.target.checked)} />Allow Entry Date</label>
              <label className="setup-check"><input type="checkbox" checked={form.message_status} onChange={(e) => setField("message_status", e.target.checked)} />Status Confirmation</label>

              <label className="setup-check"><input type="checkbox" checked={form.counter_based_petty_cash} onChange={(e) => setField("counter_based_petty_cash", e.target.checked)} />Petty Cash Counter Based</label>
              <label className="setup-check"><input type="checkbox" checked={form.petty_cash_setup_based} onChange={(e) => setField("petty_cash_setup_based", e.target.checked)} />PettyCashSetupBased</label>
              <label className="setup-check"><input type="checkbox" checked={form.petty_cash_direct_print} onChange={(e) => setField("petty_cash_direct_print", e.target.checked)} />PettyCashDirectPrint</label>

              <label className="setup-check"><input type="checkbox" checked={form.bspin} onChange={(e) => setField("bspin", e.target.checked)} />Bspin</label>
              <label className="setup-check"><input type="checkbox" checked={form.set_only_in_temp_sales} onChange={(e) => setField("set_only_in_temp_sales", e.target.checked)} />SetOnlyInTempSales</label>
              <label className="setup-check"><input type="checkbox" checked={Boolean(form.allow_scheme)} onChange={(e) => setField("allow_scheme", e.target.checked)} />AllowScheme</label>

              <label className="setup-check"><input type="checkbox" checked={form.xml_export} onChange={(e) => setField("xml_export", e.target.checked)} />XMLExport</label>
              <label className="setup-check"><input type="checkbox" checked={form.petty_cash_user_based} onChange={(e) => setField("petty_cash_user_based", e.target.checked)} />Petty Cash User Based</label>
              <label className="setup-check"><input type="checkbox" checked={form.petty_cash_company_based} onChange={(e) => setField("petty_cash_company_based", e.target.checked)} />Petty Cash Company Based</label>
            </div>

            <div className="setup-group" style={{ marginTop: 12, marginBottom: 0 }}>
              <span className="setup-group-title">Loyalty Card Type</span>
              <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
                <label className="setup-check"><input type="checkbox" checked={form.allow_loyalty_card} onChange={(e) => setField("allow_loyalty_card", e.target.checked)} />AllowLoyaltyCard</label>
                <label className="setup-check"><input type="radio" name="loy_type" checked={form.loyalty_card_type === 0} onChange={() => setField("loyalty_card_type", 0)} />Sales</label>
                <label className="setup-check"><input type="radio" name="loy_type" checked={form.loyalty_card_type === 1} onChange={() => setField("loyalty_card_type", 1)} />Settlement</label>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div className="setup-group">
              <span className="setup-group-title">BARCODE</span>
              <label className="setup-check"><input type="checkbox" checked={form.company_based_barcode} onChange={(e) => setField("company_based_barcode", e.target.checked)} />Barcode Based On Company</label>
            </div>
            <div className="setup-group">
              <span className="setup-group-title">LR</span>
              <label className="setup-check"><input type="checkbox" checked={form.link_item_with_lr} onChange={(e) => setField("link_item_with_lr", e.target.checked)} />Capture Item Details</label>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div className="setup-group">
              <span className="setup-group-title">PURCHASE</span>
              <label className="setup-check"><input type="checkbox" checked={form.purchase_tax_compulsory} onChange={(e) => setField("purchase_tax_compulsory", e.target.checked)} />Purchase Tax Mandatory</label>
            </div>
            <div className="setup-group">
              <span className="setup-group-title">PURCHASE RETURN</span>
              <label className="setup-check"><input type="checkbox" checked={form.allow_edit_tax_in_pur_ret} onChange={(e) => setField("allow_edit_tax_in_pur_ret", e.target.checked)} />Allow Tax Details to edit</label>
            </div>
          </div>

          <div className="setup-group">
            <span className="setup-group-title" style={{ cursor: "pointer" }} onClick={() => setShowEmail(!showEmail)}>
              {showEmail ? "⌄ EMAIL SETTINGS" : "> EMAIL SETTINGS"}
            </span>
            {showEmail && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 4 }}>
                <label className="setup-check"><input type="checkbox" checked={Boolean(form.enable_email)} onChange={(e) => setField("enable_email", e.target.checked)} />Enable Email</label>
                <div className="setup-row" style={{ gridTemplateColumns: "60px 1fr", marginBottom: 0 }}>
                  <label>SMTP</label>
                  <input className="setup-input" value={form.smtp_provider || ""} onChange={(e) => setField("smtp_provider", e.target.value)} />
                </div>
                <div className="setup-row" style={{ gridTemplateColumns: "60px 1fr", marginBottom: 0 }}>
                  <label>Email ID</label>
                  <input className="setup-input" value={form.email_id || ""} onChange={(e) => setField("email_id", e.target.value)} />
                </div>
                <div className="setup-row" style={{ gridTemplateColumns: "60px 1fr", marginBottom: 0 }}>
                  <label>Port No</label>
                  <input type="number" className="setup-input" value={form.port_no || 587} onChange={(e) => setField("port_no", Number(e.target.value))} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div>
          <div className="setup-group">
            <span className="setup-group-title">DATE FORMAT</span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 110px", gap: 8 }}>
              <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr" }}>
                <label>Short Date Format</label>
                <select className="setup-select" value={form.short_date_format || "dd/MM/yyyy"} onChange={(e) => setField("short_date_format", e.target.value)}>
                  <option value="dd/MM/yyyy">dd/MM/yyyy</option>
                  <option value="MM/dd/yyyy">MM/dd/yyyy</option>
                  <option value="yyyy-MM-dd">yyyy-MM-dd</option>
                </select>
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "55px 1fr" }}>
                <label>Seperator</label>
                <select className="setup-select" value={sep} onChange={(e) => setField("date_seperator", e.target.value)}>
                  <option value="/">/</option>
                  <option value="-">-</option>
                </select>
              </div>
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr" }}>
              <label>Long Date Format</label>
              <select className="setup-select" value={form.long_date_format || "dd MMMM, yyyy"} onChange={(e) => setField("long_date_format", e.target.value)}>
                <option value="dd MMMM, yyyy">dd MMMM, yyyy</option>
                <option value="MMMM dd, yyyy">MMMM dd, yyyy</option>
              </select>
            </div>
            <div className="setup-date-preview">
              <div><strong>Short Date :</strong> {`${dd}${sep}${mm}${sep}${yyyy}`}</div>
              <div><strong>Long Date :</strong> {`${dd} ${monthName}, ${yyyy}`}</div>
            </div>
          </div>

          <div className="setup-group">
            <span className="setup-group-title">ACCOUNTS</span>
            <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr", marginBottom: 0 }}>
              <label>Account Posting</label>
              <select
                className="setup-select"
                value={form.accounts ? (form.accounts_type === 1 ? "DIRECT" : "ACCOUNTS") : "NONE"}
                onChange={(e) => {
                  const v = e.target.value;
                  setField("accounts", v !== "NONE");
                  setField("accounts_type", v === "DIRECT" ? 1 : 0);
                }}
              >
                <option value="NONE">NONE</option>
                <option value="ACCOUNTS">ACCOUNTS</option>
                <option value="DIRECT">DIRECT</option>
              </select>
            </div>
          </div>

          <div className="setup-group">
            <span className="setup-group-title">TRAY ICON</span>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label className="setup-check"><input type="checkbox" checked={form.tray_icon_option > 0} onChange={(e) => setField("tray_icon_option", e.target.checked ? 1 : 0)} />Enable Tray Icon</label>
              <label className="setup-check" style={{ marginLeft: 18 }}><input type="checkbox" checked={form.tray_icon_option === 1} onChange={() => setField("tray_icon_option", 1)} />Minimize to System Tray , When Click [Minimize] Button</label>
              <label className="setup-check" style={{ marginLeft: 18 }}><input type="checkbox" checked={form.tray_icon_option === 2} onChange={() => setField("tray_icon_option", 2)} />Minimize to System Tray , When Click [Close] Button</label>
            </div>
          </div>

          <div className="setup-group">
            <span className="setup-group-title">DATE CHANGE</span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              <label className="setup-check"><input type="checkbox" checked={form.date_change_verification} onChange={(e) => setField("date_change_verification", e.target.checked)} />Allow verifying Date Change</label>
              <label className="setup-check"><input type="checkbox" checked={form.allow_sales_cancel} onChange={(e) => setField("allow_sales_cancel", e.target.checked)} />Allow Sales Cancel</label>
              <label className="setup-check"><input type="checkbox" checked={form.allow_date_change} onChange={(e) => setField("allow_date_change", e.target.checked)} />Allow DateChange in Billing</label>
              <label className="setup-check"><input type="checkbox" checked={form.unsettlement_verify} onChange={(e) => setField("unsettlement_verify", e.target.checked)} />Unsettlement Verify</label>
              <div className="setup-row" style={{ gridTemplateColumns: "110px 1fr", marginBottom: 0 }}>
                <label>Delete TempSales Days</label>
                <input type="number" className="setup-input" value={form.delete_temp_sales_days} onChange={(e) => setField("delete_temp_sales_days", Number(e.target.value))} />
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "125px 1fr", marginBottom: 0 }}>
                <label>Delete Ret. BillCancel Day</label>
                <input type="number" className="setup-input" value={form.delete_return_bill_cancel_days} onChange={(e) => setField("delete_return_bill_cancel_days", Number(e.target.value))} />
              </div>
            </div>
          </div>

          <div className="setup-group">
            <span className="setup-group-title">JOB WORK</span>
            <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr", marginBottom: 0 }}>
              <label>TailorGroup</label>
              <select className="setup-select" value={form.tailor_group_code} onChange={(e) => setField("tailor_group_code", Number(e.target.value))}>
                {(lookups.tailor_groups || []).map((g) => (
                  <option key={g.Code} value={g.Code}>{g.Name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="setup-btn-bar" style={{ justifyContent: "space-between", marginTop: 8 }}>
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
