// frontend/src/Component/Transaction/Sales/SalesDiscountLess.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesDiscountLess.css";

const API_BASE = "http://localhost:8000";

export default function SalesDiscountLess({ adminId, onClose, onExit }) {
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(1);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Rows matching UI 3:
  // Prefix | BillNo | Before Disc Amt | Cur Disc % | Cur Disc Amt | Bill Amount | New Disc % | New Disc Amt | New Bill Amount
  const [rows, setRows] = useState([
    {
      id: 1,
      prefix: "",
      billNo: "",
      beforeDiscAmt: "0.00",
      curDiscPer: "0.00",
      curDiscAmt: "0.00",
      billAmount: "0.00",
      newDiscPer: "0.00",
      newDiscAmt: "0.00",
      newBillAmount: "0.00",
      verified: false
    }
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const handleClose = onClose || onExit || (() => {});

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

  const handleRowChange = (index, field, value) => {
    setRows((prev) => {
      const updated = [...prev];
      const r = { ...updated[index], [field]: value };

      const beforeAmt = parseFloat(r.beforeDiscAmt) || 0;

      if (field === "newDiscPer") {
        const p = parseFloat(value) || 0;
        const newDiscAmt = ((beforeAmt * p) / 100);
        r.newDiscAmt = newDiscAmt.toFixed(2);
        r.newBillAmount = Math.max(0, beforeAmt - newDiscAmt).toFixed(2);
      } else if (field === "newDiscAmt") {
        const dA = parseFloat(value) || 0;
        r.newDiscPer = beforeAmt > 0 ? ((dA / beforeAmt) * 100).toFixed(2) : "0.00";
        r.newBillAmount = Math.max(0, beforeAmt - dA).toFixed(2);
      }

      updated[index] = r;
      return updated;
    });
  };

  const lookupBill = (index) => {
    const r = rows[index];
    if (!r.billNo) return;
    setLoading(true);
    setStatusMsg("");

    axios.get(`${API_BASE}/api/sales/sales-discount-less/query-bills/`, {
      params: {
        location_code: selectedLocation,
        bill_no: r.billNo,
        prefix: r.prefix,
        entry_date: entryDate
      }
    })
      .then((res) => {
        if (res.data?.success && res.data.bills?.length > 0) {
          const b = res.data.bills[0];
          setRows((prev) => {
            const updated = [...prev];
            const beforeAmt = parseFloat(b.total_amount || b.net_bill_amount || 0);
            const curDiscPer = parseFloat(b.final_disc_per || 0);
            const curDiscAmt = parseFloat(b.final_disc_amt || 0);
            const billAmt = parseFloat(b.net_bill_amount || 0);

            updated[index] = {
              ...updated[index],
              prefix: b.bill_prefix || r.prefix,
              billNo: b.bill_no,
              beforeDiscAmt: beforeAmt.toFixed(2),
              curDiscPer: curDiscPer.toFixed(2),
              curDiscAmt: curDiscAmt.toFixed(2),
              billAmount: billAmt.toFixed(2),
              newDiscPer: curDiscPer.toFixed(2),
              newDiscAmt: curDiscAmt.toFixed(2),
              newBillAmount: billAmt.toFixed(2),
              verified: true
            };
            return updated;
          });
          setStatusMsg(`Bill #${b.bill_no} retrieved.`);
        } else {
          setStatusMsg("No active bill found for given No & Prefix.");
        }
      })
      .catch((err) => {
        setStatusMsg("Lookup error: " + (err.response?.data?.error || err.message));
      })
      .finally(() => setLoading(false));
  };

  const handleApply = () => {
    const row = rows[selectedIndex];
    if (!row || !row.verified || !row.billNo) {
      alert("Please enter and verify a bill first.");
      return;
    }

    setLoading(true);
    setStatusMsg("");

    axios.post(`${API_BASE}/api/sales/sales-discount-less/apply-discount/`, {
      location_code: parseInt(selectedLocation) || 1,
      bill_no: parseInt(row.billNo),
      bill_prefix: row.prefix || "",
      new_disc_per: parseFloat(row.newDiscPer) || 0,
      new_disc_amt: parseFloat(row.newDiscAmt) || 0,
      new_net_amount: parseFloat(row.newBillAmount) || 0
    })
      .then((res) => {
        if (res.data?.success) {
          alert("Discount applied successfully! New Bill Amount: " + res.data.new_bill_amount);
          setStatusMsg("Discount applied successfully.");
          lookupBill(selectedIndex);
        } else {
          alert("Failed to apply discount: " + (res.data?.error || "Unknown error"));
          setStatusMsg("Failed: " + res.data?.error);
        }
      })
      .catch((err) => {
        alert("Apply error: " + (err.response?.data?.error || err.message));
        setStatusMsg("Apply error: " + (err.response?.data?.error || err.message));
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="sdl-root">
      <fieldset className="sdl-fieldset">
        <legend className="sdl-legend">SALES DISCOUNT LESS</legend>
        <div className="sdl-header-row">
          <div className="sdl-form-item">
            <label>Entry Date</label>
            <input
              type="date"
              className="sdl-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </div>
          <div className="sdl-form-item">
            <label>Location</label>
            <select
              className="sdl-select"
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
          <div style={{ marginLeft: "auto", color: "#666", fontStyle: "italic" }}>
            {statusMsg}
          </div>
        </div>
      </fieldset>

      <div className="sdl-grid-container">
        <table className="sdl-table">
          <thead>
            <tr>
              <th style={{ width: "24px", textAlign: "center" }}>#</th>
              <th style={{ width: "90px" }}>Prefix</th>
              <th style={{ width: "110px" }}>BillNo</th>
              <th style={{ width: "110px", textAlign: "right" }}>Before Disc Amt</th>
              <th style={{ width: "90px", textAlign: "right" }}>Cur Disc %</th>
              <th style={{ width: "110px", textAlign: "right" }}>Cur Disc Amt</th>
              <th style={{ width: "110px", textAlign: "right" }}>Bill Amount</th>
              <th style={{ width: "90px", textAlign: "right" }}>New Disc %</th>
              <th style={{ width: "110px", textAlign: "right" }}>New Disc Amt</th>
              <th style={{ width: "120px", textAlign: "right" }}>New Bill Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={row.id}
                className={selectedIndex === idx ? "selected" : ""}
                onClick={() => setSelectedIndex(idx)}
              >
                <td style={{ textAlign: "center" }}>
                  {selectedIndex === idx ? "▶ " : ""}{idx + 1}
                </td>
                <td>
                  <input
                    type="text"
                    className="sdl-input"
                    value={row.prefix}
                    onChange={(e) => handleRowChange(idx, "prefix", e.target.value)}
                    style={{ width: "90%" }}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    className="sdl-input"
                    value={row.billNo}
                    onChange={(e) => handleRowChange(idx, "billNo", e.target.value)}
                    onBlur={() => lookupBill(idx)}
                    onKeyDown={(e) => { if (e.key === "Enter") lookupBill(idx); }}
                    placeholder="Enter & press Enter"
                    style={{ width: "90%" }}
                  />
                </td>
                <td style={{ textAlign: "right" }}>{row.beforeDiscAmt}</td>
                <td style={{ textAlign: "right" }}>{row.curDiscPer}</td>
                <td style={{ textAlign: "right" }}>{row.curDiscAmt}</td>
                <td style={{ textAlign: "right" }}>{row.billAmount}</td>
                <td>
                  <input
                    type="number"
                    step="0.01"
                    className="sdl-input"
                    value={row.newDiscPer}
                    onChange={(e) => handleRowChange(idx, "newDiscPer", e.target.value)}
                    style={{ width: "90%", textAlign: "right" }}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step="0.01"
                    className="sdl-input"
                    value={row.newDiscAmt}
                    onChange={(e) => handleRowChange(idx, "newDiscAmt", e.target.value)}
                    style={{ width: "90%", textAlign: "right" }}
                  />
                </td>
                <td style={{ textAlign: "right", fontWeight: 700, color: selectedIndex === idx ? "#fff" : "#006600" }}>
                  {row.newBillAmount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sdl-bottom-bar">
        <button className="sdl-btn sdl-btn-apply" onClick={handleApply} disabled={loading}>
          Apply
        </button>
        <button className="sdl-btn sdl-btn-close" onClick={handleClose}>
          Close
        </button>
      </div>
    </div>
  );
}
