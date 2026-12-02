import React, { useState, useEffect } from "react";
import "./SalesReturnVerificationReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SalesReturnVerificationReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [verificationType, setVerificationType] = useState("All"); // All, Verified, Verified but not Returned, Returned but not Verified, Difference Only
  const [itemType, setItemType] = useState("Both"); // Pcs, Fabrics, Both
  const [summaryOnly, setSummaryOnly] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/sales-return/verification/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/sales-return/verification/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        verification_type: verificationType,
        item_type: itemType,
        summary: summaryOnly,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          setRows(data.rows || []);
          setSummary(data.summary || null);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleExportExcel = () => {
    fetch(`${API_BASE}/sales-return/verification/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        verification_type: verificationType,
        item_type: itemType,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "SalesReturnVerificationReport.csv";
        a.click();
      })
      .catch((err) => alert(err.message));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="stn-report-container">
      <div className="stn-report-panel">
        <div className="stn-header-title">SALES RETURN VERIFICATION REPORT</div>

        <div className="stn-filter-box">
          <div className="stn-row">
            <div className="stn-field">
              <span className="stn-label">From Date</span>
              <input
                type="date"
                className="stn-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="stn-field">
              <span className="stn-label">To Date</span>
              <input
                type="date"
                className="stn-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="stn-field">
              <span className="stn-label">Location</span>
              <select
                className="stn-select"
                value={locationCode}
                onChange={(e) => setLocationCode(Number(e.target.value))}
              >
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>
                    {l.LocationName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="stn-row">
            <div className="stn-field">
              <span className="stn-label">Type</span>
              <div className="stn-radio-group">
                <label>
                  <input
                    type="radio"
                    name="verType"
                    checked={verificationType === "All"}
                    onChange={() => setVerificationType("All")}
                  />
                  All
                </label>
                <label>
                  <input
                    type="radio"
                    name="verType"
                    checked={verificationType === "Verified"}
                    onChange={() => setVerificationType("Verified")}
                  />
                  Verified
                </label>
                <label>
                  <input
                    type="radio"
                    name="verType"
                    checked={verificationType === "Verified but not Returned"}
                    onChange={() => setVerificationType("Verified but not Returned")}
                  />
                  Verified but not Returned
                </label>
                <label>
                  <input
                    type="radio"
                    name="verType"
                    checked={verificationType === "Returned but not Verified"}
                    onChange={() => setVerificationType("Returned but not Verified")}
                  />
                  Returned but not Verified
                </label>
                <label>
                  <input
                    type="radio"
                    name="verType"
                    checked={verificationType === "Difference Only"}
                    onChange={() => setVerificationType("Difference Only")}
                  />
                  Difference Only
                </label>
              </div>
            </div>

            <div className="stn-radio-group">
              <label>
                <input
                  type="radio"
                  name="itmType"
                  checked={itemType === "Pcs"}
                  onChange={() => setItemType("Pcs")}
                />
                Pcs
              </label>
              <label>
                <input
                  type="radio"
                  name="itmType"
                  checked={itemType === "Fabrics"}
                  onChange={() => setItemType("Fabrics")}
                />
                Fabrics
              </label>
              <label>
                <input
                  type="radio"
                  name="itmType"
                  checked={itemType === "Both"}
                  onChange={() => setItemType("Both")}
                />
                Both
              </label>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={summaryOnly}
                onChange={(e) => setSummaryOnly(e.target.checked)}
              />
              Summary
            </label>

            <div className="stn-btn-group">
              <button className="stn-btn stn-btn-grid" onClick={handleGridView} disabled={loading}>
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button className="stn-btn stn-btn-print" onClick={() => window.print()}>
                Print View
              </button>
              <button className="stn-btn stn-btn-export" onClick={handleExportExcel}>
                ExportTOXL
              </button>
              <button className="stn-btn stn-btn-close" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>
        </div>

        <div className="stn-grid-wrapper">
          <table className="stn-table">
            <thead>
              <tr>
                <th style={{ width: "24px" }}></th>
                <th>Barcode</th>
                <th>Particulars</th>
                <th style={{ textAlign: "right" }}>Return Qty</th>
                <th style={{ textAlign: "right" }}>Verified Qty</th>
                <th style={{ textAlign: "right" }}>Diff Qty</th>
                <th>Return Date</th>
                <th>Verified Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No sales return verification records found.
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
                    <td>{r.Barcode}</td>
                    <td>{r.Particulars}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.ReturnQty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.VerifiedQty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.DifferenceQty || 0).toFixed(2)}</td>
                    <td>{r.ReturnDate}</td>
                    <td>{r.VerifiedDate}</td>
                    <td>{r.Status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="stn-footer">
          <div></div>
          <div className="stn-footer-values">
            <span>Total Records: {summary?.total_count || rows.length}</span>
            <span>Total Return Qty: {Number(summary?.return_qty || 0).toFixed(2)}</span>
            <span>Total Verified Qty: {Number(summary?.verified_qty || 0).toFixed(2)}</span>
            <span>Total Difference: {Number(summary?.diff_qty || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
