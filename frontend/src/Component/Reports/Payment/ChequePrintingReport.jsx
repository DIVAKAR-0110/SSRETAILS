import React, { useState, useEffect } from "react";
import "./SupplierPaymentReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ChequePrintingReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [companyCode, setCompanyCode] = useState(0);
  const [supplierCode, setSupplierCode] = useState(0);
  const [entryNo, setEntryNo] = useState("");
  const [acPay, setAcPay] = useState(false);
  const [dosBased, setDosBased] = useState(false);
  const [filePath, setFilePath] = useState("");

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [suppliers, setSuppliers] = useState([]);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/payment-stock-festival/cheque-printing/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.companies) setCompanies(data.companies);
        if (data.suppliers) setSuppliers(data.suppliers);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/payment-stock-festival/cheque-printing/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode,
        supplier_code: supplierCode,
        entry_no: entryNo,
        ac_pay: acPay,
        dos_based: dosBased,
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

  const handlePrint = () => {
    window.print();
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="pay-report-container">
      <div className="pay-report-panel">
        <div className="pay-header-title">CHEQUE PRINTING</div>
        <div className="pay-filter-box">
          <div className="pay-row">
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>From Date</span>
              <input type="date" className="pay-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>To Date</span>
              <input type="date" className="pay-input" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
          <div className="pay-row">
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>Location</span>
              <select className="pay-select" style={{ width: "200px" }} value={locationCode} onChange={(e) => setLocationCode(Number(e.target.value))}>
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>{l.LocationName}</option>
                ))}
              </select>
            </div>
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>Company</span>
              <select className="pay-select" style={{ width: "240px" }} value={companyCode} onChange={(e) => setCompanyCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>{c.CompanyName}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="pay-row">
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>Supplier</span>
              <select className="pay-select" style={{ width: "240px" }} value={supplierCode} onChange={(e) => setSupplierCode(Number(e.target.value))}>
                <option value={0}>[ALL]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>{s.Name}</option>
                ))}
              </select>
            </div>
            <div className="pay-field">
              <span className="pay-label" style={{ width: "65px" }}>Entry No</span>
              <input type="text" className="pay-input" style={{ width: "160px" }} value={entryNo} onChange={(e) => setEntryNo(e.target.value)} />
            </div>
          </div>
          <div className="pay-row">
            <label className="pay-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={acPay} onChange={(e) => setAcPay(e.target.checked)} />
              <span className="pay-label">A/C Pay</span>
            </label>
            <label className="pay-field" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={dosBased} onChange={(e) => setDosBased(e.target.checked)} />
              <span className="pay-label">Dos Based</span>
            </label>
          </div>
          <div className="pay-row" style={{ marginTop: "4px" }}>
            <div className="pay-field" style={{ flex: 1 }}>
              <span className="pay-label" style={{ width: "65px" }}>File Path</span>
              <input type="text" className="pay-input" style={{ flex: 1 }} value={filePath} onChange={(e) => setFilePath(e.target.value)} />
              <button className="pay-btn" style={{ padding: "0 8px" }}>...</button>
              <button className="pay-btn">Path Edit</button>
            </div>
            <div className="pay-btn-row">
              <button className="pay-btn pay-btn-green" onClick={handleSubmit}>{loading ? "Loading..." : "Submit"}</button>
              <button className="pay-btn" onClick={handlePrint}>Print</button>
              <button className="pay-btn pay-btn-red" onClick={handleClose}>Close</button>
            </div>
          </div>
        </div>

        <div className="pay-grid-wrapper">
          <table className="pay-table">
            <thead>
              <tr>
                <th>EntryNo</th>
                <th>EntryDate</th>
                <th>ChequeNo</th>
                <th>Supplier</th>
                <th>Cheque Date</th>
                <th style={{ textAlign: "right" }}>Amount</th>
                <th style={{ textAlign: "center" }}>Select</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                    <td>{r.EntryNo}</td>
                    <td>{r.EntryDate}</td>
                    <td>{r.ChequeNo}</td>
                    <td>{r.Supplier}</td>
                    <td>{r.ChequeDate}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Amount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "center" }}><input type="checkbox" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
