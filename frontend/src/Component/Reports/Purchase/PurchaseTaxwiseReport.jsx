import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReport.css";

const API_BASE = "http://localhost:8000/api/reports/purchase/taxwise";

export default function PurchaseTaxwiseReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("01/08/2025");
  const [toDate, setToDate] = useState("02/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [company, setCompany] = useState("");
  const [supplier, setSupplier] = useState("");
  const [tax, setTax] = useState("");
  const [option, setOption] = useState("purchase"); // purchase, purchase_return, both

  const [companiesList, setCompaniesList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [taxesList, setTaxesList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.companies) setCompaniesList(res.data.companies);
        if (res.data.suppliers) setSuppliersList(res.data.suppliers);
        if (res.data.taxes) setTaxesList(res.data.taxes);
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
        tax,
        option,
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
        PURCHASE / PURCHASE RETURN TAXWISE REPORT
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
        </div>

        {/* Row 3 */}
        <div className="pur-row" style={{ marginTop: "6px" }}>
          <div className="pur-col" style={{ gap: "12px" }}>
            <label className="pur-chk">
              <input
                type="radio"
                name="taxOpt"
                checked={option === "purchase"}
                onChange={() => setOption("purchase")}
              />
              Purchase
            </label>
            <label className="pur-chk">
              <input
                type="radio"
                name="taxOpt"
                checked={option === "purchase_return"}
                onChange={() => setOption("purchase_return")}
              />
              Purchase Return
            </label>
            <label className="pur-chk">
              <input
                type="radio"
                name="taxOpt"
                checked={option === "both"}
                onChange={() => setOption("both")}
              />
              Both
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
              <th>Inv No</th>
              <th>Inv Date</th>
              <th>Company</th>
              <th>Supplier</th>
              <th>City</th>
              <th className="pur-num">Inv Amount</th>
              <th className="pur-num">Tax Amount</th>
              <th className="pur-num">Ret Amount</th>
              <th className="pur-num">Tax Amount</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="10" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="10" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="pur-td-sel">▶</td>
                  <td>{r["Inv No"]}</td>
                  <td>{r["Inv Date"]}</td>
                  <td>{r.Company}</td>
                  <td>{r.Supplier}</td>
                  <td>{r.City}</td>
                  <td className="pur-num">{(parseFloat(r["Inv Amount"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r["Tax Amount"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r["Ret Amount"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r["Ret Tax Amount"]) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="pur-footer-bar">
        <div className="pur-footer-spacer"></div>
        <div style={{ display: "flex", gap: "10px" }}>
          <div className="pur-footer-box"><span className="pur-f-val">0</span></div>
          <div className="pur-footer-box"><span className="pur-f-val">0</span></div>
          <div className="pur-footer-box"><span className="pur-f-val">0</span></div>
        </div>
      </div>
    </div>
  );
}
