import React, { useState, useEffect } from "react";
import "../PurchaseOrder/PurchaseOrderReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function DayBookReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [headCode, setHeadCode] = useState(0);
  const [employeeCode, setEmployeeCode] = useState(0);

  const [withDate, setWithDate] = useState(true);
  const [withParticulars, setWithParticulars] = useState(true);
  const [withEmployee, setWithEmployee] = useState(true);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [heads, setHeads] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/inventory-other/daily-expense/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.expense_heads) setHeads(data.expense_heads);
        if (data.employees) setEmployees(data.employees);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/inventory-other/daily-expense/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        expense_head_code: headCode,
        employee_code: employeeCode,
        with_date: withDate,
        with_particulars: withParticulars,
        with_employee: withEmployee,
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

  const handleExport = () => {
    fetch(`${API_BASE}/reports/inventory-other/daily-expense/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        expense_head_code: headCode,
        employee_code: employeeCode,
      }),
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `DayBookReport_${fromDate}_${toDate}.csv`;
        a.click();
      })
      .catch((err) => alert(err.message));
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="erp-report-container">
      <div className="erp-report-panel">
        <div className="erp-header-title">Day Book Report</div>
        <div className="erp-filter-box">
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label" style={{ width: "65px" }}>From Date</span>
              <input type="date" className="erp-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="erp-field">
              <span className="erp-label" style={{ width: "120px" }}>Location</span>
              <select className="erp-select" style={{ width: "200px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label" style={{ width: "65px" }}>To Date</span>
              <input type="date" className="erp-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
            <div className="erp-field">
              <span className="erp-label" style={{ width: "120px" }}>Income Expense Head</span>
              <select className="erp-select" style={{ width: "200px" }} value={headCode} onChange={(e) => setHeadCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {heads.map((h) => (
                  <option key={h.Code} value={h.Code}>{h.Name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="erp-row">
            <div className="erp-field">
              <span className="erp-label" style={{ width: "65px" }}>Employee</span>
              <select className="erp-select" style={{ width: "160px" }} value={employeeCode} onChange={(e) => setEmployeeCode(Number(e.target.value))}>
                <option value={0}>[SELECT]</option>
                {employees.map((emp) => (
                  <option key={emp.Code} value={emp.Code}>{emp.Name}</option>
                ))}
              </select>
            </div>
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={withDate} onChange={(e) => setWithDate(e.target.checked)} />
              <span className="erp-label">With Date</span>
            </label>
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={withParticulars} onChange={(e) => setWithParticulars(e.target.checked)} />
              <span className="erp-label">Particulars</span>
            </label>
            <label className="erp-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={withEmployee} onChange={(e) => setWithEmployee(e.target.checked)} />
              <span className="erp-label">Employee</span>
            </label>
            <div className="erp-btn-row">
              <button className="erp-btn erp-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
              <button className="erp-btn" onClick={() => window.print()}>Print View</button>
              <button className="erp-btn" onClick={handleExport}>Export To XL</button>
              <button className="erp-btn erp-btn-red" onClick={handleClose}>Close</button>
            </div>
          </div>
        </div>

        <div className="erp-grid-wrapper">
          <table className="erp-table">
            <thead>
              <tr>
                {withDate && <th>Entry Date</th>}
                <th>Expense Head</th>
                {withEmployee && <th>Employee</th>}
                {withParticulars && <th>Particulars</th>}
                <th style={{ textAlign: "right" }}>Credit</th>
                <th style={{ textAlign: "right" }}>Debit</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    {withDate && <td>{r.EntryDate}</td>}
                    <td>{r.ExpenseHead}</td>
                    {withEmployee && <td>{r.Employee}</td>}
                    {withParticulars && <td>{r.Particulars}</td>}
                    <td style={{ textAlign: "right" }}>{Number(r.Credit || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Debit || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="erp-footer">
          <div className="erp-footer-shortcuts">DAY BOOK SUMMARY</div>
          <div className="erp-footer-totals">
            <span className="erp-label">Total Credit:</span>
            <div className="erp-total-box">{Number(summary?.total_credit || 0).toFixed(2)}</div>
            <span className="erp-label">Total Debit:</span>
            <div className="erp-total-box">{Number(summary?.total_debit || 0).toFixed(2)}</div>
            <span className="erp-label">Net:</span>
            <div className="erp-total-box">{Number(summary?.net || 0).toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
