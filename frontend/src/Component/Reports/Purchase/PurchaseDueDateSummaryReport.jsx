import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReport.css";

const API_BASE = "http://localhost:8000/api/reports/purchase/due-date-summary";

export default function PurchaseDueDateSummaryReport({ onExit, onClose }) {
  const [location, setLocation] = useState("");
  const [company, setCompany] = useState("");
  const [supplier, setSupplier] = useState("");
  const [supCity, setSupCity] = useState("");
  const [itemCategory, setItemCategory] = useState("");
  const [dueDaysFrom, setDueDaysFrom] = useState(0);
  const [dueDaysTo, setDueDaysTo] = useState(0);

  const [companiesList, setCompaniesList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.companies) setCompaniesList(res.data.companies);
        if (res.data.suppliers) setSuppliersList(res.data.suppliers);
        if (res.data.cities) setCitiesList(res.data.cities);
        if (res.data.categories) setCategoriesList(res.data.categories);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    axios
      .post(`${API_BASE}/filter/`, {
        location,
        company,
        supplier,
        sup_city: supCity,
        item_category_mas7: itemCategory,
        due_days_from: dueDaysFrom,
        due_days_to: dueDaysTo,
      })
      .then((res) => {
        setGridData(res.data || []);
      })
      .catch((err) => {
        console.error("Filter error:", err);
      })
      .finally(() => setLoading(false));
  };

  const handleExportXml = () => {
    window.open(`${API_BASE}/export_excel/`, "_blank");
  };

  return (
    <div className="pur-root">
      <div className="pur-box-header" style={{ marginBottom: "4px" }}>
        Purchase Due Date Summary Report
      </div>

      <div className="pur-filter-box">
        <div className="pur-box-header">^ FILTER</div>

        {/* Row 1 */}
        <div className="pur-row">
          <div className="pur-col" style={{ flex: 1 }}>
            <label>Location</label>
            <select className="pur-select" style={{ width: "100%" }} value={location} onChange={(e) => setLocation(e.target.value)}>
              <option value="">[SELECT]</option>
              <option value="KOLLEGAL">KOLLEGAL</option>
            </select>
          </div>
          <div className="pur-col" style={{ flex: 1 }}>
            <label>Company</label>
            <select className="pur-select" style={{ width: "100%" }} value={company} onChange={(e) => setCompany(e.target.value)}>
              <option value="">[SELECT]</option>
              {companiesList.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2 */}
        <div className="pur-row">
          <div className="pur-col" style={{ flex: 1 }}>
            <label>Supplier</label>
            <select className="pur-select" style={{ width: "100%" }} value={supplier} onChange={(e) => setSupplier(e.target.value)}>
              <option value="">[SELECT]</option>
              {suppliersList.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="pur-col" style={{ flex: 1 }}>
            <label>Sup. City</label>
            <select className="pur-select" style={{ width: "100%" }} value={supCity} onChange={(e) => setSupCity(e.target.value)}>
              <option value="">[SELECT]</option>
              {citiesList.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 3 */}
        <div className="pur-row">
          <div className="pur-col" style={{ flex: 1 }}>
            <label>ItemCategoryMas7</label>
            <select className="pur-select" style={{ width: "100%" }} value={itemCategory} onChange={(e) => setItemCategory(e.target.value)}>
              <option value="">[SELECT]</option>
              {categoriesList.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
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
            <button className="pur-btn pur-btn-tan" onClick={handleExportXml}>
              Export to XML
            </button>
            <button className="pur-btn pur-btn-red" onClick={onClose || onExit}>
              Close
            </button>
          </div>
        </div>

        {/* Row 4: Due Days From / To */}
        <div className="pur-row">
          <div className="pur-col">
            <label>Due Days From</label>
            <input
              type="number"
              className="pur-input"
              style={{ width: "80px" }}
              value={dueDaysFrom}
              onChange={(e) => setDueDaysFrom(parseInt(e.target.value) || 0)}
            />
          </div>
          <div className="pur-col">
            <label>To</label>
            <input
              type="number"
              className="pur-input"
              style={{ width: "80px" }}
              value={dueDaysTo}
              onChange={(e) => setDueDaysTo(parseInt(e.target.value) || 0)}
            />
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
              <th>Sup City</th>
              <th>Purchase No</th>
              <th>Purchase Date</th>
              <th>DueDate</th>
              <th className="pur-num">InvoiceAmount</th>
              <th className="pur-num">DueDays</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="9" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="pur-td-sel">▶</td>
                  <td>{r.Company}</td>
                  <td>{r.Supplier}</td>
                  <td>{r["Sup City"]}</td>
                  <td>{r["Purchase No"]}</td>
                  <td>{r["Purchase Date"]}</td>
                  <td>{r.DueDate}</td>
                  <td className="pur-num">{(parseFloat(r.InvoiceAmount) || 0).toFixed(2)}</td>
                  <td className="pur-num">{r.DueDays}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
