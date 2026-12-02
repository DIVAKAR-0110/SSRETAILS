import React, { useState, useEffect } from "react";
import "../Payment/SupplierPaymentReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function YearStockReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(0);
  const [itemCode, setItemCode] = useState(0);
  const [brandCode, setBrandCode] = useState(0);
  const [typeCode, setTypeCode] = useState(0);
  const [styleCode, setStyleCode] = useState(0);
  const [patternCode, setPatternCode] = useState(0);
  const [colorCode, setColorCode] = useState(0);
  const [hsnCode, setHsnCode] = useState("");
  const [floorCode, setFloorCode] = useState(0);
  const [sectionCode, setSectionCode] = useState(0);
  const [sectionGroupCode, setSectionGroupCode] = useState(0);
  const [sizeOrderCode, setSizeOrderCode] = useState(0);
  const [diffQty, setDiffQty] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [items, setItems] = useState([]);
  const [brands, setBrands] = useState([]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/payment-stock-festival/year-stock/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.items) setItems(data.items);
        if (data.brands) setBrands(data.brands);
      })
      .catch(() => {});
  }, []);

  const handlePrint = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/payment-stock-festival/year-stock/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        item_code: itemCode,
        brand_code: brandCode,
        type_code: typeCode,
        diff_qty: diffQty,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else window.print();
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
      <div className="pay-report-panel" style={{ padding: "16px", maxWidth: "600px" }}>
        <div className="pay-header-title" style={{ marginBottom: "12px", borderBottom: "1px solid #d5cebf" }}>
          YEAR END STOCK STOCK REPORT
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>From Date</span>
            <input type="date" className="pay-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <span className="pay-label" style={{ marginLeft: "12px", width: "60px" }}>To Date</span>
            <input type="date" className="pay-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Location</span>
            <select className="pay-select" style={{ width: "240px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
              {locations.map((l) => (
                <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
              ))}
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Company</span>
            <select className="pay-select" style={{ width: "240px" }} value={companyCode} onChange={(e) => setCompanyCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
              {companies.map((c) => (
                <option key={c.CompanyCode} value={c.CompanyCode}>{c.CompanyName}</option>
              ))}
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Item</span>
            <select className="pay-select" style={{ width: "240px" }} value={itemCode} onChange={(e) => setItemCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
              {items.map((i) => (
                <option key={i.Code} value={i.Code}>{i.Name}</option>
              ))}
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Brand</span>
            <select className="pay-select" style={{ width: "240px" }} value={brandCode} onChange={(e) => setBrandCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
              {brands.map((b) => (
                <option key={b.Code} value={b.Code}>{b.Name}</option>
              ))}
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Type</span>
            <select className="pay-select" style={{ width: "240px" }} value={typeCode} onChange={(e) => setTypeCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Style</span>
            <select className="pay-select" style={{ width: "240px" }} value={styleCode} onChange={(e) => setStyleCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Pattern</span>
            <select className="pay-select" style={{ width: "240px" }} value={patternCode} onChange={(e) => setPatternCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Color</span>
            <select className="pay-select" style={{ width: "240px" }} value={colorCode} onChange={(e) => setColorCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Hsn Code</span>
            <select className="pay-select" style={{ width: "240px" }} value={hsnCode} onChange={(e) => setHsnCode(e.target.value)}>
              <option value="">[ALL]</option>
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Floor</span>
            <select className="pay-select" style={{ width: "240px" }} value={floorCode} onChange={(e) => setFloorCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Section</span>
            <select className="pay-select" style={{ width: "240px" }} value={sectionCode} onChange={(e) => setSectionCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Section Group</span>
            <select className="pay-select" style={{ width: "240px" }} value={sectionGroupCode} onChange={(e) => setSectionGroupCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
            </select>
          </div>

          <div className="pay-row">
            <span className="pay-label" style={{ width: "100px" }}>Size Order</span>
            <select className="pay-select" style={{ width: "240px" }} value={sizeOrderCode} onChange={(e) => setSizeOrderCode(Number(e.target.value))}>
              <option value={0}>[ALL]</option>
            </select>
          </div>

          <div className="pay-row" style={{ marginTop: "4px" }}>
            <label className="pay-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={diffQty} onChange={(e) => setDiffQty(e.target.checked)} />
              <span className="pay-label">Diff Qty</span>
            </label>
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
            <button className="pay-btn pay-btn-green" style={{ minWidth: "90px" }} onClick={handlePrint}>
              {loading ? "Loading..." : "Print View"}
            </button>
            <button className="pay-btn pay-btn-red" style={{ minWidth: "90px" }} onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
