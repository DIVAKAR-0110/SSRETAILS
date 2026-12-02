import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReport.css";

const API_BASE = "http://localhost:8000/api/reports/purchase/bill-pass";

export default function BillPassReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("02/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [company, setCompany] = useState("");
  const [mgmt, setMgmt] = useState("");
  const [supplier, setSupplier] = useState("");
  const [section, setSection] = useState("");
  const [product, setProduct] = useState("");

  const [companiesList, setCompaniesList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.companies) setCompaniesList(res.data.companies);
        if (res.data.suppliers) setSuppliersList(res.data.suppliers);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = () => {
    setLoading(true);
    axios
      .post(`${API_BASE}/filter/`, {
        from_date: fromDate,
        to_date: toDate,
        location,
        company,
        mgmt,
        supplier,
        section,
        product,
      })
      .then((res) => {
        setGridData(res.data || []);
      })
      .catch((err) => {
        console.error("Filter error:", err);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="pur-root">
      <div className="pur-box-header" style={{ marginBottom: "4px" }}>
        Bill Pass
      </div>

      <div className="pur-filter-box">
        <div className="pur-box-header">^ FILTER</div>

        {/* Row 1 */}
        <div className="pur-row">
          <div className="pur-col">
            <label>From Date</label>
            <input
              type="text"
              className="pur-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="pur-col">
            <label>To Date</label>
            <input
              type="text"
              className="pur-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div className="pur-col">
            <label>Location</label>
            <select
              className="pur-select"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="KOLLEGAL">KOLLEGAL</option>
            </select>
          </div>
          <div className="pur-col" style={{ flex: 1 }}>
            <label>Company</label>
            <input
              type="text"
              className="pur-input"
              style={{ width: "100%", borderStyle: "dashed" }}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>
        </div>

        {/* Row 2 */}
        <div className="pur-row">
          <div className="pur-col">
            <label>Mgmt</label>
            <select className="pur-select" value={mgmt} onChange={(e) => setMgmt(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="pur-col" style={{ flex: 1 }}>
            <label>Supplier</label>
            <select
              className="pur-select"
              style={{ width: "100%" }}
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {suppliersList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="pur-col">
            <label>Section</label>
            <select className="pur-select" value={section} onChange={(e) => setSection(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>
        </div>

        {/* Row 3 */}
        <div className="pur-row">
          <div className="pur-col" style={{ flex: 1 }}>
            <label>Product</label>
            <select className="pur-select" style={{ width: "60%" }} value={product} onChange={(e) => setProduct(e.target.value)}>
              <option value="">[SELECT]</option>
            </select>
          </div>

          <button className="pur-btn pur-btn-green" onClick={handleSubmit} style={{ minWidth: "100px" }}>
            Submit
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="pur-grid-container">
        <table className="pur-table">
          <thead>
            <tr>
              <th className="pur-th-sel"></th>
              <th>Purchase No</th>
              <th>Supplier</th>
              <th>City</th>
              <th>Inv No</th>
              <th>Inv Date</th>
              <th>Purchase Date</th>
              <th className="pur-num">PurchaseQty</th>
              <th className="pur-num">StockQty</th>
              <th className="pur-num">Days</th>
              <th className="pur-num">Liqidatn%</th>
              <th className="pur-num">Accum%</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="12" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="12" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="pur-td-sel">▶ {i + 1}</td>
                  <td>{r["Purchase No"]}</td>
                  <td>{r.Supplier}</td>
                  <td>{r.City}</td>
                  <td>{r["Inv No"]}</td>
                  <td>{r["Inv Date"]}</td>
                  <td>{r["Purchase Date"]}</td>
                  <td className="pur-num">{r.PurchaseQty}</td>
                  <td className="pur-num">{r.StockQty}</td>
                  <td className="pur-num">{r.Days}</td>
                  <td className="pur-num">{(parseFloat(r["Liqidatn%"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r["Accum%"]) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer shortcut bar (Image 9) */}
      <div className="pur-footer-bar">
        <div className="pur-status-shortcut">
          F2 &gt;&gt;&gt; Document Report, F3 &gt;&gt;&gt; Over All Summary Report.
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button className="pur-btn pur-btn-green" onClick={handleSubmit}>
            View
          </button>
          <button className="pur-btn pur-btn-red" onClick={onClose || onExit}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
