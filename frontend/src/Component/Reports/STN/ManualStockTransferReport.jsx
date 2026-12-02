import React, { useState, useEffect } from "react";
import "./ManualStockTransferReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ManualStockTransferReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [fromLocationCode, setFromLocationCode] = useState(1);
  const [toLocationCode, setToLocationCode] = useState(0);
  const [entryNo, setEntryNo] = useState("");
  const [cancel, setCancel] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [entryNos, setEntryNos] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/stn/manual-stock-transfer/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.entry_nos) setEntryNos(data.entry_nos);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/stn/manual-stock-transfer/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        from_location_code: fromLocationCode,
        to_location_code: toLocationCode,
        entry_no: entryNo,
        cancel: cancel,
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
    fetch(`${API_BASE}/stn/manual-stock-transfer/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        from_location_code: fromLocationCode,
        to_location_code: toLocationCode,
        entry_no: entryNo,
        cancel: cancel,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "ManualStockTransferReport.csv";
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
        <div className="stn-header-title">ManualStock Transfer</div>

        <div className="stn-filter-box">
          <div className="stn-row">
            <div className="stn-field">
              <span className="stn-label">From date</span>
              <input
                type="date"
                className="stn-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="stn-field">
              <span className="stn-label">To date</span>
              <input
                type="date"
                className="stn-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="stn-field">
              <span className="stn-label">From Location</span>
              <select
                className="stn-select"
                value={fromLocationCode}
                onChange={(e) => setFromLocationCode(Number(e.target.value))}
              >
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>
                    {l.LocationName}
                  </option>
                ))}
              </select>
            </div>

            <div className="stn-field">
              <span className="stn-label">To Location</span>
              <select
                className="stn-select"
                value={toLocationCode}
                onChange={(e) => setToLocationCode(Number(e.target.value))}
              >
                <option value={0}>[SELECT]</option>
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
              <span className="stn-label">EntryNo</span>
              <select
                className="stn-select"
                value={entryNo}
                onChange={(e) => setEntryNo(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {entryNos.map((no, idx) => (
                  <option key={idx} value={no}>
                    {no}
                  </option>
                ))}
              </select>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={cancel}
                onChange={(e) => setCancel(e.target.checked)}
              />
              Cancel
            </label>

            <div className="stn-btn-group">
              <button className="stn-btn stn-btn-print" onClick={handleGridView}>
                Summary
              </button>
              <button className="stn-btn stn-btn-grid" onClick={handleGridView} disabled={loading}>
                {loading ? "Loading..." : "GridView"}
              </button>
              <button className="stn-btn stn-btn-print" onClick={() => window.print()}>
                PrintView
              </button>
              <button className="stn-btn stn-btn-export" onClick={handleExportExcel}>
                ExportToXL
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
                <th>FROMLOCATIONNAME</th>
                <th>TOLOCATIONNAME</th>
                <th>ENTRYNO</th>
                <th>ENTRYDATE</th>
                <th style={{ textAlign: "right" }}>MTRS</th>
                <th style={{ textAlign: "right" }}>QTY</th>
                <th style={{ textAlign: "right" }}>RATE</th>
                <th style={{ textAlign: "right" }}>AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No manual stock transfer records found.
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
                    <td>{r.FROMLOCATIONNAME}</td>
                    <td>{r.TOLOCATIONNAME}</td>
                    <td>{r.ENTRYNO}</td>
                    <td>{r.ENTRYDATE}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.MTRS || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.QTY || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.RATE || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.AMOUNT || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="stn-footer">
          <div className="stn-footer-shortcut">F2 &gt;&gt;&gt; Document Report</div>
          <div className="stn-footer-values">
            <span>Total Records: {summary?.total_count || rows.length}</span>
            <span>Total Qty: {Number(summary?.total_qty || 0).toFixed(2)}</span>
            <span>Total Mtrs: {Number(summary?.total_mtrs || 0).toFixed(2)}</span>
            <span>Total Amount: {Number(summary?.total_amount || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
