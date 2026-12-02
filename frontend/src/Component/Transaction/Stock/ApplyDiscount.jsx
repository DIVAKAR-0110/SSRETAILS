// frontend/src/Component/Transaction/Stock/ApplyDiscount.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./ApplyDiscount.css";

const API_BASE = "http://localhost:8000";

export default function ApplyDiscount({ adminId, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [selectedLocation, setSelectedLocation] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState(1);
  const [selectedSupplier, setSelectedSupplier] = useState(1);

  // Radio Options
  const [applyOption, setApplyOption] = useState("Discount"); // "Discount", "Star Item"
  const [applyType, setApplyType] = useState("Item Code");   // "Item Code", "Others"
  const [itemCode, setItemCode] = useState("");
  const [entryNo, setEntryNo] = useState("");
  const [entryDate, setEntryDate] = useState("2025-08-02");

  // Ranges
  const [includePurDate, setIncludePurDate] = useState(false);
  const [purDateFrom, setPurDateFrom] = useState("2025-08-02");
  const [purDateTo, setPurDateTo] = useState("2025-08-02");
  const [salesRangeFrom, setSalesRangeFrom] = useState("0.00");
  const [salesRangeTo, setSalesRangeTo] = useState("0.00");
  const [discPercFrom, setDiscPercFrom] = useState("0.00");
  const [discPercTo, setDiscPercTo] = useState("0.00");
  const [starValueFrom, setStarValueFrom] = useState("");
  const [starValueTo, setStarValueTo] = useState("");
  const [designNo, setDesignNo] = useState("");

  // Right Panel Controls
  const [applyDiscCheck, setApplyDiscCheck] = useState(false);
  const [applyStarCheck, setApplyStarCheck] = useState(false);
  const [targetDiscPerc, setTargetDiscPerc] = useState("0.00");
  const [targetDiscAmt, setTargetDiscAmt] = useState("0.00");
  const [includePurchase, setIncludePurchase] = useState(false);
  const [targetFixedDiscPerc, setTargetFixedDiscPerc] = useState("0.00");
  const [targetFixedDiscAmt, setTargetFixedDiscAmt] = useState("0.00");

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

    // 3. Suppliers
    axios.get(`${API_BASE}/suppliers/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setSuppliers(data);
        if (data.length > 0) setSelectedSupplier(data[0].id || data[0].SupplierCode || 1);
      })
      .catch((err) => console.error("Error loading suppliers:", err));

    // 4. Next Entry No
    fetchNextEntryNo(1);
  }, []);

  const fetchNextEntryNo = (loc) => {
    axios.get(`${API_BASE}/api/apply-discount/next-entry-no/`, {
      params: { location_code: loc }
    })
      .then((res) => {
        if (res.data?.next_entry_no) setEntryNo(res.data.next_entry_no);
      })
      .catch((err) => console.error("Error fetching entry no:", err));
  };

  const handleQueryItems = () => {
    axios.get(`${API_BASE}/api/apply-discount/query-discount-items/`, {
      params: { supplier_code: selectedSupplier }
    })
      .then((res) => {
        if (res.data?.success && res.data?.items) {
          setItems(res.data.items);
          setStatusMsg(`Loaded ${res.data.items.length} discount candidate items.`);
          setIsSuccess(true);
        }
      })
      .catch((err) => console.error("Query items error:", err));
  };

  const handleApplyToGrid = () => {
    const discP = parseFloat(targetDiscPerc) || 0;
    const discA = parseFloat(targetDiscAmt) || 0;
    const fixedP = parseFloat(targetFixedDiscPerc) || 0;
    const fixedA = parseFloat(targetFixedDiscAmt) || 0;

    const updated = items.map((it) => {
      const sale = it.sale_rate || 0;
      const rate = discP > 0 ? (sale * discP) / 100 : discA;
      const fRate = fixedP > 0 ? (sale * fixedP) / 100 : fixedA;
      return {
        ...it,
        disc_perc: discP,
        disc_rate: rate,
        fixed_disc_perc: fixedP,
        fixed_disc_rate: fRate,
      };
    });
    setItems(updated);
    setStatusMsg(`Discount rates applied across ${items.length} items.`);
    setIsSuccess(true);
  };

  const handleSave = () => {
    if (items.length === 0) {
      setStatusMsg("Please load items before saving.");
      setIsSuccess(false);
      return;
    }
    setLoading(true);
    setStatusMsg("");

    const payload = {
      location_code: parseInt(selectedLocation) || 1,
      company_code: parseInt(selectedCompany) || 1,
      supplier_code: parseInt(selectedSupplier) || 1,
      apply_option: applyOption === "Star Item",
      apply_type: applyType === "Others",
      item_code: itemCode,
      entry_date: entryDate,
      disc_perc: parseFloat(targetDiscPerc) || 0,
      disc_amt: parseFloat(targetDiscAmt) || 0,
      fixed_disc_perc: parseFloat(targetFixedDiscPerc) || 0,
      fixed_disc_amt: parseFloat(targetFixedDiscAmt) || 0,
      items: items.map((it) => ({
        barcode: it.barcode,
        stock_qty: parseFloat(it.stock_qty) || 0,
        cost: parseFloat(it.cost) || 0,
        sale_rate: parseFloat(it.sale_rate) || 0,
        disc_perc: parseFloat(it.disc_perc) || 0,
        disc_rate: parseFloat(it.disc_rate) || 0,
        fixed_disc_perc: parseFloat(it.fixed_disc_perc) || 0,
        fixed_disc_rate: parseFloat(it.fixed_disc_rate) || 0,
      }))
    };

    axios.post(`${API_BASE}/api/apply-discount/save-apply-discount/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setItems([]);
          fetchNextEntryNo(selectedLocation);
        }
      })
      .catch((err) => {
        setStatusMsg("Error saving discount: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="ad-root">
      <fieldset className="ad-fieldset">
        <legend className="ad-legend">Option</legend>

        {statusMsg && (
          <div className={`ad-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        <div className="ad-form-row">
          <div className="ad-field-group">
            <label>Location</label>
            <select
              className="ad-select"
              value={selectedLocation}
              onChange={(e) => {
                setSelectedLocation(e.target.value);
                fetchNextEntryNo(e.target.value);
              }}
              style={{ width: "150px" }}
            >
              {locations.map((loc) => (
                <option key={loc.id || loc.code} value={loc.id || loc.code}>
                  {loc.name || loc.loc_name || "KOLLEGAL"}
                </option>
              ))}
            </select>
          </div>

          {/* Option Radio */}
          <div className="ad-radio-group">
            <label style={{ fontWeight: "600", cursor: "pointer" }}>
              <input
                type="radio"
                name="applyOption"
                checked={applyOption === "Discount"}
                onChange={() => setApplyOption("Discount")}
              />{" "}
              Discount
            </label>
            <label style={{ fontWeight: "600", cursor: "pointer" }}>
              <input
                type="radio"
                name="applyOption"
                checked={applyOption === "Star Item"}
                onChange={() => setApplyOption("Star Item")}
              />{" "}
              Star Item
            </label>
          </div>

          {/* Type Radio */}
          <div className="ad-radio-group">
            <label style={{ fontWeight: "600", cursor: "pointer" }}>
              <input
                type="radio"
                name="applyType"
                checked={applyType === "Item Code"}
                onChange={() => setApplyType("Item Code")}
              />{" "}
              Item Code
            </label>
            <label style={{ fontWeight: "600", cursor: "pointer" }}>
              <input
                type="radio"
                name="applyType"
                checked={applyType === "Others"}
                onChange={() => setApplyType("Others")}
              />{" "}
              Others
            </label>
          </div>

          <div className="ad-field-group">
            <label>Company</label>
            <select
              className="ad-select"
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              style={{ width: "150px" }}
            >
              {companies.map((c) => (
                <option key={c.id || c.code} value={c.id || c.code}>
                  {c.name || c.comp_name || "SRI GANESHAA SILKS"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="ad-form-row">
          <div className="ad-field-group">
            <label>Supplier</label>
            <select
              className="ad-select"
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              style={{ width: "160px" }}
            >
              {suppliers.map((s) => (
                <option key={s.id || s.SupplierCode} value={s.id || s.SupplierCode}>
                  {s.SupplierName || s.name || `Supplier ${s.id}`}
                </option>
              ))}
            </select>
          </div>

          <div className="ad-field-group">
            <label>Item Code</label>
            <input
              type="text"
              className="ad-input"
              value={itemCode}
              onChange={(e) => setItemCode(e.target.value)}
              style={{ width: "100px" }}
            />
          </div>

          <div className="ad-field-group">
            <label>Entry No.</label>
            <input
              type="text"
              className="ad-input"
              value={entryNo}
              readOnly
              style={{ width: "95px", backgroundColor: "#f0ede6" }}
            />
          </div>

          <div className="ad-field-group">
            <label>Entry Date</label>
            <input
              type="date"
              className="ad-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              style={{ width: "110px" }}
            />
          </div>
        </div>
      </fieldset>

      {/* Split: Ranges & Right Application Panel */}
      <div className="ad-split-layout">
        {/* Left: Between Range */}
        <fieldset className="ad-fieldset ad-split-left">
          <legend className="ad-legend">Between Range</legend>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "6px 12px" }}>
            <div className="ad-field-group">
              <label>
                <input
                  type="checkbox"
                  checked={includePurDate}
                  onChange={(e) => setIncludePurDate(e.target.checked)}
                />{" "}
                Pur Date
              </label>
              <input
                type="date"
                className="ad-input"
                value={purDateFrom}
                onChange={(e) => setPurDateFrom(e.target.value)}
                disabled={!includePurDate}
                style={{ width: "100px" }}
              />
              <span>To</span>
              <input
                type="date"
                className="ad-input"
                value={purDateTo}
                onChange={(e) => setPurDateTo(e.target.value)}
                disabled={!includePurDate}
                style={{ width: "100px" }}
              />
            </div>

            <div className="ad-field-group">
              <label>Sales Range</label>
              <input
                type="text"
                className="ad-input"
                value={salesRangeFrom}
                onChange={(e) => setSalesRangeFrom(e.target.value)}
                style={{ width: "60px", textAlign: "right" }}
              />
              <span>To</span>
              <input
                type="text"
                className="ad-input"
                value={salesRangeTo}
                onChange={(e) => setSalesRangeTo(e.target.value)}
                style={{ width: "60px", textAlign: "right" }}
              />
            </div>

            <div className="ad-field-group">
              <label>Discount (%)</label>
              <input
                type="text"
                className="ad-input"
                value={discPercFrom}
                onChange={(e) => setDiscPercFrom(e.target.value)}
                style={{ width: "60px", textAlign: "right" }}
              />
              <span>To</span>
              <input
                type="text"
                className="ad-input"
                value={discPercTo}
                onChange={(e) => setDiscPercTo(e.target.value)}
                style={{ width: "60px", textAlign: "right" }}
              />
            </div>

            <div className="ad-field-group">
              <label>Star Value</label>
              <input
                type="text"
                className="ad-input"
                value={starValueFrom}
                onChange={(e) => setStarValueFrom(e.target.value)}
                style={{ width: "60px" }}
              />
              <span>To</span>
              <input
                type="text"
                className="ad-input"
                value={starValueTo}
                onChange={(e) => setStarValueTo(e.target.value)}
                style={{ width: "60px" }}
              />
            </div>

            <div className="ad-field-group">
              <label>Design No.</label>
              <input
                type="text"
                className="ad-input"
                value={designNo}
                onChange={(e) => setDesignNo(e.target.value)}
                style={{ width: "120px" }}
              />
            </div>

            <div>
              <button type="button" className="ad-btn ad-btn-submit" onClick={handleQueryItems}>
                Load Candidates
              </button>
            </div>
          </div>
        </fieldset>

        {/* Right: Target Discount Setup */}
        <div className="ad-split-right">
          <div style={{ display: "flex", gap: "12px" }}>
            <label style={{ fontWeight: "600", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={applyDiscCheck}
                onChange={(e) => setApplyDiscCheck(e.target.checked)}
              />{" "}
              Apply Disc
            </label>
            <label style={{ fontWeight: "600", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={applyStarCheck}
                onChange={(e) => setApplyStarCheck(e.target.checked)}
              />{" "}
              Apply Star
            </label>
          </div>

          <div className="ad-field-group">
            <label>Apply Disc (%)</label>
            <input
              type="text"
              className="ad-input"
              value={targetDiscPerc}
              onChange={(e) => setTargetDiscPerc(e.target.value)}
              style={{ width: "60px", textAlign: "right" }}
            />
            <label>Disc Amt</label>
            <input
              type="text"
              className="ad-input"
              value={targetDiscAmt}
              onChange={(e) => setTargetDiscAmt(e.target.value)}
              style={{ width: "60px", textAlign: "right" }}
            />
          </div>

          <label style={{ fontWeight: "600", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={includePurchase}
              onChange={(e) => setIncludePurchase(e.target.checked)}
            />{" "}
            Include Purchase
          </label>

          <div className="ad-field-group">
            <label>Fixed Disc (%)</label>
            <input
              type="text"
              className="ad-input"
              value={targetFixedDiscPerc}
              onChange={(e) => setTargetFixedDiscPerc(e.target.value)}
              style={{ width: "60px", textAlign: "right" }}
            />
            <label>Fixed Amt</label>
            <input
              type="text"
              className="ad-input"
              value={targetFixedDiscAmt}
              onChange={(e) => setTargetFixedDiscAmt(e.target.value)}
              style={{ width: "60px", textAlign: "right" }}
            />
          </div>

          <button
            type="button"
            className="ad-btn ad-btn-submit"
            onClick={handleApplyToGrid}
            style={{ marginTop: "4px" }}
          >
            Submit To Grid
          </button>
        </div>
      </div>

      {/* Discount Details Grid */}
      <fieldset className="ad-fieldset" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <legend className="ad-legend">Discount Details</legend>

        <div className="ad-table-container">
          <table className="ad-table">
            <thead>
              <tr>
                <th style={{ width: "40px" }}>#</th>
                <th>Barcode</th>
                <th style={{ textAlign: "right" }}>Stock Qty</th>
                <th style={{ textAlign: "right" }}>Cost</th>
                <th style={{ textAlign: "right" }}>Sale Rate</th>
                <th style={{ textAlign: "right" }}>Disc. Perc.</th>
                <th style={{ textAlign: "right" }}>Disc. Rate</th>
                <th style={{ textAlign: "right" }}>Fixed Disc. Perc.</th>
                <th style={{ textAlign: "right" }}>Fixed Disc. Rate</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: "center", color: "#888", padding: "16px" }}>
                    No discount records. Click 'Load Candidates' or 'Submit To Grid'.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>{it.barcode}</td>
                    <td style={{ textAlign: "right" }}>{it.stock_qty}</td>
                    <td style={{ textAlign: "right" }}>{parseFloat(it.cost || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{parseFloat(it.sale_rate || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{parseFloat(it.disc_perc || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{parseFloat(it.disc_rate || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{parseFloat(it.fixed_disc_perc || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{parseFloat(it.fixed_disc_rate || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="ad-footer-bar">
          <button
            type="button"
            className="ad-btn ad-btn-ok"
            onClick={handleSave}
            disabled={loading}
          >
            💾 {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="ad-btn ad-btn-close" onClick={handleClose}>
            ✕ Close
          </button>
        </div>
      </fieldset>
    </div>
  );
}
