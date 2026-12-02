import React, { useState, useEffect } from "react";
import "../Payment/SupplierPaymentReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function StockCheckReport({ adminId, onClose, onExit }) {
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(0);
  const [itemCode, setItemCode] = useState(0);
  const [supplierCode, setSupplierCode] = useState(0);
  const [brandCode, setBrandCode] = useState(0);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [items, setItems] = useState([]);
  const [brands, setBrands] = useState([]);

  // Checkbox groups
  const [headers, setHeaders] = useState({
    Barcode: true,
    Brand: false,
    Type: false,
    Style: false,
    Pattern: false,
    Color: false,
    HsnCode: false,
    Floor: false,
    Section: false,
    SectionGroup: false,
    SizeOrder: false,
    InvNo: false,
    InvDate: false,
    MRP: false,
    DesignNo: false,
    Supplier: false,
    SpRange: false,
    CpRange: false,
    ProductName: false,
    ItemName: false,
    PurDate: false,
  });

  const [rows, setRows] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/payment-stock-festival/stock-check/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.items) setItems(data.items);
        if (data.brands) setBrands(data.brands);
      })
      .catch(() => {});
  }, []);

  const toggleHeader = (k) => {
    setHeaders((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/payment-stock-festival/stock-check/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: locationCode,
        company_code: companyCode,
        item_code: itemCode,
        supplier_code: supplierCode,
        brand_code: brandCode,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else setRows(data.rows || []);
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="pay-report-container">
      <div className="pay-report-panel">
        <div className="pay-header-title">STOCK CHECK REPORT</div>

        <div className="pay-filter-box">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 24px" }}>
            {/* Left Column */}
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Location</span>
                <select className="pay-select" style={{ width: "200px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                  {locations.map((l) => (
                    <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                  ))}
                </select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Company</span>
                <select className="pay-select" style={{ width: "200px" }} value={companyCode} onChange={(e) => setCompanyCode(Number(e.target.value))}>
                  <option value={0}>[ALL]</option>
                  {companies.map((c) => (
                    <option key={c.CompanyCode} value={c.CompanyCode}>{c.CompanyName}</option>
                  ))}
                </select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Item Type</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Item</span>
                <select className="pay-select" style={{ width: "200px" }} value={itemCode} onChange={(e) => setItemCode(Number(e.target.value))}>
                  <option value={0}>[ALL]</option>
                  {items.map((i) => (
                    <option key={i.Code} value={i.Code}>{i.Name}</option>
                  ))}
                </select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Supplier</span>
                <select className="pay-select" style={{ width: "200px" }} value={supplierCode} onChange={(e) => setSupplierCode(Number(e.target.value))}>
                  <option value={0}>[ALL]</option>
                </select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Tax Type</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Brand</span>
                <select className="pay-select" style={{ width: "200px" }} value={brandCode} onChange={(e) => setBrandCode(Number(e.target.value))}>
                  <option value={0}>[ALL]</option>
                  {brands.map((b) => (
                    <option key={b.Code} value={b.Code}>{b.Name}</option>
                  ))}
                </select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Type</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Style</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
            </div>

            {/* Right Column */}
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Pattern</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Color</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Hsn Code</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Floor</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Section</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Section Group</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "80px" }}>Size Order</span>
                <select className="pay-select" style={{ width: "200px" }}><option value="">[ALL]</option></select>
              </div>
              <div className="pay-row">
                <span className="pay-label" style={{ width: "80px" }}>CP Range</span>
                <input type="number" className="pay-input" style={{ width: "85px" }} />
                <span className="pay-label">To</span>
                <input type="number" className="pay-input" style={{ width: "85px" }} />
              </div>
              <div className="pay-row">
                <span className="pay-label" style={{ width: "80px" }}>SP Range</span>
                <input type="number" className="pay-input" style={{ width: "85px" }} />
                <span className="pay-label">To</span>
                <input type="number" className="pay-input" style={{ width: "85px" }} />
              </div>
            </div>
          </div>
        </div>

        {/* Header Checkboxes */}
        <div className="pay-filter-box" style={{ padding: "4px 10px" }}>
          <span className="pay-label" style={{ fontWeight: "bold", display: "block", marginBottom: "4px" }}>Header</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px" }}>
            {Object.keys(headers).map((h) => (
              <label key={h} className="pay-field" style={{ cursor: "pointer" }}>
                <input type="checkbox" checked={headers[h]} onChange={() => toggleHeader(h)} />
                <span className="pay-label">{h}</span>
              </label>
            ))}
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "10px", justifyContent: "center" }}>
            <button className="pay-btn pay-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
            <button className="pay-btn" onClick={() => window.print()}>Print View</button>
            <button className="pay-btn pay-btn-red" onClick={handleClose}>Close</button>
          </div>
        </div>

        <div className="pay-grid-wrapper">
          <table className="pay-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Entry No</th>
                <th>Entry Date</th>
                <th>Barcode</th>
                <th style={{ textAlign: "right" }}>Stock Qty</th>
                <th style={{ textAlign: "right" }}>Qty</th>
                <th style={{ textAlign: "right" }}>Diff Qty</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.Company}</td>
                    <td>{r.EntryNo}</td>
                    <td>{r.EntryDate}</td>
                    <td>{r.Barcode}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.StockQty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Qty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right", color: Number(r.DiffQty) < 0 ? "#b30000" : "#006600" }}>{Number(r.DiffQty || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
