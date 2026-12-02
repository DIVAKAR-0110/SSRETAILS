// frontend/src/Component/Reports/Sales/BillCopy.jsx
import React, { useState, useEffect } from "react";
import "./BillCopy.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function BillCopy({ adminId, onClose, onExit }) {
  const [billDate, setBillDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([
    { LocationCode: 1, LocationName: "KOLLEGAL" },
  ]);
  const [companyName] = useState("SRI GANESHAA SILKS");
  const [counter, setCounter] = useState("");
  const [counters, setCounters] = useState([
    { CounterCode: 1, CounterName: "- CASH" },
    { CounterCode: 2, CounterName: "COUNTER 1" },
  ]);
  const [system, setSystem] = useState("");
  const [billNo, setBillNo] = useState("");
  const [availableBills, setAvailableBills] = useState([]);
  const [printFunction, setPrintFunction] = useState("");
  const [printFunctions, setPrintFunctions] = useState([
    { id: 1, name: "Standard Tax Invoice" },
    { id: 2, name: "Thermal Receipt 3 Inch" },
  ]);

  const [loading, setLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [billData, setBillData] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");

  // Fetch Locations and Counters
  useEffect(() => {
    fetch(`${API_BASE}/locations/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLocations(data);
      })
      .catch(() => {});
  }, []);

  // Fetch available bill numbers when billDate or counter changes
  useEffect(() => {
    if (!billDate) return;
    const url = `${API_BASE}/reports/sales/bill-copy/lookup-bills/?bill_date=${billDate}&location_code=${locationCode}&counter_code=${counter || 0}&system_name=${encodeURIComponent(system || "")}`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : { bills: [] }))
      .then((data) => {
        const list = data.bills || [];
        setAvailableBills(list);
        if (list.length > 0 && !billNo) {
          setBillNo(list[0].entry_no);
        }
      })
      .catch(() => {
        setAvailableBills([]);
      });
  }, [billDate, locationCode, counter, system]);

  const handleExecuteCopy = (mode = 0) => {
    if (!billNo) {
      alert("Please select a Bill Number.");
      return;
    }
    setLoading(true);
    setStatusMsg("Executing Bill Copy Stored Procedure...");

    fetch(`${API_BASE}/reports/sales/bill-copy/execute-copy/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bill_date: billDate,
        location_code: locationCode,
        counter_code: counter || 0,
        system_name: system,
        bill_no: billNo,
        print_function: printFunction,
        user_id: adminId || 1,
        mode: mode,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
          setStatusMsg(`Error: ${data.error}`);
        } else {
          setBillData(data);
          setPreviewOpen(true);
          setStatusMsg("Bill Copy loaded successfully.");
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(`Request failed: ${err.message}`);
        setStatusMsg("Failed to execute bill copy.");
      });
  };

  const handlePrint = () => {
    handleExecuteCopy(1);
    window.print();
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="billcopy-container">
      <div className="billcopy-panel">
        <div className="billcopy-title">DUPLICATE BILL COPY</div>

        <div className="billcopy-form">
          <div className="billcopy-row">
            <span className="billcopy-label">Bill Date</span>
            <input
              type="date"
              className="billcopy-input"
              value={billDate}
              onChange={(e) => setBillDate(e.target.value)}
            />
          </div>

          <div className="billcopy-row">
            <span className="billcopy-label">Location</span>
            <select
              className="billcopy-select"
              value={locationCode}
              onChange={(e) => setLocationCode(Number(e.target.value))}
            >
              {locations.map((loc) => (
                <option key={loc.LocationCode || loc.id} value={loc.LocationCode || loc.id}>
                  {loc.LocationName || loc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="billcopy-row">
            <span className="billcopy-label">Company</span>
            <input
              type="text"
              className="billcopy-input"
              value={companyName}
              readOnly
            />
          </div>

          <div className="billcopy-row">
            <span className="billcopy-label">Counter</span>
            <select
              className="billcopy-select"
              value={counter}
              onChange={(e) => setCounter(e.target.value)}
            >
              <option value="">[ALL COUNTERS]</option>
              {counters.map((c) => (
                <option key={c.CounterCode} value={c.CounterCode}>
                  {c.CounterName}
                </option>
              ))}
            </select>
          </div>

          <div className="billcopy-row">
            <span className="billcopy-label">System</span>
            <input
              type="text"
              className="billcopy-input"
              value={system}
              placeholder="e.g. POS-01"
              onChange={(e) => setSystem(e.target.value)}
            />
          </div>

          <div className="billcopy-row">
            <span className="billcopy-label">Billno</span>
            <select
              className="billcopy-select"
              value={billNo}
              onChange={(e) => setBillNo(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {availableBills.map((b) => (
                <option key={b.entry_no} value={b.entry_no}>
                  {b.entry_no} (₹{b.net_bill_amount.toFixed(2)})
                </option>
              ))}
            </select>
          </div>

          <div className="billcopy-row">
            <span className="billcopy-label">Print Function</span>
            <select
              className="billcopy-select"
              value={printFunction}
              onChange={(e) => setPrintFunction(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {printFunctions.map((pf) => (
                <option key={pf.id} value={pf.id}>
                  {pf.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="billcopy-actions">
          <button
            type="button"
            className="billcopy-btn billcopy-btn-view"
            onClick={() => handleExecuteCopy(0)}
            disabled={loading}
          >
            {loading ? "Loading..." : "View"}
          </button>
          <button
            type="button"
            className="billcopy-btn billcopy-btn-print"
            onClick={handlePrint}
            disabled={loading}
          >
            Print
          </button>
          <button
            type="button"
            className="billcopy-btn billcopy-btn-close"
            onClick={handleClose}
          >
            Close
          </button>
        </div>

        {statusMsg && (
          <div style={{ marginTop: "12px", fontSize: "11px", color: "#555", textAlign: "center" }}>
            {statusMsg}
          </div>
        )}
      </div>

      {/* Bill Copy Preview Modal */}
      {previewOpen && billData && (
        <div className="billcopy-modal-overlay">
          <div className="billcopy-modal">
            <div className="billcopy-modal-header">
              <span>Duplicate Bill Copy — Bill No: {billData.bill_no}</span>
              <button
                style={{ cursor: "pointer", border: "none", background: "none", fontWeight: 700 }}
                onClick={() => setPreviewOpen(false)}
              >
                ✕
              </button>
            </div>
            <div className="billcopy-modal-body">
              <div style={{ marginBottom: "8px", fontWeight: 600 }}>
                {companyName} | Total Items: {billData.total_items}
              </div>
              <table className="billcopy-table">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Barcode</th>
                    <th>Particulars / Description</th>
                    <th>Salesman</th>
                    <th style={{ textAlign: "right" }}>Qty</th>
                    <th style={{ textAlign: "right" }}>Rate</th>
                    <th style={{ textAlign: "right" }}>Disc %</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {billData.items && billData.items.length > 0 ? (
                    billData.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td>{it.barcode || "-"}</td>
                        <td>{it.particulars || it.description || "-"}</td>
                        <td>{it.salesman1 || it.salesman1print || "-"}</td>
                        <td style={{ textAlign: "right" }}>{it.qty || 1}</td>
                        <td style={{ textAlign: "right" }}>{Number(it.rate || 0).toFixed(2)}</td>
                        <td style={{ textAlign: "right" }}>{Number(it.salediscper || 0).toFixed(2)}%</td>
                        <td style={{ textAlign: "right" }}>{Number(it.amount || it.netbillamount || 0).toFixed(2)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} style={{ textAlign: "center", padding: "12px" }}>
                        No items found for Bill No: {billData.bill_no}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="billcopy-modal-footer">
              <button className="billcopy-btn billcopy-btn-print" onClick={handlePrint}>
                Print Now
              </button>
              <button className="billcopy-btn billcopy-btn-close" onClick={() => setPreviewOpen(false)}>
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
