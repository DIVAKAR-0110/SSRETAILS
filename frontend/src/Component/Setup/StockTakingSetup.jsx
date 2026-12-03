import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> StockTakingOnly screen backed by StockMas & Trans_StockCheck_Mas.
 */
export default function StockTakingSetup({ adminId = 1, onClose, onExit }) {
  const [lookups, setLookups] = useState({
    locations: [],
    companies: [],
    products: [],
    items: [],
    brands: [],
    types: [],
    styles: [],
    patterns: [],
    colors: [],
    hsn_codes: [],
    floors: [],
    sections: [],
    section_groups: [],
    size_orders: [],
    tax_types: [],
    suppliers: [],
  });
  const [filters, setFilters] = useState({
    location_code: 4,
    company_code: 1,
    product_code: 0,
    item_code: 0,
    brand_code: 0,
    type_code: 0,
    style_code: 0,
    pattern_code: 0,
    color_code: 0,
    hsn_code: 0,
    floor_code: 0,
    section_code: 0,
    section_group_code: 0,
    size_order_code: 0,
    tax_type_code: 0,
    supplier_code: 0,
  });
  const [filePath, setFilePath] = useState("");
  const [rows, setRows] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/setup/stock-taking/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setLookups((p) => ({ ...p, ...d }));
        setFilters((p) => ({
          ...p,
          location_code: d.locations?.[0]?.Code ?? 4,
          company_code: d.companies?.[0]?.Code ?? 1,
        }));
      })
      .catch((err) => console.error("StockTaking lookups error:", err));
  }, []);

  const handleSubmit = () => {
    setLoading(true);
    setStatusMsg("");
    const qs = new URLSearchParams(
      Object.entries(filters).map(([k, v]) => [k, String(v || 0)])
    ).toString();
    fetch(`${API_BASE}/setup/stock-taking/stock_list/?${qs}`)
      .then((r) => r.json())
      .then((d) => {
        setRows(d.rows || []);
        setStatusMsg(`Loaded ${(d.rows || []).length} stock item(s)`);
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleSave = () => {
    setLoading(true);
    fetch(`${API_BASE}/setup/stock-taking/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: filters.location_code,
        company_code: filters.company_code,
        user_id: Number(adminId || 1),
        rows: rows.map((r) => ({ barcode: r.barcode, qty: r.qty || 1 })),
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Saved ${d.count} stock taking record(s)` : d.error || "Save failed");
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

  const FILTER_FIELDS = [
    ["Location", "location_code", "locations", false],
    ["Company", "company_code", "companies", false],
    ["Product", "product_code", "products", true],
    ["Item", "item_code", "items", true],
    ["Brand", "brand_code", "brands", true],
    ["Type", "type_code", "types", true],
    ["Style", "style_code", "styles", true],
    ["Pattern", "pattern_code", "patterns", true],
    ["Color", "color_code", "colors", true],
    ["Hsn Code", "hsn_code", "hsn_codes", true],
    ["Floor", "floor_code", "floors", true],
    ["Section", "section_code", "sections", true],
    ["Section Group", "section_group_code", "section_groups", true],
    ["Size Order", "size_order_code", "size_orders", true],
    ["PurchaseTax", "tax_type_code", "tax_types", true],
    ["Supplier", "supplier_code", "suppliers", true],
  ];

  return (
    <div className="setup-container">
      <div className="setup-header">STOCK TAKING</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 16px", marginBottom: 6 }}>
        {FILTER_FIELDS.map(([label, key, lk, allowEmpty]) => (
          <div key={key} className="setup-row" style={{ gridTemplateColumns: "95px 1fr", marginBottom: 3 }}>
            <label>{label}</label>
            <select
              className="setup-select"
              value={filters[key]}
              onChange={(e) => setFilters((p) => ({ ...p, [key]: Number(e.target.value) }))}
            >
              {allowEmpty && <option value={0}></option>}
              {(lookups[lk] || []).map((opt) => (
                <option key={opt.Code} value={opt.Code}>{opt.Name}</option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "95px 1fr auto 130px", gap: 6, alignItems: "center", marginBottom: 8 }}>
        <label>File Path</label>
        <input className="setup-input" value={filePath} onChange={(e) => setFilePath(e.target.value)} />
        <label className="setup-btn" style={{ minWidth: 30, padding: "0 8px", display: "inline-flex", alignItems: "center" }}>
          ...
          <input type="file" hidden onChange={(e) => setFilePath(e.target.files?.[0]?.name || "")} />
        </label>
        <button type="button" className="setup-btn setup-btn-green" onClick={handleSubmit} disabled={loading}>
          {loading ? "Loading..." : "Submit"}
        </button>
      </div>

      <div className="setup-grid-wrap" style={{ marginBottom: 8 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th>BarCode</th>
              <th>Product</th>
              <th>Item</th>
              <th>Brand</th>
              <th>Type</th>
              <th>Style</th>
              <th>Pattern</th>
              <th>Color</th>
              <th>Hsn Code</th>
              <th>Floor</th>
              <th>Section</th>
              <th style={{ textAlign: "right" }}>Qty</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={`${r.barcode}-${idx}`}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>{r.barcode}</td>
                <td>{r.product}</td>
                <td>{r.item}</td>
                <td>{r.brand}</td>
                <td>{r.type}</td>
                <td>{r.style}</td>
                <td>{r.pattern}</td>
                <td>{r.color}</td>
                <td>{r.hsn_code}</td>
                <td>{r.floor}</td>
                <td>{r.section}</td>
                <td style={{ textAlign: "right" }}>{r.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="setup-btn-bar" style={{ justifyContent: "space-between" }}>
        <div className="setup-status-msg">{statusMsg}</div>
        <div className="setup-btn-bar">
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>Ok</button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
