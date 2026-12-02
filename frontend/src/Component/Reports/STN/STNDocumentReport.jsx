import React, { useState, useEffect } from "react";
import "./STNDocumentReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function STNDocumentReport({ adminId, onClose, onExit }) {
  const [fromLocationCode, setFromLocationCode] = useState(1);
  const [toLocationCode, setToLocationCode] = useState(0);
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [filterType, setFilterType] = useState("STN"); // Barcode, STN, Purchase
  const [comp, setComp] = useState(false);
  const [purchaseNo, setPurchaseNo] = useState("");

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/stn/stn-document/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/stn/stn-document/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_location_code: fromLocationCode,
        to_location_code: toLocationCode,
        from_date: fromDate,
        to_date: toDate,
        filter_type: filterType,
        comp: comp,
        purchase_no: purchaseNo,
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
    fetch(`${API_BASE}/stn/stn-document/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_location_code: fromLocationCode,
        to_location_code: toLocationCode,
        from_date: fromDate,
        to_date: toDate,
        filter_type: filterType,
        purchase_no: purchaseNo,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "STNDocumentReport.csv";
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
        <div className="stn-header-title">STN Document Report</div>

        <div className="stn-filter-box">
          <div className="stn-row">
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

            <div className="stn-field">
              <span className="stn-label">FromDate</span>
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
          </div>

          <div className="stn-row">
            <div className="stn-radio-group">
              <label>
                <input
                  type="radio"
                  name="stnDocType"
                  checked={filterType === "Barcode"}
                  onChange={() => setFilterType("Barcode")}
                />
                Barcode
              </label>
              <label>
                <input
                  type="radio"
                  name="stnDocType"
                  checked={filterType === "STN"}
                  onChange={() => setFilterType("STN")}
                />
                STN
              </label>
              <label>
                <input
                  type="radio"
                  name="stnDocType"
                  checked={filterType === "Purchase"}
                  onChange={() => setFilterType("Purchase")}
                />
                Purchase
              </label>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={comp}
                onChange={(e) => setComp(e.target.checked)}
              />
              Comp
            </label>

            <div className="stn-field">
              <span className="stn-label">Purchase No</span>
              <input
                type="text"
                className="stn-input"
                value={purchaseNo}
                onChange={(e) => setPurchaseNo(e.target.value)}
                placeholder="[ALL]"
              />
            </div>

            <div className="stn-btn-group">
              <button className="stn-btn stn-btn-grid" onClick={handleGridView} disabled={loading}>
                {loading ? "Loading..." : "GridView"}
              </button>
              <button className="stn-btn stn-btn-print" onClick={() => window.print()}>
                Print View
              </button>
              <button className="stn-btn stn-btn-export" onClick={handleExportExcel}>
                ExportToxl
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
                <th>Entry No</th>
                <th>Entry Date</th>
                <th>From Location</th>
                <th>To Location</th>
                <th>Barcode</th>
                <th>Particulars</th>
                <th style={{ textAlign: "right" }}>Qty</th>
                <th style={{ textAlign: "right" }}>Rate</th>
                <th style={{ textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No STN document records found.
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
                    <td>{r.EntryNo}</td>
                    <td>{r.EntryDate}</td>
                    <td>{r.FromLocation}</td>
                    <td>{r.ToLocation}</td>
                    <td>{r.Barcode}</td>
                    <td>{r.Particulars}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Qty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Rate || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Amount || 0).toFixed(2)}</td>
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
            <span>Total Qty: {Number(summary?.total_qty || 0).toFixed(2)}</span>
            <span>Total Amount: {Number(summary?.total_amount || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
