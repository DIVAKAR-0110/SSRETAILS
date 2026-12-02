// frontend/src/Component/Transaction/Sales/SalesInvoiceEdit.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesInvoiceEdit.css";

const API_BASE = "http://localhost:8000";

export default function SalesInvoiceEdit({ adminId, isManual = false, onClose, onExit }) {
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [entryNo, setEntryNo] = useState("");
  const [activeTab, setActiveTab] = useState(1);
  const [remarks, setRemarks] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Tab 1: Invoice 1 Items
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
      saleDiscPer: 0
    }
  ]);
  const [selectedItemIdx, setSelectedItemIdx] = useState(0);

  // Tab 2: Add Or Less 2
  const [itemValue, setItemValue] = useState("0.00");
  const [addOrLessRows, setAddOrLessRows] = useState([
    { id: 1, particulars: "[Select]", type: "", percent: 0, amountOn: "0.00", amount: "0.00", roundOff: "0.00", netAmount: "0.00" }
  ]);
  const [invoiceValue, setInvoiceValue] = useState("0.00");
  const [advanceRows, setAdvanceRows] = useState([
    { id: 1, paytype: "CASH", amount: "0.00", refNo: "", date: "", bank: "" },
    { id: 2, paytype: "CARD", amount: "0.00", refNo: "", date: "", bank: "" },
    { id: 3, paytype: "CHEQUE", amount: "0.00", refNo: "", date: "", bank: "" }
  ]);

  const handleClose = onClose || onExit || (() => {});

  const handleLookupInvoice = () => {
    if (!entryNo.trim()) return;
    setLoading(true);
    setStatusMsg("");

    axios.get(`${API_BASE}/api/sales-invoice/sales-invoice-edit/lookup-invoice/`, {
      params: {
        entry_no: entryNo.trim(),
        location_code: 1
      }
    })
      .then((res) => {
        if (res.data?.success && res.data.invoice) {
          const inv = res.data.invoice;
          if (inv.entry_date) setEntryDate(inv.entry_date);
          if (inv.remarks) setRemarks(inv.remarks);

          if (inv.items && inv.items.length > 0) {
            setItems(inv.items.map((it, idx) => ({
              id: idx + 1,
              barcode: it.barcode || "",
              description: it.description || "",
              salesman: String(it.salesman1_code || it.salesman || "0"),
              mcm: parseFloat(it.mcm || 0).toFixed(2),
              qty: parseInt(it.qty || 1),
              rate: parseFloat(it.rate || 0).toFixed(2),
              amount: parseFloat(it.amount || 0).toFixed(2),
              lastBit: parseFloat(it.last_bit || it.lastBit || 0).toFixed(2),
              saleDiscPer: parseFloat(it.sale_disc_per || it.saleDiscPer || 0)
            })));
          }

          if (inv.taxes && inv.taxes.length > 0) {
            setAddOrLessRows(inv.taxes.map((tx, idx) => ({
              id: idx + 1,
              particulars: tx.particulars || "Tax",
              type: tx.add_or_less_type ? "Add" : "Less",
              percent: parseFloat(tx.tax_percent || 0),
              amountOn: parseFloat(tx.tax_on_amount || 0).toFixed(2),
              amount: parseFloat(tx.amount || 0).toFixed(2),
              roundOff: parseFloat(tx.round_off || 0).toFixed(2),
              netAmount: parseFloat(tx.net_amount || 0).toFixed(2)
            })));
          }

          setStatusMsg(`Loaded Invoice #${entryNo}`);
        } else {
          setStatusMsg("Invoice not found.");
        }
      })
      .catch((err) => {
        setStatusMsg("Lookup error: " + (err.response?.data?.message || err.message));
      })
      .finally(() => setLoading(false));
  };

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

  const totalAmount = items.reduce((acc, itm) => acc + (parseFloat(itm.amount) || 0), 0);
  const bigTotalDisplay = totalAmount > 0 ? totalAmount.toFixed(2) : ".00";

  const handleSave = () => {
    if (!entryNo.trim()) {
      alert("Please enter Entry No.");
      return;
    }

    setLoading(true);
    setStatusMsg("");

    axios.post(`${API_BASE}/api/sales-invoice/sales-invoice-edit/save-edit/`, {
      entry_no: entryNo.trim(),
      location_code: 1,
      entry_date: entryDate,
      remarks: remarks,
      is_manual: isManual,
      items: items.filter(i => i.barcode).map((itm) => ({
        barcode: itm.barcode,
        description: itm.description,
        qty: parseInt(itm.qty) || 1,
        rate: parseFloat(itm.rate) || 0,
        amount: parseFloat(itm.amount) || 0,
        mcm: parseFloat(itm.mcm) || 0,
        last_bit: parseFloat(itm.lastBit) || 0,
        sale_disc_per: parseFloat(itm.saleDiscPer) || 0,
        auto_or_manual: isManual,
        description_edit: isManual
      }))
    })
      .then((res) => {
        if (res.data?.success) {
          alert(`Sales Invoice ${entryNo} updated successfully!`);
          setStatusMsg(`Invoice ${entryNo} updated successfully.`);
        } else {
          alert("Update failed: " + (res.data?.message || "Unknown error"));
          setStatusMsg("Update failed: " + res.data?.message);
        }
      })
      .catch((err) => {
        alert("Save error: " + (err.response?.data?.message || err.message));
        setStatusMsg("Save error: " + (err.response?.data?.message || err.message));
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="siedit-root">
      {/* Header Box */}
      <div className="siedit-header-box">
        <div className="siedit-header-title">
          {isManual ? "SALES INVOICE MANUAL EDIT" : "SALES INVOICE EDIT"}
        </div>
        <div className="siedit-header-row">
          <div className="siedit-header-item">
            <label>EntryDate</label>
            <input
              type="date"
              className="siedit-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </div>
          <div className="siedit-header-item">
            <label>Entry No</label>
            <input
              type="text"
              className="siedit-input"
              value={entryNo}
              onChange={(e) => setEntryNo(e.target.value)}
              onBlur={handleLookupInvoice}
              onKeyDown={(e) => { if (e.key === "Enter") handleLookupInvoice(); }}
              placeholder="Enter Entry No & hit Enter"
              style={{ width: "160px" }}
            />
          </div>
          <div style={{ marginLeft: "auto", color: "#666", fontStyle: "italic" }}>
            {statusMsg}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="siedit-tabs">
        <button
          className={`siedit-tab-btn ${activeTab === 1 ? "active" : ""}`}
          onClick={() => setActiveTab(1)}
        >
          Invoice 1
        </button>
        <button
          className={`siedit-tab-btn ${activeTab === 2 ? "active" : ""}`}
          onClick={() => setActiveTab(2)}
        >
          Add Or Less 2
        </button>
      </div>

      {/* Tab Content */}
      <div className="siedit-tab-content">
        {activeTab === 1 && (
          <table className="siedit-table">
            <thead>
              <tr>
                <th style={{ width: "24px", textAlign: "center" }}>#</th>
                <th style={{ width: "120px" }}>Barcode</th>
                <th style={{ width: "220px" }}>Description</th>
                <th style={{ width: "90px" }}>Salesman</th>
                <th style={{ width: "70px", textAlign: "right" }}>Mcm</th>
                <th style={{ width: "60px", textAlign: "right" }}>Qty</th>
                <th style={{ width: "80px", textAlign: "right" }}>Rate</th>
                <th style={{ width: "90px", textAlign: "right" }}>Amount</th>
                <th style={{ width: "70px", textAlign: "right" }}>Last Bit</th>
                <th style={{ width: "90px", textAlign: "right" }}>Sales Discount (%)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((itm, idx) => (
                <tr
                  key={itm.id}
                  className={selectedItemIdx === idx ? "selected" : ""}
                  onClick={() => setSelectedItemIdx(idx)}
                >
                  <td style={{ textAlign: "center" }}>
                    {selectedItemIdx === idx ? "▶ " : ""}{idx + 1}
                  </td>
                  <td>{itm.barcode}</td>
                  <td>
                    {isManual ? (
                      <input
                        type="text"
                        className="siedit-input"
                        value={itm.description}
                        onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                        style={{ width: "95%" }}
                      />
                    ) : (
                      itm.description
                    )}
                  </td>
                  <td>
                    <input
                      type="text"
                      className="siedit-input"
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
                      className="siedit-input"
                      value={itm.qty}
                      onChange={(e) => handleItemChange(idx, "qty", e.target.value)}
                      style={{ width: "95%", textAlign: "right" }}
                    />
                  </td>
                  <td>
                    {isManual ? (
                      <input
                        type="number"
                        step="0.01"
                        className="siedit-input"
                        value={itm.rate}
                        onChange={(e) => handleItemChange(idx, "rate", e.target.value)}
                        style={{ width: "95%", textAlign: "right" }}
                      />
                    ) : (
                      <span style={{ textAlign: "right", display: "block" }}>{itm.rate}</span>
                    )}
                  </td>
                  <td style={{ textAlign: "right", fontWeight: 700 }}>{itm.amount}</td>
                  <td style={{ textAlign: "right" }}>{itm.lastBit}</td>
                  <td style={{ textAlign: "right" }}>
                    <input
                      type="number"
                      step="0.01"
                      className="siedit-input"
                      value={itm.saleDiscPer}
                      onChange={(e) => handleItemChange(idx, "saleDiscPer", e.target.value)}
                      style={{ width: "95%", textAlign: "right" }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 2 && (
          <div className="siedit-tab2-wrap">
            <div className="siedit-value-row">
              <label>Item Value</label>
              <input
                type="text"
                className="siedit-input"
                value={totalAmount.toFixed(2)}
                disabled
                style={{ width: "140px" }}
              />
            </div>

            <fieldset className="siedit-sub-fieldset">
              <legend className="siedit-sub-legend">Add Or Less</legend>
              <table className="siedit-table">
                <thead>
                  <tr>
                    <th style={{ width: "24px" }}>#</th>
                    <th>Particulars</th>
                    <th style={{ width: "80px" }}>Type</th>
                    <th style={{ width: "70px", textAlign: "right" }}>Percent</th>
                    <th style={{ width: "90px", textAlign: "right" }}>AmountOn</th>
                    <th style={{ width: "90px", textAlign: "right" }}>Amount</th>
                    <th style={{ width: "80px", textAlign: "right" }}>RoundOff</th>
                    <th style={{ width: "90px", textAlign: "right" }}>NetAmount</th>
                  </tr>
                </thead>
                <tbody>
                  {addOrLessRows.map((r, idx) => (
                    <tr key={r.id}>
                      <td style={{ textAlign: "center" }}>▶ {idx + 1}</td>
                      <td>{r.particulars}</td>
                      <td>{r.type}</td>
                      <td style={{ textAlign: "right" }}>{r.percent}</td>
                      <td style={{ textAlign: "right" }}>{r.amountOn}</td>
                      <td style={{ textAlign: "right" }}>{r.amount}</td>
                      <td style={{ textAlign: "right" }}>{r.roundOff}</td>
                      <td style={{ textAlign: "right" }}>{r.netAmount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </fieldset>

            <div className="siedit-value-row">
              <label>Invoice Value</label>
              <input
                type="text"
                className="siedit-input"
                value={totalAmount.toFixed(2)}
                disabled
                style={{ width: "140px" }}
              />
            </div>

            <fieldset className="siedit-sub-fieldset">
              <legend className="siedit-sub-legend">Advance</legend>
              <table className="siedit-table">
                <thead>
                  <tr>
                    <th style={{ width: "24px" }}>#</th>
                    <th style={{ width: "90px" }}>Paytype</th>
                    <th style={{ width: "110px", textAlign: "right" }}>Amount</th>
                    <th style={{ width: "130px" }}>Reference No</th>
                    <th style={{ width: "100px" }}>Date</th>
                    <th>Bank</th>
                  </tr>
                </thead>
                <tbody>
                  {advanceRows.map((adv, idx) => (
                    <tr key={adv.id}>
                      <td style={{ textAlign: "center" }}>▶ {idx + 1}</td>
                      <td>{adv.paytype}</td>
                      <td style={{ textAlign: "right" }}>
                        <input
                          type="number"
                          step="0.01"
                          className="siedit-input"
                          value={adv.amount}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAdvanceRows(prev => {
                              const up = [...prev];
                              up[idx] = { ...up[idx], amount: val };
                              return up;
                            });
                          }}
                          style={{ width: "95%", textAlign: "right" }}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="siedit-input"
                          value={adv.refNo}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAdvanceRows(prev => {
                              const up = [...prev];
                              up[idx] = { ...up[idx], refNo: val };
                              return up;
                            });
                          }}
                          style={{ width: "95%" }}
                        />
                      </td>
                      <td>{adv.date}</td>
                      <td>{adv.bank}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </fieldset>
          </div>
        )}
      </div>

      {/* Bottom Bar */}
      <div className="siedit-bottom-bar">
        <div className="siedit-big-display">{bigTotalDisplay}</div>

        <div className="siedit-remarks-wrap">
          <label>Remarks</label>
          <input
            type="text"
            className="siedit-input"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            style={{ flex: 1 }}
          />
        </div>

        <div style={{ display: "flex", gap: "6px" }}>
          <button className="siedit-btn siedit-btn-ok" onClick={handleSave} disabled={loading}>
            <span>💾</span> OK
          </button>
          <button className="siedit-btn siedit-btn-close" onClick={handleClose}>
            <span>✕</span> Close
          </button>
        </div>
      </div>
    </div>
  );
}
