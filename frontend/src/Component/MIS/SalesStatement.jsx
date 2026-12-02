import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

const HEADER_OPTIONS = [
  "Barcode", "Item", "Product", "Brand", "Type", "Style",
  "Pattern", "Color", "Hsn Code", "Floor", "Section", "Section Group",
  "Size Order", "Cost", "MRP", "Supplier", "Design No", "Avg Rate",
  "Avg Cost", "EmpLookup", "Employee", "Star", "Supplier City", "CP Range",
  "SP Range",
];

const VALUES_HEADER_OPTIONS = [
  "Net Amount", "Sale Qty", "Sale Amount", "Ret Qty",
  "Ret Amount", "Net Qty", "Sal DiscAmt", "Sal FDiscAmt", "Act SalAmt",
];

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function SalesStatement({ onClose, onExit }) {
  const [lookups, setLookups] = useState({
    locations: [],
    item_types: [],
    products: [],
    items: [],
    companies: [],
    suppliers: [],
    tax_types: [],
    floors: [],
    categories: {},
    barcode_types: ["BATCH", "UNIQUE"],
    sales_types: ["ALL", "CASH", "CARD", "CREDIT", "CHEQUE", "OTHER"],
  });

  const [filters, setFilters] = useState({
    from_date: "2025-07-01",
    to_date: "2026-12-01",
    location_code: "",
    item_type_code: "",
    product_code: "",
    item_code: "",
    company_code: "",
    supplier_code: "",
    tax_type_code: "",
    brand_code: "",
    type_code: "",
    style_code: "",
    pattern_code: "",
    color_code: "",
    hsn_code: "",
    floor_code: "",
    floor_mas_code: "",
    section_code: "",
    section_group_code: "",
    size_order_code: "",
    sales_type: "",
    sp_from: "",
    sp_to: "",
    profit_mark_up: false,
    profit_mark_down: false,
    barcode_type: "",
    barcode: "",
    not_in_display: "",
    emp_from: "",
    emp_to: "",
    manual_bill: false,
    file_name: "SalesStatement",
  });

  const [selectedHeaders, setSelectedHeaders] = useState(["Product"]);
  const [selectedValues, setSelectedValues] = useState(["Net Amount", "Net Qty"]);
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);
  const [printMode, setPrintMode] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/sales-statement/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setLookups(data || {});
        if (data?.locations?.length > 0) {
          setFilters((prev) => ({ ...prev, location_code: String(data.locations[0].Code) }));
        }
      })
      .catch((err) => console.error("Sales Statement lookups error:", err));
  }, []);

  const setField = (k, v) => setFilters((prev) => ({ ...prev, [k]: v }));

  const toggleItem = (list, setter, item) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const buildPayload = () => ({
    from_date: filters.from_date,
    to_date: filters.to_date,
    location_code: filters.location_code ? Number(filters.location_code) : null,
    item_type_code: filters.item_type_code ? Number(filters.item_type_code) : null,
    product_code: filters.product_code ? Number(filters.product_code) : null,
    item_code: filters.item_code ? Number(filters.item_code) : null,
    company_code: filters.company_code ? Number(filters.company_code) : null,
    supplier_code: filters.supplier_code ? Number(filters.supplier_code) : null,
    tax_type_code: filters.tax_type_code ? Number(filters.tax_type_code) : null,
    brand_code: filters.brand_code ? Number(filters.brand_code) : null,
    type_code: filters.type_code ? Number(filters.type_code) : null,
    style_code: filters.style_code ? Number(filters.style_code) : null,
    pattern_code: filters.pattern_code ? Number(filters.pattern_code) : null,
    color_code: filters.color_code ? Number(filters.color_code) : null,
    hsn_code: filters.hsn_code ? Number(filters.hsn_code) : null,
    floor_code: filters.floor_code ? Number(filters.floor_code) : null,
    floor_mas_code: filters.floor_mas_code ? Number(filters.floor_mas_code) : null,
    section_code: filters.section_code ? Number(filters.section_code) : null,
    section_group_code: filters.section_group_code ? Number(filters.section_group_code) : null,
    size_order_code: filters.size_order_code ? Number(filters.size_order_code) : null,
    sales_type: filters.sales_type || "",
    sp_from: filters.sp_from !== "" ? filters.sp_from : null,
    sp_to: filters.sp_to !== "" ? filters.sp_to : null,
    profit_mark_up: filters.profit_mark_up,
    profit_mark_down: filters.profit_mark_down,
    barcode_type: filters.barcode_type || "",
    barcode: filters.barcode || "",
    not_in_display: filters.not_in_display || "",
    emp_from: filters.emp_from !== "" ? Number(filters.emp_from) : null,
    emp_to: filters.emp_to !== "" ? Number(filters.emp_to) : null,
    manual_bill: filters.manual_bill,
    headers: selectedHeaders,
    values_headers: selectedValues,
    file_name: filters.file_name || "SalesStatement",
  });

  const handleGenerate = (isPrint = false) => {
    setLoading(true);
    fetch(`${API_BASE}/mis/sales-statement/generate/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setColumns(data.columns || []);
        setRows(data.rows || []);
        setTotals(data.totals || {});
        setPrintMode(isPrint);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Sales Statement generate error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/sales-statement/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const name = (filters.file_name || "SalesStatement").trim();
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

  const renderSelect = (label, fieldKey, list) => (
    <div className="mis-stmt-field">
      <label>{label}</label>
      <select
        className="mis-select"
        value={filters[fieldKey]}
        onChange={(e) => setField(fieldKey, e.target.value)}
      >
        <option value=""></option>
        {(list || []).map((item) => (
          <option key={item.Code ?? item} value={item.Code ?? item}>
            {item.Name ?? item}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="mis-container">
      <div className="mis-header">SALES REPORT</div>

      <div className="mis-stmt-workspace">
        {/* Left Scrollable Filter / Header / Values Panel */}
        <div className="mis-stmt-left">
          <div className="mis-group-box">
            <span className="mis-group-title">FILTER</span>
            <div className="mis-stmt-filter-grid">
              <div className="mis-stmt-field">
                <label>From Date</label>
                <input
                  type="date"
                  className="mis-input"
                  value={filters.from_date}
                  onChange={(e) => setField("from_date", e.target.value)}
                />
              </div>
              <div className="mis-stmt-field">
                <label>To Date</label>
                <input
                  type="date"
                  className="mis-input"
                  value={filters.to_date}
                  onChange={(e) => setField("to_date", e.target.value)}
                />
              </div>

              {renderSelect("Location", "location_code", lookups.locations)}
              {renderSelect("Color", "color_code", cats.color)}

              {renderSelect("Item Type", "item_type_code", lookups.item_types)}
              {renderSelect("Hsn Code", "hsn_code", cats.hsn_code)}

              {renderSelect("Product", "product_code", lookups.products)}
              {renderSelect("Floor", "floor_code", cats.floor)}

              {renderSelect("Item", "item_code", lookups.items)}
              {renderSelect("Section", "section_code", cats.section)}

              {renderSelect("Company", "company_code", lookups.companies)}
              {renderSelect("Section Group", "section_group_code", cats.section_group)}

              {renderSelect("Supplier", "supplier_code", lookups.suppliers)}
              {renderSelect("Size Order", "size_order_code", cats.size_order)}

              {renderSelect("Tax Type", "tax_type_code", lookups.tax_types)}
              {renderSelect("Sales Type", "sales_type", lookups.sales_types)}

              {renderSelect("Brand", "brand_code", cats.brand)}
              <div className="mis-stmt-field">
                <label>SP Range</label>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <input
                    type="number"
                    className="mis-input"
                    value={filters.sp_from}
                    onChange={(e) => setField("sp_from", e.target.value)}
                  />
                  <span>To</span>
                  <input
                    type="number"
                    className="mis-input"
                    value={filters.sp_to}
                    onChange={(e) => setField("sp_to", e.target.value)}
                  />
                </div>
              </div>

              {renderSelect("Type", "type_code", cats.type)}
              <div className="mis-stmt-field">
                <label>Profit (%)</label>
                <div style={{ display: "flex", gap: 10 }}>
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
                </div>
              </div>

              {renderSelect("Style", "style_code", cats.style)}
              {renderSelect("Barcode Type", "barcode_type", lookups.barcode_types)}

              {renderSelect("Pattern", "pattern_code", cats.pattern)}
              <div className="mis-stmt-field">
                <label>Barcode</label>
                <input
                  type="text"
                  className="mis-input"
                  value={filters.barcode}
                  onChange={(e) => setField("barcode", e.target.value)}
                  placeholder="Optional barcode..."
                />
              </div>

              <div className="mis-stmt-field">
                <label>Not in Display</label>
                <select
                  className="mis-select"
                  value={filters.not_in_display}
                  onChange={(e) => setField("not_in_display", e.target.value)}
                >
                  <option value=""></option>
                  <option value="YES">Yes</option>
                  <option value="NO">No</option>
                </select>
              </div>
              <div className="mis-stmt-field">
                <label>Emp From</label>
                <input
                  type="number"
                  className="mis-input"
                  value={filters.emp_from}
                  onChange={(e) => setField("emp_from", e.target.value)}
                />
              </div>

              {renderSelect("Floor", "floor_mas_code", lookups.floors)}
              <div className="mis-stmt-field">
                <label>Emp To</label>
                <input
                  type="number"
                  className="mis-input"
                  value={filters.emp_to}
                  onChange={(e) => setField("emp_to", e.target.value)}
                />
              </div>

              <div style={{ paddingTop: 2 }}>
                <label className="mis-label-ctrl" style={{ fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={filters.manual_bill}
                    onChange={(e) => setField("manual_bill", e.target.checked)}
                  />
                  Manual Bill
                </label>
              </div>
            </div>
          </div>

          <div className="mis-group-box">
            <span className="mis-group-title">HEADER</span>
            <div className="mis-stmt-checks">
              {HEADER_OPTIONS.map((h) => (
                <label key={h} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input
                    type="checkbox"
                    checked={selectedHeaders.includes(h)}
                    onChange={() => toggleItem(selectedHeaders, setSelectedHeaders, h)}
                  />
                  {h}
                </label>
              ))}
            </div>
          </div>

          <div className="mis-group-box">
            <span className="mis-group-title">VALUES HEADER</span>
            <div className="mis-stmt-val-checks">
              {VALUES_HEADER_OPTIONS.map((v) => (
                <label key={v} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input
                    type="checkbox"
                    checked={selectedValues.includes(v)}
                    onChange={() => toggleItem(selectedValues, setSelectedValues, v)}
                  />
                  {v}
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6, paddingTop: 2 }}>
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

        {/* Right Report Viewer Area */}
        <div className="mis-right-panel">
          <div className="mis-results-toolbar">
            <span>
              {printMode ? "Sales Statement - Print Preview" : "Sales Statement Grid"} ({filters.from_date} to {filters.to_date})
            </span>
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
                  <th style={{ width: 36, textAlign: "center" }}>#</th>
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
                      Select filter options, HEADER / VALUES HEADER columns, and click "Grid View" to generate the Sales Statement.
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
                .filter(([k]) => selectedValues.includes(k))
                .map(([k, v]) => `${k}: ${fmtAmt(v)}`)
                .join("  |  ")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
