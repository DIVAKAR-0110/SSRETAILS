import React, { useState, useEffect } from "react";
import axios from "axios";
import "./EmployeeCommissionReport.css";

const API_BASE = "http://localhost:8000/api/reports/sales/commission/employee";

export default function EmployeeCommissionReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("03/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [company, setCompany] = useState("");
  const [employee, setEmployee] = useState("");
  const [counter, setCounter] = useState("");
  const [floor, setFloor] = useState("");
  const [section, setSection] = useState("");

  // Category details
  const [showCategory, setShowCategory] = useState(true);
  const [brand, setBrand] = useState("");
  const [type, setType] = useState("");
  const [style, setStyle] = useState("");
  const [pattern, setPattern] = useState("");
  const [color, setColor] = useState("");
  const [hsnCode, setHsnCode] = useState("");

  // Checkboxes
  const [summary, setSummary] = useState(false);
  const [amountOnly, setAmountOnly] = useState(false);
  const [removeQty, setRemoveQty] = useState(false);
  const [removeAmount, setRemoveAmount] = useState(false);
  const [product, setProduct] = useState(false);
  const [barcodeBasedStarItem, setBarcodeBasedStarItem] = useState(false);
  const [perDayCommission, setPerDayCommission] = useState(false);
  const [bothProductAndStarItem, setBothProductAndStarItem] = useState(false);

  const [employeesList, setEmployeesList] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [floorsList, setFloorsList] = useState([]);
  const [sectionsList, setSectionsList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.employees) setEmployeesList(res.data.employees);
        if (res.data.companies) setCompaniesList(res.data.companies);
        if (res.data.floors) setFloorsList(res.data.floors);
        if (res.data.sections) setSectionsList(res.data.sections);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    axios
      .post(`${API_BASE}/filter/`, {
        from_date: fromDate,
        to_date: toDate,
        location,
        company,
        employee,
        counter,
        floor,
        section,
        brand,
        type,
        style,
        pattern,
        color,
        hsn_code: hsnCode,
        summary,
        amount_only: amountOnly,
        remove_qty: removeQty,
        remove_amount: removeAmount,
        product,
        barcode_based_star_item: barcodeBasedStarItem,
        per_day_commission: perDayCommission,
        both_product_and_star_item: bothProductAndStarItem,
      })
      .then((res) => {
        setGridData(res.data || []);
      })
      .catch((err) => {
        console.error("Filter error:", err);
      })
      .finally(() => setLoading(false));
  };

  const handleExport = () => {
    window.open(`${API_BASE}/export_excel/`, "_blank");
  };

  const totalQty = gridData.reduce((acc, r) => acc + (parseFloat(r.Qty) || 0), 0);
  const totalAmt = gridData.reduce((acc, r) => acc + (parseFloat(r.Amount) || 0), 0);
  const totalComm = gridData.reduce((acc, r) => acc + (parseFloat(r["Employee Commission"]) || 0), 0);

  return (
    <div className="ecr-root">
      <div className="ecr-box-header">
        Employee Commission Report - Product Master Based
      </div>

      <div className="ecr-filter-box">
        <div className="ecr-box-header">FILTERING DETAILS</div>

        {/* Row 1 */}
        <div className="ecr-row">
          <div className="ecr-col">
            <label>From Date</label>
            <input
              type="text"
              className="ecr-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="ecr-col">
            <label>To Date</label>
            <input
              type="text"
              className="ecr-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div className="ecr-col">
            <label>Location</label>
            <select
              className="ecr-select"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="KOLLEGAL">KOLLEGAL</option>
            </select>
          </div>
          <div className="ecr-col">
            <label>Company</label>
            <select
              className="ecr-select"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {companiesList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2 */}
        <div className="ecr-row">
          <div className="ecr-col">
            <label>Employee</label>
            <select
              className="ecr-select"
              value={employee}
              onChange={(e) => setEmployee(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {employeesList.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>
          <div className="ecr-col">
            <label>Counter</label>
            <select
              className="ecr-select"
              value={counter}
              onChange={(e) => setCounter(e.target.value)}
            >
              <option value="">[SELECT]</option>
            </select>
          </div>
          <div className="ecr-col">
            <label>Floor</label>
            <select
              className="ecr-select"
              value={floor}
              onChange={(e) => setFloor(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {floorsList.map((fl) => (
                <option key={fl.id} value={fl.id}>
                  {fl.name}
                </option>
              ))}
            </select>
          </div>
          <div className="ecr-col">
            <label>Section</label>
            <select
              className="ecr-select"
              value={section}
              onChange={(e) => setSection(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {sectionsList.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Collapsible Category Details */}
        <fieldset className="ecr-fieldset">
          <legend
            className="ecr-legend"
            onClick={() => setShowCategory(!showCategory)}
            style={{ cursor: "pointer" }}
          >
            {showCategory ? "▲" : "▼"} Category Details
          </legend>
          {showCategory && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px 14px", marginTop: "4px" }}>
              <div className="ecr-col">
                <label>Brand</label>
                <select className="ecr-select" value={brand} onChange={(e) => setBrand(e.target.value)}><option value="">[SELECT]</option></select>
              </div>
              <div className="ecr-col">
                <label>Type</label>
                <select className="ecr-select" value={type} onChange={(e) => setType(e.target.value)}><option value="">[SELECT]</option></select>
              </div>
              <div className="ecr-col">
                <label>Style</label>
                <select className="ecr-select" value={style} onChange={(e) => setStyle(e.target.value)}><option value="">[SELECT]</option></select>
              </div>
              <div className="ecr-col">
                <label>Pattern</label>
                <select className="ecr-select" value={pattern} onChange={(e) => setPattern(e.target.value)}><option value="">[SELECT]</option></select>
              </div>
              <div className="ecr-col">
                <label>Color</label>
                <select className="ecr-select" value={color} onChange={(e) => setColor(e.target.value)}><option value="">[SELECT]</option></select>
              </div>
              <div className="ecr-col">
                <label>Hsn Code</label>
                <select className="ecr-select" value={hsnCode} onChange={(e) => setHsnCode(e.target.value)}><option value="">[SELECT]</option></select>
              </div>
            </div>
          )}
        </fieldset>

        {/* Checkboxes Row */}
        <div className="ecr-row" style={{ marginTop: "6px", flexWrap: "wrap", gap: "10px" }}>
          <label className="ecr-chk"><input type="checkbox" checked={summary} onChange={(e) => setSummary(e.target.checked)} /> Summary</label>
          <label className="ecr-chk"><input type="checkbox" checked={amountOnly} onChange={(e) => setAmountOnly(e.target.checked)} /> Amount Only</label>
          <label className="ecr-chk"><input type="checkbox" checked={removeQty} onChange={(e) => setRemoveQty(e.target.checked)} /> RemoveQty</label>
          <label className="ecr-chk"><input type="checkbox" checked={removeAmount} onChange={(e) => setRemoveAmount(e.target.checked)} /> RemoveAmount</label>
          <label className="ecr-chk"><input type="checkbox" checked={product} onChange={(e) => setProduct(e.target.checked)} /> Product</label>
          <label className="ecr-chk"><input type="checkbox" checked={barcodeBasedStarItem} onChange={(e) => setBarcodeBasedStarItem(e.target.checked)} /> Barcode Based StarItem</label>
          <label className="ecr-chk"><input type="checkbox" checked={perDayCommission} onChange={(e) => setPerDayCommission(e.target.checked)} /> Per Day Commission (%)</label>
          <label className="ecr-chk"><input type="checkbox" checked={bothProductAndStarItem} onChange={(e) => setBothProductAndStarItem(e.target.checked)} /> BothproductandStaritem</label>
        </div>

        {/* Button Bar */}
        <div className="ecr-actions">
          <button className="ecr-btn ecr-btn-green" onClick={handleGridView}>Grid View</button>
          <button className="ecr-btn ecr-btn-tan" onClick={() => window.print()}>Print View</button>
          <button className="ecr-btn ecr-btn-tan" onClick={handleExport}>ExportTOXL</button>
          <button className="ecr-btn ecr-btn-red" onClick={onClose || onExit}>Close</button>
        </div>
      </div>

      {/* Grid */}
      <div className="ecr-grid-container">
        <table className="ecr-table">
          <thead>
            <tr>
              <th className="ecr-th-sel"></th>
              <th>ShortName</th>
              <th>Employee</th>
              <th>Product</th>
              <th className="ecr-num">Qty</th>
              <th className="ecr-num">Amount</th>
              <th className="ecr-num">Employee Commission</th>
              <th>FloorName</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8" style={{ textAlign: "center", padding: "20px" }}>Loading...</td></tr>
            ) : gridData.length === 0 ? (
              <tr><td colSpan="8" style={{ height: "240px" }}></td></tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="ecr-td-sel">▶</td>
                  <td>{r.ShortName}</td>
                  <td>{r.Employee}</td>
                  <td>{r.Product}</td>
                  <td className="ecr-num">{r.Qty}</td>
                  <td className="ecr-num">{(parseFloat(r.Amount) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r["Employee Commission"]) || 0).toFixed(2)}</td>
                  <td>{r.FloorName}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer totals */}
      <div className="ecr-footer-bar">
        <div className="ecr-footer-spacer"></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{totalQty}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{totalAmt.toFixed(2)}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{totalComm.toFixed(2)}</span></div>
      </div>
    </div>
  );
}
