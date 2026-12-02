import React, { useState, useEffect } from "react";
import axios from "axios";
import "./SalesDiscountReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

const SalesDiscountReport = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("");
  const [discountType, setDiscountType] = useState("All");
  const [counterCode, setCounterCode] = useState("");
  const [affectedDiscount, setAffectedDiscount] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [counters, setCounters] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [compRes, cntRes] = await Promise.all([
        axios.get(`${API_BASE}/company-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/counter-mas/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(compRes.data)) setCompanies(compRes.data);
      if (Array.isArray(cntRes.data)) setCounters(cntRes.data);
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
        company_code: companyCode ? parseInt(companyCode, 10) : 0,
        counter_code: counterCode ? parseInt(counterCode, 10) : 0,
        discount_type: discountType,
        affected_discount: affectedDiscount
      };

      const res = await axios.post(`${API_BASE}/reports/sales/discount/sales-discount/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating Sales Discount report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToXL = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "BILLNO,BILLDATE,AMOUNT,SALESDISCAMT,FIXEDDISCAMT,LOYALTYCARDAMT,FINALDISCPER,FINALDISCAMT,NETAMOUNT,CUSTOMER,USERNAME\n";
    rows.forEach(r => {
      csv += `"${r.bill_no}","${r.bill_date}",${r.amount},${r.sales_disc_amt},${r.fixed_disc_amt},${r.loyalty_card_amt},${r.final_disc_per},${r.final_disc_amt},${r.net_amount},"${r.customer}","${r.username}"\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Sales_Discount_Report_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="sdr-container">
      <div className="sdr-panel">
        <div className="sdr-title">SALES DISCOUNT REPORT</div>
        <div className="sdr-grid-inputs">
          <span className="sdr-label">From Date:</span>
          <input
            type="date"
            className="sdr-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="sdr-label">To Date:</span>
          <input
            type="date"
            className="sdr-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="sdr-label">Location:</span>
          <select
            className="sdr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="sdr-label">Company:</span>
          <select
            className="sdr-select"
            value={companyCode}
            onChange={(e) => setCompanyCode(e.target.value)}
          >
            <option value="">[ALL COMPANIES]</option>
            {companies.map((c) => (
              <option key={c.CompanyCode || c.company_code} value={c.CompanyCode || c.company_code}>
                {c.CompanyName || c.company_name}
              </option>
            ))}
          </select>

          <span className="sdr-label">Counter:</span>
          <select
            className="sdr-select"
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

          <label className="sdr-check-label">
            <input
              type="checkbox"
              checked={affectedDiscount}
              onChange={(e) => setAffectedDiscount(e.target.checked)}
            />
            Affected Discount
          </label>
        </div>

        <div className="sdr-bottom-filter-row">
          <div className="sdr-radios">
            <span className="sdr-label">Discount Type:</span>
            {["All", "Sales Discount", "Fixed Discount", "Loyalty Discount", "Final Discount"].map((t) => (
              <label key={t} className="sdr-radio-label">
                <input
                  type="radio"
                  name="sdrDiscType"
                  value={t}
                  checked={discountType === t}
                  onChange={(e) => setDiscountType(e.target.value)}
                />
                {t}
              </label>
            ))}
          </div>

          <div className="sdr-btn-bar">
            <button
              type="button"
              className="sdr-btn sdr-btn-green"
              onClick={() => handleFetchReport(false)}
              disabled={loading}
            >
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button
              type="button"
              className="sdr-btn"
              onClick={() => handleFetchReport(true)}
              disabled={loading}
            >
              Print View
            </button>
            <button type="button" className="sdr-btn" onClick={handleExportToXL}>
              Export ToXL
            </button>
            <button type="button" className="sdr-btn sdr-btn-red" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>

      <div className="sdr-table-wrapper">
        <table className="sdr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>BILLNO</th>
              <th>BILLDATE</th>
              <th style={{ textAlign: "right" }}>AMOUNT</th>
              <th style={{ textAlign: "right" }}>SALESDISCAMT</th>
              <th style={{ textAlign: "right" }}>FIXEDDISCAMT</th>
              <th style={{ textAlign: "right" }}>LOYALTYCARDAMT</th>
              <th style={{ textAlign: "right" }}>FINALDISCPER</th>
              <th style={{ textAlign: "right" }}>FINALDISCAMT</th>
              <th style={{ textAlign: "right" }}>NETAMOUNT</th>
              <th>CUSTOMER</th>
              <th>USERNAME</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="12" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Calculating discounts..." : "Click 'Grid View' to load sales discount report."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.bill_no}</td>
                  <td>{r.bill_date}</td>
                  <td style={{ textAlign: "right" }}>{r.amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.sales_disc_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.fixed_disc_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.loyalty_card_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.final_disc_per?.toFixed(2)}%</td>
                  <td style={{ textAlign: "right" }}>{r.final_disc_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                  <td>{r.customer}</td>
                  <td>{r.username}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="sdr-footer-bar">
          <span>Bills: {summary.total_records}</span>
          <span>Gross: ₹{summary.total_amount?.toFixed(2)}</span>
          <span>Total Discount: ₹{summary.total_discount?.toFixed(2)}</span>
          <span>Net: ₹{summary.total_net?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default SalesDiscountReport;
