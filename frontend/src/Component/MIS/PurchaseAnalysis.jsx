import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

const IGNORE_CATEGORIES = [
  { idx: 1, key: "brand", label: "Brand" },
  { idx: 2, key: "type", label: "Type" },
  { idx: 3, key: "style", label: "Style" },
  { idx: 4, key: "pattern", label: "Pattern" },
  { idx: 5, key: "color", label: "Color" },
  { idx: 6, key: "hsn_code", label: "Hsn Code" },
  { idx: 7, key: "floor", label: "Floor" },
  { idx: 8, key: "section", label: "Section" },
  { idx: 9, key: "section_group", label: "Section Group" },
  { idx: 10, key: "size_order", label: "Size Order" },
];

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function PurchaseAnalysis({ adminId = 1, onClose, onExit }) {
  const [subTab, setSubTab] = useState("Filter Settings"); // Filter Settings | Priority Settings | Sugesstions
  const [lookups, setLookups] = useState({
    presets: [],
    items: [],
    companies: [],
    suppliers: [],
    categories: {},
    columns_options: [],
  });

  const [presetToLoad, setPresetToLoad] = useState("");
  const [saveStatus, setSaveStatus] = useState("");

  const [form, setForm] = useState({
    name: "",
    item_code: "",
    ignore_company: true,
    company_code: "",
    ignore_supplier: true,
    supplier_code: "",
    ignore_cat1: false, cat1: "",
    ignore_cat2: false, cat2: "",
    ignore_cat3: false, cat3: "",
    ignore_cat4: false, cat4: "",
    ignore_cat5: false, cat5: "",
    ignore_cat6: false, cat6: "",
    ignore_cat7: false, cat7: "",
    ignore_cat8: false, cat8: "",
    ignore_cat9: false, cat9: "",
    ignore_cat10: false, cat10: "",
    sales_from: "2025-07-01",
    sales_to: "2026-12-01",
    base_stock: "0",
    incr_percent: "0",
    range_selection: false,
    display_negative: false,
    range_from: "0",
    range_to: "0",
    multiples_of: "0",
    remarks: "",
    column_selected: "Section",
    consider_assigned_ratio: false,
    consider_assigned_priority: false,
  });

  const [colPriorities, setColPriorities] = useState([]);
  const [rowPriorities, setRowPriorities] = useState([]);
  const [suggestions, setSuggestions] = useState({
    summary: { base_stock: 0, period_sales_qty: 0, required_qty: 0, current_stock: 0, suggested: 0 },
    rows: [],
  });
  const [loading, setLoading] = useState(false);

  const fetchLookups = () => {
    fetch(`${API_BASE}/mis/purchase-analysis/lookups/`)
      .then((res) => res.json())
      .then((d) => setLookups(d || {}))
      .catch((err) => console.error("Purchase Analysis lookups error:", err));
  };

  useEffect(() => {
    fetchLookups();
  }, []);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const buildPayload = () => ({
    name: form.name,
    location_code: 4,
    item_code: form.item_code ? Number(form.item_code) : null,
    ignore_company: form.ignore_company,
    company_code: form.company_code ? Number(form.company_code) : null,
    ignore_supplier: form.ignore_supplier,
    supplier_code: form.supplier_code ? Number(form.supplier_code) : null,
    ...Object.fromEntries(
      IGNORE_CATEGORIES.flatMap(({ idx }) => [
        [`ignore_cat${idx}`, form[`ignore_cat${idx}`]],
        [`cat${idx}`, form[`cat${idx}`] ? Number(form[`cat${idx}`]) : null],
      ])
    ),
    sales_from: form.sales_from || null,
    sales_to: form.sales_to || null,
    base_stock: Number(form.base_stock || 0),
    incr_percent: Number(form.incr_percent || 0),
    range_selection: form.range_selection,
    display_negative: form.display_negative,
    range_from: Number(form.range_from || 0),
    range_to: Number(form.range_to || 0),
    multiples_of: Number(form.multiples_of || 0),
    column_selected: form.column_selected || "Section",
    consider_assigned_ratio: form.consider_assigned_ratio,
    consider_assigned_priority: form.consider_assigned_priority,
    col_priorities: colPriorities,
    row_priorities: rowPriorities,
    remarks: form.remarks,
    user_code: Number(adminId || 1),
  });

  const handleLoadPreset = () => {
    if (!presetToLoad) return;
    fetch(`${API_BASE}/mis/purchase-analysis/load_preset/?name=${encodeURIComponent(presetToLoad)}`)
      .then((res) => res.json())
      .then((d) => {
        const p = d?.preset;
        if (!p) return;
        setForm((prev) => ({
          ...prev,
          name: p.name || "",
          item_code: p.item_code ? String(p.item_code) : "",
          ignore_company: p.ignore_company,
          company_code: p.company_code ? String(p.company_code) : "",
          ignore_supplier: p.ignore_supplier,
          supplier_code: p.supplier_code ? String(p.supplier_code) : "",
          sales_from: p.sales_from || "2025-07-01",
          sales_to: p.sales_to || "2026-12-01",
          base_stock: String(p.base_stock ?? 0),
          incr_percent: String(p.incr_percent ?? 0),
          range_selection: Boolean(p.range_selection),
          display_negative: Boolean(p.display_negative),
          range_from: String(p.range_from ?? 0),
          range_to: String(p.range_to ?? 0),
          multiples_of: String(p.multiples_of ?? 0),
          remarks: p.remarks || "",
          column_selected: p.column_selected || "Section",
          ...Object.fromEntries(
            IGNORE_CATEGORIES.flatMap(({ idx }) => [
              [`ignore_cat${idx}`, p[`ignore_cat${idx}`]],
              [`cat${idx}`, p[`cat${idx}`] ? String(p[`cat${idx}`]) : ""],
            ])
          ),
        }));
      })
      .catch((err) => console.error("Load preset error:", err));
  };

  const handleLoadPriority = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/purchase-analysis/load_priority/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((d) => {
        setColPriorities(d.col_priorities || []);
        setRowPriorities(d.row_priorities || []);
        setLoading(false);
        setSubTab("Priority Settings");
      })
      .catch((err) => {
        console.error("Load priority error:", err);
        setLoading(false);
      });
  };

  const handleAnalyze = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/purchase-analysis/analyze/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((d) => {
        setSuggestions(d || { summary: {}, rows: [] });
        setLoading(false);
        setSubTab("Sugesstions");
      })
      .catch((err) => {
        console.error("Purchase Analysis error:", err);
        setLoading(false);
      });
  };

  const handleSavePreset = () => {
    if (!form.name.trim()) {
      setSaveStatus("Enter a Save As name first.");
      return;
    }
    fetch(`${API_BASE}/mis/purchase-analysis/save_preset/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((d) => {
        if (d.status === "saved") {
          setSaveStatus(`Saved "${d.name}" via SPTRANS_PURCHASEANALYSIS_MAS`);
          fetchLookups();
        } else {
          setSaveStatus(d.error || "Save failed");
        }
      })
      .catch((err) => setSaveStatus(String(err)));
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/purchase-analysis/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "PurchaseAnalysisSuggestions.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      })
      .catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  const cats = lookups.categories || {};
  const renderIgnoreRow = (label, ignoreKey, valKey, items) => (
    <div key={valKey} style={{ display: "grid", gridTemplateColumns: "110px 1fr", alignItems: "center", gap: 6 }}>
      <label className="mis-label-ctrl">
        <input
          type="checkbox"
          checked={form[ignoreKey]}
          onChange={(e) => setField(ignoreKey, e.target.checked)}
        />
        <span>Ignore {label}</span>
      </label>
      <select
        className="mis-select"
        disabled={form[ignoreKey]}
        value={form[valKey]}
        onChange={(e) => setField(valKey, e.target.value)}
      >
        <option value="">[SELECT]</option>
        {(items || []).map((it) => (
          <option key={it.Code} value={it.Code}>
            {it.Name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="mis-container">
      <div className="mis-subtabs">
        {["Filter Settings", "Priority Settings", "Sugesstions"].map((tab) => (
          <button
            key={tab}
            type="button"
            className={`mis-subtab ${subTab === tab ? "active" : ""}`}
            onClick={() => setSubTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {subTab === "Filter Settings" && (
        <div className="mis-card-frame">
          <div style={{ display: "grid", gridTemplateColumns: "330px 1fr", gap: 16, flex: 1, minHeight: 0 }}>
            {/* Left Filterations Group Box */}
            <div className="mis-group-box" style={{ overflowY: "auto" }}>
              <span className="mis-group-title">Filterations</span>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <div style={{ display: "grid", gridTemplateColumns: "110px 1fr 56px", alignItems: "center", gap: 6 }}>
                  <label>Load From</label>
                  <select className="mis-select" value={presetToLoad} onChange={(e) => setPresetToLoad(e.target.value)}>
                    <option value="">[SELECT]</option>
                    {(lookups.presets || []).map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  <button type="button" className="mis-btn mis-btn-green" style={{ minWidth: 50 }} onClick={handleLoadPreset}>
                    Load
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", alignItems: "center", gap: 6 }}>
                  <label>Item</label>
                  <select className="mis-select" value={form.item_code} onChange={(e) => setField("item_code", e.target.value)}>
                    <option value="">[SELECT]</option>
                    {(lookups.items || []).map((it) => (
                      <option key={it.Code} value={it.Code}>{it.Name}</option>
                    ))}
                  </select>
                </div>

                {renderIgnoreRow("Company", "ignore_company", "company_code", lookups.companies)}
                {renderIgnoreRow("Supplier", "ignore_supplier", "supplier_code", lookups.suppliers)}
                {IGNORE_CATEGORIES.map((c) =>
                  renderIgnoreRow(c.label, `ignore_cat${c.idx}`, `cat${c.idx}`, cats[c.key])
                )}
              </div>
            </div>

            {/* Right Settings Group Box */}
            <div className="mis-group-box" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span className="mis-group-title">Settings</span>

              <div style={{ display: "grid", gridTemplateColumns: "75px 1fr 55px 1fr", alignItems: "center", gap: 8 }}>
                <label>From</label>
                <input type="date" className="mis-input" value={form.sales_from} onChange={(e) => setField("sales_from", e.target.value)} />
                <label>To</label>
                <input type="date" className="mis-input" value={form.sales_to} onChange={(e) => setField("sales_to", e.target.value)} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "75px 1fr 75px 1fr", alignItems: "center", gap: 8 }}>
                <label>Base Stock</label>
                <input type="number" className="mis-input" value={form.base_stock} onChange={(e) => setField("base_stock", e.target.value)} />
                <label>Incr/Decr %</label>
                <input type="number" className="mis-input" value={form.incr_percent} onChange={(e) => setField("incr_percent", e.target.value)} />
              </div>

              <div style={{ display: "flex", gap: 180, padding: "2px 0" }}>
                <label className="mis-label-ctrl">
                  <input type="checkbox" checked={form.range_selection} onChange={(e) => setField("range_selection", e.target.checked)} />
                  Range Selection
                </label>
                <label className="mis-label-ctrl">
                  <input type="checkbox" checked={form.display_negative} onChange={(e) => setField("display_negative", e.target.checked)} />
                  Display Negative Values
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "75px 1fr 62px 1fr 72px 1fr", alignItems: "center", gap: 6 }}>
                <label>Range From</label>
                <input type="number" className="mis-input" disabled={!form.range_selection} value={form.range_from} onChange={(e) => setField("range_from", e.target.value)} />
                <label>Range To</label>
                <input type="number" className="mis-input" disabled={!form.range_selection} value={form.range_to} onChange={(e) => setField("range_to", e.target.value)} />
                <label>Multiples of</label>
                <input type="number" className="mis-input" value={form.multiples_of} onChange={(e) => setField("multiples_of", e.target.value)} />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="mis-btn mis-btn-green" style={{ minWidth: 165 }} onClick={handleLoadPriority} disabled={loading}>
                  {loading ? "Loading..." : "Apply"}
                </button>
                <button type="button" className="mis-btn mis-btn-red" style={{ minWidth: 165 }} onClick={handleClose}>
                  Close
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "75px 1fr 165px", alignItems: "center", gap: 8 }}>
                <label>Save As</label>
                <input type="text" className="mis-input" value={form.name} onChange={(e) => setField("name", e.target.value)} placeholder="Preset name..." />
                <button type="button" className="mis-btn mis-btn-green" onClick={handleSavePreset}>
                  Save
                </button>
              </div>
              {saveStatus && <div style={{ color: "#2e6930", fontWeight: 600 }}>{saveStatus}</div>}

              <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
                <label style={{ marginBottom: 4 }}>Remarks</label>
                <textarea
                  className="mis-input"
                  style={{ flex: 1, height: "auto", resize: "none", padding: 6 }}
                  value={form.remarks}
                  onChange={(e) => setField("remarks", e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === "Priority Settings" && (
        <div className="mis-card-frame" style={{ gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <label style={{ fontWeight: 600 }}>Columns</label>
            <select
              className="mis-select"
              style={{ width: 260 }}
              value={form.column_selected}
              onChange={(e) => setField("column_selected", e.target.value)}
            >
              {(lookups.columns_options || []).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleLoadPriority} disabled={loading}>
              Load
            </button>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleAnalyze} disabled={loading}>
              Suggestion
            </button>
          </div>

          <div style={{ display: "flex", gap: 24 }}>
            <label className="mis-label-ctrl">
              <input
                type="checkbox"
                checked={form.consider_assigned_ratio}
                onChange={(e) => setField("consider_assigned_ratio", e.target.checked)}
              />
              Consider Only Assigned Ratio (Column)
            </label>
            <label className="mis-label-ctrl">
              <input
                type="checkbox"
                checked={form.consider_assigned_priority}
                onChange={(e) => setField("consider_assigned_priority", e.target.checked)}
              />
              Consider Only Assigned Priority (Row)
            </label>
          </div>

          <div style={{ fontWeight: 600 }}>Column Priority Settings</div>
          <div className="mis-mini-grid" style={{ height: 185 }}>
            <table className="mis-mini-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }}></th>
                  <th>PARTICULARS</th>
                  <th style={{ width: 120 }}>RATIO</th>
                </tr>
              </thead>
              <tbody>
                {colPriorities.map((cp, idx) => (
                  <tr key={cp.category_code}>
                    <td className="mis-row-num">{idx + 1}</td>
                    <td>{cp.name}</td>
                    <td>
                      <input
                        type="number"
                        className="mis-date-input"
                        value={cp.ratio}
                        onChange={(e) =>
                          setColPriorities((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, ratio: Number(e.target.value) } : x))
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ fontWeight: 600 }}>Row Priority Settings</div>
          <div className="mis-mini-grid" style={{ flex: 1 }}>
            <table className="mis-mini-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }}></th>
                  <th>Product</th>
                  <th style={{ width: 110 }}>Range</th>
                  <th style={{ width: 110 }}>Current Qty</th>
                  <th style={{ width: 110 }}>Priority</th>
                </tr>
              </thead>
              <tbody>
                {rowPriorities.map((rp, idx) => (
                  <tr key={rp.key}>
                    <td className="mis-row-num">{idx + 1}</td>
                    <td>{rp.label}</td>
                    <td>{rp.range}</td>
                    <td className="mis-num">{fmtAmt(rp.current_qty)}</td>
                    <td>
                      <input
                        type="number"
                        className="mis-date-input"
                        value={rp.priority}
                        onChange={(e) =>
                          setRowPriorities((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, priority: Number(e.target.value) } : x))
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "Sugesstions" && (
        <div className="mis-card-frame" style={{ gap: 8 }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <span>Base Stock <input readOnly className="mis-input" style={{ width: 100 }} value={fmtAmt(suggestions.summary?.base_stock)} /></span>
            <span>Period Sales Qty <input readOnly className="mis-input" style={{ width: 100 }} value={fmtAmt(suggestions.summary?.period_sales_qty)} /></span>
            <span>Required Qty <input readOnly className="mis-input" style={{ width: 100 }} value={fmtAmt(suggestions.summary?.required_qty)} /></span>
            <span>Current Stock <input readOnly className="mis-input" style={{ width: 100 }} value={fmtAmt(suggestions.summary?.current_stock)} /></span>
            <span>Sugessted <input readOnly className="mis-input" style={{ width: 100, fontWeight: 700 }} value={fmtAmt(suggestions.summary?.suggested)} /></span>
          </div>

          <div className="mis-right-panel" style={{ flex: 1 }}>
            <div className="mis-results-scroll">
              <table className="mis-results-table">
                <thead>
                  <tr>
                    <th style={{ width: 34, textAlign: "center" }}>#</th>
                    <th>Product</th>
                    <th className="mis-num">Period Sales Qty</th>
                    <th className="mis-num">Required Qty</th>
                    <th className="mis-num">Current Stock</th>
                    <th className="mis-num">Suggested Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {(suggestions.rows || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 30, color: "#777" }}>
                        Click "Apply" on Filter Settings or "Suggestion" on Priority Settings to compute Purchase Suggestions.
                      </td>
                    </tr>
                  ) : (
                    suggestions.rows.map((r, idx) => (
                      <tr key={idx}>
                        <td className="mis-row-num">{idx + 1}</td>
                        <td>{r.product}</td>
                        <td className="mis-num">{fmtAmt(r.period_sales_qty)}</td>
                        <td className="mis-num">{fmtAmt(r.required_qty)}</td>
                        <td className="mis-num">{fmtAmt(r.current_stock)}</td>
                        <td className="mis-num" style={{ fontWeight: 700, color: "#2e6930" }}>{fmtAmt(r.suggested_qty)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="mis-status-footer">
              <span>Products: {(suggestions.rows || []).length}</span>
              <span>Total Suggested: {fmtAmt(suggestions.summary?.suggested)}</span>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="button" className="mis-btn mis-btn-green" style={{ minWidth: 165 }} onClick={handleExport}>
              Export To XL
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
