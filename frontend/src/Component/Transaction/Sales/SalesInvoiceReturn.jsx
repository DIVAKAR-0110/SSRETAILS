// frontend/src/Component/Transaction/Sales/SalesInvoiceReturn.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesInvoiceReturn.css";

const API_BASE = "http://localhost:8000";

export default function SalesInvoiceReturn({ adminId, onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(1);
  const [userName, setUserName] = useState("SUPERUSER");
  const [password, setPassword] = useState("");
  const [rateOption, setRateOption] = useState("Pur Rate");
  const [agent, setAgent] = useState("");
  const [packingMan, setPackingMan] = useState("");
  const [giftVoucher, setGiftVoucher] = useState("");

  const [counter, setCounter] = useState("CASH");
  const [scheme, setScheme] = useState(false);
  const [sms, setSms] = useState(false);
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [filePath, setFilePath] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // 11-column return grid matching UI Image 6
  // Barcode, Description, Salesman, Mcm, Qty, Rate, Amount, Last Bit, Sales Discount (%), Sales InvoiceNo
  const [items, setItems] = useState([
    {
      id: 1,
      barcode: "",
      description: "",
      salesman: "",
      mcm: "0.00",
      qty: 0,
      rate: "0.00",
      amount: "0.00",
      lastBit: "0.00",
      saleDiscPer: 0,
      salesInvoiceNo: ""
    }
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const handleClose = onClose || onExit || (() => {});

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    axios.get(`${API_BASE}/locations/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLocations(data);
        if (data.length > 0) {
          setSelectedLocation(data[0].id || data[0].code || 1);
        }
      })
      .catch((err) => console.error("Error loading locations:", err));
  }, []);

  const handleItemChange = (idx, field, value) => {
    setItems((prev) => {
      const updated = [...prev];
      const itm = { ...updated[idx], [field]: value };

      if (field === "qty" || field === "rate" || field === "saleDiscPer") {
        const q = parseFloat(itm.qty) || 0;
        const r = parseFloat(itm.rate) || 0;
        const discPer = parseFloat(itm.saleDiscPer) || 0;
        const gross = q * r;
        const discAmt = (gross * discPer) / 100;
        itm.amount = Math.max(0, gross - discAmt).toFixed(2);
      }

      updated[idx] = itm;
      return updated;
    });
  };

  const lookupBarcode = (idx) => {
    const itm = items[idx];
    if (!itm.barcode) return;
    setLoading(true);
    setStatusMsg("");

    axios.get(`${API_BASE}/api/sales-invoice/sales-invoice/lookup-barcode/`, {
      params: {
        barcode: itm.barcode,
        location_code: selectedLocation
      }
    })
      .then((res) => {
        if (res.data?.success) {
          const it = res.data.item;
          setItems((prev) => {
            const updated = [...prev];
            const rate = parseFloat(it.rate || 0);
            const qty = 1;
            const amount = rate * qty;
            updated[idx] = {
              ...updated[idx],
              description: it.description || it.item_name || itm.barcode,
              rate: rate.toFixed(2),
              qty: qty,
              amount: amount.toFixed(2),
              mcm: (parseFloat(it.mcm) || 0).toFixed(2),
            };
            if (idx === updated.length - 1) {
              updated.push({
                id: updated.length + 1,
                barcode: "",
                description: "",
                salesman: "",
                mcm: "0.00",
                qty: 0,
                rate: "0.00",
                amount: "0.00",
                lastBit: "0.00",
                saleDiscPer: 0,
                salesInvoiceNo: ""
              });
            }
            return updated;
          });
          setStatusMsg(`Loaded item: ${it.description || it.barcode}`);
        }
      })
      .catch((err) => {
        setStatusMsg("Lookup error: " + (err.response?.data?.message || err.message));
      })
      .finally(() => setLoading(false));
  };

  const totalQty = items.reduce((acc, itm) => acc + (parseInt(itm.qty) || 0), 0);
  const totalAmount = items.reduce((acc, itm) => acc + (parseFloat(itm.amount) || 0), 0);
  const bigTotalDisplay = totalAmount > 0 ? totalAmount.toFixed(2) : ".00";

  const handleSaveReturn = () => {
    const validItems = items.filter((itm) => itm.barcode && itm.qty > 0);
    if (validItems.length === 0) {
      alert("Please add at least one valid item with barcode and quantity.");
      return;
    }

    setLoading(true);
    setStatusMsg("");

    axios.post(`${API_BASE}/api/sales-invoice/sales-invoice-return/save-return/`, {
      location_code: parseInt(selectedLocation) || 1,
      company_code: 1,
      entry_date: entryDate,
      remarks: "Sales Invoice Return",
      user_id: userName,
      items: validItems.map((itm) => ({
        barcode: itm.barcode,
        description: itm.description,
        qty: parseInt(itm.qty) || 1,
        rate: parseFloat(itm.rate) || 0,
        amount: parseFloat(itm.amount) || 0,
        mcm: parseFloat(itm.mcm) || 0,
        last_bit: parseFloat(itm.lastBit) || 0,
        sale_disc_per: parseFloat(itm.saleDiscPer) || 0,
        sales_invoice_no: itm.salesInvoiceNo || ""
      }))
    })
      .then((res) => {
        if (res.data?.success) {
          alert(`Sales Invoice Return created successfully! Return No: ${res.data.entry_no}`);
          setStatusMsg(`Return created: ${res.data.entry_no}`);
          setItems([{
            id: 1,
            barcode: "",
            description: "",
            salesman: "",
            mcm: "0.00",
            qty: 0,
            rate: "0.00",
            amount: "0.00",
            lastBit: "0.00",
            saleDiscPer: 0,
            salesInvoiceNo: ""
          }]);
        } else {
          alert("Save failed: " + (res.data?.message || "Unknown error"));
          setStatusMsg("Save failed: " + res.data?.message);
        }
      })
      .catch((err) => {
        alert("Save error: " + (err.response?.data?.message || err.message));
        setStatusMsg("Save error: " + (err.response?.data?.message || err.message));
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="sinv-root">
      {/* Left Sidebar */}
      <div className="sinv-sidebar">
        <fieldset className="sinv-fieldset">
          <legend className="sinv-legend">GENERAL</legend>
          <div className="sinv-field-row">
            <label>Location</label>
            <select
              className="sinv-select"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
            >
              {locations.map((loc) => (
                <option key={loc.id || loc.code} value={loc.id || loc.code}>
                  {loc.name || loc.loc_name || loc.code}
                </option>
              ))}
            </select>
          </div>
        </fieldset>

        <fieldset className="sinv-fieldset">
          <legend className="sinv-legend">APPROVAL USER</legend>
          <div className="sinv-field-row">
            <label>User Name</label>
            <input
              type="text"
              className="sinv-input"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
            />
          </div>
          <div className="sinv-field-row">
            <label>Password</label>
            <input
              type="password"
              className="sinv-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </fieldset>

        <fieldset className="sinv-fieldset">
          <div className="sinv-field-row">
            <label>Rate Option</label>
            <select
              className="sinv-select"
              value={rateOption}
              onChange={(e) => setRateOption(e.target.value)}
            >
              <option value="Pur Rate">Pur Rate</option>
              <option value="Sale Rate">Sale Rate</option>
              <option value="MRP">MRP</option>
            </select>
          </div>
          <div className="sinv-field-row">
            <label>Agent</label>
            <input
              type="text"
              className="sinv-input"
              value={agent}
              onChange={(e) => setAgent(e.target.value)}
            />
          </div>
          <div className="sinv-field-row">
            <label>Packing Man</label>
            <input
              type="text"
              className="sinv-input"
              value={packingMan}
              onChange={(e) => setPackingMan(e.target.value)}
              placeholder="[SELECT]"
            />
          </div>
          <div className="sinv-field-row">
            <label>GiftVoucher</label>
            <input
              type="text"
              className="sinv-input"
              value={giftVoucher}
              onChange={(e) => setGiftVoucher(e.target.value)}
            />
          </div>
        </fieldset>
      </div>

      {/* Right Main Panel */}
      <div className="sinv-main">
        <div className="sinv-main-box">
          <div className="sinv-main-title">SALES INVOICE RETURN- SRI GANESHAA SILKS</div>
          <div className="sinv-header-split">
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div className="sinv-invoice-heading">RETURN</div>
              <div className="sinv-header-controls">
                <label style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                  <input type="radio" checked readOnly /> Loc
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                  <input type="radio" disabled /> Inb
                </label>
                <div className="sinv-header-item">
                  <label>COUNTER</label>
                  <input
                    type="text"
                    className="sinv-input"
                    value={`- ${counter}`}
                    disabled
                    style={{ width: "90px" }}
                  />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                  <input type="checkbox" checked={scheme} onChange={(e) => setScheme(e.target.checked)} /> Scheme
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                  <input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} /> sms
                </label>
                <div className="sinv-header-item">
                  <label>EntryDate</label>
                  <input
                    type="date"
                    className="sinv-input"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                  />
                </div>
                <div className="sinv-header-item">
                  <label>TIME</label>
                  <input
                    type="text"
                    className="sinv-input"
                    value={currentTime}
                    disabled
                    style={{ width: "80px" }}
                  />
                </div>
              </div>
            </div>

            <div className="sinv-summary-wrap">
              <table className="sinv-summary-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Company</th>
                    <th>Last Bill No</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>1</td>
                    <td>SRI GANESHAA SILKS</td>
                    <td></td>
                    <td style={{ textAlign: "right" }}>0.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* 11-Column Return Grid */}
        <div className="sinv-grid-container">
          <table className="sinv-table">
            <thead>
              <tr>
                <th style={{ width: "24px", textAlign: "center" }}>#</th>
                <th style={{ width: "110px" }}>Barcode</th>
                <th style={{ width: "200px" }}>Description</th>
                <th style={{ width: "80px" }}>Salesman</th>
                <th style={{ width: "60px", textAlign: "right" }}>Mcm</th>
                <th style={{ width: "50px", textAlign: "right" }}>Qty</th>
                <th style={{ width: "70px", textAlign: "right" }}>Rate</th>
                <th style={{ width: "80px", textAlign: "right" }}>Amount</th>
                <th style={{ width: "60px", textAlign: "right" }}>Last Bit</th>
                <th style={{ width: "80px", textAlign: "right" }}>Sales Discount (%)</th>
                <th style={{ width: "110px" }}>Sales InvoiceNo</th>
              </tr>
            </thead>
            <tbody>
              {items.map((itm, idx) => (
                <tr
                  key={itm.id}
                  className={selectedIndex === idx ? "selected" : ""}
                  onClick={() => setSelectedIndex(idx)}
                >
                  <td style={{ textAlign: "center" }}>
                    {selectedIndex === idx ? "▶ " : ""}{idx + 1}
                  </td>
                  <td>
                    <input
                      type="text"
                      className="sinv-input"
                      value={itm.barcode}
                      onChange={(e) => handleItemChange(idx, "barcode", e.target.value)}
                      onBlur={() => lookupBarcode(idx)}
                      onKeyDown={(e) => { if (e.key === "Enter") lookupBarcode(idx); }}
                      placeholder="Scan Barcode"
                      style={{ width: "95%" }}
                    />
                  </td>
                  <td>{itm.description}</td>
                  <td>
                    <input
                      type="text"
                      className="sinv-input"
                      value={itm.salesman}
                      onChange={(e) => handleItemChange(idx, "salesman", e.target.value)}
                      style={{ width: "95%" }}
                    />
                  </td>
                  <td style={{ textAlign: "right" }}>{itm.mcm}</td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      className="sinv-input"
                      value={itm.qty}
                      onChange={(e) => handleItemChange(idx, "qty", e.target.value)}
                      style={{ width: "95%", textAlign: "right" }}
                    />
                  </td>
                  <td style={{ textAlign: "right" }}>{itm.rate}</td>
                  <td style={{ textAlign: "right", fontWeight: 700 }}>{itm.amount}</td>
                  <td style={{ textAlign: "right" }}>{itm.lastBit}</td>
                  <td style={{ textAlign: "right" }}>
                    <input
                      type="number"
                      step="0.01"
                      className="sinv-input"
                      value={itm.saleDiscPer}
                      onChange={(e) => handleItemChange(idx, "saleDiscPer", e.target.value)}
                      style={{ width: "95%", textAlign: "right" }}
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      className="sinv-input"
                      value={itm.salesInvoiceNo}
                      onChange={(e) => handleItemChange(idx, "salesInvoiceNo", e.target.value)}
                      placeholder="INV-..."
                      style={{ width: "95%" }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Grid Footer */}
        <div className="sinv-grid-footer">
          <span>{items.filter(i => i.barcode).length}</span>
          <span>{totalQty}</span>
        </div>

        {/* Bottom Bar */}
        <div className="sinv-bottom-panel">
          <div className="sinv-big-display">
            {bigTotalDisplay}
          </div>

          <div className="sinv-bottom-controls">
            <label>FilePath</label>
            <input
              type="text"
              className="sinv-input"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="sinv-btn" style={{ padding: "0 6px" }}>...</button>
            <button className="sinv-btn">Load Excel</button>
          </div>

          <div style={{ display: "flex", gap: "6px" }}>
            <button className="sinv-btn sinv-btn-ok" onClick={handleSaveReturn} disabled={loading}>
              <span>💾</span> OK
            </button>
            <button className="sinv-btn sinv-btn-close" onClick={handleClose}>
              <span>✕</span> Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
