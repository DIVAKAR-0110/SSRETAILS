import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

const AGEING_HEADERS = [
  "Barcode", "Company", "Product", "Item Name", "Taxtype", "Supplier", "Brand",
  "Type", "Style", "Pattern", "Color", "Hsn Code", "Floor", "Section",
  "Section Group", "Size Order", "Cp Range", "Sp Range", "Pur Days", "Invno", "Inv Date",
  "Inc Negative", "Pur Date",
];

const LIQUIDATION_HEADERS = [
  "Barcode", "Product", "Item Name", "Supplier", "Taxtype", "Brand",
  "Type", "Style", "Pattern", "Color", "Hsn Code", "Floor",
  "Section", "Section Group", "Size Order", "Cp Range", "Sp Range", "Invno",
  "Inv Date", "Pur Date", "Pur Days", "Inc Negative", "Company", "Supplier City",
  "Design No",
];

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function DaysReportBase({ mode, title, onClose, onExit }) {
  const isAgeing = mode === "ageing";
  const endpoint = isAgeing ? "stock-ageing" : "sales-liquidation";
  const headerOptions = isAgeing ? AGEING_HEADERS : LIQUIDATION_HEADERS;

  const [lookups, setLookups] = useState({
    locations: [],
    companies: [],
    item_types: [],
    products: [],
    items: [],
    suppliers: [],
    tax_types: [],
    categories: {},
  });

  const [filters, setFilters] = useState({
    pur_from_date: "",
    pur_to_date: "",
    location_code: "",
    company_code: "",
    item_type_code: "",
    product_code: "",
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
    c_qty_from: "0",
    c_qty_to: "0",
  });

  const [daysList, setDaysList] = useState(isAgeing ? [30, 60, 90, 180] : [30, 60, 90]);
  const [headers, setHeaders] = useState(["Product"]);

  const [showValue, setShowValue] = useState(false);
  const [valueType, setValueType] = useState("Cost Price Value");
  const [liquidationType, setLiquidationType] = useState("Percentage");

  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/${endpoint}/lookups/`)
      .then((res) => res.json())
      .then((d) => {
        setLookups(d || {});
        if (d?.locations?.length > 0) {
          setFilters((prev) => ({ ...prev, location_code: String(d.locations[0].Code) }));
        }
      })
      .catch((err) => console.error(`${endpoint} lookups error:`, err));
  }, [endpoint]);

  const setField = (k, v) => setFilters((prev) => ({ ...prev, [k]: v }));

  const toggleHeader = (h) => {
    setHeaders((prev) =>
      prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h]
    );
  };

  const buildPayload = () => {
    const base = {
      location_code: filters.location_code ? Number(filters.location_code) : null,
      company_code: filters.company_code ? Number(filters.company_code) : null,
      item_type_code: filters.item_type_code ? Number(filters.item_type_code) : null,
      product_code: filters.product_code ? Number(filters.product_code) : null,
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
      c_qty_from: Number(filters.c_qty_from || 0) || null,
      c_qty_to: Number(filters.c_qty_to || 0) || null,
      days_list: daysList.map((n) => Number(n)).filter((n) => n > 0),
      headers,
    };
    if (isAgeing) {
      return { ...base, show_value: showValue, value_type: valueType };
    }
    return {
      ...base,
      pur_from_date: filters.pur_from_date || null,
      pur_to_date: filters.pur_to_date || null,
      liquidation_type: liquidationType,
    };
  };

  const handleGenerate = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/${endpoint}/generate/`, {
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
        console.error(`${endpoint} generate error:`, err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/${endpoint}/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = isAgeing ? "StockAgeingReport.csv" : "SalesLiquidationReport.csv";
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
    <div style={{ display: "grid", gridTemplateColumns: "82px 1fr", alignItems: "center", gap: 4 }}>
      <label>{label}</label>
      <select className="mis-select" value={filters[key]} onChange={(e) => setField(key, e.target.value)}>
        <option value=""></option>
        {(items || []).map((it) => (
          <option key={it.Code} value={it.Code}>{it.Name}</option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="mis-container">
      <div className="mis-stmt-workspace" style={{ gridTemplateColumns: "620px 1fr" }}>
        {/* Left Filter & Header Panel */}
        <div className="mis-stmt-left">
          <div className="mis-group-box">
            <span className="mis-group-title">Filter Details</span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 125px", gap: 8 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 10px" }}>
                {!isAgeing && (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "82px 1fr", alignItems: "center", gap: 4 }}>
                      <label>Pur From Date</label>
                      <input type="date" className="mis-input" value={filters.pur_from_date} onChange={(e) => setField("pur_from_date", e.target.value)} />
                    </div>
                    {renderSel("Type", "type_code", cats.type)}
                    <div style={{ display: "grid", gridTemplateColumns: "82px 1fr", alignItems: "center", gap: 4 }}>
                      <label>Pur To Date</label>
                      <input type="date" className="mis-input" value={filters.pur_to_date} onChange={(e) => setField("pur_to_date", e.target.value)} />
                    </div>
                    {renderSel("Style", "style_code", cats.style)}
                  </>
                )}

                {renderSel("Location", "location_code", lookups.locations)}
                {isAgeing ? renderSel("Style", "style_code", cats.style) : renderSel("Pattern", "pattern_code", cats.pattern)}

                {renderSel("Company", "company_code", lookups.companies)}
                {isAgeing ? renderSel("Pattern", "pattern_code", cats.pattern) : renderSel("Color", "color_code", cats.color)}

                {renderSel("Item Type", "item_type_code", lookups.item_types)}
                {isAgeing ? renderSel("Color", "color_code", cats.color) : renderSel("Hsn Code", "hsn_code", cats.hsn_code)}

                {renderSel("Product Name", "product_code", lookups.products)}
                {isAgeing ? renderSel("Hsn Code", "hsn_code", cats.hsn_code) : renderSel("Floor", "floor_code", cats.floor)}

                {renderSel("Item Name", "item_code", lookups.items)}
                {isAgeing ? renderSel("Floor", "floor_code", cats.floor) : renderSel("Section", "section_code", cats.section)}

                {renderSel("Supplier", "supplier_code", lookups.suppliers)}
                {isAgeing ? renderSel("Section", "section_code", cats.section) : renderSel("Section Group", "section_group_code", cats.section_group)}

                {renderSel("TaxType", "tax_type_code", lookups.tax_types)}
                {isAgeing ? renderSel("Section Group", "section_group_code", cats.section_group) : renderSel("Size Order", "size_order_code", cats.size_order)}

                {renderSel("Brand", "brand_code", cats.brand)}
                {isAgeing && renderSel("Size Order", "size_order_code", cats.size_order)}

                {isAgeing && renderSel("Type", "type_code", cats.type)}
                <div style={{ display: "grid", gridTemplateColumns: "82px 1fr", alignItems: "center", gap: 4 }}>
                  <label>C.Qty From</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <input type="number" className="mis-input" value={filters.c_qty_from} onChange={(e) => setField("c_qty_from", e.target.value)} />
                    <span>To</span>
                    <input type="number" className="mis-input" value={filters.c_qty_to} onChange={(e) => setField("c_qty_to", e.target.value)} />
                  </div>
                </div>
              </div>

              {/* Right Mini Days Detail Table */}
              <div className="mis-group-box" style={{ marginTop: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                <span className="mis-group-title">Days Detail</span>
                <div className="mis-mini-grid" style={{ height: 185 }}>
                  <table className="mis-mini-table">
                    <thead>
                      <tr>
                        <th style={{ width: 22 }}></th>
                        <th>Days</th>
                      </tr>
                    </thead>
                    <tbody>
                      {daysList.map((dVal, idx) => (
                        <tr key={idx}>
                          <td className="mis-row-num">{idx + 1}</td>
                          <td>
                            <input
                              type="number"
                              min={1}
                              className="mis-date-input"
                              value={dVal}
                              onChange={(e) =>
                                setDaysList((prev) =>
                                  prev.map((x, i) => (i === idx ? Number(e.target.value) : x))
                                )
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <button
                    type="button"
                    className="mis-btn"
                    style={{ minWidth: 50, height: 20, fontSize: 10 }}
                    onClick={() => setDaysList((prev) => [...prev, (prev[prev.length - 1] || 30) + 30])}
                  >
                    + Add
                  </button>
                  {daysList.length > 1 && (
                    <button
                      type="button"
                      className="mis-btn"
                      style={{ minWidth: 50, height: 20, fontSize: 10 }}
                      onClick={() => setDaysList((prev) => prev.slice(0, -1))}
                    >
                      - Del
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Header Checkboxes */}
          <div className="mis-group-box">
            <span className="mis-group-title">Header</span>
            <div className="mis-stmt-checks" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
              {headerOptions.map((h) => (
                <label key={h} className="mis-label-ctrl" style={{ fontSize: 10 }}>
                  <input type="checkbox" checked={headers.includes(h)} onChange={() => toggleHeader(h)} />
                  {h}
                </label>
              ))}
            </div>
          </div>

          {/* Value / Liquidation Option Row */}
          {isAgeing ? (
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <label className="mis-label-ctrl" style={{ fontWeight: 600 }}>
                <input type="checkbox" checked={showValue} onChange={(e) => setShowValue(e.target.checked)} />
                Value
              </label>
              <div className="mis-radio-frame">
                {["Cost Price Value", "Sales Price Value"].map((vt) => (
                  <label key={vt} className="mis-label-ctrl">
                    <input type="radio" name="age_val_type" checked={valueType === vt} onChange={() => setValueType(vt)} />
                    {vt}
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontWeight: 600 }}>Liquidation Type</span>
              <div className="mis-radio-frame">
                {["Percentage", "Qty", "Both"].map((lt) => (
                  <label key={lt} className="mis-label-ctrl">
                    <input type="radio" name="liq_type" checked={liquidationType === lt} onChange={() => setLiquidationType(lt)} />
                    {lt}
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleGenerate} disabled={loading}>
              {loading ? "Loading..." : "Ok"}
            </button>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleExport}>
              Export CSV
            </button>
            <button type="button" className="mis-btn mis-btn-red" onClick={handleClose}>
              Close
            </button>
          </div>
        </div>

        {/* Right Grid */}
        <div className="mis-right-panel">
          <div className="mis-results-toolbar">
            <span>{title}</span>
            <span>Rows: {rows.length}</span>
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
                      Configure Filter Details, Days Detail, and click "Ok" to view {title}.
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
                .slice(0, 4)
                .map(([k, v]) => `${k}: ${fmtAmt(v)}`)
                .join("  |  ")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
