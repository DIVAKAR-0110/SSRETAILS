import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

const HEADER_OPTIONS = [
  "Barcode", "Brand", "Type", "Style", "Pattern", "Color", "Hsn Code",
  "Floor", "Section", "Section Group", "Size Order", "InvNo", "Inv Date", "MRP",
  "Design No", "Supplier", "Sp Range", "Cp Range", "Product Name", "ItemName", "Pur Date",
  "Pur Days", "Agent", "Supplier City", "Sup Group", "InvAmt",
];

const QTY_OPTIONS = [
  "Only C.Qty", "Zero", "Only Negavite", "Actual Qty", "Percentage", "Zero Movement Stock",
];

const INWARD_OPTIONS = [
  "Opening Qty", "Purchase", "Sales Ret", "Sales Inv Ret", "San Add", "STN In", "Fes In",
];

const OUTWARD_OPTIONS = [
  "Purchase Ret", "Sales", "Sales Invoice", "San Less", "STN Out", "Fes Out", "Approval",
];

const RATE_OPTIONS = [
  "Pur.Rate", "Net Sal.Rate", "Fd.Rate", "Pur.Value", "Sal.Value", "Profit %",
];

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function StockStatement({ onClose, onExit }) {
  const [lookups, setLookups] = useState({
    locations: [],
    companies: [],
    item_types: [],
    items: [],
    suppliers: [],
    tax_types: [],
    supplier_cities: [],
    supplier_groups: [],
    agents: [],
    categories: {},
  });

  const [filters, setFilters] = useState({
    profit_mark_up: false,
    profit_mark_down: false,
    profit_filter: false,
    location_code: "",
    company_code: "",
    item_type_code: "",
    item_code: "",
    supplier_code: "",
    tax_type_code: "",
    brand_code: "",
    type_code: "",
    style_code: "",
    pattern_code: "",
    color_code: "",
    hsn_code: "",
    floor_code: "",
    section_code: "",
    section_group_code: "",
    size_order_code: "",
    supplier_city_code: "",
    supplier_group_code: "",
    agent_code: "",
    invoice_no: "",
    design_no: "",
    cp_from: "",
    cp_to: "",
    sp_from: "",
    sp_to: "",
    age_days_from: "0",
    age_days_to: "0",
    c_qty_from: "0",
    c_qty_to: "0",
    purchase_from_enabled: false,
    purchase_from_date: "2025-07-01",
    purchase_to_enabled: false,
    purchase_to_date: "2026-12-01",
    file_name: "StockReport",
  });

  const [headers, setHeaders] = useState(["Product Name"]);
  const [qtyOpts, setQtyOpts] = useState(["Only C.Qty"]);
  const [inwardOpts, setInwardOpts] = useState(["Purchase"]);
  const [outwardOpts, setOutwardOpts] = useState(["Sales"]);
  const [rateOpts, setRateOpts] = useState(["Pur.Value", "Sal.Value"]);

  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ closing_qty: 0, pur_value: 0, sal_value: 0 });
  const [loading, setLoading] = useState(false);
  const [printMode, setPrintMode] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/stock-statement/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        setLookups(d || {});
        if (d?.locations?.length > 0) {
          setFilters((prev) => ({ ...prev, location_code: String(d.locations[0].Code) }));
        }
      })
      .catch((err) => console.error("Stock Statement lookups error:", err));
  }, []);

  const setField = (k, v) => setFilters((prev) => ({ ...prev, [k]: v }));

  const toggleArr = (arr, setter, val) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const toggleSelectAllRates = (checked) => {
    setRateOpts(checked ? [...RATE_OPTIONS] : []);
  };

  const buildPayload = () => ({
    profit_mark_up: filters.profit_mark_up,
    profit_mark_down: filters.profit_mark_down,
    profit_filter: filters.profit_filter,
    location_code: filters.location_code ? Number(filters.location_code) : null,
    company_code: filters.company_code ? Number(filters.company_code) : null,
    item_type_code: filters.item_type_code ? Number(filters.item_type_code) : null,
    item_code: filters.item_code ? Number(filters.item_code) : null,
    supplier_code: filters.supplier_code ? Number(filters.supplier_code) : null,
    tax_type_code: filters.tax_type_code ? Number(filters.tax_type_code) : null,
    brand_code: filters.brand_code ? Number(filters.brand_code) : null,
    type_code: filters.type_code ? Number(filters.type_code) : null,
    style_code: filters.style_code ? Number(filters.style_code) : null,
    pattern_code: filters.pattern_code ? Number(filters.pattern_code) : null,
    color_code: filters.color_code ? Number(filters.color_code) : null,
    hsn_code: filters.hsn_code ? Number(filters.hsn_code) : null,
    floor_code: filters.floor_code ? Number(filters.floor_code) : null,
    section_code: filters.section_code ? Number(filters.section_code) : null,
    section_group_code: filters.section_group_code ? Number(filters.section_group_code) : null,
    size_order_code: filters.size_order_code ? Number(filters.size_order_code) : null,
    supplier_city_code: filters.supplier_city_code ? Number(filters.supplier_city_code) : null,
    supplier_group_code: filters.supplier_group_code ? Number(filters.supplier_group_code) : null,
    agent_code: filters.agent_code ? Number(filters.agent_code) : null,
    invoice_no: filters.invoice_no || "",
    design_no: filters.design_no || "",
    cp_from: filters.cp_from !== "" ? filters.cp_from : null,
    cp_to: filters.cp_to !== "" ? filters.cp_to : null,
    sp_from: filters.sp_from !== "" ? filters.sp_from : null,
    sp_to: filters.sp_to !== "" ? filters.sp_to : null,
    age_days_from: Number(filters.age_days_from || 0) || null,
    age_days_to: Number(filters.age_days_to || 0) || null,
    c_qty_from: Number(filters.c_qty_from || 0) || null,
    c_qty_to: Number(filters.c_qty_to || 0) || null,
    purchase_from_enabled: filters.purchase_from_enabled,
    purchase_from_date: filters.purchase_from_enabled ? filters.purchase_from_date : null,
    purchase_to_enabled: filters.purchase_to_enabled,
    purchase_to_date: filters.purchase_to_enabled ? filters.purchase_to_date : null,
    headers,
    qty_options: qtyOpts,
    inward_options: inwardOpts,
    outward_options: outwardOpts,
    rate_options: rateOpts,
    file_name: filters.file_name || "StockReport",
  });

  const handleGenerate = (isPrint = false) => {
    setLoading(true);
    fetch(`${API_BASE}/mis/stock-statement/generate/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((d) => {
        setColumns(d.columns || []);
        setRows(d.rows || []);
        setTotals(d.totals || { closing_qty: 0, pur_value: 0, sal_value: 0 });
        setPrintMode(isPrint);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Stock Statement generate error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/stock-statement/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const name = (filters.file_name || "StockReport").trim();
        a.download = name.toLowerCase().endsWith(".csv") ? name : `${name}.csv`;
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
  const renderSel = (label, key, list) => (
    <div className="mis-stmt-field">
      <label>{label}</label>
      <select
        className="mis-select"
        value={filters[key]}
        onChange={(e) => setField(key, e.target.value)}
      >
        <option value=""></option>
        {(list || []).map((it) => (
          <option key={it.Code} value={it.Code}>
            {it.Name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="mis-container">
      <div className="mis-header">STOCK REPORT</div>

      <div className="mis-stmt-workspace" style={{ gridTemplateColumns: "560px 1fr" }}>
        <div className="mis-stmt-left">
          {/* Top Filter Group Box */}
          <div className="mis-group-box">
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 6 }}>
              <span style={{ fontWeight: 600 }}>Profit (%)</span>
              <label className="mis-label-ctrl">
                <input
                  type="checkbox"
                  checked={filters.profit_mark_up}
                  onChange={(e) => setField("profit_mark_up", e.target.checked)}
                />
                Mark Up
              </label>
              <label className="mis-label-ctrl">
                <input
                  type="checkbox"
                  checked={filters.profit_mark_down}
                  onChange={(e) => setField("profit_mark_down", e.target.checked)}
                />
                Mark Down
              </label>
              <label className="mis-label-ctrl">
                <input
                  type="checkbox"
                  checked={filters.profit_filter}
                  onChange={(e) => setField("profit_filter", e.target.checked)}
                />
                Filter
              </label>
            </div>

            <div className="mis-stmt-filter-grid">
              {renderSel("Location", "location_code", lookups.locations)}
              {renderSel("Section", "section_code", cats.section)}

              {renderSel("Company", "company_code", lookups.companies)}
              {renderSel("Section Group", "section_group_code", cats.section_group)}

              {renderSel("Item Type", "item_type_code", lookups.item_types)}
              {renderSel("Size Order", "size_order_code", cats.size_order)}

              {renderSel("Item", "item_code", lookups.items)}
              {renderSel("Supplier City", "supplier_city_code", lookups.supplier_cities)}

              {renderSel("Supplier", "supplier_code", lookups.suppliers)}
              {renderSel("Supplier Group", "supplier_group_code", lookups.supplier_groups)}

              {renderSel("Tax Type", "tax_type_code", lookups.tax_types)}
              {renderSel("Agent", "agent_code", lookups.agents)}

              {renderSel("Brand", "brand_code", cats.brand)}
              <div className="mis-stmt-field">
                <label>Invoice No</label>
                <input
                  type="text"
                  className="mis-input"
                  value={filters.invoice_no}
                  onChange={(e) => setField("invoice_no", e.target.value)}
                />
              </div>

              {renderSel("Type", "type_code", cats.type)}
              <div className="mis-stmt-field">
                <label>Design No</label>
                <input
                  type="text"
                  className="mis-input"
                  value={filters.design_no}
                  onChange={(e) => setField("design_no", e.target.value)}
                />
              </div>

              {renderSel("Style", "style_code", cats.style)}
              <div className="mis-stmt-field">
                <label>CP Range</label>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <input type="number" className="mis-input" value={filters.cp_from} onChange={(e) => setField("cp_from", e.target.value)} />
                  <span>To</span>
                  <input type="number" className="mis-input" value={filters.cp_to} onChange={(e) => setField("cp_to", e.target.value)} />
                </div>
              </div>

              {renderSel("Pattern", "pattern_code", cats.pattern)}
              <div className="mis-stmt-field">
                <label>SP Range</label>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <input type="number" className="mis-input" value={filters.sp_from} onChange={(e) => setField("sp_from", e.target.value)} />
                  <span>To</span>
                  <input type="number" className="mis-input" value={filters.sp_to} onChange={(e) => setField("sp_to", e.target.value)} />
                </div>
              </div>

              {renderSel("Color", "color_code", cats.color)}
              <div className="mis-stmt-field">
                <label>AgeDays From</label>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <input type="number" className="mis-input" value={filters.age_days_from} onChange={(e) => setField("age_days_from", e.target.value)} />
                  <span>To</span>
                  <input type="number" className="mis-input" value={filters.age_days_to} onChange={(e) => setField("age_days_to", e.target.value)} />
                </div>
              </div>

              {renderSel("Hsn Code", "hsn_code", cats.hsn_code)}
              <div className="mis-stmt-field">
                <label>C.Qty Range</label>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <input type="number" className="mis-input" value={filters.c_qty_from} onChange={(e) => setField("c_qty_from", e.target.value)} />
                  <span>To</span>
                  <input type="number" className="mis-input" value={filters.c_qty_to} onChange={(e) => setField("c_qty_to", e.target.value)} />
                </div>
              </div>

              {renderSel("Floor", "floor_code", cats.floor)}
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <label className="mis-label-ctrl" style={{ minWidth: 96 }}>
                    <input
                      type="checkbox"
                      checked={filters.purchase_from_enabled}
                      onChange={(e) => setField("purchase_from_enabled", e.target.checked)}
                    />
                    Purchase FromDate
                  </label>
                  <input
                    type="date"
                    className="mis-input"
                    disabled={!filters.purchase_from_enabled}
                    value={filters.purchase_from_date}
                    onChange={(e) => setField("purchase_from_date", e.target.value)}
                  />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <label className="mis-label-ctrl" style={{ minWidth: 96 }}>
                    <input
                      type="checkbox"
                      checked={filters.purchase_to_enabled}
                      onChange={(e) => setField("purchase_to_enabled", e.target.checked)}
                    />
                    Purchase ToDate
                  </label>
                  <input
                    type="date"
                    className="mis-input"
                    disabled={!filters.purchase_to_enabled}
                    value={filters.purchase_to_date}
                    onChange={(e) => setField("purchase_to_date", e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Header Checkboxes */}
          <div className="mis-group-box">
            <span className="mis-group-title">Header</span>
            <div className="mis-stmt-checks" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
              {HEADER_OPTIONS.map((h) => (
                <label key={h} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input
                    type="checkbox"
                    checked={headers.includes(h)}
                    onChange={() => toggleArr(headers, setHeaders, h)}
                  />
                  {h}
                </label>
              ))}
            </div>
          </div>

          {/* Qty Option */}
          <div className="mis-group-box">
            <span className="mis-group-title">Qty Option</span>
            <div className="mis-stmt-checks" style={{ gridTemplateColumns: "repeat(6, minmax(0, 1fr))" }}>
              {QTY_OPTIONS.map((q) => (
                <label key={q} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input
                    type="checkbox"
                    checked={qtyOpts.includes(q)}
                    onChange={() => toggleArr(qtyOpts, setQtyOpts, q)}
                  />
                  {q}
                </label>
              ))}
            </div>
          </div>

          {/* Inward Option */}
          <div className="mis-group-box">
            <span className="mis-group-title">Inward Option</span>
            <div className="mis-stmt-checks" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
              {INWARD_OPTIONS.map((opt) => (
                <label key={opt} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input
                    type="checkbox"
                    checked={inwardOpts.includes(opt)}
                    onChange={() => toggleArr(inwardOpts, setInwardOpts, opt)}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>

          {/* Outward Option */}
          <div className="mis-group-box">
            <span className="mis-group-title">Outward Option</span>
            <div className="mis-stmt-checks" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
              {OUTWARD_OPTIONS.map((opt) => (
                <label key={opt} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input
                    type="checkbox"
                    checked={outwardOpts.includes(opt)}
                    onChange={() => toggleArr(outwardOpts, setOutwardOpts, opt)}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>

          {/* Valuation / Rate Row */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: "2px 4px" }}>
            {RATE_OPTIONS.map((r) => (
              <label key={r} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                <input
                  type="checkbox"
                  checked={rateOpts.includes(r)}
                  onChange={() => toggleArr(rateOpts, setRateOpts, r)}
                />
                {r}
              </label>
            ))}
            <label className="mis-label-ctrl" style={{ fontSize: 10, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={rateOpts.length === RATE_OPTIONS.length}
                onChange={(e) => toggleSelectAllRates(e.target.checked)}
              />
              Select All
            </label>
          </div>

          {/* Action Buttons Row */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <label style={{ fontWeight: 600 }}>File</label>
            <input
              type="text"
              className="mis-input"
              style={{ width: 120 }}
              value={filters.file_name}
              onChange={(e) => setField("file_name", e.target.value)}
            />
            <button
              type="button"
              className="mis-btn"
              style={{ minWidth: 26, padding: "2px 6px" }}
              title="Export CSV"
              onClick={handleExport}
            >
              ...
            </button>
            <button
              type="button"
              className="mis-btn mis-btn-green"
              style={{ flex: 1 }}
              onClick={() => handleGenerate(false)}
              disabled={loading}
            >
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button
              type="button"
              className="mis-btn mis-btn-green"
              style={{ flex: 1 }}
              onClick={() => handleGenerate(true)}
              disabled={loading}
            >
              Print View
            </button>
            <button
              type="button"
              className="mis-btn mis-btn-red"
              style={{ flex: 1 }}
              onClick={handleClose}
            >
              Close
            </button>
          </div>
        </div>

        {/* Right Report Display Panel */}
        <div className="mis-right-panel">
          <div className="mis-results-toolbar">
            <span>{printMode ? "Stock Report - Print Preview" : "Stock Statement Grid"}</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {printMode && rows.length > 0 && (
                <button type="button" className="mis-btn mis-btn-green" onClick={() => window.print()}>
                  Print
                </button>
              )}
              <span>Rows: {rows.length}</span>
            </div>
          </div>

          <div className="mis-results-scroll">
            <table className="mis-results-table">
              <thead>
                <tr>
                  <th style={{ width: 34, textAlign: "center" }}>#</th>
                  {columns.map((c) => (
                    <th key={c.key} className={c.numeric ? "mis-num" : ""}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={Math.max(columns.length + 1, 2)} style={{ textAlign: "center", padding: 32, color: "#777" }}>
                      Configure Stock Statement filters and click "Grid View" to view live stock balances.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, idx) => (
                    <tr key={idx}>
                      <td className="mis-row-num">{idx + 1}</td>
                      {columns.map((c) => (
                        <td key={c.key} className={c.numeric ? "mis-num" : ""}>
                          {c.numeric ? fmtAmt(r[c.key]) : r[c.key]}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mis-status-footer">
            <span>Count: {rows.length}</span>
            <span>
              Closing Qty: {fmtAmt(totals.closing_qty)} | Pur.Value: {fmtAmt(totals.pur_value)} | Sal.Value: {fmtAmt(totals.sal_value)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
