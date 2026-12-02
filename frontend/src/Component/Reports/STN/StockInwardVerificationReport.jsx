import React, { useState, useEffect } from "react";
import "./StockInwardVerificationReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function StockInwardVerificationReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [fromLocationCode, setFromLocationCode] = useState(0);
  const [stockInwardNo, setStockInwardNo] = useState("");
  const [toPrintAddress, setToPrintAddress] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [inwardNos, setInwardNos] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/stn/stock-inward-verification/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.inward_nos) setInwardNos(data.inward_nos);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/stn/stock-inward-verification/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        from_location_code: fromLocationCode,
        stock_inward_no: stockInwardNo,
        to_print_address: toPrintAddress,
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
    fetch(`${API_BASE}/stn/stock-inward-verification/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        from_location_code: fromLocationCode,
        stock_inward_no: stockInwardNo,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "StockInwardVerificationReports.csv";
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
        <div className="stn-header-title">StockInward Verification Reports</div>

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

            <div className="stn-field">
              <span className="stn-label">From Location</span>
              <select
                className="stn-select"
                value={fromLocationCode}
                onChange={(e) => setFromLocationCode(Number(e.target.value))}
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
              <span className="stn-label">StockInward No</span>
              <select
                className="stn-select"
                value={stockInwardNo}
                onChange={(e) => setStockInwardNo(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {inwardNos.map((no, idx) => (
                  <option key={idx} value={no}>
                    {no}
                  </option>
                ))}
              </select>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={toPrintAddress}
                onChange={(e) => setToPrintAddress(e.target.checked)}
              />
              To Print Address
            </label>

            <div className="stn-btn-group">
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
                <th>MASENTRYID</th>
                <th>STNENTRYID</th>
                <th>ENTRYNO</th>
                <th>ENTRYDATE</th>
                <th>INWARDNO</th>
                <th>INWARDDATE</th>
                <th style={{ textAlign: "right" }}>RECEIVEDQTY</th>
                <th style={{ textAlign: "right" }}>SCANEDQTY</th>
                <th style={{ textAlign: "right" }}>MISSINGQTY</th>
                <th style={{ textAlign: "right" }}>EXTRAQTY</th>
                <th>CANCEL</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="12" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No stock inward verification records found.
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
                    <td>{r.MASENTRYID}</td>
                    <td>{r.STNENTRYID}</td>
                    <td>{r.ENTRYNO}</td>
                    <td>{r.ENTRYDATE}</td>
                    <td>{r.INWARDNO}</td>
                    <td>{r.INWARDDATE}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.RECEIVEDQTY || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.SCANEDQTY || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.MISSINGQTY || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.EXTRAQTY || 0).toFixed(2)}</td>
                    <td>{r.CANCEL ? "Yes" : "No"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="stn-footer">
          <div className="stn-footer-shortcut">F2 &gt;&gt;&gt; Document Report.</div>
          <div className="stn-footer-values">
            <span>Total Records: {summary?.total_count || rows.length}</span>
            <span>Total Received: {Number(summary?.received || 0).toFixed(2)}</span>
            <span>Total Scanned: {Number(summary?.scanned || 0).toFixed(2)}</span>
            <span>Missing: {Number(summary?.missing || 0).toFixed(2)}</span>
            <span>Extra: {Number(summary?.extra || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
