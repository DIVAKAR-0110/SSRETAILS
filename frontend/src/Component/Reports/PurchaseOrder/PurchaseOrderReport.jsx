import React, { useState, useEffect } from "react";
import "./PurchaseOrderReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function PurchaseOrderReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(0);
  const [supplierCode, setSupplierCode] = useState(0);
  const [taxCode, setTaxCode] = useState(0);
  const [orderType, setOrderType] = useState("");

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [suppliers, setSuppliers] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/inventory-other/purchase-order/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.suppliers) setSuppliers(data.suppliers);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/inventory-other/purchase-order/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        supplier_code: supplierCode,
        tax_code: taxCode,
        order_type: orderType,
        type: "Active",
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
    fetch(`${API_BASE}/reports/inventory-other/purchase-order/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        supplier_code: supplierCode,
      }),
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `PurchaseOrderReport_${fromDate}_${toDate}.csv`;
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
        <div className="erp-header-title">PURCHASE REPORT</div>
        <div className="erp-filter-box">
          <div className="erp-filter-legend">▲ FILTERING DETAILS</div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label">From Date</span>
              <input type="date" className="erp-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="erp-field">
              <span className="erp-label">To Date</span>
              <input type="date" className="erp-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
            <div className="erp-field">
              <span className="erp-label">Location</span>
              <select className="erp-select" value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                ))}
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label">Supplier</span>
              <select className="erp-select" style={{ width: "160px" }} value={supplierCode} onChange={(e) => setSupplierCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>{s.Name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label">Company</span>
              <select className="erp-select" style={{ width: "160px" }} value={companyCode} onChange={(e) => setCompanyCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>{c.CompanyName}</option>
                ))}
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label">Tax</span>
              <select className="erp-select" style={{ width: "120px" }} value={taxCode} onChange={(e) => setTaxCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label">Order Type</span>
              <select className="erp-select" style={{ width: "120px" }} value={orderType} onChange={(e) => setOrderType(e.target.value)}>
                <option value="">[SELECT]</option>
                <option value="REGULAR">REGULAR</option>
                <option value="SPECIAL">SPECIAL</option>
              </select>
            </div>
            <div className="erp-btn-row">
              <button className="erp-btn erp-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
              <button className="erp-btn" onClick={() => window.print()}>Print View</button>
              <button className="erp-btn" onClick={handleExport}>ExportTOXL</button>
              <button className="erp-btn erp-btn-red" onClick={handleClose}>Close</button>
            </div>
          </div>
        </div>

        <div className="erp-grid-wrapper">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Supplier</th>
                <th>PurchaseOrder No</th>
                <th>PurchaseOrder Date</th>
                <th style={{ textAlign: "right" }}>Qty</th>
                <th style={{ textAlign: "right" }}>Amount</th>
                <th>ManualOrderNo</th>
                <th>ManualOrder Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.Company}</td>
                    <td>{r.Supplier}</td>
                    <td>{r.PurchaseOrderNo}</td>
                    <td>{r.PurchaseOrderDate}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Qty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Amount || 0).toFixed(2)}</td>
                    <td>{r.ManualOrderNo}</td>
                    <td>{r.ManualOrderDate}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="erp-footer">
          <div className="erp-footer-shortcuts">F2 &gt;&gt;&gt; Document Report.</div>
          <div className="erp-footer-totals">
            <span className="erp-label">Total Amount:</span>
            <div className="erp-total-box">{Number(summary?.total_amount || 0).toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
