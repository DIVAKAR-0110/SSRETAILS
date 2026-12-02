import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReport.css";

const API_BASE = "http://localhost:8000/api/reports/purchase/purchase-statement";

export default function PurchaseStatementReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("02/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");

  // Dropdowns
  const [pattern, setPattern] = useState("");
  const [itemType, setItemType] = useState("");
  const [color, setColor] = useState("");
  const [product, setProduct] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [item, setItem] = useState("");
  const [floor, setFloor] = useState("");
  const [company, setCompany] = useState("");
  const [section, setSection] = useState("");
  const [supplier, setSupplier] = useState("");
  const [sectionGroup, setSectionGroup] = useState("");
  const [taxType, setTaxType] = useState("");
  const [sizeOrder, setSizeOrder] = useState("");
  const [brand, setBrand] = useState("");
  const [type, setType] = useState("");
  const [purRangeFrom, setPurRangeFrom] = useState("");
  const [purRangeTo, setPurRangeTo] = useState("");
  const [style, setStyle] = useState("");

  // Header Checkboxes (Image 8)
  const [headers, setHeaders] = useState({
    Barcode: false,
    Item: false,
    Product: false,
    Brand: false,
    Type: false,
    Style: false,
    Pattern: false,
    Color: false,
    HsnCode: false,
    Floor: false,
    Section: false,
    SectionGroup: false,
    SizeOrder: false,
    Cost: false,
    MRP: false,
    Supplier: false,
    DesignNo: false,
    AvgRate: false,
    AvgCost: false,
    Employee: false,
    PurQty: false,
    PurAmount: false,
    RetQty: false,
    RetAmount: false,
    NetQty: true,
    NetAmount: true,
  });

  const toggleHeader = (k) => {
    setHeaders((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  return (
    <div className="pur-root">
      <div className="pur-filter-box" style={{ padding: "12px 18px" }}>
        <div className="pur-box-header" style={{ fontSize: "11px", marginBottom: "10px" }}>
          STATEMENT REPORT
        </div>

        {/* Group 1: FILTER */}
        <fieldset style={{ border: "1px solid #d5cebf", padding: "10px", borderRadius: "3px", marginBottom: "12px" }}>
          <legend style={{ fontWeight: 600, color: "#333", fontSize: "10px" }}>FILTER</legend>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "6px 20px" }}>
            <div className="pur-col">
              <label>From Date</label>
              <input type="text" className="pur-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="pur-col">
              <label>To Date</label>
              <input type="text" className="pur-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>

            <div className="pur-col">
              <label>Location</label>
              <select className="pur-select" value={location} onChange={(e) => setLocation(e.target.value)}>
                <option value="KOLLEGAL">KOLLEGAL</option>
              </select>
            </div>
            <div className="pur-col">
              <label>Pattern</label>
              <select className="pur-select" value={pattern} onChange={(e) => setPattern(e.target.value)}><option value="">[SELECT]</option></select>
            </div>

            <div className="pur-col">
              <label>Item Type</label>
              <select className="pur-select" value={itemType} onChange={(e) => setItemType(e.target.value)}><option value="">[SELECT]</option></select>
            </div>
            <div className="pur-col">
              <label>Color</label>
              <select className="pur-select" value={color} onChange={(e) => setColor(e.target.value)}><option value="">[SELECT]</option></select>
            </div>

            <div className="pur-col">
              <label>Product</label>
              <select className="pur-select" value={product} onChange={(e) => setProduct(e.target.value)}><option value="">[SELECT]</option></select>
            </div>
            <div className="pur-col">
              <label>Hsn Code</label>
              <select className="pur-select" value={hsnCode} onChange={(e) => setHsnCode(e.target.value)}><option value="">[SELECT]</option></select>
            </div>

            <div className="pur-col">
              <label>Item</label>
              <select className="pur-select" value={item} onChange={(e) => setItem(e.target.value)}><option value="">[SELECT]</option></select>
            </div>
            <div className="pur-col">
              <label>Floor</label>
              <select className="pur-select" value={floor} onChange={(e) => setFloor(e.target.value)}><option value="">[SELECT]</option></select>
            </div>

            <div className="pur-col">
              <label>Company</label>
              <select className="pur-select" value={company} onChange={(e) => setCompany(e.target.value)}><option value="">[SELECT]</option></select>
            </div>
            <div className="pur-col">
              <label>Section</label>
              <select className="pur-select" value={section} onChange={(e) => setSection(e.target.value)}><option value="">[SELECT]</option></select>
            </div>

            <div className="pur-col">
              <label>Supplier</label>
              <select className="pur-select" value={supplier} onChange={(e) => setSupplier(e.target.value)}><option value="">[SELECT]</option></select>
            </div>
            <div className="pur-col">
              <label>Section Group</label>
              <select className="pur-select" value={sectionGroup} onChange={(e) => setSectionGroup(e.target.value)}><option value="">[SELECT]</option></select>
            </div>

            <div className="pur-col">
              <label>Tax Type</label>
              <select className="pur-select" value={taxType} onChange={(e) => setTaxType(e.target.value)}><option value="">[SELECT]</option></select>
            </div>
            <div className="pur-col">
              <label>Size Order</label>
              <select className="pur-select" value={sizeOrder} onChange={(e) => setSizeOrder(e.target.value)}><option value="">[SELECT]</option></select>
            </div>

            <div className="pur-col">
              <label>Brand</label>
              <select className="pur-select" value={brand} onChange={(e) => setBrand(e.target.value)}><option value="">[SELECT]</option></select>
            </div>
            <div className="pur-col">
              <label>Purchase Type</label>
              <select className="pur-select" disabled><option value="">[SELECT]</option></select>
            </div>

            <div className="pur-col">
              <label>Type</label>
              <select className="pur-select" value={type} onChange={(e) => setType(e.target.value)}><option value="">[SELECT]</option></select>
            </div>
            <div className="pur-col">
              <label>Pur Range</label>
              <input type="text" className="pur-input" style={{ width: "60px" }} value={purRangeFrom} onChange={(e) => setPurRangeFrom(e.target.value)} />
              <span>To</span>
              <input type="text" className="pur-input" style={{ width: "60px" }} value={purRangeTo} onChange={(e) => setPurRangeTo(e.target.value)} />
            </div>

            <div className="pur-col">
              <label>Style</label>
              <select className="pur-select" value={style} onChange={(e) => setStyle(e.target.value)}><option value="">[SELECT]</option></select>
            </div>
          </div>
        </fieldset>

        {/* Group 2: HEADER */}
        <fieldset style={{ border: "1px solid #d5cebf", padding: "10px", borderRadius: "3px", marginBottom: "12px" }}>
          <legend style={{ fontWeight: 600, color: "#333", fontSize: "10px" }}>HEADER</legend>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "8px 12px" }}>
            {Object.keys(headers).map((h) => (
              <label key={h} className="pur-chk">
                <input type="checkbox" checked={headers[h]} onChange={() => toggleHeader(h)} />
                {h}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Buttons */}
        <div className="pur-actions">
          <button className="pur-btn pur-btn-tan" onClick={() => window.print()}>
            Print View
          </button>
          <button className="pur-btn pur-btn-red" onClick={onClose || onExit}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
