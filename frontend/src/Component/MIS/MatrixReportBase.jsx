import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

const MATRIX_HEADERS = [
  "Barcode", "Brand", "Type", "Style", "Pattern", "Color", "Hsn Code",
  "Floor", "Section", "Section Group", "Size Order", "InvNo", "Design No",
  "Company", "Supplier", "Supplier City", "Product", "Item",
  "CP Range", "SP Range", "PurEntrydate",
];

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function MatrixReportBase({ mode, title, onClose, onExit }) {
  const isStock = mode === "stock";
  const [lookups, setLookups] = useState({
    locations: [],
    companies: [],
    suppliers: [],
    item_types: [],
    items: [],
    products: [],
    categories: {},
    pivot_columns: ["Size Order", "Brand", "Type", "Style", "Pattern", "Color", "Section", "CP Range", "SP Range"],
  });

  const [useDateFilter, setUseDateFilter] = useState(!isStock);
  const [fromDate, setFromDate] = useState("2025-07-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [locationCode, setLocationCode] = useState("");

  const [filters, setFilters] = useState({
    barcode: "",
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
    design_no: "",
    invoice_no: "",
    company_code: "",
    supplier_code: "",
    item_type_code: "",
    item_code: "",
    product_code: "",
  });

  const [headers, setHeaders] = useState(["Product"]);
  const [pivotColumn, setPivotColumn] = useState("Size Order");
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);
  const [printMode, setPrintMode] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/matrix-reports/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        setLookups(d || {});
        if (d?.locations?.length > 0) {
          setLocationCode(String(d.locations[0].Code));
        }
      })
      .catch((err) => console.error("Matrix lookups error:", err));
  }, []);

  const setField = (k, v) => setFilters((prev) => ({ ...prev, [k]: v }));

  const toggleHeader = (h) => {
    setHeaders((prev) =>
      prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h]
    );
  };

  const buildPayload = () => ({
    mode,
    use_date_filter: isStock ? useDateFilter : true,
    from_date: (!isStock || useDateFilter) ? fromDate : null,
    to_date: (!isStock || useDateFilter) ? toDate : null,
    location_code: locationCode ? Number(locationCode) : null,
    barcode: filters.barcode || "",
    design_no: filters.design_no || "",
    invoice_no: filters.invoice_no || "",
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
    company_code: filters.company_code ? Number(filters.company_code) : null,
    supplier_code: filters.supplier_code ? Number(filters.supplier_code) : null,
    item_type_code: filters.item_type_code ? Number(filters.item_type_code) : null,
    item_code: filters.item_code ? Number(filters.item_code) : null,
    product_code: filters.product_code ? Number(filters.product_code) : null,
    headers,
    pivot_column: pivotColumn,
  });

  const handleGenerate = (isPrint = false) => {
    setLoading(true);
    fetch(`${API_BASE}/mis/matrix-reports/generate/`, {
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
        console.error("Matrix generate error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/matrix-reports/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = isStock ? "StockMatrixReport.csv" : "SalesMatrixReport.csv";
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
    <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", alignItems: "center", gap: 6 }}>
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
      <div className="mis-header">{title}</div>

      <div className="mis-card-frame" style={{ flex: "none", marginBottom: 8 }}>
        {/* Top Date + Location Bar */}
        <div style={{ display: "grid", gridTemplateColumns: "300px 260px 1fr", gap: 14, alignItems: "center", marginBottom: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {isStock ? (
              <label className="mis-label-ctrl" style={{ minWidth: 84 }}>
                <input
                  type="checkbox"
                  checked={useDateFilter}
                  onChange={(e) => setUseDateFilter(e.target.checked)}
                />
                From Date
              </label>
            ) : (
              <label style={{ minWidth: 66 }}>From Date</label>
            )}
            <input
              type="date"
              className="mis-input"
              disabled={isStock && !useDateFilter}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <label style={{ minWidth: 50 }}>To Date</label>
            <input
              type="date"
              className="mis-input"
              disabled={isStock && !useDateFilter}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <label style={{ minWidth: 54 }}>Location</label>
            <select
              className="mis-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="">All Locations</option>
              {(lookups.locations || []).map((l) => (
                <option key={l.Code} value={l.Code}>
                  {l.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* PARTICULARS */}
        <div className="mis-group-box">
          <span className="mis-group-title">PARTICULARS</span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 24px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", alignItems: "center", gap: 6 }}>
              <label>Barcode</label>
              <input type="text" className="mis-input" value={filters.barcode} onChange={(e) => setField("barcode", e.target.value)} />
            </div>
            {renderSel("Section Group", "section_group_code", cats.section_group)}

            {renderSel("Brand", "brand_code", cats.brand)}
            {renderSel("Size Order", "size_order_code", cats.size_order)}

            {renderSel("Type", "type_code", cats.type)}
            <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", alignItems: "center", gap: 6 }}>
              <label>Design No</label>
              <input type="text" className="mis-input" value={filters.design_no} onChange={(e) => setField("design_no", e.target.value)} />
            </div>

            {renderSel("Style", "style_code", cats.style)}
            <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", alignItems: "center", gap: 6 }}>
              <label>Invoice No</label>
              <input type="text" className="mis-input" value={filters.invoice_no} onChange={(e) => setField("invoice_no", e.target.value)} />
            </div>

            {renderSel("Pattern", "pattern_code", cats.pattern)}
            {renderSel("Company", "company_code", lookups.companies)}

            {renderSel("Color", "color_code", cats.color)}
            {renderSel("Supplier", "supplier_code", lookups.suppliers)}

            {renderSel("Hsn Code", "hsn_code", cats.hsn_code)}
            {renderSel("Item Type", "item_type_code", lookups.item_types)}

            {renderSel("Floor", "floor_code", cats.floor)}
            {renderSel("Item", "item_code", lookups.items)}

            {renderSel("Section", "section_code", cats.section)}
            {renderSel("Product", "product_code", lookups.products)}
          </div>
        </div>

        {/* HEADER */}
        <div className="mis-group-box" style={{ marginTop: 8 }}>
          <span className="mis-group-title">HEADER</span>
          <div className="mis-stmt-checks" style={{ gridTemplateColumns: "repeat(10, minmax(0, 1fr))" }}>
            {MATRIX_HEADERS.map((h) => (
              <label key={h} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                <input
                  type="checkbox"
                  checked={headers.includes(h)}
                  onChange={() => toggleHeader(h)}
                />
                {h}
              </label>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <label style={{ fontWeight: 600 }}>Column</label>
            <select
              className="mis-select"
              style={{ width: 230 }}
              value={pivotColumn}
              onChange={(e) => setPivotColumn(e.target.value)}
            >
              {(lookups.pivot_columns || []).map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="mis-btn mis-btn-green" onClick={() => handleGenerate(false)} disabled={loading}>
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button type="button" className="mis-btn mis-btn-green" onClick={() => handleGenerate(true)} disabled={loading}>
              Print View
            </button>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleExport}>
              Export CSV
            </button>
            <button type="button" className="mis-btn mis-btn-red" onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Matrix Result Grid */}
      <div className="mis-right-panel" style={{ flex: 1 }}>
        <div className="mis-results-toolbar">
          <span>{title} — Cross-Tab by {pivotColumn} {printMode ? "(Print Preview)" : ""}</span>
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
                  <td colSpan={Math.max(columns.length + 1, 2)} style={{ textAlign: "center", padding: 26, color: "#777" }}>
                    Select HEADER rows, Pivot Column, and click "Grid View" to generate the matrix report.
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
          <span>Rows: {rows.length}</span>
          <span>
            Total Qty: {fmtAmt(totals.total_qty)} | {isStock ? "Total Value" : "Total Amt"}: {fmtAmt(totals.total_amt)}
          </span>
        </div>
      </div>
    </div>
  );
}
