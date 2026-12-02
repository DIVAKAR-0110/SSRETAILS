// frontend/src/Component/Reports/Sales/Statements/SalesMultiColumnReport.jsx
import React, { useState, useEffect } from "react";
import "./SalesMultiColumnReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SalesMultiColumnReport({ adminId, onClose, onExit }) {
  const [optionType, setOptionType] = useState("Multi Column");

  // Checkboxes in options box
  const [systemWiseSales, setSystemWiseSales] = useState(false);
  const [counterWise, setCounterWise] = useState(true); // Default checked
  const [onlySettledBill, setOnlySettledBill] = useState(false);
  const [groupBillBased] = useState(false); // disabled

  const [salesDate, setSalesDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companyCode, setCompanyCode] = useState("");
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [counterCode, setCounterCode] = useState("");
  const [counters, setCounters] = useState([
    { CounterCode: 1, CounterName: "- CASH" },
    { CounterCode: 2, CounterName: "COUNTER 1" },
  ]);
  const [systemName, setSystemName] = useState("");

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/locations/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLocations(data);
      })
      .catch(() => {});
  }, []);

  const handleFetchGrid = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/sales/statements/multi-column/grid-view/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: salesDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode || 0,
        counter_code: counterCode || 0,
        system_name: systemName,
        option_type: optionType,
        system_wise_sales: systemWiseSales,
        counter_wise: counterWise,
        only_settled_bill: onlySettledBill,
        group_bill_based: groupBillBased,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
        } else {
          setRows(data.rows || []);
          setSummary(data.summary || null);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(`Failed to load grid: ${err.message}`);
      });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    const csvContent =
      "data:text/csv;charset=utf-8," +
      ["Company,Counter,BillNo,GroupBillNo,Amount,BillDate,SystemName,SalesMan,DiscAmt,SalesReturnNo,AsalDisAmt"]
        .concat(
          rows.map(
            (r) =>
              `"${r.company}","${r.counter}","${r.bill_no}","${r.group_bill_no}",${r.amount},"${r.bill_date}","${r.system_name}","${r.salesman}",${r.disc_amt},"${r.sales_return_no}",${r.asal_dis_amt}`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `SalesMultiColumnReport_${salesDate}_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="smc-container">
      <div className="smc-panel">
        <div className="smc-title">SALES MULTI COLUMN REPORT</div>

        {/* Options Sub-Box */}
        <div className="smc-options-box">
          <div className="smc-options-title">OPTIONS</div>

          <div className="smc-radio-col">
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "Multi Column"}
                onChange={() => setOptionType("Multi Column")}
              />
              Multi Column
            </label>
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "Single Column"}
                onChange={() => setOptionType("Single Column")}
              />
              Single Column
            </label>
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "Only Card"}
                onChange={() => setOptionType("Only Card")}
              />
              Only Card
            </label>
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "Only Credit"}
                onChange={() => setOptionType("Only Credit")}
              />
              Only Credit
            </label>
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "Date range"}
                onChange={() => setOptionType("Date range")}
              />
              Date range
            </label>
          </div>

          <div className="smc-radio-col">
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "Only Cancel Bill"}
                onChange={() => setOptionType("Only Cancel Bill")}
              />
              Only Cancel Bill
            </label>
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "Company Wise"}
                onChange={() => setOptionType("Company Wise")}
              />
              Company Wise
            </label>
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "Credit Cancel"}
                onChange={() => setOptionType("Credit Cancel")}
              />
              Credit Cancel
            </label>
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "CounterWise Split"}
                onChange={() => setOptionType("CounterWise Split")}
              />
              CounterWise Split
            </label>
            <label className="smc-label">
              <input
                type="radio"
                name="smcOption"
                checked={optionType === "Cancel Bill"}
                onChange={() => setOptionType("Cancel Bill")}
              />
              Cancel Bill
            </label>
          </div>

          <div className="smc-check-col">
            <label className="smc-label">
              <input
                type="checkbox"
                checked={systemWiseSales}
                onChange={(e) => setSystemWiseSales(e.target.checked)}
              />
              System Wise Sales
            </label>
            <label className="smc-label">
              <input
                type="checkbox"
                checked={counterWise}
                onChange={(e) => setCounterWise(e.target.checked)}
              />
              Counter Wise
            </label>
            <label className="smc-label">
              <input
                type="checkbox"
                checked={onlySettledBill}
                onChange={(e) => setOnlySettledBill(e.target.checked)}
              />
              Only Settled Bill
            </label>
            <label className="smc-label" style={{ opacity: 0.6 }}>
              <input type="checkbox" disabled checked={groupBillBased} />
              GroupBill Based
            </label>
          </div>
        </div>

        {/* Filters */}
        <div className="smc-row">
          <div className="smc-field">
            <span style={{ fontWeight: 600 }}>Sales Date</span>
            <input
              type="date"
              className="smc-input"
              value={salesDate}
              onChange={(e) => setSalesDate(e.target.value)}
            />
          </div>
          <div className="smc-field">
            <span style={{ fontWeight: 600 }}>To Date</span>
            <input
              type="date"
              className="smc-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div className="smc-field">
            <span style={{ fontWeight: 600 }}>Location</span>
            <select
              className="smc-select"
              value={locationCode}
              onChange={(e) => setLocationCode(Number(e.target.value))}
            >
              {locations.map((loc) => (
                <option key={loc.LocationCode || loc.id} value={loc.LocationCode || loc.id}>
                  {loc.LocationName || loc.name}
                </option>
              ))}
            </select>
          </div>
          <div className="smc-field">
            <span style={{ fontWeight: 600 }}>Company</span>
            <select
              className="smc-select"
              style={{ width: "160px" }}
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value)}
            >
              <option value="">[ALL]</option>
              {companies.map((c) => (
                <option key={c.CompanyCode} value={c.CompanyCode}>
                  {c.CompanyName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="smc-row">
          <div className="smc-field">
            <span style={{ fontWeight: 600 }}>Counter</span>
            <select
              className="smc-select"
              value={counterCode}
              onChange={(e) => setCounterCode(e.target.value)}
            >
              <option value="">[ALL]</option>
              {counters.map((c) => (
                <option key={c.CounterCode} value={c.CounterCode}>
                  {c.CounterName}
                </option>
              ))}
            </select>
          </div>
          <div className="smc-field">
            <span style={{ fontWeight: 600 }}>System</span>
            <input
              type="text"
              className="smc-input"
              value={systemName}
              placeholder="System Name"
              onChange={(e) => setSystemName(e.target.value)}
            />
          </div>

          <div className="smc-actions">
            <button
              type="button"
              className="smc-btn smc-btn-grid"
              onClick={handleFetchGrid}
              disabled={loading}
            >
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button
              type="button"
              className="smc-btn"
              onClick={handlePrint}
            >
              Print View
            </button>
            <button
              type="button"
              className="smc-btn"
              onClick={handleExport}
            >
              ExportTOXL
            </button>
            <button
              type="button"
              className="smc-btn smc-btn-close"
              onClick={handleClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="smc-grid-panel">
        <table className="smc-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}>#</th>
              <th>Company</th>
              <th>Counter</th>
              <th>Bill No</th>
              <th>GroupBillNo</th>
              <th style={{ textAlign: "right" }}>Amount</th>
              <th>Bill Date</th>
              <th>System Name</th>
              <th>Sales Man</th>
              <th style={{ textAlign: "right" }}>DiscAmt</th>
              <th>SALESRETURNNO</th>
              <th style={{ textAlign: "right" }}>ASALDISAMT</th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((r, i) => (
                <tr
                  key={i}
                  className={selectedIdx === i ? "selected" : ""}
                  onClick={() => setSelectedIdx(i)}
                >
                  <td>{i + 1}</td>
                  <td>{r.company}</td>
                  <td>{r.counter}</td>
                  <td>{r.bill_no}</td>
                  <td>{r.group_bill_no || "-"}</td>
                  <td style={{ textAlign: "right", fontWeight: 700 }}>{Number(r.amount).toFixed(2)}</td>
                  <td>{r.bill_date}</td>
                  <td>{r.system_name}</td>
                  <td>{r.salesman}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.disc_amt).toFixed(2)}</td>
                  <td>{r.sales_return_no || "-"}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.asal_dis_amt).toFixed(2)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={12} style={{ textAlign: "center", padding: "30px", color: "#888" }}>
                  {loading ? "Loading multi-column sales..." : "No records to display. Click 'Grid View' to query."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {summary && (
        <div style={{ marginTop: "4px", textAlign: "right", fontWeight: 700, color: "#333", fontSize: "11px" }}>
          Total Bills: {summary.total_records} | Total Amount: ₹{summary.total_amount.toFixed(2)}
        </div>
      )}
    </div>
  );
}
