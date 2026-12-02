import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesDiscountVerification.css";

const API_BASE = "http://127.0.0.1:8000/api";

const SalesDiscountVerification = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("1");
  const [counterCode, setCounterCode] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");
  const [discPer, setDiscPer] = useState(0);

  const [billDetail, setBillDetail] = useState(false);
  const [billerReport, setBillerReport] = useState(false);
  const [manualReport, setManualReport] = useState(false);
  const [discountTypeFilter, setDiscountTypeFilter] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [counters, setCounters] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [compRes, cntRes, empRes] = await Promise.all([
        axios.get(`${API_BASE}/company-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/counter-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/employee-mas/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(compRes.data)) setCompanies(compRes.data);
      if (Array.isArray(cntRes.data)) setCounters(cntRes.data);
      if (Array.isArray(empRes.data)) setEmployees(empRes.data);
    } catch {
      // ignore
    }
  };

  const handleFetchReport = async (isPrint = false) => {
    setLoading(true);
    try {
      const payload = {
        from_date: fromDate,
        to_date: toDate,
        location_code: parseInt(locationCode, 10) || 1,
        company_code: parseInt(companyCode, 10) || 1,
        counter_code: counterCode ? parseInt(counterCode, 10) : 0,
        employee_code: employeeCode ? parseInt(employeeCode, 10) : 0,
        disc_per: parseFloat(discPer) || 0.0,
        bill_detail: billDetail,
        biller_report: billerReport,
        manual_report: manualReport,
        discount_type_filter: discountTypeFilter
      };

      const res = await axios.post(`${API_BASE}/reports/sales/discount/verification/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating Sales Discount Verification report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Bill No,Bill Date,Biller,Item Name,Rate,Disc %,Disc Amt,Net Amount,Verified Status\n";
    rows.forEach(r => {
      csv += `"${r.bill_no}","${r.bill_date}","${r.biller}","${r.item_name}",${r.rate},${r.disc_per},${r.disc_amt},${r.net_amount},"${r.verified_status}"\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Discount_Verification_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="sdv-container">
      <div className="sdv-panel">
        <div className="sdv-title">Sales Discount Verification</div>
        <div className="sdv-grid-inputs">
          <span className="sdv-label">From Date:</span>
          <input
            type="date"
            className="sdv-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="sdv-label">Location:</span>
          <select
            className="sdv-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="sdv-label">To Date:</span>
          <input
            type="date"
            className="sdv-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="sdv-label">Company:</span>
          <select
            className="sdv-select"
            value={companyCode}
            onChange={(e) => setCompanyCode(e.target.value)}
          >
            <option value="1">SRI GANESHAA SILKS</option>
            {companies.map((c) => (
              <option key={c.CompanyCode || c.company_code} value={c.CompanyCode || c.company_code}>
                {c.CompanyName || c.company_name}
              </option>
            ))}
          </select>

          <span className="sdv-label">Counter:</span>
          <select
            className="sdv-select"
            value={counterCode}
            onChange={(e) => setCounterCode(e.target.value)}
          >
            <option value="">[ALL COUNTERS]</option>
            {counters.map((cnt) => (
              <option key={cnt.Code || cnt.code} value={cnt.Code || cnt.code}>
                {cnt.Name || cnt.name}
              </option>
            ))}
          </select>

          <span className="sdv-label">Employee:</span>
          <select
            className="sdv-select"
            value={employeeCode}
            onChange={(e) => setEmployeeCode(e.target.value)}
          >
            <option value="">[ALL EMPLOYEES]</option>
            {employees.map((emp) => (
              <option key={emp.Code || emp.code} value={emp.Code || emp.code}>
                {emp.Name || emp.name}
              </option>
            ))}
          </select>

          <span className="sdv-label">Disc Per:</span>
          <input
            type="number"
            className="sdv-input"
            value={discPer}
            min="0"
            max="100"
            onChange={(e) => setDiscPer(e.target.value)}
            style={{ width: "80px" }}
          />
        </div>

        <div className="sdv-chk-row">
          <label className="sdv-check-label">
            <input
              type="checkbox"
              checked={billDetail}
              onChange={(e) => setBillDetail(e.target.checked)}
            />
            Bill Detail
          </label>
          <label className="sdv-check-label">
            <input
              type="checkbox"
              checked={billerReport}
              onChange={(e) => setBillerReport(e.target.checked)}
            />
            Biller Report
          </label>
          <label className="sdv-check-label">
            <input
              type="checkbox"
              checked={manualReport}
              onChange={(e) => setManualReport(e.target.checked)}
            />
            Manual Report
          </label>
          <label className="sdv-check-label">
            <input
              type="checkbox"
              checked={discountTypeFilter}
              onChange={(e) => setDiscountTypeFilter(e.target.checked)}
            />
            DiscountType
          </label>
        </div>

        <div className="sdv-btn-bar">
          <button
            type="button"
            className="sdv-btn sdv-btn-green"
            onClick={() => handleFetchReport(false)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="sdv-btn"
            onClick={() => handleFetchReport(true)}
            disabled={loading}
          >
            Print View
          </button>
          <button type="button" className="sdv-btn" onClick={handleExportToXL}>
            Export ToXL
          </button>
          <button type="button" className="sdv-btn sdv-btn-red" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="sdv-table-wrapper">
        <table className="sdv-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Bill No</th>
              <th>Bill Date</th>
              <th>Biller</th>
              <th>Item Name</th>
              <th style={{ textAlign: "right" }}>Rate</th>
              <th style={{ textAlign: "right" }}>Disc %</th>
              <th style={{ textAlign: "right" }}>Disc Amt</th>
              <th style={{ textAlign: "right" }}>Net Amount</th>
              <th style={{ textAlign: "center" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="10" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Verifying discounted bills..." : "Click 'Grid View' to audit discount lines."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.bill_no}</td>
                  <td>{r.bill_date}</td>
                  <td>{r.biller}</td>
                  <td>{r.item_name}</td>
                  <td style={{ textAlign: "right" }}>{r.rate?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.disc_per?.toFixed(2)}%</td>
                  <td style={{ textAlign: "right" }}>{r.disc_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "center", fontWeight: "bold", color: r.verified_status === "VERIFIED" ? "#1a5c28" : "#d9534f" }}>
                    {r.verified_status}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="sdv-footer-bar">
          <span>Records: {summary.total_records}</span>
          <span>Discount: ₹{summary.total_discount?.toFixed(2)}</span>
          <span>Net: ₹{summary.total_net?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default SalesDiscountVerification;
