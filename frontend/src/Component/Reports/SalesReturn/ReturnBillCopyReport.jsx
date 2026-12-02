import React, { useState, useEffect } from "react";
import "./ReturnBillCopyReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ReturnBillCopyReport({ adminId, onClose, onExit }) {
  const [billDate, setBillDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [counterCode, setCounterCode] = useState(0);
  const [systemCode, setSystemCode] = useState(0);
  const [billNo, setBillNo] = useState("");
  const [printFunction, setPrintFunction] = useState("");

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [counters, setCounters] = useState([]);
  const [systems, setSystems] = useState([]);
  const [bills, setBills] = useState([]);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showGrid, setShowGrid] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/sales-return/bill-copy/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.counters) setCounters(data.counters);
        if (data.systems) setSystems(data.systems);
        if (data.bills) setBills(data.bills);
      })
      .catch(() => {});
  }, []);

  const handleView = () => {
    setLoading(true);
    fetch(`${API_BASE}/sales-return/bill-copy/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bill_date: billDate,
        location_code: locationCode,
        counter_code: counterCode,
        system_code: systemCode,
        bill_no: billNo,
        print_function: printFunction,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          setRows(data.rows || []);
          setShowGrid(true);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="sr-report-container">
      <div className="sr-report-panel">
        <div className="sr-header-title">DUPLICATE BILL COPY</div>

        <div className="sr-filter-box">
          <div className="sr-form-group">
            <div className="sr-form-row">
              <span className="sr-form-label">Bill Date</span>
              <input
                type="date"
                className="sr-form-input"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
              />
            </div>

            <div className="sr-form-row">
              <span className="sr-form-label">Location</span>
              <select
                className="sr-form-select"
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

            <div className="sr-form-row">
              <span className="sr-form-label">Counter</span>
              <select
                className="sr-form-select"
                value={counterCode}
                onChange={(e) => setCounterCode(Number(e.target.value))}
              >
                <option value={0}>[SELECT]</option>
                {counters.map((c) => (
                  <option key={c.Code} value={c.Code}>
                    {c.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sr-form-row">
              <span className="sr-form-label">System</span>
              <select
                className="sr-form-select"
                value={systemCode}
                onChange={(e) => setSystemCode(Number(e.target.value))}
              >
                <option value={0}>[SELECT]</option>
                {systems.map((s) => (
                  <option key={s.Code} value={s.Code}>
                    {s.SystemName}
                  </option>
                ))}
              </select>
            </div>

            <div className="sr-form-row">
              <span className="sr-form-label">Billno</span>
              <select
                className="sr-form-select"
                value={billNo}
                onChange={(e) => setBillNo(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {bills.map((b, idx) => (
                  <option key={idx} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="sr-form-row">
              <span className="sr-form-label">Print Function</span>
              <select
                className="sr-form-select"
                value={printFunction}
                onChange={(e) => setPrintFunction(e.target.value)}
              >
                <option value="">[SELECT]</option>
                <option value="Laser">Laser Format</option>
                <option value="Thermal">Thermal 3-Inch</option>
                <option value="DotMatrix">Dot Matrix</option>
              </select>
            </div>

            <div className="sr-btn-group-center">
              <button className="sr-btn sr-btn-view" onClick={handleView} disabled={loading}>
                {loading ? "Loading..." : "View"}
              </button>
              <button className="sr-btn sr-btn-print" onClick={() => window.print()}>
                Print
              </button>
              <button className="sr-btn sr-btn-close" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>
        </div>

        {showGrid && (
          <div className="sr-grid-wrapper">
            <table className="sr-table">
              <thead>
                <tr>
                  <th>Entry No</th>
                  <th>Entry Date</th>
                  <th>Barcode</th>
                  <th>Description</th>
                  <th style={{ textAlign: "right" }}>Qty</th>
                  <th style={{ textAlign: "right" }}>Rate</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th>Salesman</th>
                  <th>Counter</th>
                  <th>User</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan="10" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                      No bill details found for the selected Bill No.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, idx) => (
                    <tr key={idx}>
                      <td>{r.EntryNo}</td>
                      <td>{r.EntryDate}</td>
                      <td>{r.Barcode}</td>
                      <td>{r.Description}</td>
                      <td style={{ textAlign: "right" }}>{Number(r.Qty || 0).toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{Number(r.Rate || 0).toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{Number(r.Amount || 0).toFixed(2)}</td>
                      <td>{r.Salesman}</td>
                      <td>{r.Counter}</td>
                      <td>{r.UserName}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
