import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function StockComparison({ onClose, onExit }) {
  const [lookups, setLookups] = useState({
    locations: [],
    companies: [],
    products: [],
    items: [],
    suppliers: [],
    categories: {},
    selection_options: ["Product", "Item", "Supplier", "Brand", "Type", "Style", "Pattern", "Color", "Hsn Code", "Floor", "Section", "Section Group", "Size Order"],
  });

  const [locationCode, setLocationCode] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [fromMonth, setFromMonth] = useState("2025-07");
  const [toMonth, setToMonth] = useState("2025-08");
  const [showFilters, setShowFilters] = useState(false);

  const [pq, setPq] = useState(true);
  const [sq, setSq] = useState(true);
  const [cq, setCq] = useState(true);
  const [selectionOption, setSelectionOption] = useState("Product");

  const [subFilters, setSubFilters] = useState({
    product_code: "",
    item_code: "",
    supplier_code: "",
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
  });

  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);
  const [printMode, setPrintMode] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/stock-comparison/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        setLookups(d || {});
        if (d?.locations?.length > 0) setLocationCode(String(d.locations[0].Code));
        if (d?.companies?.length > 0) setCompanyCode(String(d.companies[0].Code));
      })
      .catch((err) => console.error("Stock Comparison lookups error:", err));
  }, []);

  const setSub = (k, v) => setSubFilters((prev) => ({ ...prev, [k]: v }));

  const buildPayload = () => ({
    location_code: locationCode ? Number(locationCode) : null,
    company_code: companyCode ? Number(companyCode) : null,
    from_month: fromMonth,
    to_month: toMonth,
    pq,
    sq,
    cq,
    selection_option: selectionOption,
    ...Object.fromEntries(
      Object.entries(subFilters).map(([k, v]) => [k, v ? Number(v) : null])
    ),
  });

  const handleGenerate = (isPrint = false) => {
    setLoading(true);
    fetch(`${API_BASE}/mis/stock-comparison/generate/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((d) => {
        setColumns(d.columns || []);
        setRows(d.rows || []);
        setTotals(d.totals || {});
        setPrintMode(isPrint);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Stock Comparison generate error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/stock-comparison/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "StockComparison.csv";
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
  const renderSubSel = (label, key, list) => (
    <div style={{ display: "grid", gridTemplateColumns: "82px 1fr", alignItems: "center", gap: 4 }}>
      <label>{label}</label>
      <select className="mis-select" value={subFilters[key]} onChange={(e) => setSub(key, e.target.value)}>
        <option value=""></option>
        {(list || []).map((it) => (
          <option key={it.Code} value={it.Code}>{it.Name}</option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="mis-container">
      <div className="mis-group-box" style={{ marginTop: 2, marginBottom: 8 }}>
        <span className="mis-group-title">Stock Comparision</span>

        {/* Top Row: Location, Company, From Month, To Month */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 220px 220px", gap: 10, alignItems: "center" }}>
          <div style={{ display: "grid", gridTemplateColumns: "55px 1fr", alignItems: "center", gap: 4 }}>
            <label>Location</label>
            <select className="mis-select" value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
              <option value="">All Locations</option>
              {(lookups.locations || []).map((l) => (
                <option key={l.Code} value={l.Code}>{l.Name}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "55px 1fr", alignItems: "center", gap: 4 }}>
            <label>Company</label>
            <select className="mis-select" value={companyCode} onChange={(e) => setCompanyCode(e.target.value)}>
              <option value="">All Companies</option>
              {(lookups.companies || []).map((c) => (
                <option key={c.Code} value={c.Code}>{c.Name}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "70px 1fr", alignItems: "center", gap: 4 }}>
            <label>From Month</label>
            <input type="month" className="mis-input" value={fromMonth} onChange={(e) => setFromMonth(e.target.value)} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "56px 1fr", alignItems: "center", gap: 4 }}>
            <label>To Month</label>
            <input type="month" className="mis-input" value={toMonth} onChange={(e) => setToMonth(e.target.value)} />
          </div>
        </div>

        {/* Expandable Filtering Option */}
        <div style={{ marginTop: 6 }}>
          <button
            type="button"
            className="mis-btn"
            style={{ width: "100%", textAlign: "left", height: 22, paddingLeft: 8 }}
            onClick={() => setShowFilters(!showFilters)}
          >
            {showFilters ? "⌄ Filtering Option" : "> Filtering Option"}
          </button>

          {showFilters && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "5px 10px", padding: "8px 6px", border: "1px solid #d5cebf", background: "#fff", marginTop: 4 }}>
              {renderSubSel("Product", "product_code", lookups.products)}
              {renderSubSel("Item", "item_code", lookups.items)}
              {renderSubSel("Supplier", "supplier_code", lookups.suppliers)}
              {renderSubSel("Brand", "brand_code", cats.brand)}
              {renderSubSel("Type", "type_code", cats.type)}
              {renderSubSel("Style", "style_code", cats.style)}
              {renderSubSel("Pattern", "pattern_code", cats.pattern)}
              {renderSubSel("Color", "color_code", cats.color)}
              {renderSubSel("Hsn Code", "hsn_code", cats.hsn_code)}
              {renderSubSel("Floor", "floor_code", cats.floor)}
              {renderSubSel("Section", "section_code", cats.section)}
              {renderSubSel("Section Group", "section_group_code", cats.section_group)}
              {renderSubSel("Size Order", "size_order_code", cats.size_order)}
            </div>
          )}
        </div>

        {/* PQ / SQ / CQ Checkboxes */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 110, padding: "6px 24px 2px 0" }}>
          <label className="mis-label-ctrl"><input type="checkbox" checked={pq} onChange={(e) => setPq(e.target.checked)} />PQ</label>
          <label className="mis-label-ctrl"><input type="checkbox" checked={sq} onChange={(e) => setSq(e.target.checked)} />SQ</label>
          <label className="mis-label-ctrl"><input type="checkbox" checked={cq} onChange={(e) => setCq(e.target.checked)} />CQ</label>
        </div>

        {/* Selection Option + Action Buttons */}
        <div style={{ display: "grid", gridTemplateColumns: "92px 260px 1fr", gap: 10, alignItems: "center", marginTop: 4 }}>
          <label>Selection Option</label>
          <select className="mis-select" value={selectionOption} onChange={(e) => setSelectionOption(e.target.value)}>
            {(lookups.selection_options || []).map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
            <button type="button" className="mis-btn mis-btn-green" onClick={() => handleGenerate(false)} disabled={loading}>
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button type="button" className="mis-btn mis-btn-green" onClick={() => handleGenerate(true)} disabled={loading}>
              Print View
            </button>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleExport}>
              Export To XL
            </button>
            <button type="button" className="mis-btn mis-btn-red" onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="mis-right-panel" style={{ flex: 1 }}>
        <div className="mis-results-toolbar">
          <span>Stock Comparison ({fromMonth} to {toMonth}) {printMode ? "- Print Preview" : ""}</span>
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
                  <th key={c.key} className={c.numeric ? "mis-num" : ""}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={Math.max(columns.length + 1, 2)} style={{ textAlign: "center", padding: 32, color: "#777" }}>
                    Select Location, Company, From/To Month, PQ/SQ/CQ, Selection Option and click "Grid View".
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
              .slice(0, 6)
              .map(([k, v]) => `${k.replace(/_/g, " ").toUpperCase()}: ${fmtAmt(v)}`)
              .join("  |  ")}
          </span>
        </div>
      </div>
    </div>
  );
}
