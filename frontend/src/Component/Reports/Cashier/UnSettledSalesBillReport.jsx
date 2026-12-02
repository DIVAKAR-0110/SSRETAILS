import React, { useState, useEffect } from "react";
import "./UnSettledSalesBillReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function UnSettledSalesBillReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState("");
  const [systemCode, setSystemCode] = useState("");
  const [counterCode, setCounterCode] = useState("");

  const [exceptCard, setExceptCard] = useState(false);
  const [showSystemName, setShowSystemName] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [showBillerName, setShowBillerName] = useState(false);
  const [printType, setPrintType] = useState("Multi Column");

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [systems, setSystems] = useState([]);
  const [counters, setCounters] = useState([]);

  const [rows, setRows] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/unsettled-sales-bill/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) {
          setLocations(data.locations);
          if (data.locations.length > 0) setLocationCode(data.locations[0].LocationCode);
        }
        if (data.companies) setCompanies(data.companies);
        if (data.systems) setSystems(data.systems);
        if (data.counters) setCounters(data.counters);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/unsettled-sales-bill/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_code: companyCode ? parseInt(companyCode) : null,
        system_code: systemCode ? parseInt(systemCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        except_card: exceptCard,
        system_name: showSystemName,
        auto_refresh: autoRefresh,
        biller_name: showBillerName,
        print_type: printType,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalAmount(data.total_amount || 0);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/unsettled-sales-bill/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_code: companyCode ? parseInt(companyCode) : null,
        system_code: systemCode ? parseInt(systemCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "UnSettledSalesBillReport.csv";
        a.click();
      });
  };

  return (
    <div className="usb-container">
      <div className="usb-title">UNSETTLED SALES BILL</div>
      <div className="usb-fieldset">
        <legend className="usb-legend">UNSETTLED SALES BILL</legend>
        <div className="usb-filter-row">
          <div className="usb-field">
            <label>From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="usb-field">
            <label>Location</label>
            <select value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
              {locations.map((loc) => (
                <option key={loc.LocationCode} value={loc.LocationCode}>
                  {loc.LocationName}
                </option>
              ))}
            </select>
          </div>
          <div className="usb-field">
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
          <div className="usb-field">
            <label>System</label>
            <select value={systemCode} onChange={(e) => setSystemCode(e.target.value)}>
              <option value="">[SELECT]</option>
              {systems.map((s) => (
                <option key={s.SystemCode} value={s.SystemCode}>
                  {s.SystemName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="usb-filter-row">
          <div className="usb-field">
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
          <div className="usb-checkbox-group">
            <label><input type="checkbox" checked={exceptCard} onChange={(e) => setExceptCard(e.target.checked)} /> Except Card</label>
            <label><input type="checkbox" checked={showSystemName} onChange={(e) => setShowSystemName(e.target.checked)} /> System Name</label>
            <label><input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} /> Auto Refresh</label>
            <label><input type="checkbox" checked={showBillerName} onChange={(e) => setShowBillerName(e.target.checked)} /> Biller Name</label>
          </div>
        </div>

        <div className="usb-filter-row usb-bottom-row">
          <div className="usb-radio-group">
            <span>Print Type:</span>
            <label>
              <input type="radio" value="Multi Column" checked={printType === "Multi Column"} onChange={(e) => setPrintType(e.target.value)} />
              Multi Column
            </label>
            <label>
              <input type="radio" value="Single Column" checked={printType === "Single Column"} onChange={(e) => setPrintType(e.target.value)} />
              Single Column
            </label>
          </div>
          <div className="usb-btn-group">
            <button className="usb-btn usb-btn-grid" onClick={handleGridView} disabled={loading}>
              {loading ? "Loading..." : "Grid View"}
            </button>
            <button className="usb-btn usb-btn-print" onClick={() => window.print()}>Print View</button>
            <button className="usb-btn usb-btn-export" onClick={handleExport}>ExportTOXL</button>
            <button className="usb-btn usb-btn-close" onClick={onClose || onExit}>Close</button>
          </div>
        </div>
      </div>

      <div className="usb-grid-wrapper">
        <table className="usb-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>Bill No</th>
              <th>System Name</th>
              <th>Biller Name</th>
              <th>Bill Time</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="usb-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "usb-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.bill_no}</td>
                  <td>{r.system_name}</td>
                  <td>{r.biller_name}</td>
                  <td>{r.bill_time}</td>
                  <td className="usb-num">{r.amount.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="usb-footer-summary">
        <span style={{ fontWeight: "bold" }}>Total Amount: </span>
        <span className="usb-num" style={{ fontWeight: "bold", marginLeft: "10px" }}>{totalAmount.toFixed(2)}</span>
      </div>
    </div>
  );
}
