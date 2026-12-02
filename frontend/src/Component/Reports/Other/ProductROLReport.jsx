import React, { useState, useEffect } from "react";
import "../PurchaseOrder/PurchaseOrderReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ProductROLReport({ adminId, onClose, onExit }) {
  const [locationCode, setLocationCode] = useState(1);
  const [supplierCode, setSupplierCode] = useState(0);
  const [itemCode, setItemCode] = useState(0);
  const [productCode, setProductCode] = useState(0);
  const [brandCode, setBrandCode] = useState(0);
  const [hsnCode, setHsnCode] = useState("");
  const [fromRate, setFromRate] = useState(0);
  const [toRate, setToRate] = useState(0);

  const [compareMaxStock, setCompareMaxStock] = useState(false);
  const [compareMinStock, setCompareMinStock] = useState(false);

  // 17 Header Checkboxes
  const [headers, setHeaders] = useState({
    Item: true,
    Product: true,
    Brand: true,
    Type: false,
    Style: false,
    Pattern: false,
    Color: false,
    HsnCode: false,
    Floor: false,
    Section: false,
    SectionGroup: false,
    SizeOrder: false,
    MinRolQty: true,
    MaxRolQty: true,
    ROLQty: true,
    StkQty: false,
    Supplier: true,
  });

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [suppliers, setSuppliers] = useState([]);
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);

  const [rows, setRows] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/inventory-other/product-rol/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.suppliers) setSuppliers(data.suppliers);
        if (data.items) setItems(data.items);
        if (data.products) setProducts(data.products);
        if (data.brands) setBrands(data.brands);
      })
      .catch(() => {});
  }, []);

  const toggleHeader = (k) => {
    setHeaders((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/inventory-other/product-rol/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: locationCode,
        supplier_code: supplierCode,
        item_code: itemCode,
        product_code: productCode,
        brand_code: brandCode,
        hsn_code: hsnCode,
        from_rate: fromRate,
        to_rate: toRate,
        compare_max_stock: compareMaxStock,
        compare_min_stock: compareMinStock,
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
    <div className="erp-report-container">
      <div className="erp-report-panel">
        <div className="erp-header-title">ROL</div>

        {/* Filter Section 1 */}
        <div className="erp-filter-box">
          <div className="erp-filter-legend">FILTER</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 24px" }}>
            <div className="erp-field">
              <span className="erp-label" style={{ width: "90px" }}>Location</span>
              <select className="erp-select" style={{ width: "180px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                ))}
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label" style={{ width: "90px" }}>Supplier</span>
              <select className="erp-select" style={{ width: "180px" }} value={supplierCode} onChange={(e) => setSupplierCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>{s.Name}</option>
                ))}
              </select>
            </div>

            <div className="erp-field">
              <span className="erp-label" style={{ width: "90px" }}>Item Name</span>
              <select className="erp-select" style={{ width: "180px" }} value={itemCode} onChange={(e) => setItemCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {items.map((i) => (
                  <option key={i.Code} value={i.Code}>{i.Name}</option>
                ))}
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label" style={{ width: "90px" }}>Product Name</span>
              <select className="erp-select" style={{ width: "180px" }} value={productCode} onChange={(e) => setProductCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {products.map((p) => (
                  <option key={p.Code} value={p.Code}>{p.Name}</option>
                ))}
              </select>
            </div>

            <div className="erp-field">
              <span className="erp-label" style={{ width: "90px" }}>Brand</span>
              <select className="erp-select" style={{ width: "180px" }} value={brandCode} onChange={(e) => setBrandCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {brands.map((b) => (
                  <option key={b.Code} value={b.Code}>{b.Name}</option>
                ))}
              </select>
            </div>
            <div className="erp-field">
              <span className="erp-label" style={{ width: "90px" }}>Hsn Code</span>
              <input type="text" className="erp-input" style={{ width: "180px" }} value={hsnCode} onChange={(e) => setHsnCode(e.target.value)} />
            </div>

            <div className="erp-field">
              <span className="erp-label" style={{ width: "90px" }}>From Rate</span>
              <input type="number" className="erp-input" style={{ width: "180px" }} value={fromRate} onChange={(e) => setFromRate(Number(e.target.value))} />
            </div>
            <div className="erp-field">
              <span className="erp-label" style={{ width: "90px" }}>To Rate</span>
              <input type="number" className="erp-input" style={{ width: "180px" }} value={toRate} onChange={(e) => setToRate(Number(e.target.value))} />
            </div>
          </div>
        </div>

        {/* Filter Section 2 */}
        <div className="erp-filter-box" style={{ padding: "4px 10px" }}>
          <div className="erp-filter-legend">FILTER</div>
          <div style={{ display: "flex", gap: "24px" }}>
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={compareMaxStock} onChange={(e) => setCompareMaxStock(e.target.checked)} />
              <span className="erp-label">Compare Max Stock</span>
            </label>
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={compareMinStock} onChange={(e) => setCompareMinStock(e.target.checked)} />
              <span className="erp-label">Compare Min Stock</span>
            </label>
          </div>
        </div>

        {/* Header Checkbox Section */}
        <div className="erp-filter-box" style={{ padding: "4px 10px" }}>
          <div className="erp-filter-legend">HEADER</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px" }}>
            {Object.keys(headers).map((h) => (
              <label key={h} className="erp-field" style={{ cursor: "pointer" }}>
                <input type="checkbox" checked={headers[h]} onChange={() => toggleHeader(h)} />
                <span className="erp-label">{h}</span>
              </label>
            ))}
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "10px", justifyContent: "center" }}>
            <button className="erp-btn erp-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
            <button className="erp-btn" onClick={() => window.print()}>Print View</button>
            <button className="erp-btn erp-btn-red" onClick={handleClose}>Close</button>
          </div>
        </div>

        {/* Results Grid */}
        <div className="erp-grid-wrapper">
          <table className="erp-table">
            <thead>
              <tr>
                {headers.Item && <th>Item</th>}
                {headers.Product && <th>Product</th>}
                {headers.Brand && <th>Brand</th>}
                {headers.Supplier && <th>Supplier</th>}
                <th style={{ textAlign: "right" }}>Rate From</th>
                <th style={{ textAlign: "right" }}>Rate To</th>
                {headers.MinRolQty && <th style={{ textAlign: "right" }}>Min ROL Qty</th>}
                {headers.MaxRolQty && <th style={{ textAlign: "right" }}>Max ROL Qty</th>}
                {headers.ROLQty && <th style={{ textAlign: "right" }}>ROL Qty</th>}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    {headers.Item && <td>{r.Item}</td>}
                    {headers.Product && <td>{r.Product}</td>}
                    {headers.Brand && <td>{r.Brand}</td>}
                    {headers.Supplier && <td>{r.Supplier}</td>}
                    <td style={{ textAlign: "right" }}>{Number(r.RateFrom || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.RateTo || 0).toFixed(2)}</td>
                    {headers.MinRolQty && <td style={{ textAlign: "right" }}>{Number(r.MinRolQty || 0).toFixed(2)}</td>}
                    {headers.MaxRolQty && <td style={{ textAlign: "right" }}>{Number(r.MaxRolQty || 0).toFixed(2)}</td>}
                    {headers.ROLQty && <td style={{ textAlign: "right" }}>{Number(r.ROLQty || 0).toFixed(2)}</td>}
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
