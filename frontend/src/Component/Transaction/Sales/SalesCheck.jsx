// frontend/src/Component/Transaction/Sales/SalesCheck.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesCheck.css";

const API_BASE = "http://localhost:8000";

export default function SalesCheck({ adminId, onClose, onExit }) {
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(1);
  const [counter, setCounter] = useState("CASH");
  const [scheme, setScheme] = useState(false);
  const [sms, setSms] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [filePath, setFilePath] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Billing lines matching UI 4 / Image 10 columns:
  // Barcode, Description, Salesman, Secondary Salesman, Sales Discount (%), Sales Discount Amount, Fixed Discount (%), Fixed Discount Amount, Mcm, Qty, Rate, Amount, Secondary Tax On, Sales Tax2, Sales Tax2 (%), Sales Tax2 Amount, Third Level Tax On, Sales Tax3, Sale Tax (%)
  const [items, setItems] = useState([
    {
      id: 1,
      barcode: "",
      description: "",
      salesman: "",
      secondarySalesman: "",
      saleDiscPer: "0.00",
      saleDiscAmt: "0.00",
      fixedDiscPer: "0.00000",
      fixedDiscAmt: "0.00000",
      mcm: "0.00",
      qty: 0,
      rate: "0.00",
      amount: "0.00",
      secondaryTaxOn: "On Itemv...",
      salesTax2: 0,
      salesTax2Per: "0.00",
      salesTax2Amt: "0.00",
      thirdLevelTaxOn: "On Itemv...",
      salesTax3: 0,
      salesTax3Per: "0.00"
    }
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const handleClose = onClose || onExit || (() => {});

  useEffect(() => {
    // Clock tick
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
        itm.saleDiscAmt = discAmt.toFixed(2);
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

    axios.get(`${API_BASE}/api/sales/sales-check/lookup-barcode/`, {
      params: {
        barcode: itm.barcode,
        location_code: selectedLocation
      }
    })
      .then((res) => {
        if (res.data?.success) {
          const item = res.data.item;
          setItems((prev) => {
            const updated = [...prev];
            const rate = parseFloat(item.rate || item.sal_rate || 0);
            const qty = 1;
            const amount = rate * qty;
            updated[idx] = {
              ...updated[idx],
              description: item.item_name || item.particulars || item.barcode,
              rate: rate.toFixed(2),
              qty: qty,
              amount: amount.toFixed(2),
              mcm: (parseFloat(item.mcm) || 0).toFixed(2),
              salesTax2: item.tax_code || 0,
              salesTax2Per: (parseFloat(item.tax_per) || 0).toFixed(2)
            };
            // Add next empty row if last
            if (idx === updated.length - 1) {
              updated.push({
                id: updated.length + 1,
                barcode: "",
                description: "",
                salesman: "",
                secondarySalesman: "",
                saleDiscPer: "0.00",
                saleDiscAmt: "0.00",
                fixedDiscPer: "0.00000",
                fixedDiscAmt: "0.00000",
                mcm: "0.00",
                qty: 0,
                rate: "0.00",
                amount: "0.00",
                secondaryTaxOn: "On Itemv...",
                salesTax2: 0,
                salesTax2Per: "0.00",
                salesTax2Amt: "0.00",
                thirdLevelTaxOn: "On Itemv...",
                salesTax3: 0,
                salesTax3Per: "0.00"
              });
            }
            return updated;
          });
          setStatusMsg(`Loaded item: ${item.item_name || item.barcode}`);
        } else {
          setStatusMsg(res.data?.error || "Barcode not found");
        }
      })
      .catch((err) => {
        setStatusMsg("Barcode lookup error: " + (err.response?.data?.error || err.message));
      })
      .finally(() => setLoading(false));
  };

  const totalQty = items.reduce((acc, itm) => acc + (parseInt(itm.qty) || 0), 0);
  const totalAmount = items.reduce((acc, itm) => acc + (parseFloat(itm.amount) || 0), 0);
  const bigTotalDisplay = totalAmount > 0 ? totalAmount.toFixed(2) : ".00";

  const handleSaveBill = () => {
    const validItems = items.filter((itm) => itm.barcode && itm.qty > 0);
    if (validItems.length === 0) {
      alert("Please add at least one valid item with barcode and quantity.");
      return;
    }

    setLoading(true);
    setStatusMsg("");

    axios.post(`${API_BASE}/api/sales/sales-check/save-bill/`, {
      location_code: parseInt(selectedLocation) || 1,
      user_id: "SUPERUSER",
      items: validItems.map((itm) => ({
        barcode: itm.barcode,
        item_name: itm.description,
        qty: parseInt(itm.qty) || 1,
        rate: parseFloat(itm.rate) || 0,
        amount: parseFloat(itm.amount) || 0,
        sale_disc_per: parseFloat(itm.saleDiscPer) || 0,
        sale_disc_amt: parseFloat(itm.saleDiscAmt) || 0,
        salesman: itm.salesman,
        tax_code: itm.salesTax2
      }))
    })
      .then((res) => {
        if (res.data?.success) {
          alert(`Sales Bill saved successfully! Bill No: ${res.data.bill_no}`);
          setStatusMsg(`Bill saved with No: ${res.data.bill_no}`);
          // Reset
          setItems([{
            id: 1,
            barcode: "",
            description: "",
            salesman: "",
            secondarySalesman: "",
            saleDiscPer: "0.00",
            saleDiscAmt: "0.00",
            fixedDiscPer: "0.00000",
            fixedDiscAmt: "0.00000",
            mcm: "0.00",
            qty: 0,
            rate: "0.00",
            amount: "0.00",
            secondaryTaxOn: "On Itemv...",
            salesTax2: 0,
            salesTax2Per: "0.00",
            salesTax2Amt: "0.00",
            thirdLevelTaxOn: "On Itemv...",
            salesTax3: 0,
            salesTax3Per: "0.00"
          }]);
          setRemarks("");
        } else {
          alert("Save failed: " + (res.data?.error || "Unknown error"));
          setStatusMsg("Save failed: " + res.data?.error);
        }
      })
      .catch((err) => {
        alert("Save error: " + (err.response?.data?.error || err.message));
        setStatusMsg("Save error: " + (err.response?.data?.error || err.message));
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="sck-root">
      <div className="sck-body-layout">
        {/* Left vertical pills */}
        <div className="sck-sidebar-pills">
          <div className="sck-vertical-tab">Help</div>
          <div className="sck-vertical-tab">Siva Sakthi</div>
        </div>

        {/* Main Area */}
        <div className="sck-main-area">
          {/* Top Fieldset: SALES BILL */}
          <div className="sck-bill-box">
            <div className="sck-bill-box-title">SALES BILL</div>
            <div className="sck-header-split">
              <div className="sck-header-left">
                <div className="sck-billing-title">BILLING</div>
                <div className="sck-header-controls">
                  <div className="sck-header-item">
                    <label>COUNTER:</label>
                    <input
                      type="text"
                      className="sck-input"
                      value={`[ - ${counter} ]`}
                      onChange={(e) => setCounter(e.target.value)}
                      style={{ width: "90px" }}
                    />
                  </div>
                  <div className="sck-header-item">
                    <label>
                      <input
                        type="checkbox"
                        checked={scheme}
                        onChange={(e) => setScheme(e.target.checked)}
                      />
                      {" "}Scheme
                    </label>
                  </div>
                  <div className="sck-header-item">
                    <label>
                      <input
                        type="checkbox"
                        checked={sms}
                        onChange={(e) => setSms(e.target.checked)}
                      />
                      {" "}sms
                    </label>
                  </div>
                  <div className="sck-header-item">
                    <label>EntryDate</label>
                    <input
                      type="date"
                      className="sck-input"
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                    />
                  </div>
                  <div className="sck-header-item">
                    <label>TIME</label>
                    <input
                      type="text"
                      className="sck-input"
                      value={currentTime}
                      disabled
                      style={{ width: "80px" }}
                    />
                  </div>
                </div>
              </div>

              {/* Right Mini Summary Table */}
              <div className="sck-header-right-table-wrap">
                <table className="sck-summary-table">
                  <thead>
                    <tr>
                      <th>Company</th>
                      <th>Tax</th>
                      <th>Last Bill No</th>
                      <th style={{ textAlign: "right" }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>&nbsp;</td>
                      <td>&nbsp;</td>
                      <td>&nbsp;</td>
                      <td style={{ textAlign: "right" }}>0</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 19-Column Grid */}
          <div className="sck-grid-container">
            <table className="sck-table">
              <thead>
                <tr>
                  <th style={{ width: "24px", textAlign: "center" }}>#</th>
                  <th style={{ width: "100px" }}>Barcode</th>
                  <th style={{ width: "160px" }}>Description</th>
                  <th style={{ width: "80px" }}>Salesman</th>
                  <th style={{ width: "90px" }}>Secondary Salesman</th>
                  <th style={{ width: "90px", textAlign: "right" }}>Sales Discount (%)</th>
                  <th style={{ width: "100px", textAlign: "right" }}>Sales Discount Amount</th>
                  <th style={{ width: "90px", textAlign: "right" }}>Fixed Discount (%)</th>
                  <th style={{ width: "100px", textAlign: "right" }}>Fixed Discount Amount</th>
                  <th style={{ width: "60px", textAlign: "right" }}>Mcm</th>
                  <th style={{ width: "50px", textAlign: "right" }}>Qty</th>
                  <th style={{ width: "70px", textAlign: "right" }}>Rate</th>
                  <th style={{ width: "80px", textAlign: "right" }}>Amount</th>
                  <th style={{ width: "90px" }}>Secondary Tax On</th>
                  <th style={{ width: "70px", textAlign: "center" }}>Sales Tax2</th>
                  <th style={{ width: "80px", textAlign: "right" }}>Sales Tax2 (%)</th>
                  <th style={{ width: "90px", textAlign: "right" }}>Sales Tax2 Amount</th>
                  <th style={{ width: "90px" }}>Third Level Tax On</th>
                  <th style={{ width: "70px", textAlign: "center" }}>Sales Tax3</th>
                  <th style={{ width: "80px", textAlign: "right" }}>Sale Tax (%)</th>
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
                        className="sck-input"
                        value={itm.barcode}
                        onChange={(e) => handleItemChange(idx, "barcode", e.target.value)}
                        onBlur={() => lookupBarcode(idx)}
                        onKeyDown={(e) => { if (e.key === "Enter") lookupBarcode(idx); }}
                        placeholder="Scan / Enter"
                        style={{ width: "95%" }}
                      />
                    </td>
                    <td>{itm.description}</td>
                    <td>
                      <input
                        type="text"
                        className="sck-input"
                        value={itm.salesman}
                        onChange={(e) => handleItemChange(idx, "salesman", e.target.value)}
                        style={{ width: "95%" }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="sck-input"
                        value={itm.secondarySalesman}
                        onChange={(e) => handleItemChange(idx, "secondarySalesman", e.target.value)}
                        style={{ width: "95%" }}
                      />
                    </td>
                    <td style={{ textAlign: "right" }}>{itm.saleDiscPer}</td>
                    <td style={{ textAlign: "right" }}>{itm.saleDiscAmt}</td>
                    <td style={{ textAlign: "right" }}>{itm.fixedDiscPer}</td>
                    <td style={{ textAlign: "right" }}>{itm.fixedDiscAmt}</td>
                    <td style={{ textAlign: "right" }}>{itm.mcm}</td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        className="sck-input"
                        value={itm.qty}
                        onChange={(e) => handleItemChange(idx, "qty", e.target.value)}
                        style={{ width: "95%", textAlign: "right" }}
                      />
                    </td>
                    <td style={{ textAlign: "right" }}>{itm.rate}</td>
                    <td style={{ textAlign: "right", fontWeight: 700 }}>{itm.amount}</td>
                    <td>{itm.secondaryTaxOn}</td>
                    <td style={{ textAlign: "center" }}>{itm.salesTax2}</td>
                    <td style={{ textAlign: "right" }}>{itm.salesTax2Per}</td>
                    <td style={{ textAlign: "right" }}>{itm.salesTax2Amt}</td>
                    <td>{itm.thirdLevelTaxOn}</td>
                    <td style={{ textAlign: "center" }}>{itm.salesTax3}</td>
                    <td style={{ textAlign: "right" }}>{itm.salesTax3Per}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Grid Footer */}
          <div className="sck-grid-footer">
            <span>{items.filter(i => i.barcode).length}</span>
            <span>{totalQty}</span>
          </div>

          {/* Bottom Bar: Big Display .00, Remarks, FilePath, Actions */}
          <div className="sck-bottom-panel">
            <div className="sck-big-display">
              {bigTotalDisplay}
            </div>

            <div className="sck-bottom-controls">
              <div className="sck-bottom-row">
                <label>Remarks</label>
                <input
                  type="text"
                  className="sck-input"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  style={{ flex: 1 }}
                />
              </div>
              <div className="sck-bottom-row">
                <label>FilePath</label>
                <input
                  type="text"
                  className="sck-input"
                  value={filePath}
                  onChange={(e) => setFilePath(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button className="sck-btn" style={{ padding: "0 6px" }}>...</button>
                <button className="sck-btn">Load Excel</button>
              </div>
            </div>

            <div style={{ display: "flex", gap: "6px" }}>
              <button className="sck-btn sck-btn-ok" onClick={handleSaveBill} disabled={loading}>
                <span>💾</span> OK
              </button>
              <button className="sck-btn sck-btn-close" onClick={handleClose}>
                <span>✕</span> Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
