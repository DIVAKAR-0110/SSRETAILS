import React, { useState, useEffect } from "react";
import "./PurchaseVerificationReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function PurchaseVerificationReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [purchaseType, setPurchaseType] = useState("");

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [purchaseTypes, setPurchaseTypes] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalItemValue, setTotalItemValue] = useState("0.00");
  const [totalInvoiceValue, setTotalInvoiceValue] = useState("0.00");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/purchase-verification/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations && data.locations.length > 0) {
          setLocations(data.locations);
          setLocationCode(data.locations[0].LocationCode);
        }
        if (data.companies && data.companies.length > 0) {
          setCompanies(data.companies);
          setCompanyName(data.companies[0].CompanyName);
        }
        if (data.purchase_types) setPurchaseTypes(data.purchase_types);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/purchase-verification/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        company_name: companyName,
        purchase_type: purchaseType ? parseInt(purchaseType) : null,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalRecords(data.total_records || 0);
        setTotalItemValue(data.total_item_value || "0.00");
        setTotalInvoiceValue(data.total_invoice_value || "0.00");
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error filtering report:", err);
        setLoading(false);
      });
  };

  const handleToggleVerify = (entryNo, currentStatus) => {
    fetch(`${API_BASE}/reports/purchase-verification/toggle_verify/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entry_no: entryNo,
        verified: !currentStatus,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setRows((prev) =>
            prev.map((r) =>
              r.entry_no === entryNo
                ? {
                    ...r,
                    verified: !currentStatus,
                    status: !currentStatus ? "Verified" : "Pending",
                  }
                : r
            )
          );
        }
      })
      .catch((err) => console.error("Error toggling verify:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="pur-verif-container">
      <div className="pur-verif-filter-panel">
        <div className="pur-verif-legend">FILTERING DETAILS</div>
        <div className="pur-verif-form-row">
          <div className="pur-verif-field">
            <label>From Date</label>
            <input
              type="date"
              className="pur-verif-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="pur-verif-field">
            <label>To Date</label>
            <input
              type="date"
              className="pur-verif-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="pur-verif-field">
            <label>Location</label>
            <select
              className="pur-verif-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="">-- All Locations --</option>
              {locations.map((l, i) => (
                <option key={i} value={l.LocationCode}>
                  {l.LocationName}
                </option>
              ))}
            </select>
          </div>

          <div className="pur-verif-field">
            <label>Company</label>
            <select
              className="pur-verif-select"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            >
              <option value="">-- All Companies --</option>
              {companies.map((c, i) => (
                <option key={i} value={c.CompanyName}>
                  {c.CompanyName}
                </option>
              ))}
            </select>
          </div>

          <div className="pur-verif-field">
            <label>Purchase Type</label>
            <select
              className="pur-verif-select"
              value={purchaseType}
              onChange={(e) => setPurchaseType(e.target.value)}
            >
              <option value="">-- All Types --</option>
              {purchaseTypes.map((p, i) => (
                <option key={i} value={p.Code}>
                  {p.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pur-verif-actions">
          <button
            className="pur-verif-btn pur-verif-btn-green"
            onClick={handleView}
            disabled={loading}
          >
            {loading ? "Loading..." : "View"}
          </button>
          <button
            className="pur-verif-btn pur-verif-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="pur-verif-grid-area">
        <table className="pur-verif-table">
          <thead>
            <tr>
              <th style={{ width: "10%" }}>Entry No</th>
              <th style={{ width: "10%" }}>Entry Date</th>
              <th style={{ width: "20%" }}>Supplier</th>
              <th style={{ width: "14%" }}>Purchase Type</th>
              <th style={{ width: "10%" }}>Invoice No</th>
              <th style={{ width: "10%" }}>Invoice Date</th>
              <th style={{ width: "10%", textAlign: "right" }}>Item Value</th>
              <th style={{ width: "10%", textAlign: "right" }}>Invoice Value</th>
              <th style={{ width: "6%", textAlign: "center" }}>Verified</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.entry_no}</td>
                <td>{r.entry_date}</td>
                <td>{r.supplier_name}</td>
                <td>{r.purchase_type}</td>
                <td>{r.inv_no}</td>
                <td>{r.inv_date}</td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.item_value}
                </td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.invoice_value}
                </td>
                <td style={{ textAlign: "center" }}>
                  <button
                    onClick={() => handleToggleVerify(r.entry_no, r.verified)}
                    style={{
                      padding: "2px 8px",
                      borderRadius: "3px",
                      fontSize: "10px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      backgroundColor: r.verified ? "#2e6930" : "#d9534f",
                      color: "#fff",
                      border: "none",
                    }}
                  >
                    {r.verified ? "Verified" : "Pending"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pur-verif-status-bar">
        <span>Records: {totalRecords}</span>
        <span>Total Item Value: ₹ {totalItemValue}</span>
        <span>Total Invoice Value: ₹ {totalInvoiceValue}</span>
      </div>
    </div>
  );
}
