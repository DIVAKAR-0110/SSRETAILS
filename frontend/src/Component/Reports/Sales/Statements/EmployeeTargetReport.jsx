import React, { useState, useEffect } from "react";
import axios from "axios";
import "./EmployeeTargetReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const EmployeeTargetReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [oldFromDate, setOldFromDate] = useState(today);
  const [oldToDate, setOldToDate] = useState(today);
  const [companyCode, setCompanyCode] = useState("");
  const [floorCode, setFloorCode] = useState("");
  const [sectionCode, setSectionCode] = useState("");
  const [ratio, setRatio] = useState("1.0");
  const [currentFromDate, setCurrentFromDate] = useState(today);
  const [currentToDate, setCurrentToDate] = useState(today);

  const [companies, setCompanies] = useState([]);
  const [floors, setFloors] = useState([]);
  const [sections, setSections] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [compRes, flRes, secRes] = await Promise.all([
        axios.get(`${API_BASE}/company-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/floor-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/item-category-mas8/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(compRes.data)) setCompanies(compRes.data);
      if (Array.isArray(flRes.data)) setFloors(flRes.data);
      if (Array.isArray(secRes.data)) setSections(secRes.data);
    } catch {
      // ignore
    }
  };

  const handleFetchReport = async (isPrint = false) => {
    setLoading(true);
    try {
      const payload = {
        old_from_date: oldFromDate,
        old_to_date: oldToDate,
        current_from_date: currentFromDate,
        current_to_date: currentToDate,
        company_code: companyCode ? parseInt(companyCode, 10) : 0,
        floor_code: floorCode ? parseInt(floorCode, 10) : 0,
        section_code: sectionCode ? parseInt(sectionCode, 10) : 0,
        ratio: parseFloat(ratio) || 1.0
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/employee-target/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating Employee Target report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "EmployeeNo,EmployeeName,Old Qty,Old Value,Expected Qty,Expected Value,Current Qty,Current Value\n";
    rows.forEach(r => {
      csv += `${r.employee_no},"${r.employee_name}",${r.old_qty},${r.old_value},${r.expected_qty},${r.expected_value},${r.current_qty},${r.current_value}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Employee_Target_${currentFromDate}.csv`;
    a.click();
  };

  return (
    <div className="etr-container">
      <fieldset className="etr-fieldset">
        <legend className="etr-legend">EMPLOYEE TARGET REPORT</legend>
        <div className="etr-grid-inputs">
          <span className="etr-label">Old From Date</span>
          <input
            type="date"
            className="etr-input"
            value={oldFromDate}
            onChange={(e) => setOldFromDate(e.target.value)}
          />

          <span className="etr-label">Old To Date</span>
          <input
            type="date"
            className="etr-input"
            value={oldToDate}
            onChange={(e) => setOldToDate(e.target.value)}
          />

          <span className="etr-label">Company</span>
          <select
            className="etr-select"
            value={companyCode}
            onChange={(e) => setCompanyCode(e.target.value)}
          >
            <option value="">[SELECT]</option>
            {companies.map((c) => (
              <option key={c.CompanyCode || c.company_code} value={c.CompanyCode || c.company_code}>
                {c.CompanyName || c.company_name}
              </option>
            ))}
          </select>

          <span className="etr-label">Floor</span>
          <select
            className="etr-select"
            value={floorCode}
            onChange={(e) => setFloorCode(e.target.value)}
          >
            <option value="">[SELECT]</option>
            {floors.map((f) => (
              <option key={f.Code || f.code} value={f.Code || f.code}>
                {f.Name || f.name}
              </option>
            ))}
          </select>

          <span className="etr-label">Section</span>
          <select
            className="etr-select"
            value={sectionCode}
            onChange={(e) => setSectionCode(e.target.value)}
          >
            <option value="">[SELECT]</option>
            {sections.map((s) => (
              <option key={s.Code || s.code} value={s.Code || s.code}>
                {s.Name || s.name}
              </option>
            ))}
          </select>

          <span className="etr-label">Ratio</span>
          <input
            type="text"
            className="etr-input"
            value={ratio}
            onChange={(e) => setRatio(e.target.value)}
          />

          <span className="etr-label">Current From Date</span>
          <input
            type="date"
            className="etr-input"
            value={currentFromDate}
            onChange={(e) => setCurrentFromDate(e.target.value)}
          />

          <span className="etr-label">Current To Date</span>
          <input
            type="date"
            className="etr-input"
            value={currentToDate}
            onChange={(e) => setCurrentToDate(e.target.value)}
          />
        </div>

        <div className="etr-btn-bar">
          <button
            type="button"
            className="etr-btn etr-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "GridView"}
          </button>
          <button
            type="button"
            className="etr-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            PrintView
          </button>
          <button type="button" className="etr-btn" onClick={handleExportToXL}>
            Xport To XL
          </button>
          <button type="button" className="etr-btn etr-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </fieldset>

      <div className="etr-table-wrapper">
        <table className="etr-table">
          <thead>
            <tr>
              <th rowSpan="2" style={{ width: "35px" }}></th>
              <th rowSpan="2" style={{ textAlign: "left" }}>EmployeeNo</th>
              <th rowSpan="2" style={{ textAlign: "left" }}>EmployeeName</th>
              <th colSpan="2" style={{ borderBottom: "1px solid #d5cebf" }}>Old Sale</th>
              <th colSpan="2" style={{ borderBottom: "1px solid #d5cebf" }}>Expected Sale</th>
              <th colSpan="2" style={{ borderBottom: "1px solid #d5cebf" }}>Current Sale</th>
            </tr>
            <tr>
              <th style={{ width: "80px", textAlign: "right" }}>Qty</th>
              <th style={{ width: "100px", textAlign: "right" }}>Value</th>
              <th style={{ width: "80px", textAlign: "right" }}>Qty</th>
              <th style={{ width: "100px", textAlign: "right" }}>Value</th>
              <th style={{ width: "80px", textAlign: "right" }}>Qty</th>
              <th style={{ width: "100px", textAlign: "right" }}>Value</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Calculating targets..." : "Click 'GridView' to compare sales against targets."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.employee_no}</td>
                  <td>{r.employee_name}</td>
                  <td style={{ textAlign: "right" }}>{r.old_qty}</td>
                  <td style={{ textAlign: "right" }}>{r.old_value?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.expected_qty}</td>
                  <td style={{ textAlign: "right" }}>{r.expected_value?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.current_qty}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold", color: r.current_value >= r.expected_value ? "#1a5c28" : "#b22222" }}>
                    {r.current_value?.toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="etr-footer-bar">
          <span>Total Employees: {summary.total_employees}</span>
        </div>
      )}
    </div>
  );
};

export default EmployeeTargetReport;
