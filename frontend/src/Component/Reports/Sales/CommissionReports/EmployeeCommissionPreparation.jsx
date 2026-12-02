import React, { useState, useEffect } from "react";
import axios from "axios";
import "./EmployeeCommissionReport.css";

const API_BASE = "http://localhost:8000/api/reports/sales/commission/preparation";

export default function EmployeeCommissionPreparation({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("02/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [department, setDepartment] = useState("");

  const [departmentsList, setDepartmentsList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.departments) setDepartmentsList(res.data.departments);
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

  const sumCol = (k) => gridData.reduce((acc, r) => acc + (parseFloat(r[k]) || 0), 0);

  return (
    <div className="ecr-root">
      <div className="ecr-filter-box">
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

          <div className="ecr-actions" style={{ marginTop: 0, marginLeft: "auto" }}>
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
      </div>

      {/* Grid */}
      <div className="ecr-grid-container">
        <table className="ecr-table">
          <thead>
            <tr>
              <th className="ecr-th-sel"></th>
              <th>Name</th>
              <th>ShortN...</th>
              <th className="ecr-num">OldQty</th>
              <th className="ecr-num">OldAm...</th>
              <th className="ecr-num">OldCo...</th>
              <th className="ecr-num">NewQty</th>
              <th className="ecr-num">NewA...</th>
              <th className="ecr-num">NewCo...</th>
              <th className="ecr-num">StarA...</th>
              <th className="ecr-num">StarQty</th>
              <th className="ecr-num">TotalS...</th>
              <th className="ecr-num">TotalS...</th>
              <th className="ecr-num">TotalC...</th>
              <th className="ecr-num">Target...</th>
              <th className="ecr-num">AddCo...</th>
              <th className="ecr-num">NetCo...</th>
              <th className="ecr-num">Balanc...</th>
              <th className="ecr-num">Balanc...</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="19" style={{ textAlign: "center", padding: "20px" }}>
                  Calculating Commission via SPEMPLOYEECOMMISSION_PREPARATION...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="19" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="ecr-td-sel">▶</td>
                  <td>{r.Name}</td>
                  <td>{r.ShortName}</td>
                  <td className="ecr-num">{r.OldQty}</td>
                  <td className="ecr-num">{(parseFloat(r.OldAmount) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.OldComAmt) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{r.NewQty}</td>
                  <td className="ecr-num">{(parseFloat(r.NewAmount) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.NewComAmt) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.StarAmount) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{r.StarQty}</td>
                  <td className="ecr-num">{r.TotalSalesQty}</td>
                  <td className="ecr-num">{(parseFloat(r.TotalSalesAmount) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.TotalComAmt) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.TargetAmount) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.AddComAmt) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.NetCommAmt) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.BalanceTarget) || 0).toFixed(2)}</td>
                  <td className="ecr-num">{(parseFloat(r.BalanceTargetPercent) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer totals */}
      <div className="ecr-footer-bar">
        <div className="ecr-footer-spacer"></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("OldQty")}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("OldAmount").toFixed(2)}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("OldComAmt").toFixed(2)}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("NewQty")}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("NewAmount").toFixed(2)}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("NewComAmt").toFixed(2)}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("StarAmount").toFixed(2)}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("StarQty")}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("TotalSalesAmount").toFixed(2)}</span></div>
        <div className="ecr-footer-box"><span className="ecr-f-val">{sumCol("TotalComAmt").toFixed(2)}</span></div>
      </div>
    </div>
  );
}
