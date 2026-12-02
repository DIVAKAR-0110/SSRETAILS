import React, { useState, useEffect } from "react";
import "./EmployeeStickerReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function EmployeeStickerReport({ adminId, onClose, onExit }) {
  const [stickerType, setStickerType] = useState("Employee"); // Employee, Customer, Supplier, Agent
  const [selectAll, setSelectAll] = useState(false);
  const [noOfStickers, setNoOfStickers] = useState(0);
  const [departmentCode, setDepartmentCode] = useState(0);
  const [entityCode, setEntityCode] = useState(0);

  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/sticker/employee-sticker/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.departments) setDepartments(data.departments);
        if (data.employees) setEmployees(data.employees);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = () => {
    setLoading(true);
    fetch(`${API_BASE}/sticker/employee-sticker/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sticker_type: stickerType,
        select_all: selectAll,
        no_of_stickers: Number(noOfStickers),
        department_code: departmentCode,
        entity_code: entityCode,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          const list = (data.rows || []).map((r) => ({
            ...r,
            Qty: noOfStickers > 0 ? noOfStickers : r.Qty || 1,
            Print: selectAll ? true : true,
          }));
          setRows(list);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleToggleSelectAll = (checked) => {
    setSelectAll(checked);
    setRows(rows.map((r) => ({ ...r, Print: checked })));
  };

  const handleRowCheck = (idx) => {
    const updated = [...rows];
    updated[idx].Print = !updated[idx].Print;
    setRows(updated);
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="sticker-container">
      <div className="sticker-panel">
        <div className="stn-header-title">Employee Sticker</div>

        <div className="stn-filter-box">
          <div className="stn-row" style={{ alignItems: "flex-start" }}>
            <div className="stn-field" style={{ flexDirection: "column", alignItems: "flex-start" }}>
              <span className="stn-label">Sticker Type</span>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "6px 20px",
                  border: "1px solid #d5cebf",
                  padding: "6px 12px",
                  backgroundColor: "#fff",
                  minWidth: "200px",
                }}
              >
                <label>
                  <input
                    type="radio"
                    name="empStkType"
                    checked={stickerType === "Employee"}
                    onChange={() => setStickerType("Employee")}
                  />
                  Employee
                </label>
                <label>
                  <input
                    type="radio"
                    name="empStkType"
                    checked={stickerType === "Customer"}
                    onChange={() => setStickerType("Customer")}
                  />
                  Customer
                </label>
                <label>
                  <input
                    type="radio"
                    name="empStkType"
                    checked={stickerType === "Supplier"}
                    onChange={() => setStickerType("Supplier")}
                  />
                  Supplier
                </label>
                <label>
                  <input
                    type="radio"
                    name="empStkType"
                    checked={stickerType === "Agent"}
                    onChange={() => setStickerType("Agent")}
                  />
                  Agent
                </label>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px", flex: 1, maxWidth: "450px" }}>
              <div className="stn-field">
                <span className="stn-label" style={{ width: "80px" }}>
                  Department
                </span>
                <select
                  className="stn-select"
                  value={departmentCode}
                  onChange={(e) => setDepartmentCode(Number(e.target.value))}
                  style={{ flex: 1 }}
                >
                  <option value={0}>[ALL]</option>
                  {departments.map((d) => (
                    <option key={d.Code} value={d.Code}>
                      {d.Name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="stn-field">
                <span className="stn-label" style={{ width: "80px" }}>
                  {stickerType}
                </span>
                <select
                  className="stn-select"
                  value={entityCode}
                  onChange={(e) => setEntityCode(Number(e.target.value))}
                  style={{ flex: 1 }}
                >
                  <option value={0}>[ALL]</option>
                  {employees.map((e) => (
                    <option key={e.Code} value={e.Code}>
                      {e.Name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              className="stn-btn stn-btn-grid"
              onClick={handleSubmit}
              disabled={loading}
              style={{ marginTop: "24px" }}
            >
              {loading ? "Loading..." : "Submit"}
            </button>
          </div>

          <div className="stn-row" style={{ marginTop: "6px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={selectAll}
                onChange={(e) => handleToggleSelectAll(e.target.checked)}
              />
              SelectAll
            </label>

            <div className="stn-field" style={{ marginLeft: "20px" }}>
              <span className="stn-label">No Of Stickers</span>
              <input
                type="number"
                className="stn-input"
                value={noOfStickers}
                onChange={(e) => setNoOfStickers(Number(e.target.value))}
                style={{ width: "50px", textAlign: "right" }}
                min={0}
              />
            </div>
          </div>
        </div>

        <div className="stn-grid-wrapper">
          <table className="stn-table">
            <thead>
              <tr>
                <th style={{ width: "24px" }}></th>
                <th>EmployeeName</th>
                <th>Employee No</th>
                <th>Address1</th>
                <th>Address2</th>
                <th>City</th>
                <th>State</th>
                <th>PhoneNo</th>
                <th>Mobile</th>
                <th>Pincode</th>
                <th style={{ textAlign: "right" }}>Qty</th>
                <th style={{ textAlign: "center" }}>Print</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="12" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No sticker entities found. Choose type and click Submit.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr
                    key={idx}
                    className={selectedIdx === idx ? "selected" : ""}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    <td className="stn-row-indicator">{selectedIdx === idx ? "►" : ""}</td>
                    <td>{r.EntityName}</td>
                    <td>{r.EntityNo}</td>
                    <td>{r.Address1}</td>
                    <td>{r.Address2}</td>
                    <td>{r.City}</td>
                    <td>{r.State}</td>
                    <td>{r.PhoneNo}</td>
                    <td>{r.Mobile}</td>
                    <td>{r.Pincode}</td>
                    <td style={{ textAlign: "right" }}>{r.Qty}</td>
                    <td style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={!!r.Print}
                        onChange={() => handleRowCheck(idx)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="stn-footer" style={{ justifyContent: "flex-end", gap: "10px" }}>
          <button
            className="stn-btn stn-btn-grid"
            onClick={() => alert(`Printing stickers for ${rows.filter((r) => r.Print).length} entities...`)}
          >
            Print
          </button>
          <button className="stn-btn stn-btn-close" onClick={handleClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
