// frontend/src/Component/Transaction/Stock/StockCheck.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./StockCheck.css";

const API_BASE = "http://localhost:8000";

export default function StockCheck({ adminId, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);

  const [selectedLocation, setSelectedLocation] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState(1);
  const [entryNo, setEntryNo] = useState("");
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [isUpdate, setIsUpdate] = useState(false);
  const [fileName, setFileName] = useState("");

  // 12 Filter Categories
  const [filterProduct, setFilterProduct] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterColor, setFilterColor] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterItem, setFilterItem] = useState("");
  const [filterStyle, setFilterStyle] = useState("");
  const [filterHsn, setFilterHsn] = useState("");
  const [filterSectionGroup, setFilterSectionGroup] = useState("");
  const [filterBrand, setFilterBrand] = useState("");
  const [filterPattern, setFilterPattern] = useState("");
  const [filterFloor, setFilterFloor] = useState("");
  const [filterSizeOrder, setFilterSizeOrder] = useState("");

  // Barcode & Items
  const [barcodeInput, setBarcodeInput] = useState("");
  const [items, setItems] = useState([]);
  const [reason, setReason] = useState("");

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

    // 3. Next Entry No
    fetchNextEntryNo(1);
  }, []);

  const fetchNextEntryNo = (loc) => {
    axios.get(`${API_BASE}/api/stock-check/next-entry-no/`, {
      params: { location_code: loc }
    })
      .then((res) => {
        if (res.data?.next_entry_no) setEntryNo(res.data.next_entry_no);
      })
      .catch((err) => console.error("Error fetching entry no:", err));
  };

  const handleAddBarcode = () => {
    if (!barcodeInput.trim()) return;
    axios.get(`${API_BASE}/api/stock-check/lookup-barcode/`, {
      params: { barcode: barcodeInput.trim(), location_code: selectedLocation }
    })
      .then((res) => {
        if (res.data?.success && res.data?.item) {
          const it = res.data.item;
          setItems((prev) => [
            ...prev,
            {
              barcode: it.barcode,
              particulars: it.particulars,
              stock_qty: it.stock_qty || 10,
              add_qty: 1,
            }
          ]);
          setBarcodeInput("");
        }
      })
      .catch((err) => console.error("Barcode lookup error:", err));
  };

  const handleFilterSearch = () => {
    axios.get(`${API_BASE}/api/stock-check/filter-items/`, {
      params: { product: filterProduct, item: filterItem, brand: filterBrand }
    })
      .then((res) => {
        if (res.data?.success && res.data?.items) {
          setItems(res.data.items);
          setStatusMsg(`Loaded ${res.data.items.length} items from filter.`);
          setIsSuccess(true);
        }
      })
      .catch((err) => console.error("Filter search error:", err));
  };

  const handleItemQtyChange = (idx, val) => {
    const updated = [...items];
    updated[idx].add_qty = parseFloat(val) || 0;
    setItems(updated);
  };

  const totalAddQty = items.reduce((acc, it) => acc + (parseFloat(it.add_qty) || 0), 0);

  const handleSave = () => {
    if (items.length === 0) {
      setStatusMsg("Please add at least one line item.");
      setIsSuccess(false);
      return;
    }
    setLoading(true);
    setStatusMsg("");

    const payload = {
      location_code: parseInt(selectedLocation) || 1,
      company_code: parseInt(selectedCompany) || 1,
      entry_date: entryDate,
      reason: reason,
      is_update: isUpdate,
      items: items.map((it) => ({
        barcode: it.barcode,
        stock_qty: parseFloat(it.stock_qty) || 0,
        add_qty: parseFloat(it.add_qty) || 0,
      }))
    };

    axios.post(`${API_BASE}/api/stock-check/save-stock-check/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setItems([]);
          fetchNextEntryNo(selectedLocation);
        }
      })
      .catch((err) => {
        setStatusMsg("Error saving stock check: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="sc-root">
      {/* Option Fieldset */}
      <fieldset className="sc-fieldset">
        <legend className="sc-legend">Option</legend>

        {statusMsg && (
          <div className={`sc-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        <div className="sc-form-row">
          <div className="sc-field-group">
            <label>Location</label>
            <select
              className="sc-select"
              value={selectedLocation}
              onChange={(e) => {
                setSelectedLocation(e.target.value);
                fetchNextEntryNo(e.target.value);
              }}
              style={{ width: "160px" }}
            >
              {locations.map((loc) => (
                <option key={loc.id || loc.code} value={loc.id || loc.code}>
                  {loc.name || loc.loc_name || "KOLLEGAL"}
                </option>
              ))}
            </select>
          </div>

          <div className="sc-field-group">
            <label>Company</label>
            <select
              className="sc-select"
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              style={{ width: "160px" }}
            >
              {companies.map((c) => (
                <option key={c.id || c.code} value={c.id || c.code}>
                  {c.name || c.comp_name || "SRI GANESHAA SILKS"}
                </option>
              ))}
            </select>
          </div>

          <div className="sc-field-group">
            <label>Entry No.</label>
            <input
              type="text"
              className="sc-input"
              value={entryNo}
              readOnly
              style={{ width: "100px", backgroundColor: "#f0ede6" }}
            />
          </div>

          <div className="sc-field-group">
            <label>Entry Date</label>
            <input
              type="date"
              className="sc-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              style={{ width: "110px" }}
            />
          </div>
        </div>

        <div className="sc-form-row">
          <label style={{ fontWeight: "600", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={isUpdate}
              onChange={(e) => setIsUpdate(e.target.checked)}
            />{" "}
            Update
          </label>

          <div className="sc-field-group" style={{ marginLeft: "12px" }}>
            <label>FileName</label>
            <input
              type="text"
              className="sc-input"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              style={{ width: "240px" }}
            />
            <button type="button" className="sc-btn">...</button>
            <button type="button" className="sc-btn" onClick={handleFilterSearch}>Load</button>
          </div>
        </div>
      </fieldset>

      {/* Filtering Condition Fieldset */}
      <fieldset className="sc-fieldset">
        <legend className="sc-legend">Filtering Condition</legend>
        <div className="sc-filter-grid">
          <div className="sc-field-group">
            <label>Product</label>
            <select className="sc-select" value={filterProduct} onChange={(e) => setFilterProduct(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sc-field-group">
            <label>Type</label>
            <select className="sc-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sc-field-group">
            <label>Color</label>
            <select className="sc-select" value={filterColor} onChange={(e) => setFilterColor(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sc-field-group">
            <label>Section</label>
            <select className="sc-select" value={filterSection} onChange={(e) => setFilterSection(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>

          <div className="sc-field-group">
            <label>Item</label>
            <select className="sc-select" value={filterItem} onChange={(e) => setFilterItem(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sc-field-group">
            <label>Style</label>
            <select className="sc-select" value={filterStyle} onChange={(e) => setFilterStyle(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sc-field-group">
            <label>Hsn Code</label>
            <select className="sc-select" value={filterHsn} onChange={(e) => setFilterHsn(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sc-field-group">
            <label>Section Group</label>
            <select className="sc-select" value={filterSectionGroup} onChange={(e) => setFilterSectionGroup(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>

          <div className="sc-field-group">
            <label>Brand</label>
            <select className="sc-select" value={filterBrand} onChange={(e) => setFilterBrand(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sc-field-group">
            <label>Pattern</label>
            <select className="sc-select" value={filterPattern} onChange={(e) => setFilterPattern(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sc-field-group">
            <label>Floor</label>
            <select className="sc-select" value={filterFloor} onChange={(e) => setFilterFloor(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="sc-field-group">
            <label>Size Order</label>
            <select className="sc-select" value={filterSizeOrder} onChange={(e) => setFilterSizeOrder(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
        </div>
      </fieldset>

      {/* Stock Details Grid */}
      <fieldset className="sc-fieldset" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <legend className="sc-legend">Stock Details</legend>

        <div className="sc-form-row">
          <div className="sc-field-group">
            <label>Scan Barcode</label>
            <input
              type="text"
              className="sc-input"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddBarcode();
              }}
              placeholder="Enter barcode & press Enter"
              style={{ width: "200px" }}
            />
            <button type="button" className="sc-btn" onClick={handleAddBarcode}>Add</button>
          </div>
        </div>

        <div className="sc-table-container">
          <table className="sc-table">
            <thead>
              <tr>
                <th style={{ width: "40px" }}>#</th>
                <th>Barcode</th>
                <th>Particulars</th>
                <th style={{ width: "100px", textAlign: "right" }}>Stock Qty</th>
                <th style={{ width: "100px", textAlign: "right" }}>Add Qty</th>
                <th style={{ width: "60px", textAlign: "center" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "#888", padding: "16px" }}>
                    No items in stock check list. Scan a barcode above or click Load.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>{it.barcode}</td>
                    <td>{it.particulars}</td>
                    <td style={{ textAlign: "right" }}>{it.stock_qty}</td>
                    <td>
                      <input
                        type="number"
                        className="sc-input"
                        value={it.add_qty}
                        onChange={(e) => handleItemQtyChange(idx, e.target.value)}
                        style={{ width: "70px", textAlign: "right" }}
                      />
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        className="sc-btn sc-btn-close"
                        onClick={() => setItems(items.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {items.length > 0 && (
              <tfoot>
                <tr style={{ background: "#f0ede6", fontWeight: "700" }}>
                  <td colSpan={4} style={{ textAlign: "right" }}>TOTAL:</td>
                  <td style={{ textAlign: "right" }}>{totalAddQty}</td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Reason */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
          <label style={{ fontWeight: "600", width: "60px" }}>Reason</label>
          <input
            type="text"
            className="sc-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{ flex: 1 }}
          />
        </div>

        {/* Bottom Actions */}
        <div className="sc-footer-bar">
          <div></div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="sc-btn sc-btn-ok"
              onClick={handleSave}
              disabled={loading}
            >
              💾 {loading ? "Saving..." : "OK"}
            </button>
            <button type="button" className="sc-btn sc-btn-close" onClick={handleClose}>
              ✕ Close
            </button>
          </div>
        </div>
      </fieldset>
    </div>
  );
}
