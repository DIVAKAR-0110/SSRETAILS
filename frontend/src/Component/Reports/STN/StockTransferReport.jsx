import React, { useState, useEffect } from "react";
import "./StockTransferReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function StockTransferReport({ adminId, onClose, onExit }) {
  const [reportType, setReportType] = useState("Outward");
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [fromLocationCode, setFromLocationCode] = useState(1);
  const [toLocationCode, setToLocationCode] = useState(0);
  const [statusType, setStatusType] = useState("Active");

  // Checkboxes
  const [removeCost, setRemoveCost] = useState(false);
  const [pendingList, setPendingList] = useState(false);
  const [purchaseNoWise, setPurchaseNoWise] = useState(false);
  const [gridDetail, setGridDetail] = useState(false);
  const [withoutBarcode, setWithoutBarcode] = useState(false);
  const [salesRate, setSalesRate] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/stn/stock-transfer/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/stn/stock-transfer/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        report_type: reportType,
        from_date: fromDate,
        to_date: toDate,
        from_location_code: fromLocationCode,
        to_location_code: toLocationCode,
        status_type: statusType,
        remove_cost: removeCost,
        pending_list: pendingList,
        purchase_no_wise: purchaseNoWise,
        grid_detail: gridDetail,
        without_barcode: withoutBarcode,
        sales_rate: salesRate,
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
    fetch(`${API_BASE}/stn/stock-transfer/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        report_type: reportType,
        from_date: fromDate,
        to_date: toDate,
        from_location_code: fromLocationCode,
        to_location_code: toLocationCode,
        status_type: statusType,
        sales_rate: salesRate,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "StockTransferReport.csv";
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
        <div className="stn-header-title">STOCK TRANSFER REPORT</div>

        <div className="stn-filter-box">
          <div className="stn-row">
            <div className="stn-field">
              <span className="stn-label">Report Type</span>
              <div className="stn-radio-group">
                <label>
                  <input
                    type="radio"
                    name="stnReportType"
                    checked={reportType === "Outward"}
                    onChange={() => setReportType("Outward")}
                  />
                  Outward
                </label>
                <label>
                  <input
                    type="radio"
                    name="stnReportType"
                    checked={reportType === "Inward"}
                    onChange={() => setReportType("Inward")}
                  />
                  Inward
                </label>
              </div>
            </div>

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
          </div>

          <div className="stn-row">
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
              <span className="stn-label">Type</span>
              <div className="stn-radio-group">
                <label>
                  <input
                    type="radio"
                    name="stnStatus"
                    checked={statusType === "Active"}
                    onChange={() => setStatusType("Active")}
                  />
                  Active
                </label>
                <label>
                  <input
                    type="radio"
                    name="stnStatus"
                    checked={statusType === "Canceled"}
                    onChange={() => setStatusType("Canceled")}
                  />
                  Canceled
                </label>
                <label>
                  <input
                    type="radio"
                    name="stnStatus"
                    checked={statusType === "Both"}
                    onChange={() => setStatusType("Both")}
                  />
                  Both
                </label>
              </div>
            </div>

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

          <div className="stn-checkbox-row">
            <label>
              <input
                type="checkbox"
                checked={removeCost}
                onChange={(e) => setRemoveCost(e.target.checked)}
              />{" "}
              Remove Cost
            </label>
            <label>
              <input
                type="checkbox"
                checked={pendingList}
                onChange={(e) => setPendingList(e.target.checked)}
              />{" "}
              Pending List
            </label>
            <label>
              <input
                type="checkbox"
                checked={purchaseNoWise}
                onChange={(e) => setPurchaseNoWise(e.target.checked)}
              />{" "}
              PurchaseNo Wise
            </label>
            <label>
              <input
                type="checkbox"
                checked={gridDetail}
                onChange={(e) => setGridDetail(e.target.checked)}
              />{" "}
              Grid Detail
            </label>
            <label>
              <input
                type="checkbox"
                checked={withoutBarcode}
                onChange={(e) => setWithoutBarcode(e.target.checked)}
              />{" "}
              With Out Barcode
            </label>
            <label>
              <input
                type="checkbox"
                checked={salesRate}
                onChange={(e) => setSalesRate(e.target.checked)}
              />{" "}
              Sales Rate
            </label>
          </div>
        </div>

        <div className="stn-grid-wrapper">
          <table className="stn-table">
            <thead>
              <tr>
                <th style={{ width: "24px" }}></th>
                <th>From Location</th>
                <th>To Location</th>
                <th>Entry No</th>
                <th>Entry Date</th>
                <th style={{ textAlign: "right" }}>Qty</th>
                <th style={{ textAlign: "right" }}>Amount</th>
                <th>Posted By</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No stock transfer records found.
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
                    <td>{r.FromLocation}</td>
                    <td>{r.ToLocation}</td>
                    <td>{r.EntryNo}</td>
                    <td>{r.EntryDate}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Qty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Amount || 0).toFixed(2)}</td>
                    <td>{r.PostedBy}</td>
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
