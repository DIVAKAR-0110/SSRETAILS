import React, { useState, useEffect } from "react";
import "./SettlementAbstractionReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SettlementAbstractionReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState("");
  const [systemCode, setSystemCode] = useState("");
  const [counterCode, setCounterCode] = useState("");
  const [floorCode, setFloorCode] = useState("");

  const [availableUsers, setAvailableUsers] = useState(["ADMIN", "SUPERUSER"]);
  const [selectedUsers, setSelectedUsers] = useState(["ADMIN"]);

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [systems, setSystems] = useState([]);
  const [counters, setCounters] = useState([]);
  const [floors, setFloors] = useState([]);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/settlement-abstraction/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) {
          setLocations(data.locations);
          if (data.locations.length > 0) setLocationCode(data.locations[0].LocationCode);
        }
        if (data.companies) setCompanies(data.companies);
        if (data.systems) setSystems(data.systems);
        if (data.counters) setCounters(data.counters);
        if (data.floors) setFloors(data.floors);
        if (data.users && data.users.length > 0) {
          setAvailableUsers(data.users);
          setSelectedUsers(data.users.slice(0, 1));
        }
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const toggleUser = (u) => {
    if (selectedUsers.includes(u)) {
      setSelectedUsers(selectedUsers.filter((x) => x !== u));
    } else {
      setSelectedUsers([...selectedUsers, u]);
    }
  };

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/settlement-abstraction/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_code: companyCode ? parseInt(companyCode) : null,
        system_code: systemCode ? parseInt(systemCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        floor_code: floorCode ? parseInt(floorCode) : null,
        user_names: selectedUsers,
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
    fetch(`${API_BASE}/settlement-abstraction/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_code: companyCode ? parseInt(companyCode) : null,
        system_code: systemCode ? parseInt(systemCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        floor_code: floorCode ? parseInt(floorCode) : null,
        user_names: selectedUsers,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "SettlementAbstractionReport.csv";
        a.click();
      });
  };

  return (
    <div className="sar-container">
      <div className="sar-title">Sales Settlement Wise</div>
      <div className="sar-fieldset">
        <div className="sar-top-row">
          <div className="sar-field">
            <label>From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="sar-field">
            <label>To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className="sar-field">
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

        <div className="sar-middle-row">
          <div className="sar-dual-lists">
            <div className="sar-listbox">
              {availableUsers.map((u) => (
                <div key={u} className={`sar-list-item ${selectedUsers.includes(u) ? "selected" : ""}`} onClick={() => toggleUser(u)}>
                  <input type="checkbox" checked={selectedUsers.includes(u)} onChange={() => {}} />
                  <span>{u}</span>
                </div>
              ))}
            </div>
            <div className="sar-listbox">
              {selectedUsers.map((u) => (
                <div key={u} className="sar-list-item selected">
                  <input type="checkbox" checked={true} onChange={() => toggleUser(u)} />
                  <span>{u}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sar-dropdowns-column">
            <div className="sar-field">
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
            <div className="sar-field">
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
            <div className="sar-field">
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
            <div className="sar-field">
              <label>Floor</label>
              <select value={floorCode} onChange={(e) => setFloorCode(e.target.value)}>
                <option value="">[SELECT]</option>
                {floors.map((f) => (
                  <option key={f.FloorCode} value={f.FloorCode}>
                    {f.FloorName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="sar-btn-row">
          <button className="sar-btn sar-btn-grid" onClick={handleGridView} disabled={loading}>
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button className="sar-btn sar-btn-print" onClick={() => window.print()}>Print View</button>
          <button className="sar-btn sar-btn-export" onClick={handleExport}>Export</button>
          <button className="sar-btn sar-btn-close" onClick={onClose || onExit}>Close</button>
        </div>
      </div>

      <div className="sar-group-hint">
        Drag a column header here to group by that column
      </div>

      <div className="sar-grid-wrapper">
        <table className="sar-table">
          <thead>
            <tr>
              <th style={{ width: "30px" }}></th>
              <th>User</th>
              <th>Counter</th>
              <th>System</th>
              <th>Cash Sales</th>
              <th>Card Sales</th>
              <th>Cheque Sales</th>
              <th>Voucher Sales</th>
              <th>Others</th>
              <th>Net Sales</th>
              <th>Refunds</th>
              <th>Net Settlement</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={12} className="sar-no-data">No data found</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className={i % 2 === 1 ? "sar-tr-alt" : ""}>
                  <td style={{ textAlign: "center" }}>{i + 1}</td>
                  <td>{r.user_name}</td>
                  <td>{r.counter_name}</td>
                  <td>{r.system_name}</td>
                  <td className="sar-num">{r.cash_sales.toFixed(2)}</td>
                  <td className="sar-num">{r.card_sales.toFixed(2)}</td>
                  <td className="sar-num">{r.cheque_sales.toFixed(2)}</td>
                  <td className="sar-num">{r.voucher_sales.toFixed(2)}</td>
                  <td className="sar-num">{r.others.toFixed(2)}</td>
                  <td className="sar-num">{r.net_sales_amount.toFixed(2)}</td>
                  <td className="sar-num">{r.refunds.toFixed(2)}</td>
                  <td className="sar-num" style={{ fontWeight: "bold" }}>{r.net_settlement_amount.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="sar-footer-summary">
        <div style={{ flex: 4, fontWeight: "bold" }}>Grand Total:</div>
        <div className="sar-total-cell">{(totals.cash_sales || 0).toFixed(2)}</div>
        <div className="sar-total-cell">{(totals.card_sales || 0).toFixed(2)}</div>
        <div className="sar-total-cell">{(totals.cheque_sales || 0).toFixed(2)}</div>
        <div className="sar-total-cell">{(totals.voucher_sales || 0).toFixed(2)}</div>
        <div className="sar-total-cell">{(totals.others || 0).toFixed(2)}</div>
        <div className="sar-total-cell">{(totals.net_sales_amount || 0).toFixed(2)}</div>
        <div className="sar-total-cell">{(totals.refunds || 0).toFixed(2)}</div>
        <div className="sar-total-cell" style={{ color: "#2e6930" }}>{(totals.net_settlement_amount || 0).toFixed(2)}</div>
      </div>
    </div>
  );
}
