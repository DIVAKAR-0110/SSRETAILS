import React, { useState, useEffect } from "react";
import "./SettlementDocumentReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SettlementDocumentReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [counterCode, setCounterCode] = useState("");
  const [cancelSettlement, setCancelSettlement] = useState(false);

  const [locations, setLocations] = useState([]);
  const [counters, setCounters] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/settlement-document/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) {
          setLocations(data.locations);
          if (data.locations.length > 0) setLocationCode(data.locations[0].LocationCode);
        }
        if (data.counters) setCounters(data.counters);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/settlement-document/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        cancel_settlement: cancelSettlement,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotals(data.totals || {});
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/settlement-document/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        cancel_settlement: cancelSettlement,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "SettlementDocumentReport.csv";
        a.click();
      });
  };

  return (
    <div className="sdr-container">
      <div className="sdr-title">SETTLEMENT REPORT</div>
      <div className="sdr-fieldset">
        <legend className="sdr-legend">FILTERING DETAILS</legend>
        <div className="sdr-filter-row">
          <div className="sdr-field">
            <label>From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="sdr-field">
            <label>To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className="sdr-field-checkbox">
            <label>
              <input type="checkbox" checked={cancelSettlement} onChange={(e) => setCancelSettlement(e.target.checked)} />
              Cancel Settlement
            </label>
          </div>
        </div>
        <div className="sdr-filter-row">
          <div className="sdr-field">
            <label>Location</label>
            <select value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
              {locations.map((loc) => (
                <option key={loc.LocationCode} value={loc.LocationCode}>
                  {loc.LocationName}
                </option>
              ))}
            </select>
          </div>
          <div className="sdr-field">
            <label>Counter</label>
            <select value={counterCode} onChange={(e) => setCounterCode(e.target.value)}>
              <option value="">[SELECT]</option>
              {counters.map((c) => (
                <option key={c.CounterCode} value={c.CounterCode}>
                  {c.ShortName}
                </option>
              ))}
            </select>
          </div>
          <div className="sdr-btn-group">
            <button className="sdr-btn sdr-btn-grid" onClick={handleGridView} disabled={loading}>
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button className="sdr-btn sdr-btn-print" onClick={() => window.print()}>Print View</button>
            <button className="sdr-btn sdr-btn-export" onClick={handleExport}>ExportTOXL</button>
            <button className="sdr-btn sdr-btn-close" onClick={onClose || onExit}>Close</button>
          </div>
        </div>
      </div>

      <div className="sdr-grid-wrapper">
        <table className="sdr-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>Entry No</th>
              <th>Entry Date</th>
              <th>Customer</th>
              <th>Cash</th>
              <th>Card</th>
              <th>Cheque</th>
              <th>Others</th>
              <th>Balance</th>
              <th>Bill Amt</th>
              <th>Disc Amt</th>
              <th>Refund Amt</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={12} className="sdr-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "sdr-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.customer}</td>
                  <td className="sdr-num">{r.cash.toFixed(2)}</td>
                  <td className="sdr-num">{r.card.toFixed(2)}</td>
                  <td className="sdr-num">{r.cheque.toFixed(2)}</td>
                  <td className="sdr-num">{r.others.toFixed(2)}</td>
                  <td className="sdr-num">{r.balance.toFixed(2)}</td>
                  <td className="sdr-num">{r.bill_amt.toFixed(2)}</td>
                  <td className="sdr-num">{r.disc_amt.toFixed(2)}</td>
                  <td className="sdr-num">{r.refund_amt.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="sdr-footer-summary">
        <div className="sdr-total-cell" style={{ flex: 4 }}></div>
        <div className="sdr-total-cell" style={{ flex: 1, textAlign: "right" }}>{(totals.cash || 0).toFixed(2)}</div>
        <div className="sdr-total-cell" style={{ flex: 1, textAlign: "right" }}>{(totals.card || 0).toFixed(2)}</div>
        <div className="sdr-total-cell" style={{ flex: 1, textAlign: "right" }}>{(totals.cheque || 0).toFixed(2)}</div>
        <div className="sdr-total-cell" style={{ flex: 1, textAlign: "right" }}>{(totals.others || 0).toFixed(2)}</div>
        <div className="sdr-total-cell" style={{ flex: 1, textAlign: "right" }}>{(totals.balance || 0).toFixed(2)}</div>
        <div className="sdr-total-cell" style={{ flex: 1, textAlign: "right" }}>{(totals.bill_amt || 0).toFixed(2)}</div>
        <div className="sdr-total-cell" style={{ flex: 1, textAlign: "right" }}>{(totals.disc_amt || 0).toFixed(2)}</div>
        <div className="sdr-total-cell" style={{ flex: 1, textAlign: "right" }}>{(totals.refund_amt || 0).toFixed(2)}</div>
      </div>

      <div className="sdr-status-bar">
        <span>F2 &gt;&gt;&gt; Document Report.</span>
      </div>
    </div>
  );
}
