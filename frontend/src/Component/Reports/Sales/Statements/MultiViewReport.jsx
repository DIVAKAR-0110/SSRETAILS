// frontend/src/Component/Reports/Sales/Statements/MultiViewReport.jsx
import React, { useState, useEffect } from "react";
import "./MultiViewReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function MultiViewReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [companyCode, setCompanyCode] = useState(1);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);

  // 8 column checkboxes
  const [cols, setCols] = useState({
    entryDate: true,
    counter: true,
    totalSales: true,
    cancelAmt: true,
    finalDiscAmt: true,
    cardAmt: true,
    expenses: true,
    netAmount: true,
  });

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

  const toggleCol = (k) => {
    setCols((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const handleFetchGrid = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/sales/statements/multi-view/grid-view/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        company_code: companyCode,
        location_code: locationCode,
        mode: 0,
        columns: cols,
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
      ["EntryDate,Counter,TotalSales,CancelAmt,FinalDiscAmt,CardAmt,Expenses,NetAmount"]
        .concat(
          rows.map(
            (r) =>
              `"${r.entry_date}","${r.counter}",${r.total_sales},${r.cancel_amt},${r.final_disc_amt},${r.card_amt},${r.expenses},${r.net_amount}`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `MultiViewReport_${fromDate}_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="multiview-container">
      <div className="mv-panel">
        <div className="mv-title">MULTI VIEW REPORT</div>

        <div className="mv-form">
          <div className="mv-row">
            <div className="mv-field">
              <span className="mv-label">From Date:</span>
              <input
                type="date"
                className="mv-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="mv-field">
              <span className="mv-label">To Date:</span>
              <input
                type="date"
                className="mv-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            <div className="mv-field">
              <span className="mv-label">Company:</span>
              <select
                className="mv-select"
                style={{ width: "160px" }}
                value={companyCode}
                onChange={(e) => setCompanyCode(Number(e.target.value))}
              >
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>
                    {c.CompanyName}
                  </option>
                ))}
              </select>
            </div>
            <div className="mv-field">
              <span className="mv-label">Location</span>
              <select
                className="mv-select"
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
          </div>

          {/* 8 Checkboxes */}
          <div className="mv-checkboxes-row">
            <label className="mv-check-label">
              <input type="checkbox" checked={cols.entryDate} onChange={() => toggleCol("entryDate")} /> EntryDate
            </label>
            <label className="mv-check-label">
              <input type="checkbox" checked={cols.counter} onChange={() => toggleCol("counter")} /> Counter
            </label>
            <label className="mv-check-label">
              <input type="checkbox" checked={cols.totalSales} onChange={() => toggleCol("totalSales")} /> Total Sales
            </label>
            <label className="mv-check-label">
              <input type="checkbox" checked={cols.cancelAmt} onChange={() => toggleCol("cancelAmt")} /> Cancel Amt
            </label>
            <label className="mv-check-label">
              <input type="checkbox" checked={cols.finalDiscAmt} onChange={() => toggleCol("finalDiscAmt")} /> Final Disc Amt
            </label>
            <label className="mv-check-label">
              <input type="checkbox" checked={cols.cardAmt} onChange={() => toggleCol("cardAmt")} /> Card Amt
            </label>
            <label className="mv-check-label">
              <input type="checkbox" checked={cols.expenses} onChange={() => toggleCol("expenses")} /> Expenses
            </label>
            <label className="mv-check-label">
              <input type="checkbox" checked={cols.netAmount} onChange={() => toggleCol("netAmount")} /> Net Amount
            </label>
          </div>

          <div className="mv-actions">
            <button
              type="button"
              className="mv-btn mv-btn-grid"
              onClick={handleFetchGrid}
              disabled={loading}
            >
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button
              type="button"
              className="mv-btn"
              onClick={handlePrint}
            >
              Print View
            </button>
            <button
              type="button"
              className="mv-btn"
              onClick={handleExport}
            >
              ExportTOXL
            </button>
            <button
              type="button"
              className="mv-btn mv-btn-close"
              onClick={handleClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="mv-grid-panel">
        <table className="mv-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}>#</th>
              {cols.entryDate && <th>Entry Date</th>}
              {cols.counter && <th>Counter</th>}
              {cols.totalSales && <th style={{ textAlign: "right" }}>Total Sales</th>}
              {cols.cancelAmt && <th style={{ textAlign: "right" }}>Cancel Amt</th>}
              {cols.finalDiscAmt && <th style={{ textAlign: "right" }}>Final D.Amt</th>}
              {cols.cardAmt && <th style={{ textAlign: "right" }}>Card Amt</th>}
              {cols.expenses && <th style={{ textAlign: "right" }}>Expenses</th>}
              {cols.netAmount && <th style={{ textAlign: "right" }}>Net Amount</th>}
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
                  {cols.entryDate && <td>{r.entry_date}</td>}
                  {cols.counter && <td>{r.counter}</td>}
                  {cols.totalSales && <td style={{ textAlign: "right" }}>{Number(r.total_sales).toFixed(2)}</td>}
                  {cols.cancelAmt && <td style={{ textAlign: "right" }}>{Number(r.cancel_amt).toFixed(2)}</td>}
                  {cols.finalDiscAmt && <td style={{ textAlign: "right" }}>{Number(r.final_disc_amt).toFixed(2)}</td>}
                  {cols.cardAmt && <td style={{ textAlign: "right" }}>{Number(r.card_amt).toFixed(2)}</td>}
                  {cols.expenses && <td style={{ textAlign: "right" }}>{Number(r.expenses).toFixed(2)}</td>}
                  {cols.netAmount && <td style={{ textAlign: "right", fontWeight: 700 }}>{Number(r.net_amount).toFixed(2)}</td>}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9} style={{ textAlign: "center", padding: "30px", color: "#888" }}>
                  {loading ? "Executing SPMULTIVIEW..." : "No records to display. Click 'Grid View' to query."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mv-footer">
        <span>{summary ? `Net Total: ₹${summary.net_amount.toFixed(2)}` : "0"}</span>
      </div>
    </div>
  );
}
