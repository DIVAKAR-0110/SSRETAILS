import React, { useState, useEffect } from "react";
import "../PurchaseOrder/PurchaseOrderReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function CourierReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [courierCode, setCourierCode] = useState(0);
  const [entryNo, setEntryNo] = useState("");
  const [type, setType] = useState("Inward");
  const [verifyStatus, setVerifyStatus] = useState("ALL");
  const [isCondense, setIsCondense] = useState(false);

  const [couriers, setCouriers] = useState([]);
  const [rows, setRows] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/inventory-other/courier/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.couriers) setCouriers(data.couriers);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/inventory-other/courier/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        courier_code: courierCode,
        entry_no: entryNo,
        type: type,
        verify_status: verifyStatus,
        is_condense: isCondense,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else setRows(data.rows || []);
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/reports/inventory-other/courier/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        courier_code: courierCode,
        entry_no: entryNo,
        type: type,
        verify_status: verifyStatus,
      }),
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `CourierReport_${fromDate}_${toDate}.csv`;
        a.click();
      })
      .catch((err) => alert(err.message));
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="erp-report-container">
      <div className="erp-report-panel">
        <div className="erp-header-title">Courier Report</div>
        <div className="erp-filter-box">
          <div className="erp-filter-legend">▲ Filter</div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label" style={{ width: "65px" }}>From Date</span>
              <input type="date" className="erp-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="erp-field">
              <span className="erp-label" style={{ width: "40px" }}>Type</span>
              <select className="erp-select" style={{ width: "160px" }} value={type} onChange={(e) => setType(e.target.value)}>
                <option value="Inward">Inward</option>
                <option value="Outward">Outward</option>
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label">Entry No</span>
              <input type="text" className="erp-input" style={{ width: "160px" }} value={entryNo} onChange={(e) => setEntryNo(e.target.value)} />
            </div>
          </div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label" style={{ width: "65px" }}>To Date</span>
              <input type="date" className="erp-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
            <div className="erp-field">
              <span className="erp-label" style={{ width: "40px" }}>From</span>
              <select className="erp-select" style={{ width: "160px" }}>
                <option value="">[SELECT]</option>
              </select>
            </div>
            <div className="erp-field" style={{ gap: "10px" }}>
              <span className="erp-label">Verify</span>
              <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                <input type="radio" name="cr_verify" checked={verifyStatus === "ALL"} onChange={() => setVerifyStatus("ALL")} />
                ALL
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                <input type="radio" name="cr_verify" checked={verifyStatus === "Not Verify"} onChange={() => setVerifyStatus("Not Verify")} />
                Not Verify
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                <input type="radio" name="cr_verify" checked={verifyStatus === "Verify"} onChange={() => setVerifyStatus("Verify")} />
                Verify
              </label>
            </div>
          </div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label" style={{ width: "65px" }}>Courier</span>
              <select className="erp-select" style={{ width: "180px" }} value={courierCode} onChange={(e) => setCourierCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {couriers.map((c) => (
                  <option key={c.Code} value={c.Code}>{c.Name}</option>
                ))}
              </select>
            </div>
            <div className="erp-field" style={{ gap: "10px" }}>
              <span className="erp-label">Type</span>
              <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                <input type="radio" name="cr_type" checked={type === "Inward"} onChange={() => setType("Inward")} />
                Inward
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                <input type="radio" name="cr_type" checked={type === "Outward"} onChange={() => setType("Outward")} />
                Outward
              </label>
            </div>
            <div className="erp-btn-row">
              <button className="erp-btn erp-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
              <button className="erp-btn" onClick={() => window.print()}>PrintView</button>
              <button className="erp-btn" onClick={handleExport}>ExportTOXL</button>
              <button className="erp-btn erp-btn-red" onClick={handleClose}>Close</button>
            </div>
          </div>
          <div className="erp-row" style={{ marginTop: "4px" }}>
            <label className="erp-field" style={{ cursor: "pointer", marginLeft: "auto" }}>
              <input type="checkbox" checked={isCondense} onChange={(e) => setIsCondense(e.target.checked)} />
              <span className="erp-label">Condence</span>
            </label>
          </div>
        </div>

        <div style={{ padding: "2px 8px", fontStyle: "italic", color: "#666", fontSize: "10.5px" }}>
          Drag a column header here to group by that column
        </div>

        <div className="erp-grid-wrapper">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Entry No</th>
                <th>Entry Date</th>
                <th>Type</th>
                <th>Verify Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.EntryNo}</td>
                    <td>{r.EntryDate}</td>
                    <td>{r.Type}</td>
                    <td>{r.VerifyStatus}</td>
                    <td>{r.Remarks}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
