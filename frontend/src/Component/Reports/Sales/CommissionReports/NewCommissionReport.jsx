import React, { useState, useEffect } from "react";
import axios from "axios";
import "./EmployeeCommissionReport.css";

const API_BASE = "http://localhost:8000/api/reports/sales/commission/new";

export default function NewCommissionReport({ onExit, onClose }) {
  const [typeOption, setTypeOption] = useState("quantity"); // quantity, range, rate_range, all
  const [summary, setSummary] = useState(false);
  const [product, setProduct] = useState(false);
  const [barcodeBasedStarItem, setBarcodeBasedStarItem] = useState(false);

  const [fromDate, setFromDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("03/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [company, setCompany] = useState("");
  const [employee, setEmployee] = useState("");
  const [counter, setCounter] = useState("");
  const [floor, setFloor] = useState("");
  const [section, setSection] = useState("");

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
        type_option: typeOption,
        summary,
        product,
        barcode_based_star_item: barcodeBasedStarItem,
        from_date: fromDate,
        to_date: toDate,
        location,
        company,
        employee,
        counter,
        floor,
        section,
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

  return (
    <div className="ecr-root">
      <div className="ecr-box-header">EMPLOYEE COMMISSION</div>

      <div className="ecr-filter-box">
        <div className="ecr-box-header">FILTER DETAILS</div>

        {/* Radio Option Row (Image 10) */}
        <div className="ecr-row" style={{ gap: "20px", marginBottom: "8px" }}>
          <label className="ecr-chk">
            <input
              type="radio"
              name="commType"
              checked={typeOption === "quantity"}
              onChange={() => setTypeOption("quantity")}
            />
            (A).Only Quantity
          </label>
          <label className="ecr-chk">
            <input
              type="radio"
              name="commType"
              checked={typeOption === "range"}
              onChange={() => setTypeOption("range")}
            />
            (B).Only Range
          </label>
          <label className="ecr-chk">
            <input
              type="radio"
              name="commType"
              checked={typeOption === "rate_range"}
              onChange={() => setTypeOption("rate_range")}
            />
            (C).Rate Range
          </label>
          <label className="ecr-chk">
            <input
              type="radio"
              name="commType"
              checked={typeOption === "all"}
              onChange={() => setTypeOption("all")}
            />
            ALL
          </label>

          <div style={{ marginLeft: "auto", display: "flex", gap: "14px" }}>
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
          </div>
        </div>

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

        {/* Buttons */}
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
              <th>ID</th>
              <th>SECTIONNAME</th>
              <th>SHORTNAME</th>
              <th>EMPLOYEE</th>
              <th>PRODUCT</th>
              <th className="ecr-num">QTY</th>
              <th className="ecr-num">AMOUNT</th>
              <th className="ecr-num">QTYCOMMISSION</th>
              <th className="ecr-num">RANGECOMMISSION</th>
              <th className="ecr-num">RATECOMMISSION</th>
              <th className="ecr-num">TOTALCOMMISSION</th>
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
                  <td className="ecr-td-sel">▶</td>
                  <td>{r.ID}</td>
                  <td>{r.SECTIONNAME}</td>
                  <td>{r.SHORTNAME}</td>
                  <td>{r.EMPLOYEE}</td>
                  <td>{r.PRODUCT}</td>
                  <td className="ecr-num">{r.QTY}</td>
                  <td className="ecr-num">{(parseFloat(r.AMOUNT) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.QTYCOMMISSION) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.RANGECOMMISSION) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.RATECOMMISSION) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.TOTALCOMMISSION) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
