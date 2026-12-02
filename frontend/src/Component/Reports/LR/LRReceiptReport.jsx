import React, { useState, useEffect } from "react";
import "./LRReceiptReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function LRReceiptReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [transportCode, setTransportCode] = useState(0);
  const [locationCode, setLocationCode] = useState(1);
  const [supplierCode, setSupplierCode] = useState(0);
  const [categoryCode, setCategoryCode] = useState(0);
  const [lrNo, setLrNo] = useState("");
  const [companyCode, setCompanyCode] = useState(0);
  const [cityCode, setCityCode] = useState(0);

  const [doubleLinePrint, setDoubleLinePrint] = useState(false);
  const [noSupplier, setNoSupplier] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [transports, setTransports] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/lr/receipt-report/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.transports) setTransports(data.transports);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/lr/receipt-report/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        transport_code: transportCode,
        location_code: locationCode,
        supplier_code: supplierCode,
        category_code: categoryCode,
        lr_no: lrNo,
        company_code: companyCode,
        city_code: cityCode,
        double_line_print: doubleLinePrint,
        no_supplier: noSupplier,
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
    fetch(`${API_BASE}/lr/receipt-report/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        lr_no: lrNo,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "LRReceiptReport.csv";
        a.click();
      })
      .catch((err) => alert(err.message));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="lr-container">
      <div className="lr-panel">
        <div className="lr-title">Filteration</div>

        <div className="lr-filter-box">
          <div className="lr-row">
            <div className="lr-field">
              <span className="lr-label">From Date</span>
              <input
                type="date"
                className="lr-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="lr-field">
              <span className="lr-label">To Date</span>
              <input
                type="date"
                className="lr-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="lr-field">
              <span className="lr-label">Transport</span>
              <select
                className="lr-select"
                value={transportCode}
                onChange={(e) => setTransportCode(Number(e.target.value))}
              >
                <option value={0}>[SELECT]</option>
                {transports.map((t) => (
                  <option key={t.Code} value={t.Code}>
                    {t.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lr-field">
              <span className="lr-label">Location</span>
              <select
                className="lr-select"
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

          <div className="lr-row">
            <div className="lr-field">
              <span className="lr-label">Supplier</span>
              <select className="lr-select" value={supplierCode} onChange={(e) => setSupplierCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
              </select>
            </div>

            <div className="lr-field">
              <span className="lr-label">Category</span>
              <select className="lr-select" value={categoryCode} onChange={(e) => setCategoryCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
              </select>
            </div>

            <div className="lr-field">
              <span className="lr-label">LR No</span>
              <input
                type="text"
                className="lr-input"
                value={lrNo}
                onChange={(e) => setLrNo(e.target.value)}
                style={{ width: "120px" }}
              />
            </div>

            <div className="lr-field">
              <span className="lr-label">Company</span>
              <select className="lr-select" value={companyCode} onChange={(e) => setCompanyCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
              </select>
            </div>
          </div>

          <div className="lr-row">
            <div className="lr-field">
              <span className="lr-label">City</span>
              <select className="lr-select" value={cityCode} onChange={(e) => setCityCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
              </select>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={doubleLinePrint}
                onChange={(e) => setDoubleLinePrint(e.target.checked)}
              />
              Double Line Print?
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={noSupplier}
                onChange={(e) => setNoSupplier(e.target.checked)}
              />
              No Supplier
            </label>

            <div className="lr-btn-group">
              <button className="lr-btn lr-btn-grid" onClick={handleGridView} disabled={loading}>
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button className="lr-btn lr-btn-print" onClick={() => window.print()}>
                Print View
              </button>
              <button className="lr-btn lr-btn-export" onClick={handleExportExcel}>
                ExportTOXL
              </button>
              <button className="lr-btn lr-btn-close" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>
        </div>

        <div className="lr-table-wrapper">
          <table className="lr-table">
            <thead>
              <tr>
                <th style={{ width: "24px" }}></th>
                <th>Company</th>
                <th>Transport</th>
                <th>LR No</th>
                <th>LR Date</th>
                <th>Supplier</th>
                <th style={{ textAlign: "right" }}>Bundles</th>
                <th style={{ textAlign: "right" }}>Recvd Bundles</th>
                <th style={{ textAlign: "right" }}>Tax Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No LR receipt records found.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr
                    key={idx}
                    className={selectedIdx === idx ? "selected" : ""}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    <td style={{ textAlign: "center", color: "#004085" }}>{selectedIdx === idx ? "►" : ""}</td>
                    <td>{r.Company}</td>
                    <td>{r.Transport}</td>
                    <td>{r.LRNo}</td>
                    <td>{r.LRDate}</td>
                    <td>{r.Supplier}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Bundles || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.RecvdBundles || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.TaxAmount || 0).toFixed(2)}</td>
                    <td>{r.Status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="lr-footer">
          <div className="lr-footer-shortcut">F2 &gt;&gt;&gt; Document Report</div>
          <div style={{ display: "flex", gap: "20px" }}>
            <span>Total Records: {summary?.total_count || rows.length}</span>
            <span>Total Bundles: {Number(summary?.total_bundles || 0).toFixed(2)}</span>
            <span>Total Received: {Number(summary?.total_received || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
