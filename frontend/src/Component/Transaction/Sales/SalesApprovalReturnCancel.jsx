// frontend/src/Component/Transaction/Sales/SalesApprovalReturnCancel.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesApprovalReturnCancel.css";

const API_BASE = "http://localhost:8000";

export default function SalesApprovalReturnCancel({ adminId, onClose, onExit }) {
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(1);
  const [user, setUser] = useState("SUPERUSER");
  const [isGroupBill, setIsGroupBill] = useState(false);
  const [groupPrefix, setGroupPrefix] = useState("");
  const [groupBillNo, setGroupBillNo] = useState("");
  const [reason, setReason] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Rows for approval return cancel matching UI 2
  const [rows, setRows] = useState([
    { id: 1, prefix: "", billNo: "", amount: "0.00", verified: false }
  ]);
  const [selectedRowIndex, setSelectedRowIndex] = useState(0);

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

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      { id: prev.length + 1, prefix: "", billNo: "", amount: "0.00", verified: false }
    ]);
  };

  const handleRowChange = (index, field, value) => {
    setRows((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const lookupReturnBill = (index) => {
    const row = rows[index];
    if (!row.billNo) return;
    setLoading(true);
    setStatusMsg("");

    axios.get(`${API_BASE}/api/sales-approval/sales-approval-return-cancel/lookup-return-bill/`, {
      params: {
        location_code: selectedLocation,
        bill_no: row.billNo,
        prefix: row.prefix
      }
    })
      .then((res) => {
        if (res.data?.success) {
          const b = res.data.bill;
          setRows((prev) => {
            const updated = [...prev];
            updated[index] = {
              ...updated[index],
              prefix: b.bill_prefix || row.prefix,
              amount: parseFloat(b.amount || 0).toFixed(2),
              verified: true,
              rawBill: b
            };
            return updated;
          });
          setStatusMsg(`Approval Return Bill #${b.bill_no} loaded successfully.`);
        } else {
          setStatusMsg(res.data?.message || "Approval Return Bill not found.");
        }
      })
      .catch((err) => {
        setStatusMsg("Error searching return bill: " + (err.response?.data?.message || err.message));
      })
      .finally(() => setLoading(false));
  };

  const handleOkSubmit = () => {
    const validRows = rows.filter((r) => r.verified && r.billNo);
    if (validRows.length === 0) {
      alert("Please enter and verify at least one Approval Return Bill No before saving.");
      return;
    }
    if (!reason.trim()) {
      alert("Please provide a Reason for cancelling.");
      return;
    }

    if (!window.confirm("Are you sure you want to cancel the selected sales approval return bill(s)?")) {
      return;
    }

    setLoading(true);
    setStatusMsg("");

    const rowToCancel = validRows[0];
    axios.post(`${API_BASE}/api/sales-approval/sales-approval-return-cancel/cancel-return-bill/`, {
      location_code: parseInt(selectedLocation) || 1,
      bill_no: parseInt(rowToCancel.billNo),
      bill_prefix: rowToCancel.prefix || "",
      user_id: user,
      reason: reason
    })
      .then((res) => {
        if (res.data?.success) {
          alert("Sales Approval Return Bill Cancelled successfully!");
          setStatusMsg("Sales Approval Return Bill Cancelled successfully.");
          setRows([{ id: 1, prefix: "", billNo: "", amount: "0.00", verified: false }]);
          setReason("");
        } else {
          alert("Cancel failed: " + (res.data?.message || res.data?.error || "Unknown error"));
          setStatusMsg("Cancel failed: " + (res.data?.message || res.data?.error));
        }
      })
      .catch((err) => {
        alert("Cancel error: " + (err.response?.data?.message || err.response?.data?.error || err.message));
        setStatusMsg("Cancel error: " + (err.response?.data?.message || err.response?.data?.error || err.message));
      })
      .finally(() => setLoading(false));
  };

  const totalAmount = rows.reduce((acc, r) => acc + (parseFloat(r.amount) || 0), 0).toFixed(2);

  return (
    <div className="sac-root">
      {/* ERP Command Toolbar */}
      <div className="sac-toolbar">
        <button className="sac-tool-btn" onClick={() => { setRows([{ id: 1, prefix: "", billNo: "", amount: "0.00", verified: false }]); setReason(""); }}>
          <span>📄</span> Add &#123;F2&#125;
        </button>
        <button className="sac-tool-btn" onClick={() => handleAddRow()}>
          <span>✏️</span> Edit &#123;F3&#125;
        </button>
        <button className="sac-tool-btn" onClick={() => { setRows([{ id: 1, prefix: "", billNo: "", amount: "0.00", verified: false }]); }}>
          <span>❌</span> Cancel &#123;F6&#125;
        </button>
        <button className="sac-tool-btn" onClick={() => lookupReturnBill(selectedRowIndex)}>
          <span>🔍</span> View &#123;F7&#125;
        </button>
        <button className="sac-tool-btn" onClick={handleClose}>
          <span>🚪</span> Exit &#123;Ctrl+F4&#125;
        </button>
      </div>

      {/* Fieldset: SALES APPROVAL RETURN CANCEL ENTRY */}
      <fieldset className="sac-fieldset">
        <legend className="sac-legend">SALES APPROVAL RETURN CANCEL ENTRY</legend>
        <div className="sac-form-row">
          <div className="sac-form-item">
            <label>Entry Date</label>
            <input
              type="date"
              className="sac-input"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </div>
          <div className="sac-form-item">
            <label>Location</label>
            <select
              className="sac-select"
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
          <div className="sac-form-item">
            <label>User</label>
            <input
              type="text"
              className="sac-input"
              value={user}
              disabled
              style={{ width: "120px" }}
            />
          </div>
        </div>

        <div className="sac-form-row">
          <div className="sac-form-item">
            <label>
              <input
                type="checkbox"
                checked={isGroupBill}
                onChange={(e) => setIsGroupBill(e.target.checked)}
              />
              {" "}Group Bill
            </label>
          </div>
          <div className="sac-form-item">
            <label>Prefix</label>
            <input
              type="text"
              className="sac-input"
              value={groupPrefix}
              disabled={!isGroupBill}
              onChange={(e) => setGroupPrefix(e.target.value)}
              style={{ width: "80px" }}
            />
          </div>
          <div className="sac-form-item">
            <label>Group Bill No</label>
            <input
              type="text"
              className="sac-input"
              value={groupBillNo}
              disabled={!isGroupBill}
              onChange={(e) => setGroupBillNo(e.target.value)}
              style={{ width: "120px" }}
            />
          </div>
        </div>
      </fieldset>

      {/* Grid: Cancel Details */}
      <fieldset className="sac-fieldset" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <legend className="sac-legend">Cancel Details</legend>
        <div className="sac-grid-container">
          <table className="sac-table">
            <thead>
              <tr>
                <th style={{ width: "30px", textAlign: "center" }}>#</th>
                <th style={{ width: "180px" }}>Prefix</th>
                <th style={{ width: "240px" }}>Bill No</th>
                <th style={{ width: "180px", textAlign: "right" }}>Amount</th>
                <th style={{ width: "80px", textAlign: "center" }}>View</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr
                  key={row.id}
                  className={selectedRowIndex === idx ? "selected" : ""}
                  onClick={() => setSelectedRowIndex(idx)}
                >
                  <td style={{ textAlign: "center" }}>
                    {selectedRowIndex === idx ? "▶ " : ""}{idx + 1}
                  </td>
                  <td>
                    <input
                      type="text"
                      className="sac-input"
                      value={row.prefix}
                      onChange={(e) => handleRowChange(idx, "prefix", e.target.value)}
                      style={{ width: "95%" }}
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      className="sac-input"
                      value={row.billNo}
                      onChange={(e) => handleRowChange(idx, "billNo", e.target.value)}
                      onBlur={() => lookupReturnBill(idx)}
                      onKeyDown={(e) => { if (e.key === "Enter") lookupReturnBill(idx); }}
                      placeholder="Enter Return Bill No & hit Enter"
                      style={{ width: "95%" }}
                    />
                  </td>
                  <td style={{ textAlign: "right" }}>{row.amount}</td>
                  <td style={{ textAlign: "center" }}>
                    <button
                      className="sac-tool-btn"
                      style={{ height: "18px", padding: "0 6px" }}
                      onClick={() => lookupReturnBill(idx)}
                    >
                      ...
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="sac-grid-footer">
          <div style={{ width: "450px" }}>Count: {rows.length}</div>
          <div style={{ width: "180px", textAlign: "right" }}>Total: {totalAmount}</div>
          <div style={{ flex: 1 }}>{statusMsg}</div>
        </div>
      </fieldset>

      {/* Reason */}
      <div className="sac-reason-container">
        <label>Reason</label>
        <textarea
          className="sac-textarea"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Enter sales approval return cancellation reason..."
        />
      </div>

      {/* Bottom Action Bar */}
      <div className="sac-bottom-bar">
        <button className="sac-btn sac-btn-ok" onClick={handleOkSubmit} disabled={loading}>
          <span>💾</span> OK
        </button>
        <button className="sac-btn sac-btn-close" onClick={handleClose}>
          <span>✕</span> Close
        </button>
      </div>
    </div>
  );
}
