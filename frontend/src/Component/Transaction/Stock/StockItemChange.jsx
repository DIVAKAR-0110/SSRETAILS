// frontend/src/Component/Transaction/Stock/StockItemChange.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./StockItemChange.css";

const API_BASE = "http://localhost:8000";

export default function StockItemChange({ adminId, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);

  // Filtering Options
  const [selectedLocation, setSelectedLocation] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState(1);
  const [supplier, setSupplier] = useState("");
  const [product, setProduct] = useState("");
  const [item, setItem] = useState("");
  const [size, setSize] = useState("");

  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [brand, setBrand] = useState("");
  const [type, setType] = useState("");
  const [style, setStyle] = useState("");
  const [pattern, setPattern] = useState("");
  const [color, setColor] = useState("");

  const [entryNo, setEntryNo] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [floor, setFloor] = useState("");
  const [section, setSection] = useState("");
  const [sectionGroup, setSectionGroup] = useState("");
  const [designNo, setDesignNo] = useState("");

  const [applySelected, setApplySelected] = useState(false);
  const [fileName, setFileName] = useState("");
  const [items, setItems] = useState([]);

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleClose = onClose || onExit || (() => {});

  useEffect(() => {
    // 1. Locations
    axios.get(`${API_BASE}/locations/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLocations(data);
        if (data.length > 0) setSelectedLocation(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading locations:", err));

    // 2. Companies
    axios.get(`${API_BASE}/company/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setCompanies(data);
        if (data.length > 0) setSelectedCompany(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading companies:", err));
  }, []);

  const handleQueryItems = () => {
    axios.get(`${API_BASE}/api/stock-item-change/query-items/`, {
      params: { product_code: product }
    })
      .then((res) => {
        if (res.data?.success && res.data?.items) {
          setItems(res.data.items);
          setStatusMsg(`Loaded ${res.data.items.length} items for category reclassification.`);
          setIsSuccess(true);
        }
      })
      .catch((err) => console.error("Query items error:", err));
  };

  const handleSave = () => {
    if (items.length === 0) {
      setStatusMsg("Please query or add items first.");
      setIsSuccess(false);
      return;
    }
    setLoading(true);
    setStatusMsg("");

    const payload = {
      location_code: parseInt(selectedLocation) || 1,
      company_code: parseInt(selectedCompany) || 1,
      entry_date: entryDate,
      items: items.map((it) => ({
        barcode: it.barcode,
        product_code: parseInt(it.product_code) || 1,
        item_code: parseInt(it.item_code) || 1,
        brand_code: parseInt(it.brand_code) || 0,
        type_code: parseInt(it.type_code) || 0,
        style_code: parseInt(it.style_code) || 0,
        pattern_code: parseInt(it.pattern_code) || 0,
        color_code: parseInt(it.color_code) || 0,
        hsn_code: parseInt(it.hsn_code) || 0,
        floor_code: parseInt(it.floor_code) || 0,
        section_code: parseInt(it.section_code) || 0,
      }))
    };

    axios.post(`${API_BASE}/api/stock-item-change/save-item-change/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setItems([]);
        }
      })
      .catch((err) => {
        setStatusMsg("Error updating items: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="sic-root">
      <fieldset className="sic-fieldset">
        <legend className="sic-legend">Filtering Options</legend>

        {statusMsg && (
          <div className={`sic-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        <div className="sic-filter-columns">
          {/* Column 1 */}
          <div className="sic-col">
            <div className="sic-field-row">
              <label>Location</label>
              <select
                className="sic-select"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
              >
                {locations.map((loc) => (
                  <option key={loc.id || loc.code} value={loc.id || loc.code}>
                    {loc.name || loc.loc_name || "KOLLEGAL"}
                  </option>
                ))}
              </select>
            </div>
            <div className="sic-field-row">
              <label>Company</label>
              <select
                className="sic-select"
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
              >
                {companies.map((c) => (
                  <option key={c.id || c.code} value={c.id || c.code}>
                    {c.name || c.comp_name || "SRI GANESHAA SILKS"}
                  </option>
                ))}
              </select>
            </div>
            <div className="sic-field-row">
              <label>Supplier</label>
              <select className="sic-select" value={supplier} onChange={(e) => setSupplier(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Product</label>
              <select className="sic-select" value={product} onChange={(e) => setProduct(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Item</label>
              <select className="sic-select" value={item} onChange={(e) => setItem(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Size</label>
              <select className="sic-select" value={size} onChange={(e) => setSize(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
          </div>

          {/* Column 2 */}
          <div className="sic-col">
            <div className="sic-field-row">
              <label>EntryDate</label>
              <input
                type="date"
                className="sic-input"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
            <div className="sic-field-row">
              <label>Brand</label>
              <select className="sic-select" value={brand} onChange={(e) => setBrand(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Type</label>
              <select className="sic-select" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Style</label>
              <select className="sic-select" value={style} onChange={(e) => setStyle(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Pattern</label>
              <select className="sic-select" value={pattern} onChange={(e) => setPattern(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Color</label>
              <select className="sic-select" value={color} onChange={(e) => setColor(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
          </div>

          {/* Column 3 */}
          <div className="sic-col">
            <div className="sic-field-row">
              <label>EntryNo</label>
              <input
                type="text"
                className="sic-input"
                value={entryNo}
                onChange={(e) => setEntryNo(e.target.value)}
              />
            </div>
            <div className="sic-field-row">
              <label>Hsn Code</label>
              <select className="sic-select" value={hsnCode} onChange={(e) => setHsnCode(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Floor</label>
              <select className="sic-select" value={floor} onChange={(e) => setFloor(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Section</label>
              <select className="sic-select" value={section} onChange={(e) => setSection(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Section Group</label>
              <select className="sic-select" value={sectionGroup} onChange={(e) => setSectionGroup(e.target.value)}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="sic-field-row">
              <label>Designno</label>
              <input
                type="text"
                className="sic-input"
                value={designNo}
                onChange={(e) => setDesignNo(e.target.value)}
              />
            </div>
          </div>

          {/* Column 4: Action */}
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="sic-btn sic-btn-submit"
              onClick={handleQueryItems}
              style={{ width: "90px", height: "30px" }}
            >
              Submit
            </button>
          </div>
        </div>

        {/* Apply / Load Toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "10px" }}>
          <label style={{ fontWeight: "600", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={applySelected}
              onChange={(e) => setApplySelected(e.target.checked)}
            />{" "}
            Apply Selected Categories To Grid
          </label>

          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginLeft: "16px" }}>
            <label style={{ fontWeight: "600" }}>File Name</label>
            <input
              type="text"
              className="sic-input"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              style={{ width: "220px" }}
            />
            <button type="button" className="sic-btn">...</button>
            <button type="button" className="sic-btn" onClick={handleQueryItems}>Load</button>
          </div>
        </div>
      </fieldset>

      {/* Item Details Grid */}
      <fieldset className="sic-fieldset" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <legend className="sic-legend">Item Details</legend>

        <div className="sic-table-container">
          <table className="sic-table">
            <thead>
              <tr>
                <th style={{ width: "40px" }}>#</th>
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
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={12} style={{ textAlign: "center", color: "#888", padding: "16px" }}>
                    No items loaded. Select filters above and click 'Submit' or 'Load'.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>{it.barcode}</td>
                    <td>{it.product_code}</td>
                    <td>{it.item_code}</td>
                    <td>{it.brand_code}</td>
                    <td>{it.type_code}</td>
                    <td>{it.style_code}</td>
                    <td>{it.pattern_code}</td>
                    <td>{it.color_code}</td>
                    <td>{it.hsn_code}</td>
                    <td>{it.floor_code}</td>
                    <td>{it.section_code}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="sic-footer-bar">
          <button
            type="button"
            className="sic-btn sic-btn-ok"
            onClick={handleSave}
            disabled={loading}
          >
            💾 {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="sic-btn sic-btn-close" onClick={handleClose}>
            ✕ Close
          </button>
        </div>
      </fieldset>
    </div>
  );
}
