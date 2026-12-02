import React, { useState, useEffect } from "react";
import "./TurnOverReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function TurnOverReport({ adminId, onClose, onExit }) {
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(1);
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [markUp, setMarkUp] = useState(false);
  const [markDown, setMarkDown] = useState(false);

  const [itemTypeCode, setItemTypeCode] = useState(0);
  const [itemCode, setItemCode] = useState(0);
  const [supplierCode, setSupplierCode] = useState(0);
  const [taxTypeCode, setTaxTypeCode] = useState(0);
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
  const [invoiceNo, setInvoiceNo] = useState("");

  const [cpFrom, setCpFrom] = useState("");
  const [cpTo, setCpTo] = useState("");
  const [spFrom, setSpFrom] = useState("");
  const [spTo, setSpTo] = useState("");
  const [inc, setInc] = useState(false);
  const [roundOff, setRoundOff] = useState(false);

  // Qty options including Avg
  const [qtyOptions, setQtyOptions] = useState({
    openingQty: true,
    onlyCQty: false,
    purchase: false,
    purRet: false,
    sales: true,
    salRet: false,
    sanAdd: false,
    sanLess: false,
    stnInwd: false,
    stnOutwd: false,
    festInwd: false,
    festOutwd: false,
    salesInv: false,
    salesInvRet: false,
    zero: false,
    avg: false,
    selectAll: false,
    purRate: false,
    netSalRate: false,
    fdRate: false,
    purValue: false,
    salValue: false,
    profitPer: false,
  });

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE}/stock/turnover/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/stock/turnover/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: locationCode,
        company_code: companyCode,
        from_date: fromDate,
        to_date: toDate,
        mark_up: markUp,
        mark_down: markDown,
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

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="sao-container">
      <div className="sao-panel">
        <div className="sao-title">TURNOVER REPORT</div>

        <div className="sao-top-grid">
          {/* Left Column */}
          <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
            <div className="sao-field-row">
              <span className="sao-label">Location</span>
              <select
                className="sao-select"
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

            <div className="sao-field-row">
              <span className="sao-label">Company</span>
              <select
                className="sao-select"
                value={companyCode}
                onChange={(e) => setCompanyCode(Number(e.target.value))}
              >
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>
                    {c.CompanyName}
                  </option>
                ))}
              </select>
            </div>

            <div className="sao-field-row">
              <span className="sao-label">From Date</span>
              <input
                type="date"
                className="sao-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
              <button className="sao-btn-process" onClick={handleGridView} disabled={loading}>
                Process
              </button>
            </div>

            <div className="sao-field-row">
              <span className="sao-label">ToDate</span>
              <input
                type="date"
                className="sao-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="sao-field-row">
              <span className="sao-label">Profit (%)</span>
              <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <input
                  type="checkbox"
                  checked={markUp}
                  onChange={(e) => setMarkUp(e.target.checked)}
                />
                Mark Up
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "4px", marginLeft: "12px" }}>
                <input
                  type="checkbox"
                  checked={markDown}
                  onChange={(e) => setMarkDown(e.target.checked)}
                />
                Mark Down
              </label>
            </div>
          </div>

          {/* Right Column */}
          <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
            <div className="sao-field-row">
              <span className="sao-label">Color</span>
              <select className="sao-select" value={colorCode} onChange={(e) => setColorCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
              </select>
            </div>

            <div className="sao-field-row">
              <span className="sao-label">Hsn Code</span>
              <input
                type="text"
                className="sao-input"
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value)}
              />
            </div>

            <div className="sao-field-row">
              <span className="sao-label">Floor</span>
              <select className="sao-select" value={floorCode} onChange={(e) => setFloorCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
              </select>
            </div>

            <div className="sao-field-row">
              <span className="sao-label">Section</span>
              <select className="sao-select" value={sectionCode} onChange={(e) => setSectionCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
              </select>
            </div>

            <div className="sao-field-row">
              <span className="sao-label">Invoice No</span>
              <input
                type="text"
                className="sao-input"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Header Checkbox Box */}
        <div className="sao-checkbox-box">
          <div className="sao-box-title">Header</div>
          <div className="sao-checkbox-grid">
            <label><input type="checkbox" defaultChecked /> Barcode</label>
            <label><input type="checkbox" defaultChecked /> Brand</label>
            <label><input type="checkbox" defaultChecked /> Type</label>
            <label><input type="checkbox" /> Style</label>
            <label><input type="checkbox" /> Pattern</label>
            <label><input type="checkbox" /> Color</label>
            <label><input type="checkbox" /> Hsn Code</label>
            <label><input type="checkbox" /> Floor</label>
            <label><input type="checkbox" defaultChecked /> Section</label>
            <label><input type="checkbox" /> Section Group</label>
            <label><input type="checkbox" /> Size Order</label>
            <label><input type="checkbox" /> InvNo</label>
            <label><input type="checkbox" /> Inv Date</label>
            <label><input type="checkbox" /> MRP</label>
            <label><input type="checkbox" /> Supplier</label>
            <label><input type="checkbox" /> Design No</label>
            <label><input type="checkbox" /> Sp Range</label>
            <label><input type="checkbox" /> Cp Range</label>
            <label><input type="checkbox" defaultChecked /> Product Name</label>
            <label><input type="checkbox" defaultChecked /> Item Name</label>
          </div>
        </div>

        {/* Qty Checkbox Box (Image 5) */}
        <div className="sao-checkbox-box">
          <div className="sao-box-title">Qty</div>
          <div className="sao-checkbox-grid">
            <label><input type="checkbox" checked={qtyOptions.openingQty} onChange={(e) => setQtyOptions({...qtyOptions, openingQty: e.target.checked})} /> Opening Qty</label>
            <label><input type="checkbox" checked={qtyOptions.onlyCQty} onChange={(e) => setQtyOptions({...qtyOptions, onlyCQty: e.target.checked})} /> Only C.Qty</label>
            <label><input type="checkbox" checked={qtyOptions.purchase} onChange={(e) => setQtyOptions({...qtyOptions, purchase: e.target.checked})} /> Purchase</label>
            <label><input type="checkbox" checked={qtyOptions.purRet} onChange={(e) => setQtyOptions({...qtyOptions, purRet: e.target.checked})} /> Pur Ret</label>
            <label><input type="checkbox" checked={qtyOptions.sales} onChange={(e) => setQtyOptions({...qtyOptions, sales: e.target.checked})} /> Sales</label>
            <label><input type="checkbox" checked={qtyOptions.salRet} onChange={(e) => setQtyOptions({...qtyOptions, salRet: e.target.checked})} /> Sal Ret</label>
            <label><input type="checkbox" checked={qtyOptions.sanAdd} onChange={(e) => setQtyOptions({...qtyOptions, sanAdd: e.target.checked})} /> San Add</label>
            <label><input type="checkbox" checked={qtyOptions.sanLess} onChange={(e) => setQtyOptions({...qtyOptions, sanLess: e.target.checked})} /> San Less</label>
            <label><input type="checkbox" checked={qtyOptions.stnInwd} onChange={(e) => setQtyOptions({...qtyOptions, stnInwd: e.target.checked})} /> Stn Inwd</label>
            <label><input type="checkbox" checked={qtyOptions.stnOutwd} onChange={(e) => setQtyOptions({...qtyOptions, stnOutwd: e.target.checked})} /> Stn Outwd</label>
            <label><input type="checkbox" checked={qtyOptions.festInwd} onChange={(e) => setQtyOptions({...qtyOptions, festInwd: e.target.checked})} /> Fest Inwd</label>
            <label><input type="checkbox" checked={qtyOptions.festOutwd} onChange={(e) => setQtyOptions({...qtyOptions, festOutwd: e.target.checked})} /> Fest Outwd</label>
            <label><input type="checkbox" checked={qtyOptions.salesInv} onChange={(e) => setQtyOptions({...qtyOptions, salesInv: e.target.checked})} /> Sales Inv</label>
            <label><input type="checkbox" checked={qtyOptions.salesInvRet} onChange={(e) => setQtyOptions({...qtyOptions, salesInvRet: e.target.checked})} /> Sales Inv Ret</label>
            <label><input type="checkbox" checked={qtyOptions.zero} onChange={(e) => setQtyOptions({...qtyOptions, zero: e.target.checked})} /> Zero</label>
            <label><input type="checkbox" checked={qtyOptions.avg} onChange={(e) => setQtyOptions({...qtyOptions, avg: e.target.checked})} /> Avg</label>
          </div>
          <div className="sao-checkbox-grid" style={{ marginTop: "6px", borderTop: "1px dashed #d5cebf", paddingTop: "4px" }}>
            <label><input type="checkbox" checked={qtyOptions.selectAll} onChange={(e) => setQtyOptions({...qtyOptions, selectAll: e.target.checked})} /> Select All</label>
            <label><input type="checkbox" checked={qtyOptions.purRate} onChange={(e) => setQtyOptions({...qtyOptions, purRate: e.target.checked})} /> Pur.Rate</label>
            <label><input type="checkbox" checked={qtyOptions.netSalRate} onChange={(e) => setQtyOptions({...qtyOptions, netSalRate: e.target.checked})} /> Net Sal.Rate</label>
            <label><input type="checkbox" checked={qtyOptions.fdRate} onChange={(e) => setQtyOptions({...qtyOptions, fdRate: e.target.checked})} /> Fd.Rate</label>
            <label><input type="checkbox" checked={qtyOptions.purValue} onChange={(e) => setQtyOptions({...qtyOptions, purValue: e.target.checked})} /> Pur.Value</label>
            <label><input type="checkbox" checked={qtyOptions.salValue} onChange={(e) => setQtyOptions({...qtyOptions, salValue: e.target.checked})} /> Sal.Value</label>
            <label><input type="checkbox" checked={qtyOptions.profitPer} onChange={(e) => setQtyOptions({...qtyOptions, profitPer: e.target.checked})} /> Profit %</label>
          </div>
        </div>

        {/* Buttons */}
        <div className="sao-btn-bar">
          <button className="sao-btn sao-btn-grid" onClick={handleGridView} disabled={loading}>
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button className="sao-btn sao-btn-print" onClick={() => window.print()}>
            Print View
          </button>
          <button className="sao-btn sao-btn-close" onClick={handleClose}>
            Close
          </button>
        </div>

        {/* Results Grid Table */}
        <div className="sao-table-wrapper">
          <table className="sao-table">
            <thead>
              <tr>
                <th>Barcode</th>
                <th>Product</th>
                <th>Item</th>
                <th>Brand</th>
                <th style={{ textAlign: "right" }}>Opening Qty</th>
                <th style={{ textAlign: "right" }}>Pur Qty</th>
                <th style={{ textAlign: "right" }}>Sales Qty</th>
                <th style={{ textAlign: "right" }}>Closing Qty</th>
                <th style={{ textAlign: "right" }}>Pur Rate</th>
                <th style={{ textAlign: "right" }}>Sale Rate</th>
                <th style={{ textAlign: "right" }}>Sale Value</th>
                <th style={{ textAlign: "right" }}>TurnOver Ratio</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="12" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No turnover report records found. Click Process or Grid View.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr
                    key={idx}
                    className={selectedIdx === idx ? "selected" : ""}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    <td>{r.Barcode}</td>
                    <td>{r.ProductName}</td>
                    <td>{r.ItemName}</td>
                    <td>{r.Brand}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.OpeningQty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.PurQty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.SalQty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.ClosingQty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.PurRate || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.SaleRate || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.SalValue || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.TurnOverRatio || 0).toFixed(2)}</td>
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
