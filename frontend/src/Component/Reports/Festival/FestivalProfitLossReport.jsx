import React, { useState, useEffect } from "react";
import "../Payment/SupplierPaymentReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function FestivalProfitLossReport({ adminId, onClose, onExit }) {
  const [fromFestDate, setFromFestDate] = useState("2025-07-02");
  const [toFestDate, setToFestDate] = useState("2025-08-02");
  const [fromSaleDate, setFromSaleDate] = useState("2025-07-02");
  const [toSaleDate, setToSaleDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(1);
  const [festivalReason, setFestivalReason] = useState("");
  const [sectionCode, setSectionCode] = useState(0);
  const [sectionGroupCode, setSectionGroupCode] = useState(0);
  const [entryNo, setEntryNo] = useState("");
  const [type, setType] = useState("Both");
  const [details, setDetails] = useState(false);

  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/payment-stock-festival/festival-profit-loss/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.companies) setCompanies(data.companies);
        if (data.locations) setLocations(data.locations);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/payment-stock-festival/festival-profit-loss/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_fest_date: fromFestDate,
        to_fest_date: toFestDate,
        from_sale_date: fromSaleDate,
        to_sale_date: toSaleDate,
        location_code: locationCode,
        company_code: companyCode,
        festival_reason: festivalReason,
        entry_no: entryNo,
        type: type,
        details: details,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          setRows(data.rows || []);
          setSummary(data.summary || null);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/reports/payment-stock-festival/festival-profit-loss/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_fest_date: fromFestDate,
        to_fest_date: toFestDate,
        from_sale_date: fromSaleDate,
        to_sale_date: toSaleDate,
        location_code: locationCode,
        company_code: companyCode,
      }),
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `FestivalProfitLossReport.csv`;
        a.click();
      })
      .catch((err) => alert(err.message));
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="pay-report-container">
      <div className="pay-report-panel">
        <div className="pay-header-title">MONTHWISE PROFIT LOSS</div>
        <div className="pay-filter-box">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 24px" }}>
            {/* Left Column */}
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>From Fest Date</span>
                <input type="date" className="pay-input" value={fromFestDate} onChange={(e) => setFromFestDate(e.target.value)} />
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>To Fest Date</span>
                <input type="date" className="pay-input" value={toFestDate} onChange={(e) => setToFestDate(e.target.value)} />
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>From Sale Date</span>
                <input type="date" className="pay-input" value={fromSaleDate} onChange={(e) => setFromSaleDate(e.target.value)} />
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>To Sale Date</span>
                <input type="date" className="pay-input" value={toSaleDate} onChange={(e) => setToSaleDate(e.target.value)} />
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>Location</span>
                <select className="pay-select" style={{ width: "200px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                  {locations.map((l) => (
                    <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                  ))}
                </select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>Company</span>
                <select className="pay-select" style={{ width: "200px" }} value={companyCode} onChange={(e) => setCompanyCode(Number(e.target.value))}>
                  {companies.map((c) => (
                    <option key={c.CompanyCode} value={c.CompanyCode}>{c.CompanyName}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right Column */}
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>Festival Reason</span>
                <select className="pay-select" style={{ width: "220px" }} value={festivalReason} onChange={(e) => setFestivalReason(e.target.value)}>
                  <option value="">[SELECT]</option>
                </select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>Section</span>
                <select className="pay-select" style={{ width: "220px" }} value={sectionCode} onChange={(e) => setSectionCode(Number(e.target.value))}>
                  <option value={0}>[SELECT]</option>
                </select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>Section Group</span>
                <select className="pay-select" style={{ width: "220px" }} value={sectionGroupCode} onChange={(e) => setSectionGroupCode(Number(e.target.value))}>
                  <option value={0}>[SELECT]</option>
                </select>
              </div>
              <div className="pay-field">
                <span className="pay-label" style={{ width: "90px" }}>Entry No</span>
                <input type="text" className="pay-input" style={{ width: "220px" }} value={entryNo} onChange={(e) => setEntryNo(e.target.value)} />
              </div>

              <div className="pay-row" style={{ marginTop: "4px" }}>
                <span className="pay-label">Type</span>
                <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                  <input type="radio" name="fpl_type" checked={type === "Cost > Sales"} onChange={() => setType("Cost > Sales")} />
                  Cost &gt; Sales
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                  <input type="radio" name="fpl_type" checked={type === "Sales > Cost"} onChange={() => setType("Sales > Cost")} />
                  Sales &gt; Cost
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                  <input type="radio" name="fpl_type" checked={type === "Both"} onChange={() => setType("Both")} />
                  Both
                </label>
                <label className="pay-field" style={{ cursor: "pointer", marginLeft: "12px" }}>
                  <input type="checkbox" checked={details} onChange={(e) => setDetails(e.target.checked)} />
                  <span className="pay-label">Details</span>
                </label>
              </div>

              <div className="pay-btn-row" style={{ marginTop: "8px" }}>
                <button className="pay-btn pay-btn-green" onClick={handleGridView}>{loading ? "Loading..." : "Grid View"}</button>
                <button className="pay-btn" onClick={() => window.print()}>Print View</button>
                <button className="pay-btn" onClick={handleExport}>ExportToXL</button>
                <button className="pay-btn pay-btn-red" onClick={handleClose}>Close</button>
              </div>
            </div>
          </div>
        </div>

        <div className="pay-grid-wrapper">
          <table className="pay-table">
            <thead>
              <tr>
                <th>Entry Month</th>
                <th>Sale Month</th>
                <th>FesEntry...</th>
                <th>SalesEntr...</th>
                <th>Billno</th>
                <th>SupplierN...</th>
                <th>ProductN...</th>
                <th>Barcode</th>
                <th style={{ textAlign: "right" }}>Cost Amo...</th>
                <th style={{ textAlign: "right" }}>Fixed Am...</th>
                <th style={{ textAlign: "right" }}>Sold Amount</th>
                <th style={{ textAlign: "right" }}>Fixed Profit</th>
                <th style={{ textAlign: "right" }}>Sold Profit</th>
                <th style={{ textAlign: "right" }}>P/L Per</th>
                <th style={{ textAlign: "right" }}>P/L Amt</th>
                <th style={{ textAlign: "right" }}>StockQty</th>
                <th style={{ textAlign: "right" }}>StockLoss</th>
                <th style={{ textAlign: "right" }}>Qty</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={18} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.EntryMonth}</td>
                    <td>{r.SaleMonth}</td>
                    <td>{r.FesEntryNo}</td>
                    <td>{r.SalesEntryNo}</td>
                    <td>{r.BillNo}</td>
                    <td>{r.SupplierName}</td>
                    <td>{r.ProductName}</td>
                    <td>{r.Barcode}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.CostAmount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.FixedAmount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.SoldAmount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.FixedProfit || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.SoldProfit || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.PLPer || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.PLAmt || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.StockQty || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.StockLoss || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Qty || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pay-footer">
          <div style={{ display: "flex", gap: "16px", marginLeft: "auto" }}>
            <span>Total Sold: <b>{Number(summary?.total_sold || 0).toFixed(2)}</b></span>
            <span>Total P/L: <b>{Number(summary?.total_pl || 0).toFixed(2)}</b></span>
          </div>
        </div>
      </div>
    </div>
  );
}
