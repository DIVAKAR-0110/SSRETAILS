import React, { useState, useEffect } from "react";
import "../PurchaseOrder/PurchaseOrderReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function PurchaseInwardReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(0);
  const [supplierCode, setSupplierCode] = useState(0);
  const [cancel, setCancel] = useState(false);

  const [locations, setLocations] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/inventory-other/purchase-inward/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.suppliers) setSuppliers(data.suppliers);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/inventory-other/purchase-inward/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        supplier_code: supplierCode,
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

  const handleExport = () => {
    fetch(`${API_BASE}/reports/inventory-other/purchase-inward/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        supplier_code: supplierCode,
        cancel: cancel,
      }),
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `PurchaseInwardReport_${fromDate}_${toDate}.csv`;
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
        <div className="erp-header-title">PurchaseInwardReport</div>
        <div className="erp-filter-box">
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label">From Date</span>
              <input type="date" className="erp-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="erp-field">
              <span className="erp-label">To Date</span>
              <input type="date" className="erp-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label">Supplier</span>
              <select className="erp-select" style={{ width: "160px" }} value={supplierCode} onChange={(e) => setSupplierCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>{s.Name}</option>
                ))}
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label">Location</span>
              <select className="erp-select" style={{ width: "160px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="erp-row">
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={cancel} onChange={(e) => setCancel(e.target.checked)} />
              <span className="erp-label">Cancel</span>
            </label>
            <div className="erp-btn-row">
              <button className="erp-btn erp-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
              <button className="erp-btn" onClick={() => window.print()}>Print View</button>
              <button className="erp-btn" onClick={handleExport}>Export to XL</button>
              <button className="erp-btn erp-btn-red" onClick={handleClose}>Close</button>
            </div>
          </div>
        </div>

        <div className="erp-grid-wrapper">
          <table className="erp-table">
            <thead>
              <tr>
                <th>SUPPLIER</th>
                <th>ENTRYNO</th>
                <th>ENTRYDATE</th>
                <th>REFNO</th>
                <th style={{ textAlign: "right" }}>RECEIVEDQTY</th>
                <th style={{ textAlign: "right" }}>PENDINGQTY</th>
                <th style={{ textAlign: "right" }}>QTY</th>
                <th style={{ textAlign: "right" }}>AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.SUPPLIER}</td>
                    <td>{r.ENTRYNO}</td>
                    <td>{r.ENTRYDATE}</td>
                    <td>{r.REFNO}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.RECEIVEDQTY || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.PENDINGQTY || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.QTY || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.AMOUNT || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="erp-footer">
          <div className="erp-footer-shortcuts">F2&gt;&gt;&gt;DOCUMENT REPORT.</div>
          <div className="erp-footer-totals">
            <span className="erp-label">Total Amount:</span>
            <div className="erp-total-box">{Number(summary?.total_amount || 0).toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
