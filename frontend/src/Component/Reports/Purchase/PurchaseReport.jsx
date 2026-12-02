import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReport.css";

const API_BASE = "http://localhost:8000/api/reports/purchase/purchase-report";

export default function PurchaseReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("01/08/2025");
  const [toDate, setToDate] = useState("02/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [supplier, setSupplier] = useState("");
  const [company, setCompany] = useState("");
  const [tax, setTax] = useState("");
  const [purchaseType, setPurchaseType] = useState("");
  const [type, setType] = useState("active"); // active, canceled, both

  const [dc, setDc] = useState(false);
  const [tempReport, setTempReport] = useState(false);
  const [details, setDetails] = useState(false);
  const [brandReport, setBrandReport] = useState(false);

  const [suppliersList, setSuppliersList] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [taxesList, setTaxesList] = useState([]);
  const [purchaseTypesList, setPurchaseTypesList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.suppliers) setSuppliersList(res.data.suppliers);
        if (res.data.companies) setCompaniesList(res.data.companies);
        if (res.data.taxes) setTaxesList(res.data.taxes);
        if (res.data.purchase_types) setPurchaseTypesList(res.data.purchase_types);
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
        supplier,
        company,
        tax,
        purchase_type: purchaseType,
        type,
        dc,
        temp_report: tempReport,
        details,
        brand_report: brandReport,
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
        PURCHASE REPORT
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
        </div>

        {/* Row 2 */}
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
          <div className="pur-col">
            <label>Tax</label>
            <select
              className="pur-select"
              value={tax}
              onChange={(e) => setTax(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {taxesList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="pur-col" style={{ flex: 1 }}>
            <label>Purchase Type</label>
            <select
              className="pur-select"
              style={{ width: "100%" }}
              value={purchaseType}
              onChange={(e) => setPurchaseType(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {purchaseTypesList.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 3: Radio and Checkboxes */}
        <div className="pur-row" style={{ marginTop: "6px", alignItems: "center" }}>
          <div className="pur-col" style={{ gap: "10px" }}>
            <label>Type</label>
            <label className="pur-chk">
              <input
                type="radio"
                name="purType"
                checked={type === "active"}
                onChange={() => setType("active")}
              />
              Active
            </label>
            <label className="pur-chk">
              <input
                type="radio"
                name="purType"
                checked={type === "canceled"}
                onChange={() => setType("canceled")}
              />
              Canceled
            </label>
            <label className="pur-chk">
              <input
                type="radio"
                name="purType"
                checked={type === "both"}
                onChange={() => setType("both")}
              />
              Both
            </label>
          </div>

          <div style={{ display: "flex", gap: "14px", marginLeft: "20px" }}>
            <label className="pur-chk">
              <input
                type="checkbox"
                checked={dc}
                onChange={(e) => setDc(e.target.checked)}
              />
              DC
            </label>
            <label className="pur-chk">
              <input
                type="checkbox"
                checked={tempReport}
                onChange={(e) => setTempReport(e.target.checked)}
              />
              Temp Report
            </label>
            <label className="pur-chk">
              <input
                type="checkbox"
                checked={details}
                onChange={(e) => setDetails(e.target.checked)}
              />
              Details
            </label>
            <label className="pur-chk">
              <input
                type="checkbox"
                checked={brandReport}
                onChange={(e) => setBrandReport(e.target.checked)}
              />
              BrandReport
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
              <th>City</th>
              <th>Purchase No</th>
              <th>Purchase Date</th>
              <th>Inv No</th>
              <th>Inv Date</th>
              <th className="pur-num">Inv Amt</th>
              <th className="pur-num">Tax Amt</th>
              <th className="pur-num">Due Days</th>
              <th>Agent</th>
              <th className="pur-num">Agent Comm</th>
              <th className="pur-num">Cash Disc</th>
              <th>DC No</th>
              <th>DC Date</th>
              <th>Userid</th>
              <th>PostedBy</th>
              <th className="pur-num">BillDiscount</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="19" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="19" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="pur-td-sel">▶</td>
                  <td>{r.Company}</td>
                  <td>{r.Supplier}</td>
                  <td>{r.City}</td>
                  <td>{r["Purchase No"]}</td>
                  <td>{r["Purchase Date"]}</td>
                  <td>{r["Inv No"]}</td>
                  <td>{r["Inv Date"]}</td>
                  <td className="pur-num">{(parseFloat(r["Inv Amt"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r["Tax Amt"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{r["Due Days"]}</td>
                  <td>{r.Agent}</td>
                  <td className="pur-num">{(parseFloat(r["Agent Comm"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r["Cash Disc"]) || 0).toFixed(2)}</td>
                  <td>{r["DC No"]}</td>
                  <td>{r["DC Date"]}</td>
                  <td>{r.Userid}</td>
                  <td>{r.PostedBy}</td>
                  <td className="pur-num">{(parseFloat(r.BillDiscount) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer shortcut bar (Image 1) */}
      <div className="pur-footer-bar">
        <div className="pur-status-shortcut">
          F2 &gt;&gt;&gt; Document Report.
        </div>
        <div className="pur-footer-box">
          <span className="pur-f-val">0</span>
        </div>
      </div>
    </div>
  );
}
