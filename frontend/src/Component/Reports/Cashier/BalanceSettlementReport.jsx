import React, { useState, useEffect } from "react";
import "./BalanceSettlementReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function BalanceSettlementReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [customerCode, setCustomerCode] = useState("");

  const [locations, setLocations] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/balance-settlement/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) {
          setLocations(data.locations);
          if (data.locations.length > 0) setLocationCode(data.locations[0].LocationCode);
        }
        if (data.customers) setCustomers(data.customers);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/balance-settlement/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        customer_code: customerCode ? parseInt(customerCode) : null,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotals(data.totals || {});
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/balance-settlement/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        customer_code: customerCode ? parseInt(customerCode) : null,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "BalanceSettlementReport.csv";
        a.click();
      });
  };

  return (
    <div className="bsr-container">
      <div className="bsr-title">BALANCE SETTLEMENT</div>
      <div className="bsr-fieldset">
        <div className="bsr-filter-row">
          <div className="bsr-field">
            <label>Date From</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="bsr-field">
            <label>To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        </div>

        <div className="bsr-filter-row">
          <div className="bsr-field">
            <label>Location</label>
            <select value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
              {locations.map((loc) => (
                <option key={loc.LocationCode} value={loc.LocationCode}>
                  {loc.LocationName}
                </option>
              ))}
            </select>
          </div>
          <div className="bsr-field">
            <label>Customer</label>
            <select value={customerCode} onChange={(e) => setCustomerCode(e.target.value)}>
              <option value="">[SELECT]</option>
              {customers.map((c) => (
                <option key={c.CustomerCode} value={c.CustomerCode}>
                  {c.CustomerName}
                </option>
              ))}
            </select>
          </div>

          <div className="bsr-btn-group">
            <button className="bsr-btn bsr-btn-grid" onClick={handleGridView} disabled={loading}>
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button className="bsr-btn bsr-btn-print" onClick={() => window.print()}>Print View</button>
            <button className="bsr-btn bsr-btn-export" onClick={handleExport}>Export To XL</button>
            <button className="bsr-btn bsr-btn-close" onClick={onClose || onExit}>Close</button>
          </div>
        </div>
      </div>

      <div className="bsr-grid-wrapper">
        <table className="bsr-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>Entry No</th>
              <th>Entry Date</th>
              <th>Customer</th>
              <th>Total Bill Amount</th>
              <th>Settled Amount</th>
              <th>Balance Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="bsr-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "bsr-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.customer}</td>
                  <td className="bsr-num">{r.total_bill_amount.toFixed(2)}</td>
                  <td className="bsr-num">{r.settled_amount.toFixed(2)}</td>
                  <td className="bsr-num" style={{ color: "#c0392b", fontWeight: "bold" }}>
                    {r.balance_amount.toFixed(2)}
                  </td>
                  <td>{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="bsr-footer-summary">
        <div style={{ flex: 4, fontWeight: "bold" }}>Total Balance Outstanding:</div>
        <div className="bsr-total-cell">{(totals.total_bill_amount || 0).toFixed(2)}</div>
        <div className="bsr-total-cell">{(totals.settled_amount || 0).toFixed(2)}</div>
        <div className="bsr-total-cell" style={{ color: "#c0392b" }}>{(totals.balance_amount || 0).toFixed(2)}</div>
        <div style={{ flex: 1 }}></div>
      </div>

      <div className="bsr-status-bar">
        <span>F2 &gt;&gt;&gt; Document Report.</span>
      </div>
    </div>
  );
}
