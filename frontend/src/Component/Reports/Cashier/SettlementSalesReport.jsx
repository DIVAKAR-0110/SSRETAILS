import React, { useState, useEffect } from "react";
import "./SettlementSalesReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SettlementSalesReport({ adminId, onClose, onExit }) {
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState("");
  const [counterCode, setCounterCode] = useState("");
  const [cashierCode, setCashierCode] = useState("");

  const [onlyCash, setOnlyCash] = useState(false);
  const [onlyCard, setOnlyCard] = useState(false);
  const [netAmount, setNetAmount] = useState(false);
  const [settled, setSettled] = useState(false);
  const [voucher, setVoucher] = useState(false);

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [counters, setCounters] = useState([]);
  const [cashiers, setCashiers] = useState([]);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/settlement-sales/lookups/`)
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
    fetch(`${API_BASE}/settlement-sales/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entry_date: entryDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_code: companyCode ? parseInt(companyCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        cashier_code: cashierCode ? parseInt(cashierCode) : null,
        only_cash: onlyCash,
        only_card: onlyCard,
        net_amount: netAmount,
        settled: settled,
        voucher: voucher,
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
    fetch(`${API_BASE}/settlement-sales/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entry_date: entryDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_code: companyCode ? parseInt(companyCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        cashier_code: cashierCode ? parseInt(cashierCode) : null,
        only_cash: onlyCash,
        only_card: onlyCard,
        voucher: voucher,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "SettlementSalesReport.csv";
        a.click();
      });
  };

  return (
    <div className="ssr-container">
      <div className="ssr-title">SETTLEMENT SALES REPORT</div>
      <div className="ssr-fieldset">
        <div className="ssr-filter-row">
          <div className="ssr-field">
            <label>Entry Date</label>
            <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
          </div>
          <div className="ssr-field">
            <label>Location</label>
            <select value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
              {locations.map((loc) => (
                <option key={loc.LocationCode} value={loc.LocationCode}>
                  {loc.LocationName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="ssr-filter-row">
          <div className="ssr-field">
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
          <div className="ssr-field">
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
        </div>

        <div className="ssr-filter-row">
          <div className="ssr-field">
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
          <div className="ssr-checkbox-group">
            <label><input type="checkbox" checked={onlyCash} onChange={(e) => setOnlyCash(e.target.checked)} /> Only Cash</label>
            <label><input type="checkbox" checked={onlyCard} onChange={(e) => setOnlyCard(e.target.checked)} /> Only Card</label>
            <label><input type="checkbox" checked={netAmount} onChange={(e) => setNetAmount(e.target.checked)} /> Net Amount</label>
            <label><input type="checkbox" checked={settled} onChange={(e) => setSettled(e.target.checked)} /> Settled</label>
            <label><input type="checkbox" checked={voucher} onChange={(e) => setVoucher(e.target.checked)} /> Voucher</label>
          </div>
        </div>

        <div className="ssr-btn-row">
          <button className="ssr-btn ssr-btn-grid" onClick={handleGridView} disabled={loading}>
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button className="ssr-btn ssr-btn-print" onClick={() => window.print()}>Print View</button>
          <button className="ssr-btn ssr-btn-export" onClick={handleExport}>Export To XL</button>
          <button className="ssr-btn ssr-btn-close" onClick={onClose || onExit}>Close</button>
        </div>
      </div>

      <div className="ssr-grid-wrapper">
        <table className="ssr-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>Bill No</th>
              <th>Bill Date</th>
              <th>Counter</th>
              <th>Cashier</th>
              <th>Net Amount</th>
              <th>Cash Amount</th>
              <th>Card Amount</th>
              <th>Voucher Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="ssr-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "ssr-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.bill_no}</td>
                  <td>{r.bill_date}</td>
                  <td>{r.counter}</td>
                  <td>{r.cashier}</td>
                  <td className="ssr-num">{r.net_amount.toFixed(2)}</td>
                  <td className="ssr-num">{r.cash_amount.toFixed(2)}</td>
                  <td className="ssr-num">{r.card_amount.toFixed(2)}</td>
                  <td className="ssr-num">{r.voucher_amount.toFixed(2)}</td>
                  <td>{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="ssr-footer-summary">
        <div style={{ flex: 4, fontWeight: "bold" }}>Total:</div>
        <div className="ssr-total-cell">{(totals.net_amount || 0).toFixed(2)}</div>
        <div className="ssr-total-cell">{(totals.cash_amount || 0).toFixed(2)}</div>
        <div className="ssr-total-cell">{(totals.card_amount || 0).toFixed(2)}</div>
        <div className="ssr-total-cell">{(totals.voucher_amount || 0).toFixed(2)}</div>
        <div style={{ flex: 1 }}></div>
      </div>
    </div>
  );
}
