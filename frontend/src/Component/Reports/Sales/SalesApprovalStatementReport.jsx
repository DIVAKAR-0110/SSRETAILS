// frontend/src/Component/Reports/Sales/SalesApprovalStatementReport.jsx
import React, { useState, useEffect } from "react";
import "./SalesApprovalStatementReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SalesApprovalStatementReport({ adminId, onClose, onExit }) {
  // Left Column Filters
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [itemType, setItemType] = useState("");
  const [product, setProduct] = useState("");
  const [item, setItem] = useState("");
  const [company, setCompany] = useState("");
  const [supplier, setSupplier] = useState("");
  const [taxType, setTaxType] = useState("");
  const [brand, setBrand] = useState("");
  const [type, setType] = useState("");
  const [style, setStyle] = useState("");

  // Right Column Filters
  const [toDate, setToDate] = useState("2025-08-02");
  const [pattern, setPattern] = useState("");
  const [color, setColor] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [floor, setFloor] = useState("");
  const [section, setSection] = useState("");
  const [sectionGroup, setSectionGroup] = useState("");
  const [sizeOrder, setSizeOrder] = useState("");
  const [purchaseType] = useState(""); // disabled
  const [purRangeFrom, setPurRangeFrom] = useState("");
  const [purRangeTo, setPurRangeTo] = useState("");

  // 26 Header Checkboxes
  const [headers, setHeaders] = useState({
    barcode: false,
    item: false,
    product: false,
    brand: false,
    type: false,
    style: false,
    pattern: false,
    color: false,
    hsn_code: false,
    floor: false,
    section: false,
    section_group: false,
    size_order: false,
    cost: false,
    mrp: false,
    supplier: false,
    design_no: false,
    avg_rate: false,
    avg_cost: false,
    employee: false,
    app_qty: false,
    app_amount: false,
    ret_qty: false,
    ret_amount: false,
    net_qty: true, // Default checked
    net_amount: true, // Default checked
  });

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [viewGenerated, setViewGenerated] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/locations/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLocations(data);
      })
      .catch(() => {});
  }, []);

  const toggleHeader = (key) => {
    setHeaders((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleGenerateStatement = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/sales/approval/statement/generate-statement/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        item_type_code: itemType || 0,
        product_code: product || 0,
        item_code: item || 0,
        company_code: company || 0,
        supplier_code: supplier || 0,
        tax_type_code: taxType || 0,
        brand_code: brand || 0,
        type_code: type || 0,
        style_code: style || 0,
        pattern_code: pattern || 0,
        color_code: color || 0,
        hsn_code: hsnCode || 0,
        floor_code: floor || 0,
        section_code: section || 0,
        section_group_code: sectionGroup || 0,
        size_order_code: sizeOrder || 0,
        pur_range_from: purRangeFrom,
        pur_range_to: purRangeTo,
        headers: headers,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
        } else {
          setRows(data.rows || []);
          setSummary(data.summary || null);
          setViewGenerated(true);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(`Failed to generate statement: ${err.message}`);
      });
  };

  const handlePrint = () => {
    if (!viewGenerated) {
      handleGenerateStatement();
    }
    window.print();
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="statement-rpt-container">
      <div className="statement-main-panel">
        <div className="statement-main-title">STATEMENT REPORT</div>

        {/* Top Box: FILTER */}
        <div className="statement-box">
          <div className="statement-box-title">FILTER</div>
          <div className="statement-two-cols">
            {/* Left Column */}
            <div className="statement-col">
              <div className="statement-field">
                <span className="statement-label">From Date</span>
                <input
                  type="date"
                  className="statement-input"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>

              <div className="statement-field">
                <span className="statement-label">Location</span>
                <select
                  className="statement-select"
                  value={locationCode}
                  onChange={(e) => setLocationCode(Number(e.target.value))}
                >
                  {locations.map((loc) => (
                    <option key={loc.LocationCode || loc.id} value={loc.LocationCode || loc.id}>
                      {loc.LocationName || loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Item Type</span>
                <select className="statement-select" value={itemType} onChange={(e) => setItemType(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="1">READYMADE</option>
                  <option value="2">TEXTILE</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Product</span>
                <select className="statement-select" value={product} onChange={(e) => setProduct(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="1">SAREE</option>
                  <option value="2">SHIRT</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Item</span>
                <select className="statement-select" value={item} onChange={(e) => setItem(e.target.value)}>
                  <option value="">[ALL]</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Company</span>
                <select className="statement-select" value={company} onChange={(e) => setCompany(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="1">SRI GANESHAA SILKS</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Supplier</span>
                <select className="statement-select" value={supplier} onChange={(e) => setSupplier(e.target.value)}>
                  <option value="">[ALL]</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Tax Type</span>
                <select className="statement-select" value={taxType} onChange={(e) => setTaxType(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="1">GST 5%</option>
                  <option value="2">GST 12%</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Brand</span>
                <select className="statement-select" value={brand} onChange={(e) => setBrand(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="1">YELLOW BERRY</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Type</span>
                <select className="statement-select" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">[ALL]</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Style</span>
                <select className="statement-select" value={style} onChange={(e) => setStyle(e.target.value)}>
                  <option value="">[ALL]</option>
                </select>
              </div>
            </div>

            {/* Right Column */}
            <div className="statement-col">
              <div className="statement-field">
                <span className="statement-label">To Date</span>
                <input
                  type="date"
                  className="statement-input"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>

              <div className="statement-field">
                <span className="statement-label">Pattern</span>
                <select className="statement-select" value={pattern} onChange={(e) => setPattern(e.target.value)}>
                  <option value="">[ALL]</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Color</span>
                <select className="statement-select" value={color} onChange={(e) => setColor(e.target.value)}>
                  <option value="">[ALL]</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Hsn Code</span>
                <select className="statement-select" value={hsnCode} onChange={(e) => setHsnCode(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="1">620429</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Floor</span>
                <select className="statement-select" value={floor} onChange={(e) => setFloor(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="1">GROUND</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Section</span>
                <select className="statement-select" value={section} onChange={(e) => setSection(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="1">GIRLS WEAR</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Section Group</span>
                <select className="statement-select" value={sectionGroup} onChange={(e) => setSectionGroup(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="1">READYMADE</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Size Order</span>
                <select className="statement-select" value={sizeOrder} onChange={(e) => setSizeOrder(e.target.value)}>
                  <option value="">[ALL]</option>
                  <option value="186">27X27</option>
                </select>
              </div>

              <div className="statement-field">
                <span className="statement-label">Purchase Type</span>
                <select className="statement-select" value={purchaseType} disabled>
                  <option value="">[DEFAULT]</option>
                </select>
              </div>

              <div className="statement-field-range">
                <span className="statement-label">Pur Range</span>
                <input
                  type="text"
                  className="statement-input"
                  placeholder="From"
                  value={purRangeFrom}
                  onChange={(e) => setPurRangeFrom(e.target.value)}
                />
                <span style={{ fontSize: "11px", color: "#666" }}>To</span>
                <input
                  type="text"
                  className="statement-input"
                  placeholder="To"
                  value={purRangeTo}
                  onChange={(e) => setPurRangeTo(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Box: HEADER Matrix */}
        <div className="statement-box">
          <div className="statement-box-title">HEADER</div>
          <div className="statement-checkbox-matrix">
            {/* Row 1 */}
            <div className="statement-check-row">
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.barcode} onChange={() => toggleHeader("barcode")} /> Barcode
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.item} onChange={() => toggleHeader("item")} /> Item
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.product} onChange={() => toggleHeader("product")} /> Product
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.brand} onChange={() => toggleHeader("brand")} /> Brand
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.type} onChange={() => toggleHeader("type")} /> Type
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.style} onChange={() => toggleHeader("style")} /> Style
              </label>
            </div>

            {/* Row 2 */}
            <div className="statement-check-row">
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.pattern} onChange={() => toggleHeader("pattern")} /> Pattern
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.color} onChange={() => toggleHeader("color")} /> Color
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.hsn_code} onChange={() => toggleHeader("hsn_code")} /> Hsn Code
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.floor} onChange={() => toggleHeader("floor")} /> Floor
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.section} onChange={() => toggleHeader("section")} /> Section
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.section_group} onChange={() => toggleHeader("section_group")} /> Section Group
              </label>
            </div>

            {/* Row 3 */}
            <div className="statement-check-row">
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.size_order} onChange={() => toggleHeader("size_order")} /> Size Order
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.cost} onChange={() => toggleHeader("cost")} /> Cost
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.mrp} onChange={() => toggleHeader("mrp")} /> MRP
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.supplier} onChange={() => toggleHeader("supplier")} /> Supplier
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.design_no} onChange={() => toggleHeader("design_no")} /> Design No
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.avg_rate} onChange={() => toggleHeader("avg_rate")} /> Avg Rate
              </label>
            </div>

            {/* Row 4 */}
            <div className="statement-check-row">
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.avg_cost} onChange={() => toggleHeader("avg_cost")} /> Avg Cost
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.employee} onChange={() => toggleHeader("employee")} /> Employee
              </label>
              <div></div>
              <div></div>
              <div></div>
              <div></div>
            </div>

            {/* Row 5 */}
            <div className="statement-check-row">
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.app_qty} onChange={() => toggleHeader("app_qty")} /> App Qty
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.app_amount} onChange={() => toggleHeader("app_amount")} /> App Amount
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.ret_qty} onChange={() => toggleHeader("ret_qty")} /> Ret Qty
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.ret_amount} onChange={() => toggleHeader("ret_amount")} /> Ret Amount
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.net_qty} onChange={() => toggleHeader("net_qty")} /> Net Qty
              </label>
              <label className="statement-check-label">
                <input type="checkbox" checked={headers.net_amount} onChange={() => toggleHeader("net_amount")} /> Net Amount
              </label>
            </div>
          </div>

          <div className="statement-actions">
            <button
              type="button"
              className="statement-btn statement-btn-print"
              onClick={handleGenerateStatement}
              disabled={loading}
            >
              {loading ? "Generating..." : "Print View"}
            </button>
            <button
              type="button"
              className="statement-btn statement-btn-close"
              onClick={handleClose}
            >
              Close
            </button>
          </div>
        </div>

        {/* Statement Output Results */}
        {viewGenerated && (
          <div className="statement-result-table-box">
            <table className="statement-result-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Barcode</th>
                  <th>Description</th>
                  <th>Item Type</th>
                  <th>Brand</th>
                  <th>Hsn Code</th>
                  <th>Floor</th>
                  <th>Section</th>
                  <th style={{ textAlign: "right" }}>App Qty</th>
                  <th style={{ textAlign: "right" }}>App Amt</th>
                  <th style={{ textAlign: "right" }}>Ret Qty</th>
                  <th style={{ textAlign: "right" }}>Ret Amt</th>
                  <th style={{ textAlign: "right" }}>Net Qty</th>
                  <th style={{ textAlign: "right" }}>Net Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.length > 0 ? (
                  rows.map((r, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{r.barcode}</td>
                      <td>{r.description}</td>
                      <td>{r.item_type || "-"}</td>
                      <td>{r.brand || "-"}</td>
                      <td>{r.hsn_code || "-"}</td>
                      <td>{r.floor || "-"}</td>
                      <td>{r.section || "-"}</td>
                      <td style={{ textAlign: "right" }}>{r.app_qty}</td>
                      <td style={{ textAlign: "right" }}>{Number(r.app_amount).toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{r.ret_qty}</td>
                      <td style={{ textAlign: "right" }}>{Number(r.ret_amount).toFixed(2)}</td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>{r.net_qty}</td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>{Number(r.net_amount).toFixed(2)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={14} style={{ textAlign: "center", padding: "20px", color: "#888" }}>
                      No records matched the filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
