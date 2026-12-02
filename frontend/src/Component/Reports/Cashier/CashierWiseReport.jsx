import React, { useState, useEffect } from "react";
import "./CashierWiseReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function CashierWiseReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState("");
  const [counterCode, setCounterCode] = useState("");
  const [cashierCode, setCashierCode] = useState("");
  const [cancelSettlement, setCancelSettlement] = useState(false);

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [counters, setCounters] = useState([]);
  const [cashiers, setCashiers] = useState([]);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/cashier-wise/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) {
          setLocations(data.locations);
          if (data.locations.length > 0) setLocationCode(data.locations[0].LocationCode);
        }
        if (data.companies) setCompanies(data.companies);
        if (data.counters) setCounters(data.counters);
        if (data.cashiers) setCashiers(data.cashiers);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/cashier-wise/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_code: companyCode ? parseInt(companyCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        cashier_code: cashierCode ? parseInt(cashierCode) : null,
        cancel_settlement: cancelSettlement,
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
    fetch(`${API_BASE}/cashier-wise/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_code: companyCode ? parseInt(companyCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        cashier_code: cashierCode ? parseInt(cashierCode) : null,
        cancel_settlement: cancelSettlement,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "CashierWiseReport.csv";
        a.click();
      });
  };

  return (
    <div className="cwr-container">
      <div className="cwr-title">CASHIER WISE REPORT</div>
      <div className="cwr-fieldset">
        <legend className="cwr-legend">FILTERING DETAILS</legend>
        <div className="cwr-filter-row">
          <div className="cwr-field">
            <label>From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="cwr-field">
            <label>To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className="cwr-field">
            <label>Location</label>
            <select value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
              {locations.map((loc) => (
                <option key={loc.LocationCode} value={loc.LocationCode}>
                  {loc.LocationName}
                </option>
              ))}
            </select>
          </div>
          <div className="cwr-field-checkbox">
            <label>
              <input type="checkbox" checked={cancelSettlement} onChange={(e) => setCancelSettlement(e.target.checked)} />
              Cancel Settlement
            </label>
          </div>
        </div>

        <div className="cwr-filter-row">
          <div className="cwr-field">
            <label>Company</label>
            <select value={companyCode} onChange={(e) => setCompanyCode(e.target.value)}>
              <option value="">[SELECT]</option>
              {companies.map((c) => (
                <option key={c.CompanyCode} value={c.CompanyCode}>
                  {c.CompanyName}
                </option>
              ))}
            </select>
          </div>
          <div className="cwr-field">
            <label>Counter</label>
            <select value={counterCode} onChange={(e) => setCounterCode(e.target.value)}>
              <option value="">[SELECT]</option>
              {counters.map((c) => (
                <option key={c.CounterCode} value={c.CounterCode}>
                  {c.ShortName}
                </option>
              ))}
            </select>
          </div>
          <div className="cwr-field">
            <label>Cashier</label>
            <select value={cashierCode} onChange={(e) => setCashierCode(e.target.value)}>
              <option value="">[SELECT]</option>
              {cashiers.map((c) => (
                <option key={c.Code} value={c.Code}>
                  {c.Name}
                </option>
              ))}
            </select>
          </div>
          <div className="cwr-btn-group">
            <button className="cwr-btn cwr-btn-grid" onClick={handleGridView} disabled={loading}>
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button className="cwr-btn cwr-btn-print" onClick={() => window.print()}>Print View</button>
            <button className="cwr-btn cwr-btn-export" onClick={handleExport}>Export To XL</button>
            <button className="cwr-btn cwr-btn-close" onClick={onClose || onExit}>Close</button>
          </div>
        </div>
      </div>

      <div className="cwr-grid-wrapper">
        <table className="cwr-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>Cashier Name</th>
              <th>Counter Name</th>
              <th>Cash</th>
              <th>Card</th>
              <th>Cheque</th>
              <th>Others</th>
              <th>Balance</th>
              <th>Total Net Amount</th>
              <th>Refund Amount</th>
              <th>Net Collected</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={11} className="cwr-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "cwr-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.cashier_name}</td>
                  <td>{r.counter_name}</td>
                  <td className="cwr-num">{r.cash.toFixed(2)}</td>
                  <td className="cwr-num">{r.card.toFixed(2)}</td>
                  <td className="cwr-num">{r.cheque.toFixed(2)}</td>
                  <td className="cwr-num">{r.others.toFixed(2)}</td>
                  <td className="cwr-num">{r.balance.toFixed(2)}</td>
                  <td className="cwr-num">{r.total_net_amount.toFixed(2)}</td>
                  <td className="cwr-num">{r.refund_amount.toFixed(2)}</td>
                  <td className="cwr-num" style={{ fontWeight: "bold" }}>{r.net_collected.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cwr-footer-summary">
        <div style={{ flex: 3, fontWeight: "bold" }}>Grand Totals:</div>
        <div className="cwr-total-cell">{(totals.cash || 0).toFixed(2)}</div>
        <div className="cwr-total-cell">{(totals.card || 0).toFixed(2)}</div>
        <div className="cwr-total-cell">{(totals.cheque || 0).toFixed(2)}</div>
        <div className="cwr-total-cell">{(totals.others || 0).toFixed(2)}</div>
        <div className="cwr-total-cell">{(totals.balance || 0).toFixed(2)}</div>
        <div className="cwr-total-cell">{(totals.total_net_amount || 0).toFixed(2)}</div>
        <div className="cwr-total-cell">{(totals.refund_amount || 0).toFixed(2)}</div>
        <div className="cwr-total-cell" style={{ color: "#2e6930" }}>{(totals.net_collected || 0).toFixed(2)}</div>
      </div>
    </div>
  );
}
