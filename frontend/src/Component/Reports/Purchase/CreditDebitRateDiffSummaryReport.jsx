import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReport.css";

const API_BASE = "http://localhost:8000/api/reports/purchase/credit-debit-ratediff-summary";

export default function CreditDebitRateDiffSummaryReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("03/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [company, setCompany] = useState("");
  const [supplier, setSupplier] = useState("");
  const [noteType, setNoteType] = useState("debit"); // debit, credit, rate_diff, all

  const [companiesList, setCompaniesList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.companies) setCompaniesList(res.data.companies);
        if (res.data.suppliers) setSuppliersList(res.data.suppliers);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    axios
      .post(`${API_BASE}/filter/`, {
        from_date: fromDate,
        to_date: toDate,
        location,
        company,
        supplier,
        note_type: noteType,
      })
      .then((res) => {
        setGridData(res.data || []);
      })
      .catch((err) => {
        console.error("Filter error:", err);
      })
      .finally(() => setLoading(false));
  };

  const handleExport = () => {
    window.open(`${API_BASE}/export_excel/`, "_blank");
  };

  return (
    <div className="pur-root">
      <div className="pur-box-header" style={{ marginBottom: "4px" }}>
        CREDIT / DEBIT / RATEDIFF SUMMARY REPORT
      </div>

      <div className="pur-filter-box">
        <div className="pur-box-header">^ FILTERING DETAILS</div>

        {/* Row 1 */}
        <div className="pur-row">
          <div className="pur-col">
            <label>From Date</label>
            <input
              type="text"
              className="pur-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="pur-col">
            <label>To Date</label>
            <input
              type="text"
              className="pur-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          {/* Option box */}
          <fieldset style={{ border: "1px solid #d5cebf", padding: "4px 10px", borderRadius: "3px", marginLeft: "10px" }}>
            <legend style={{ fontSize: "10px", fontWeight: 600 }}>OPTION</legend>
            <div style={{ display: "flex", gap: "10px" }}>
              <label className="pur-chk">
                <input
                  type="radio"
                  name="cdOpt"
                  checked={noteType === "debit"}
                  onChange={() => setNoteType("debit")}
                />
                Debit
              </label>
              <label className="pur-chk">
                <input
                  type="radio"
                  name="cdOpt"
                  checked={noteType === "credit"}
                  onChange={() => setNoteType("credit")}
                />
                Credit
              </label>
              <label className="pur-chk">
                <input
                  type="radio"
                  name="cdOpt"
                  checked={noteType === "rate_diff"}
                  onChange={() => setNoteType("rate_diff")}
                />
                Rate Diff
              </label>
              <label className="pur-chk">
                <input
                  type="radio"
                  name="cdOpt"
                  checked={noteType === "all"}
                  onChange={() => setNoteType("all")}
                />
                All
              </label>
            </div>
          </fieldset>
        </div>

        {/* Row 2 */}
        <div className="pur-row">
          <div className="pur-col">
            <label>Location</label>
            <select
              className="pur-select"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="KOLLEGAL">KOLLEGAL</option>
            </select>
          </div>
        </div>

        {/* Row 3 */}
        <div className="pur-row">
          <div className="pur-col">
            <label>Company</label>
            <select
              className="pur-select"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {companiesList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 4 */}
        <div className="pur-row">
          <div className="pur-col" style={{ width: "320px" }}>
            <label>Supplier</label>
            <select
              className="pur-select"
              style={{ width: "100%" }}
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {suppliersList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="pur-actions" style={{ marginLeft: "auto", marginTop: 0 }}>
            <button className="pur-btn pur-btn-green" onClick={handleGridView}>
              Grid View
            </button>
            <button className="pur-btn pur-btn-tan" onClick={() => window.print()}>
              Print View
            </button>
            <button className="pur-btn pur-btn-tan" onClick={handleExport}>
              ExportTOXL
            </button>
            <button className="pur-btn pur-btn-red" onClick={onClose || onExit}>
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="pur-grid-container">
        <table className="pur-table">
          <thead>
            <tr>
              <th className="pur-th-sel"></th>
              <th>Company</th>
              <th>Supplier</th>
              <th>Entry No</th>
              <th>Entry Date</th>
              <th>Purchase No</th>
              <th>Invoice No</th>
              <th>InVoice Date</th>
              <th className="pur-num">Invoice Amount</th>
              <th className="pur-num">Tax Amount</th>
              <th className="pur-num">Total Amount</th>
              <th style={{ textAlign: "center", width: "40px" }}>Select</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="12" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="12" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="pur-td-sel">▶</td>
                  <td>{r.Company}</td>
                  <td>{r.Supplier}</td>
                  <td>{r["Entry No"]}</td>
                  <td>{r["Entry Date"]}</td>
                  <td>{r["Purchase No"]}</td>
                  <td>{r["Invoice No"]}</td>
                  <td>{r["InVoice Date"]}</td>
                  <td className="pur-num">{(parseFloat(r["Invoice Amount"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r["Tax Amount"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r["Total Amount"]) || 0).toFixed(2)}</td>
                  <td style={{ textAlign: "center" }}>
                    <input type="checkbox" />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer shortcut bar (Image 5) */}
      <div className="pur-footer-bar">
        <div className="pur-status-shortcut">
          F2 &gt;&gt;&gt; Document Report
        </div>
      </div>
    </div>
  );
}
