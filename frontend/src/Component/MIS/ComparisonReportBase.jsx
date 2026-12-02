import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

const HEADING_OPTIONS = [
  "Brand", "Type", "Style", "Pattern", "Color", "Hsn Code",
  "Floor", "Section", "Section Group", "Size Order", "Supplier", "Company",
  "Product", "Item", "Design No", "Barcode", "SupplierCity",
];

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const EMPTY_FILTERS = {
  company_code: "",
  style_code: "",
  supplier_code: "",
  pattern_code: "",
  product_code: "",
  color_code: "",
  item_code: "",
  hsn_code: "",
  design_no: "",
  floor_code: "",
  barcode: "",
  section_code: "",
  brand_code: "",
  section_group_code: "",
  type_code: "",
  size_order_code: "",
  supplier_city_code: "",
};

export default function ComparisonReportBase({
  mode,
  bannerText = "",
  disableDisplayDates = false,
  onClose,
  onExit,
}) {
  const [lookups, setLookups] = useState({
    companies: [],
    suppliers: [],
    products: [],
    items: [],
    supplier_cities: [],
    categories: {},
  });

  const [defaultDate, setDefaultDate] = useState(false);
  const [dateRanges, setDateRanges] = useState([
    { from_date: "2025-07-01", to_date: "2026-12-01" },
  ]);
  const [headings, setHeadings] = useState(["Product"]);
  const [displayFrom, setDisplayFrom] = useState("2025-07-01");
  const [displayTo, setDisplayTo] = useState("2026-12-01");
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/comparison-reports/lookups/`)
      .then((res) => res.json())
      .then((d) => setLookups(d || {}))
      .catch((err) => console.error("Comparison lookups error:", err));
  }, []);

  const setField = (k, v) => setFilters((prev) => ({ ...prev, [k]: v }));

  const toggleHeading = (h) => {
    setHeadings((prev) =>
      prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h]
    );
  };

  const updateDateRange = (idx, field, val) => {
    setDateRanges((prev) =>
      prev.map((dr, i) => (i === idx ? { ...dr, [field]: val } : dr))
    );
  };

  const handleClearAll = () => {
    setDefaultDate(false);
    setDateRanges([{ from_date: "2025-07-01", to_date: "2026-12-01" }]);
    setHeadings(["Product"]);
    setFilters(EMPTY_FILTERS);
    setRows([]);
    setColumns([]);
    setTotals({});
  };

  const buildPayload = () => ({
    mode,
    default_date: defaultDate,
    date_ranges: dateRanges.filter((r) => r.from_date && r.to_date),
    headings,
    display_from_date: !disableDisplayDates && displayFrom ? displayFrom : null,
    display_to_date: !disableDisplayDates && displayTo ? displayTo : null,
    company_code: filters.company_code ? Number(filters.company_code) : null,
    supplier_code: filters.supplier_code ? Number(filters.supplier_code) : null,
    product_code: filters.product_code ? Number(filters.product_code) : null,
    item_code: filters.item_code ? Number(filters.item_code) : null,
    design_no: filters.design_no || "",
    barcode: filters.barcode || "",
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
  });

  const handleAnalyze = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/comparison-reports/analyze/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((d) => {
        setColumns(d.columns || []);
        setRows(d.rows || []);
        setTotals(d.totals || {});
        setLoading(false);
      })
      .catch((err) => {
        console.error("Comparison analyze error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/comparison-reports/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${mode}.csv`;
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
  const renderSel = (label, key, items) => (
    <div style={{ display: "grid", gridTemplateColumns: "66px 1fr", alignItems: "center", gap: 4 }}>
      <label>{label}</label>
      <select
        className="mis-select"
        value={filters[key]}
        onChange={(e) => setField(key, e.target.value)}
      >
        <option value=""></option>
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
      <div className="mis-header">DATEWISE REPORT</div>

      <div className="mis-stmt-workspace" style={{ gridTemplateColumns: "465px 1fr" }}>
        <div className="mis-stmt-left">
          {/* DateRange Bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontWeight: 600 }}>DateRange</span>
              <label className="mis-label-ctrl">
                <input
                  type="checkbox"
                  checked={defaultDate}
                  onChange={(e) => setDefaultDate(e.target.checked)}
                />
                Default Date
              </label>
            </div>
            <button
              type="button"
              className="mis-btn"
              style={{ minWidth: 74, height: 20, fontSize: 10 }}
              onClick={() =>
                setDateRanges((prev) => [
                  ...prev,
                  { from_date: "2025-07-01", to_date: "2026-12-01" },
                ])
              }
            >
              + Add Date
            </button>
          </div>

          <div className="mis-mini-grid" style={{ height: 112 }}>
            <table className="mis-mini-table">
              <thead>
                <tr>
                  <th style={{ width: 26 }}></th>
                  <th>From Date</th>
                  <th>To Date</th>
                  <th style={{ width: 28 }}></th>
                </tr>
              </thead>
              <tbody>
                {dateRanges.map((dr, idx) => (
                  <tr key={idx}>
                    <td className="mis-row-num">{idx + 1}</td>
                    <td>
                      <input
                        type="date"
                        className="mis-date-input"
                        disabled={defaultDate}
                        value={dr.from_date}
                        onChange={(e) => updateDateRange(idx, "from_date", e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="date"
                        className="mis-date-input"
                        disabled={defaultDate}
                        value={dr.to_date}
                        onChange={(e) => updateDateRange(idx, "to_date", e.target.value)}
                      />
                    </td>
                    <td style={{ textAlign: "center" }}>
                      {dateRanges.length > 1 && (
                        <button
                          type="button"
                          style={{ border: "none", background: "transparent", color: "#c0392b", cursor: "pointer" }}
                          onClick={() => setDateRanges((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          ✕
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Heading Checkboxes + Display Date */}
          <div className="mis-group-box">
            <span className="mis-group-title">Heading</span>
            <div className="mis-stmt-checks" style={{ gridTemplateColumns: "repeat(6, minmax(0, 1fr))" }}>
              {HEADING_OPTIONS.map((h) => (
                <label key={h} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input
                    type="checkbox"
                    checked={headings.includes(h)}
                    onChange={() => toggleHeading(h)}
                  />
                  {h}
                </label>
              ))}
            </div>

            {bannerText && (
              <div style={{ fontWeight: 700, fontSize: 11, marginTop: 6, color: "#111" }}>
                {bannerText}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "92px 1fr 22px 1fr", alignItems: "center", gap: 6, marginTop: 6 }}>
              <label style={{ color: disableDisplayDates ? "#888" : "#222" }}>Display Date From</label>
              <input
                type="date"
                className="mis-input"
                disabled={disableDisplayDates}
                value={displayFrom}
                onChange={(e) => setDisplayFrom(e.target.value)}
              />
              <label style={{ color: disableDisplayDates ? "#888" : "#222" }}>To</label>
              <input
                type="date"
                className="mis-input"
                disabled={disableDisplayDates}
                value={displayTo}
                onChange={(e) => setDisplayTo(e.target.value)}
              />
            </div>
          </div>

          {/* Filter Dropdowns */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 10px" }}>
            {renderSel("Company", "company_code", lookups.companies)}
            {renderSel("Style", "style_code", cats.style)}

            {renderSel("Supplier", "supplier_code", lookups.suppliers)}
            {renderSel("Pattern", "pattern_code", cats.pattern)}

            {renderSel("Product", "product_code", lookups.products)}
            {renderSel("Color", "color_code", cats.color)}

            {renderSel("Item", "item_code", lookups.items)}
            {renderSel("Hsn Code", "hsn_code", cats.hsn_code)}

            <div style={{ display: "grid", gridTemplateColumns: "66px 1fr", alignItems: "center", gap: 4 }}>
              <label>Design No</label>
              <input
                type="text"
                className="mis-input"
                value={filters.design_no}
                onChange={(e) => setField("design_no", e.target.value)}
              />
            </div>
            {renderSel("Floor", "floor_code", cats.floor)}

            <div style={{ display: "grid", gridTemplateColumns: "66px 1fr", alignItems: "center", gap: 4 }}>
              <label>Barcode</label>
              <input
                type="text"
                className="mis-input"
                value={filters.barcode}
                onChange={(e) => setField("barcode", e.target.value)}
              />
            </div>
            {renderSel("Section", "section_code", cats.section)}

            {renderSel("Brand", "brand_code", cats.brand)}
            {renderSel("Section Group", "section_group_code", cats.section_group)}

            {renderSel("Type", "type_code", cats.type)}
            {renderSel("Size Order", "size_order_code", cats.size_order)}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "66px 1fr", alignItems: "center", gap: 4 }}>
            <label>Sup City</label>
            <select
              className="mis-select"
              value={filters.supplier_city_code}
              onChange={(e) => setField("supplier_city_code", e.target.value)}
            >
              <option value=""></option>
              {(lookups.supplier_cities || []).map((c) => (
                <option key={c.Code} value={c.Code}>
                  {c.Name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 4 }}>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleClearAll}>
              Clear All
            </button>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="mis-btn mis-btn-green" onClick={handleAnalyze} disabled={loading}>
                {loading ? "Loading..." : "OK"}
              </button>
              <button type="button" className="mis-btn mis-btn-red" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>
        </div>

        {/* Right Comparison Grid */}
        <div className="mis-right-panel">
          <div className="mis-results-toolbar">
            <span>{mode.replace(/_/g, " ").toUpperCase()}</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button type="button" className="mis-btn mis-btn-green" onClick={handleExport}>
                Export CSV
              </button>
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
                      Configure DateRange, Heading checkboxes, and click "OK" to run comparison report.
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
              {Object.entries(totals)
                .filter(([k]) => k !== "sold_pct")
                .slice(0, 5)
                .map(([k, v]) => `${k.toUpperCase()}: ${fmtAmt(v)}`)
                .join("  |  ")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
