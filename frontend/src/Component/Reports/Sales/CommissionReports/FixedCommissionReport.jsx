import React, { useState, useEffect } from "react";
import axios from "axios";
import "./EmployeeCommissionReport.css";

const API_BASE = "http://localhost:8000/api/reports/sales/commission/fixed";

export default function FixedCommissionReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("02/08/2025");
  const [location, setLocation] = useState("");
  const [department, setDepartment] = useState("");
  const [floor, setFloor] = useState("");

  const [locationsList, setLocationsList] = useState([]);
  const [departmentsList, setDepartmentsList] = useState([]);
  const [floorsList, setFloorsList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.locations) setLocationsList(res.data.locations);
        if (res.data.departments) setDepartmentsList(res.data.departments);
        if (res.data.floors) setFloorsList(res.data.floors);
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
        department,
        floor,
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

  const totalComm = gridData.reduce((acc, r) => acc + (parseFloat(r.Commission) || 0), 0);

  return (
    <div className="ecr-root">
      <div className="ecr-box-header" style={{ marginBottom: "4px" }}>
        FIXED COMMISSION REPORT
      </div>

      <div className="ecr-filter-box">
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
            <label>Location</label>
            <select
              className="ecr-select"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {locationsList.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
          <div className="ecr-col">
            <label>Department</label>
            <select
              className="ecr-select"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {departmentsList.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2 */}
        <div className="ecr-row">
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
        </div>

        {/* Actions */}
        <div className="ecr-actions">
          <button className="ecr-btn ecr-btn-green" onClick={handleGridView}>
            Grid View
          </button>
          <button className="ecr-btn ecr-btn-tan" onClick={() => window.print()}>
            Print View
          </button>
          <button className="ecr-btn ecr-btn-tan" onClick={handleExport}>
            ExportToXL
          </button>
          <button className="ecr-btn ecr-btn-red" onClick={onClose || onExit}>
            Cancel
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="ecr-grid-container">
        <table className="ecr-table">
          <thead>
            <tr>
              <th className="ecr-th-sel"></th>
              <th>EmployeeNo</th>
              <th>EmployeeName</th>
              <th className="ecr-num">Days</th>
              <th className="ecr-num">Commission</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="ecr-td-sel">▶</td>
                  <td>{r.EmployeeNo}</td>
                  <td>{r.EmployeeName}</td>
                  <td className="ecr-num">{r.Days}</td>
                  <td className="ecr-num">{(parseFloat(r.Commission) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="ecr-footer-bar">
        <div className="ecr-footer-spacer"></div>
        <div className="ecr-footer-box">
          <span className="ecr-f-val">{totalComm.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
