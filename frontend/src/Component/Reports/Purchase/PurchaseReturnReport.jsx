import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReport.css";

const API_BASE = "http://localhost:8000/api/reports/purchase/purchase-return";

export default function PurchaseReturnReport({ onExit, onClose }) {
  const [fromDate, setFromDate] = useState("01/08/2025");
  const [toDate, setToDate] = useState("02/08/2025");
  const [location, setLocation] = useState("KOLLEGAL");
  const [supGroup, setSupGroup] = useState("");
  const [supplier, setSupplier] = useState("");
  const [agent, setAgent] = useState("");
  const [dc, setDc] = useState(false);
  const [company, setCompany] = useState("");
  const [type, setType] = useState("active");

  const [suppliersList, setSuppliersList] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [agentsList, setAgentsList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.suppliers) setSuppliersList(res.data.suppliers);
        if (res.data.companies) setCompaniesList(res.data.companies);
        if (res.data.agents) setAgentsList(res.data.agents);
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
        sup_group: supGroup,
        supplier,
        agent,
        dc,
        company,
        type,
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
        PURCHASE RETURN REPORT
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
            <label>Sup Group</label>
            <select
              className="pur-select"
              value={supGroup}
              onChange={(e) => setSupGroup(e.target.value)}
            >
              <option value="">[SELECT]</option>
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
            <label>Agent</label>
            <select
              className="pur-select"
              value={agent}
              onChange={(e) => setAgent(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {agentsList.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <label className="pur-chk" style={{ marginLeft: "8px" }}>
            <input
              type="checkbox"
              checked={dc}
              onChange={(e) => setDc(e.target.checked)}
            />
            dc
          </label>
        </div>

        {/* Row 3 */}
        <div className="pur-row" style={{ marginTop: "6px" }}>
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
            <label>Type</label>
            <label className="pur-chk">
              <input
                type="radio"
                name="purRetType"
                checked={type === "active"}
                onChange={() => setType("active")}
              />
              Active
            </label>
            <label className="pur-chk">
              <input
                type="radio"
                name="purRetType"
                checked={type === "canceled"}
                onChange={() => setType("canceled")}
              />
              Canceled
            </label>
            <label className="pur-chk">
              <input
                type="radio"
                name="purRetType"
                checked={type === "both"}
                onChange={() => setType("both")}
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
              <th>Company</th>
              <th>Supplier</th>
              <th>City</th>
              <th>Return No</th>
              <th>Return Date</th>
              <th>LR No</th>
              <th>LR Date</th>
              <th className="pur-num">Inv Amt</th>
              <th className="pur-num">Tax Amt</th>
              <th>Delivery Note No</th>
              <th>Delivery Note Date</th>
              <th>UserID</th>
              <th className="pur-num">Bill Value</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="14" style={{ textAlign: "center", padding: "20px" }}>
                  Loading...
                </td>
              </tr>
            ) : gridData.length === 0 ? (
              <tr>
                <td colSpan="14" style={{ height: "240px" }}></td>
              </tr>
            ) : (
              gridData.map((r, i) => (
                <tr key={i}>
                  <td className="pur-td-sel">▶</td>
                  <td>{r.Company}</td>
                  <td>{r.Supplier}</td>
                  <td>{r.City}</td>
                  <td>{r["Return No"]}</td>
                  <td>{r["Return Date"]}</td>
                  <td>{r["LR No"]}</td>
                  <td>{r["LR Date"]}</td>
                  <td className="pur-num">{(parseFloat(r["Inv Amt"]) || 0).toFixed(2)}</td>
                  <td className="pur-num">{(parseFloat(r["Tax Amt"]) || 0).toFixed(2)}</td>
                  <td>{r["Delivery Note No"]}</td>
                  <td>{r["Delivery Note Date"]}</td>
                  <td>{r.UserID}</td>
                  <td className="pur-num">{(parseFloat(r["Bill Value"]) || 0).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer shortcut bar (Image 2) */}
      <div className="pur-footer-bar">
        <div className="pur-status-shortcut">
          F8&gt;&gt;&gt; Approval Report F2 &gt;&gt;&gt; Document Report, F3 &gt;&gt;&gt; Declaration form, F4 &gt;&gt;&gt; Delivery Note, F6 &gt;&gt;&gt; Delivery Note Print, F7 &gt;&gt;&gt; Agent Wise return Summary
        </div>
      </div>
    </div>
  );
}
