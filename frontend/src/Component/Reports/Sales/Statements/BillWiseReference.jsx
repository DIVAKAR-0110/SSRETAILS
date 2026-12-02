import React, { useState, useEffect } from "react";
import axios from "axios";
import "./BillWiseReference.css";

const API_BASE = "http://127.0.0.1:8000/api";

const BillWiseReference = ({ onClose }) => {
  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [locationCode, setLocationCode] = useState("1");
  const [companyCode, setCompanyCode] = useState("");
  const [systemName, setSystemName] = useState("");
  const [salesmanCode, setSalesmanCode] = useState("");
  const [productName, setProductName] = useState("");

  const [mode, setMode] = useState("LastBit Sales");
  const [summaryOnly, setSummaryOnly] = useState(false);
  const [groupBillnoWise, setGroupBillnoWise] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [compRes, empRes] = await Promise.all([
        axios.get(`${API_BASE}/company-mas/`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/employee-mas/`).catch(() => ({ data: [] }))
      ]);
      if (Array.isArray(compRes.data)) setCompanies(compRes.data);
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
        company_code: companyCode ? parseInt(companyCode, 10) : 0,
        system_name: systemName.trim(),
        salesman_code: salesmanCode ? parseInt(salesmanCode, 10) : 0,
        product_name: productName.trim(),
        mode: mode,
        summary: summaryOnly,
        group_billno_wise: groupBillnoWise
      };

      const res = await axios.post(`${API_BASE}/reports/sales/statements/bill-wise-reference/grid-view/`, payload);
      setRows(res.data.rows || []);
      setSummary(res.data.summary || null);
      if (isPrint) {
        setTimeout(() => window.print(), 300);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating Bill Wise Reference report.");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    let csv = "Bill No,Bill Date,Salesman,Product,Qty,Rate,Amount,Disc Amt,Net Amt,Last Bit,Loyalty Amt\n";
    rows.forEach(r => {
      csv += `"${r.bill_no}","${r.bill_date}","${r.salesman}","${r.product}",${r.qty},${r.rate},${r.amount},${r.disc_amt},${r.net_amount},${r.last_bit},${r.loyalty_card_amt}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Bill_Wise_Reference_${mode.replace(/\s+/g, "_")}_${fromDate}.csv`;
    a.click();
  };

  return (
    <div className="bwr-container">
      <fieldset className="bwr-fieldset">
        <legend className="bwr-legend">Bill wise Reference</legend>
        <div className="bwr-grid-inputs">
          <span className="bwr-label">From Date</span>
          <input
            type="date"
            className="bwr-input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <span className="bwr-label">To Date</span>
          <input
            type="date"
            className="bwr-input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <span className="bwr-label">Location</span>
          <select
            className="bwr-select"
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
          >
            <option value="1">KOLLEGAL</option>
          </select>

          <span className="bwr-label">Company</span>
          <select
            className="bwr-select"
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

          <span className="bwr-label">Systemname</span>
          <input
            type="text"
            className="bwr-input"
            value={systemName}
            placeholder="All Systems"
            onChange={(e) => setSystemName(e.target.value)}
          />

          <span className="bwr-label">Sales Man</span>
          <select
            className="bwr-select"
            value={salesmanCode}
            onChange={(e) => setSalesmanCode(e.target.value)}
          >
            <option value="">[ALL SALESMEN]</option>
            {employees.map((emp) => (
              <option key={emp.Code || emp.code} value={emp.Code || emp.code}>
                {emp.Name || emp.name}
              </option>
            ))}
          </select>

          <span className="bwr-label">Product</span>
          <input
            type="text"
            className="bwr-input"
            value={productName}
            placeholder="All Products"
            onChange={(e) => setProductName(e.target.value)}
          />
        </div>

        <div className="bwr-bottom-row">
          <div className="bwr-radios">
            <label className="bwr-radio-label">
              <input
                type="radio"
                name="bwrMode"
                value="LastBit Sales"
                checked={mode === "LastBit Sales"}
                onChange={(e) => setMode(e.target.value)}
              />
              LastBit Sales
            </label>
            <label className="bwr-radio-label">
              <input
                type="radio"
                name="bwrMode"
                value="Discount Sales"
                checked={mode === "Discount Sales"}
                onChange={(e) => setMode(e.target.value)}
              />
              Discount Sales
            </label>
            <label className="bwr-radio-label">
              <input
                type="radio"
                name="bwrMode"
                value="Loyalty Sales"
                checked={mode === "Loyalty Sales"}
                onChange={(e) => setMode(e.target.value)}
              />
              Loyalty Sales
            </label>
          </div>

          <div className="bwr-checkboxes">
            <label className="bwr-check-label">
              <input
                type="checkbox"
                checked={summaryOnly}
                onChange={(e) => setSummaryOnly(e.target.checked)}
              />
              Summary
            </label>
            <label className="bwr-check-label">
              <input
                type="checkbox"
                checked={groupBillnoWise}
                onChange={(e) => setGroupBillnoWise(e.target.checked)}
              />
              GroupBillno Wise
            </label>
          </div>

          <div className="bwr-btn-bar">
            <button
              type="button"
              className="bwr-btn bwr-btn-green"
              onClick={() => handleFetchReport(false)}
              disabled={loading}
            >
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button
              type="button"
              className="bwr-btn"
              onClick={() => handleFetchReport(true)}
              disabled={loading}
            >
              Print View
            </button>
            <button type="button" className="bwr-btn" onClick={handleExport}>
              Export
            </button>
            <button type="button" className="bwr-btn bwr-btn-red" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </fieldset>

      <div className="bwr-group-bar">
        Drag a column header here to group by that column
      </div>

      <div className="bwr-table-wrapper">
        <table className="bwr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}></th>
              <th>Bill No</th>
              <th>Bill Date</th>
              <th>Sales Man</th>
              <th>Product</th>
              <th style={{ textAlign: "right" }}>Qty</th>
              <th style={{ textAlign: "right" }}>Rate</th>
              <th style={{ textAlign: "right" }}>Amount</th>
              <th style={{ textAlign: "right" }}>Disc Amt</th>
              <th style={{ textAlign: "right" }}>Net Amt</th>
              {mode === "LastBit Sales" && <th style={{ textAlign: "right" }}>Last Bit</th>}
              {mode === "Loyalty Sales" && <th style={{ textAlign: "right" }}>Loyalty Amt</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan="12" style={{ textAlign: "center", padding: "16px", color: "#888" }}>
                  {loading ? "Filtering reference lines..." : `Click 'Grid View' to filter ${mode}.`}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fbf9f5" }}>
                  <td style={{ textAlign: "center", color: "#666" }}>{idx + 1}</td>
                  <td>{r.bill_no}</td>
                  <td>{r.bill_date}</td>
                  <td>{r.salesman}</td>
                  <td>{r.product}</td>
                  <td style={{ textAlign: "right" }}>{r.qty}</td>
                  <td style={{ textAlign: "right" }}>{r.rate?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.amount?.toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{r.disc_amt?.toFixed(2)}</td>
                  <td style={{ textAlign: "right", fontWeight: "bold" }}>{r.net_amount?.toFixed(2)}</td>
                  {mode === "LastBit Sales" && <td style={{ textAlign: "right" }}>{r.last_bit?.toFixed(2)}</td>}
                  {mode === "Loyalty Sales" && <td style={{ textAlign: "right" }}>{r.loyalty_card_amt?.toFixed(2)}</td>}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div className="bwr-footer-bar">
          <span>Records: {summary.total_records}</span>
          <span>Total Qty: {summary.total_qty}</span>
          <span>Total Net: ₹{summary.total_net_amount?.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
};

export default BillWiseReference;
