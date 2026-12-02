import React, { useState, useEffect } from "react";
import axios from "axios";
import "./EmployeeCommissionReport.css";

const API_BASE = "http://localhost:8000/api/reports/sales/commission/sectionwise";

export default function SectionwiseCommissionReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("03/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [company, setCompany] = useState("");
  const [employee, setEmployee] = useState("");
  const [counter, setCounter] = useState("");
  const [floor, setFloor] = useState("");
  const [section, setSection] = useState("");

  const [basedOnStarItem, setBasedOnStarItem] = useState(false);
  const [starItem, setStarItem] = useState("");

  const [summary, setSummary] = useState(false);
  const [product, setProduct] = useState(false);
  const [barcodeBasedStarItem, setBarcodeBasedStarItem] = useState(false);
  const [perDayCommission, setPerDayCommission] = useState(false);
  const [sectionCb, setSectionCb] = useState(false);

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
        based_on_star_item: basedOnStarItem,
        star_item: starItem,
        summary,
        product,
        barcode_based_star_item: barcodeBasedStarItem,
        per_day_commission: perDayCommission,
        section_cb: sectionCb,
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
      <div className="ecr-box-header">EMPLOYEE COMMISSION REPORT</div>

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

        {/* Row 3: Based on Star Item */}
        <div className="ecr-row">
          <label className="ecr-chk">
            <input
              type="checkbox"
              checked={basedOnStarItem}
              onChange={(e) => setBasedOnStarItem(e.target.checked)}
            />
            Based On Star Item
          </label>
          <div className="ecr-col" style={{ marginLeft: "8px" }}>
            <label style={{ minWidth: "auto" }}>Star Item</label>
            <input
              type="text"
              className="ecr-input"
              value={starItem}
              onChange={(e) => setStarItem(e.target.value)}
            />
          </div>
        </div>

        {/* Checkboxes */}
        <div className="ecr-row" style={{ marginTop: "6px", gap: "14px" }}>
          <label className="ecr-chk">
            <input
              type="checkbox"
              checked={summary}
              onChange={(e) => setSummary(e.target.checked)}
            />
            Summary
          </label>
          <label className="ecr-chk">
            <input
              type="checkbox"
              checked={product}
              onChange={(e) => setProduct(e.target.checked)}
            />
            Product
          </label>
          <label className="ecr-chk">
            <input
              type="checkbox"
              checked={barcodeBasedStarItem}
              onChange={(e) => setBarcodeBasedStarItem(e.target.checked)}
            />
            Barcode Based StarItem
          </label>
          <label className="ecr-chk">
            <input
              type="checkbox"
              checked={perDayCommission}
              onChange={(e) => setPerDayCommission(e.target.checked)}
            />
            Per Day Commission (%)
          </label>
          <label className="ecr-chk">
            <input
              type="checkbox"
              checked={sectionCb}
              onChange={(e) => setSectionCb(e.target.checked)}
            />
            Section
          </label>
        </div>

        {/* Action Buttons */}
        <div className="ecr-actions">
          <button className="ecr-btn ecr-btn-green" onClick={handleGridView}>
            Grid View
          </button>
          <button className="ecr-btn ecr-btn-tan" onClick={() => window.print()}>
            Print View
          </button>
          <button className="ecr-btn ecr-btn-tan" onClick={handleExport}>
            ExportTOXL
          </button>
          <button className="ecr-btn ecr-btn-red" onClick={onClose || onExit}>
            Close
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="ecr-grid-container">
        <table className="ecr-table">
          <thead>
            <tr>
              <th className="ecr-th-sel"></th>
              <th>Section Name</th>
              <th>ShortName</th>
              <th>Employee</th>
              <th>Product</th>
              <th className="ecr-num">Qty</th>
              <th className="ecr-num">Amount</th>
              <th className="ecr-num">Employee Commission</th>
              <th className="ecr-num">No Employee</th>
              <th className="ecr-num">Avg Comm</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="10" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="10" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="ecr-td-sel">▶</td>
                  <td>{r["Section Name"]}</td>
                  <td>{r.ShortName}</td>
                  <td>{r.Employee}</td>
                  <td>{r.Product}</td>
                  <td className="ecr-num">{r.Qty}</td>
                  <td className="ecr-num">{(parseFloat(r.Amount) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r["Employee Commission"]) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{r["No Employee"]}</td>
                  <td className="ecr-num">{(parseFloat(r["Avg Comm"]) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer totals */}
      <div className="ecr-footer-bar">
        <div className="ecr-footer-spacer"></div>
        <div className="ecr-footer-box">
          <span className="ecr-f-val">{totalQty}</span>
        </div>
        <div className="ecr-footer-box">
          <span className="ecr-f-val">{totalAmt.toFixed(2)}</span>
        </div>
        <div className="ecr-footer-box">
          <span className="ecr-f-val">{totalComm.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
