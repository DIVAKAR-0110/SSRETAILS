import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReport.css";

const API_BASE = "http://localhost:8000/api/reports/purchase/credit-debit-ratediff";

export default function CreditDebitRateDiffReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("02/08/2025");
  const [toDate, setToDate] = useState("03/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [company, setCompany] = useState("");
  const [supplier, setSupplier] = useState("");
  const [entryNo, setEntryNo] = useState("");
  const [noteType, setNoteType] = useState("debit"); // debit, credit, rate_diff

  const [taxWise, setTaxWise] = useState(false);
  const [withoutBarcode, setWithoutBarcode] = useState(false);
  const [condenceModePrint, setCondenceModePrint] = useState(false);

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
        entry_no: entryNo,
        note_type: noteType,
        tax_wise: taxWise,
        without_barcode: withoutBarcode,
        condence_mode_print: condenceModePrint,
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
        CREDIT / DEBIT / RATE DIFF REPORT
      </div>

      <div className="pur-filter-box">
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
            <label>Location</label>
            <select
              className="pur-select"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="KOLLEGAL">KOLLEGAL</option>
            </select>
          </div>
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
          <div className="pur-col" style={{ gap: "10px", marginLeft: "14px" }}>
            <label className="pur-chk">
              <input
                type="radio"
                name="cdType"
                checked={noteType === "debit"}
                onChange={() => setNoteType("debit")}
              />
              Debit
            </label>
            <label className="pur-chk">
              <input
                type="radio"
                name="cdType"
                checked={noteType === "credit"}
                onChange={() => setNoteType("credit")}
              />
              Credit
            </label>
            <label className="pur-chk">
              <input
                type="radio"
                name="cdType"
                checked={noteType === "rate_diff"}
                onChange={() => setNoteType("rate_diff")}
              />
              Rate Diff
            </label>
          </div>
        </div>

        {/* Row 2 */}
        <div className="pur-row">
          <div className="pur-col">
            <label>To Date</label>
            <input
              type="text"
              className="pur-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div className="pur-col" style={{ flex: 1 }}>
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
          <div className="pur-col">
            <label>EntryNo</label>
            <select
              className="pur-select"
              value={entryNo}
              onChange={(e) => setEntryNo(e.target.value)}
            >
              <option value="">[SELECT]</option>
            </select>
          </div>
        </div>

        {/* Row 3: Checkboxes & Actions */}
        <div className="pur-row" style={{ marginTop: "6px" }}>
          <div style={{ display: "flex", gap: "14px" }}>
            <label className="pur-chk">
              <input
                type="checkbox"
                checked={taxWise}
                onChange={(e) => setTaxWise(e.target.checked)}
              />
              Tax Wise
            </label>
            <label className="pur-chk">
              <input
                type="checkbox"
                checked={withoutBarcode}
                onChange={(e) => setWithoutBarcode(e.target.checked)}
              />
              Without Barcode
            </label>
            <label className="pur-chk">
              <input
                type="checkbox"
                checked={condenceModePrint}
                onChange={(e) => setCondenceModePrint(e.target.checked)}
              />
              Condence Mode Print
            </label>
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
              <th>EntryNo</th>
              <th>EntryDate</th>
              <th>PurchaseNo</th>
              <th>InvoiceNo</th>
              <th>InvoiceDate</th>
              <th className="pur-num">InvoiceAmount</th>
              <th className="pur-num">TaxAmount</th>
              <th className="pur-num">TotalAmount</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="11" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="11" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="pur-td-sel">▶</td>
                  <td>{r.Company}</td>
                  <td>{r.Supplier}</td>
                  <td>{r.EntryNo}</td>
                  <td>{r.EntryDate}</td>
                  <td>{r.PurchaseNo}</td>
                  <td>{r.InvoiceNo}</td>
                  <td>{r.InvoiceDate}</td>
                  <td className="pur-num">{(parseFloat(r.InvoiceAmount) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r.TaxAmount) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r.TotalAmount) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
