// frontend/src/Component/Transaction/Purchase/FestivalOffer.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./FestivalOffer.css";

const API_BASE = "http://localhost:8000";

export default function FestivalOffer({ adminId, isBitConversion = false, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);

  const [entryNo, setEntryNo] = useState("");
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [selectedLocation, setSelectedLocation] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState(1);
  const [seasonFromDate, setSeasonFromDate] = useState("2025-08-02");
  const [seasonToDate, setSeasonToDate] = useState("2025-08-02");
  const [filePath, setFilePath] = useState("");

  // Filters
  const [profitPer, setProfitPer] = useState("");
  const [salesDiscountPer, setSalesDiscountPer] = useState("");
  const [fixedDiscountPer, setFixedDiscountPer] = useState("");
  const [seasonDiscPer, setSeasonDiscPer] = useState("");
  const [wholeProfitPer, setWholeProfitPer] = useState("");
  const [star, setStar] = useState(false);
  const [onlySalesRate, setOnlySalesRate] = useState(false);
  const [considerZero, setConsiderZero] = useState(false);
  const [starItemOnly, setStarItemOnly] = useState(false);

  // Barcode and Items
  const [barcodeInput, setBarcodeInput] = useState("");
  const [items, setItems] = useState([]);
  const [remarks, setRemarks] = useState("");

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleClose = onClose || onExit || (() => {});

  useEffect(() => {
    // 1. Fetch Locations
    axios.get(`${API_BASE}/locations/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLocations(data);
        if (data.length > 0) setSelectedLocation(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading locations:", err));

    // 2. Fetch Companies
    axios.get(`${API_BASE}/company/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setCompanies(data);
        if (data.length > 0) setSelectedCompany(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading companies:", err));

    // 3. Fetch Next Entry No
    fetchNextEntryNo(1);
  }, []);

  const fetchNextEntryNo = (locCode) => {
    axios.get(`${API_BASE}/api/festival-discount/next-entry-no/`, {
      params: { location_code: locCode }
    })
      .then((res) => {
        if (res.data?.next_entry_no) setEntryNo(res.data.next_entry_no);
      })
      .catch((err) => console.error("Error fetching festival entry no:", err));
  };

  const handleAddBarcode = () => {
    if (!barcodeInput.trim()) return;
    axios.get(`${API_BASE}/api/festival-discount/lookup-barcode/`, {
      params: { barcode: barcodeInput.trim() }
    })
      .then((res) => {
        if (res.data?.success && res.data?.item) {
          const it = res.data.item;
          setItems((prev) => [
            ...prev,
            {
              barcode: it.barcode,
              mtrs: 0,
              qty: 1,
              cost: it.cost || 100,
              new_profit_per: it.new_profit_per || 20,
              new_sales_rate: it.new_sales_rate || 120,
              star_item: it.star_item === "YES",
              supplier: it.supplier || "SRI GANESHAA SILKS",
              stock_qty: it.stock_qty || 5,
              sales_discount_per: 0,
              sales_discount_rate: 0,
            }
          ]);
          setBarcodeInput("");
        }
      })
      .catch((err) => console.error("Barcode lookup error:", err));
  };

  const handleApplyFilters = () => {
    const prof = parseFloat(profitPer) || 0;
    const disc = parseFloat(salesDiscountPer) || 0;

    const updated = items.map((it) => {
      let cost = it.cost || 0;
      let newProfit = prof > 0 ? prof : it.new_profit_per;
      let newSale = cost * (1 + newProfit / 100);
      let discRate = (newSale * disc) / 100;
      return {
        ...it,
        new_profit_per: newProfit,
        new_sales_rate: newSale,
        sales_discount_per: disc,
        sales_discount_rate: discRate,
        star_item: star ? true : it.star_item,
      };
    });
    setItems(updated);
    setStatusMsg(`Applied discount settings across ${items.length} items.`);
    setIsSuccess(true);
  };

  const handleItemChange = (idx, field, val) => {
    const updated = [...items];
    if (field === "star_item") {
      updated[idx][field] = val;
    } else {
      const num = parseFloat(val) || 0;
      updated[idx][field] = num;
      if (field === "new_profit_per") {
        const cost = updated[idx].cost || 0;
        updated[idx].new_sales_rate = cost * (1 + num / 100);
      } else if (field === "new_sales_rate") {
        const cost = updated[idx].cost || 0;
        if (cost > 0) {
          updated[idx].new_profit_per = ((num - cost) / cost) * 100;
        }
      }
    }
    setItems(updated);
  };

  const totalQty = items.reduce((acc, it) => acc + (parseFloat(it.qty) || 0), 0);
  const totalCost = items.reduce((acc, it) => acc + (parseFloat(it.cost) || 0) * (parseFloat(it.qty) || 1), 0);
  const totalSales = items.reduce((acc, it) => acc + (parseFloat(it.new_sales_rate) || 0) * (parseFloat(it.qty) || 1), 0);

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
      season_from_date: seasonFromDate,
      season_to_date: seasonToDate,
      remarks: remarks,
      items: items.map((it) => ({
        barcode: it.barcode,
        cost: parseFloat(it.cost) || 0,
        new_sales_rate: parseFloat(it.new_sales_rate) || 0,
        new_profit_per: parseFloat(it.new_profit_per) || 0,
        sales_discount_per: parseFloat(it.sales_discount_per) || 0,
        sales_discount_rate: parseFloat(it.sales_discount_rate) || 0,
        stock_qty: parseFloat(it.stock_qty) || 0,
        qty: parseFloat(it.qty) || 1,
        star_item: it.star_item ? "YES" : "NO",
        supplier: it.supplier || "",
      }))
    };

    axios.post(`${API_BASE}/api/festival-discount/save-festival-discount/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setItems([]);
          fetchNextEntryNo(selectedLocation);
        } else {
          setStatusMsg(res.data?.message || "Save failed.");
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Error saving festival discount: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="fo-root">
      <fieldset className="fo-fieldset">
        <legend className="fo-legend">
          {isBitConversion ? "Festival Entry (Bit Conversion)" : "Festival Discount"}
        </legend>

        {statusMsg && (
          <div className={`fo-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        {/* Top Header Fields */}
        <div className="fo-form-row">
          <div className="fo-field-group">
            <label>EntryNo</label>
            <input
              type="text"
              className="fo-input"
              value={entryNo}
              readOnly
              style={{ width: "95px", backgroundColor: "#f0ede6" }}
            />
          </div>

          <div className="fo-field-group">
            <label>EntryDate</label>
            <input
              type="date"
              className="fo-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              style={{ width: "110px" }}
            />
          </div>

          <div className="fo-field-group">
            <label>Location</label>
            <select
              className="fo-select"
              value={selectedLocation}
              onChange={(e) => {
                setSelectedLocation(e.target.value);
                fetchNextEntryNo(e.target.value);
              }}
              style={{ width: "130px" }}
            >
              {locations.map((loc) => (
                <option key={loc.id || loc.code} value={loc.id || loc.code}>
                  {loc.name || loc.loc_name || "KOLLEGAL"}
                </option>
              ))}
            </select>
          </div>

          <div className="fo-field-group">
            <label>Company</label>
            <select
              className="fo-select"
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              style={{ width: "140px" }}
            >
              {companies.map((c) => (
                <option key={c.id || c.code} value={c.id || c.code}>
                  {c.name || c.comp_name || "SRI GANESHAA SILKS"}
                </option>
              ))}
            </select>
          </div>

          <div className="fo-field-group">
            <label>Season From</label>
            <input
              type="date"
              className="fo-input"
              value={seasonFromDate}
              onChange={(e) => setSeasonFromDate(e.target.value)}
              style={{ width: "110px" }}
            />
          </div>

          <div className="fo-field-group">
            <label>Season To</label>
            <input
              type="date"
              className="fo-input"
              value={seasonToDate}
              onChange={(e) => setSeasonToDate(e.target.value)}
              style={{ width: "110px" }}
            />
          </div>

          <div className="fo-field-group">
            <label>File Path</label>
            <input
              type="text"
              className="fo-input"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              style={{ width: "120px" }}
            />
            <button type="button" className="fo-btn">...</button>
            <button type="button" className="fo-btn">Load</button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="fo-filter-panel">
          <div className="fo-field-group">
            <label>Profit (%)</label>
            <input
              type="text"
              className="fo-input"
              value={profitPer}
              onChange={(e) => setProfitPer(e.target.value)}
              style={{ width: "50px", textAlign: "right" }}
            />
          </div>

          <div className="fo-field-group">
            <label>Sales Disc (%)</label>
            <input
              type="text"
              className="fo-input"
              value={salesDiscountPer}
              onChange={(e) => setSalesDiscountPer(e.target.value)}
              style={{ width: "50px", textAlign: "right" }}
            />
          </div>

          <div className="fo-field-group">
            <label>Fixed Disc (%)</label>
            <input
              type="text"
              className="fo-input"
              value={fixedDiscountPer}
              onChange={(e) => setFixedDiscountPer(e.target.value)}
              style={{ width: "50px", textAlign: "right" }}
            />
          </div>

          <div className="fo-field-group">
            <label>Season Disc (%)</label>
            <input
              type="text"
              className="fo-input"
              value={seasonDiscPer}
              onChange={(e) => setSeasonDiscPer(e.target.value)}
              style={{ width: "50px", textAlign: "right" }}
            />
          </div>

          <div className="fo-field-group">
            <label>Whole Profit (%)</label>
            <input
              type="text"
              className="fo-input"
              value={wholeProfitPer}
              onChange={(e) => setWholeProfitPer(e.target.value)}
              style={{ width: "50px", textAlign: "right" }}
            />
          </div>

          <label style={{ cursor: "pointer", fontWeight: "600" }}>
            <input type="checkbox" checked={star} onChange={(e) => setStar(e.target.checked)} /> Star
          </label>

          <label style={{ cursor: "pointer", fontWeight: "600" }}>
            <input
              type="checkbox"
              checked={onlySalesRate}
              onChange={(e) => setOnlySalesRate(e.target.checked)}
            />{" "}
            Only Sales Rate
          </label>

          <label style={{ cursor: "pointer", fontWeight: "600" }}>
            <input
              type="checkbox"
              checked={considerZero}
              onChange={(e) => setConsiderZero(e.target.checked)}
            />{" "}
            Consider Zero
          </label>

          <label style={{ cursor: "pointer", fontWeight: "600" }}>
            <input
              type="checkbox"
              checked={starItemOnly}
              onChange={(e) => setStarItemOnly(e.target.checked)}
            />{" "}
            starItemOnly
          </label>

          <button type="button" className="fo-btn fo-btn-apply" onClick={handleApplyFilters}>
            Apply
          </button>
        </div>

        {/* Scan Barcode Field */}
        <div className="fo-form-row">
          <div className="fo-field-group">
            <label>Scan Barcode</label>
            <input
              type="text"
              className="fo-input"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddBarcode();
              }}
              placeholder="Enter barcode & press Enter"
              style={{ width: "180px" }}
            />
            <button type="button" className="fo-btn" onClick={handleAddBarcode}>
              Add
            </button>
          </div>
        </div>

        {/* Data Grid */}
        <div className="fo-table-container">
          <table className="fo-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Barcode</th>
                {isBitConversion && <th>Mtrs</th>}
                <th>Qty</th>
                <th>Cost</th>
                <th>New Profit (%)</th>
                <th>New Sales Rate</th>
                <th>Star Item</th>
                <th>Supplier</th>
                <th>Stock Qty</th>
                <th>Sales Disc (%)</th>
                <th>Sales Disc Rate</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={isBitConversion ? 13 : 12}
                    style={{ textAlign: "center", color: "#888", padding: "16px" }}
                  >
                    No items in table. Scan a barcode above or load a file.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>{it.barcode}</td>
                    {isBitConversion && (
                      <td>
                        <input
                          type="number"
                          className="fo-input"
                          value={it.mtrs}
                          onChange={(e) => handleItemChange(idx, "mtrs", e.target.value)}
                          style={{ width: "50px", textAlign: "right" }}
                        />
                      </td>
                    )}
                    <td>
                      <input
                        type="number"
                        className="fo-input"
                        value={it.qty}
                        onChange={(e) => handleItemChange(idx, "qty", e.target.value)}
                        style={{ width: "45px", textAlign: "right" }}
                      />
                    </td>
                    <td style={{ textAlign: "right" }}>{parseFloat(it.cost || 0).toFixed(2)}</td>
                    <td>
                      <input
                        type="number"
                        className="fo-input"
                        value={it.new_profit_per}
                        onChange={(e) => handleItemChange(idx, "new_profit_per", e.target.value)}
                        style={{ width: "55px", textAlign: "right" }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="fo-input"
                        value={it.new_sales_rate}
                        onChange={(e) => handleItemChange(idx, "new_sales_rate", e.target.value)}
                        style={{ width: "65px", textAlign: "right" }}
                      />
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={it.star_item}
                        onChange={(e) => handleItemChange(idx, "star_item", e.target.checked)}
                      />
                    </td>
                    <td>{it.supplier}</td>
                    <td style={{ textAlign: "right" }}>{it.stock_qty}</td>
                    <td>
                      <input
                        type="number"
                        className="fo-input"
                        value={it.sales_discount_per}
                        onChange={(e) => handleItemChange(idx, "sales_discount_per", e.target.value)}
                        style={{ width: "50px", textAlign: "right" }}
                      />
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {parseFloat(it.sales_discount_rate || 0).toFixed(2)}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        className="fo-btn fo-btn-close"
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
                  <td colSpan={isBitConversion ? 3 : 2} style={{ textAlign: "right" }}>
                    Total:
                  </td>
                  <td style={{ textAlign: "right" }}>{totalQty}</td>
                  <td style={{ textAlign: "right" }}>{totalCost.toFixed(2)}</td>
                  <td></td>
                  <td style={{ textAlign: "right" }}>{totalSales.toFixed(2)}</td>
                  <td colSpan={6}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Remarks */}
        <div style={{ marginTop: "6px" }}>
          <label style={{ fontWeight: "600", display: "block", marginBottom: "2px" }}>
            Remarks
          </label>
          <textarea
            className="fo-textarea"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Special offer conditions or remarks..."
          />
        </div>

        {/* Footer */}
        <div className="fo-footer-bar">
          <button
            type="button"
            className="fo-btn fo-btn-ok"
            onClick={handleSave}
            disabled={loading}
          >
            💾 {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="fo-btn fo-btn-close" onClick={handleClose}>
            ✕ Close
          </button>
        </div>
      </fieldset>
    </div>
  );
}
