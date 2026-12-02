import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseReport.css";

const API_BASE = "http://localhost:8000/api/reports/purchase/purchase-analysis";

export default function PurchaseAnalysisReport({ onExit, onClose }) {
  const [salesDateRange, setSalesDateRange] = useState(false);
  const [filterationDetails, setFilterationDetails] = useState(false);
  const [columnPriorityDetails, setColumnPriorityDetails] = useState(false);
  const [rowPriorityDetails, setRowPriorityDetails] = useState(false);
  const [qtyDetails, setQtyDetails] = useState(false);
  const [templateName, setTemplateName] = useState("");

  const [templatesList, setTemplatesList] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios
      .get(`${API_BASE}/lookups/`)
      .then((res) => {
        if (res.data.templates) setTemplatesList(res.data.templates);
      })
      .catch(() => {});
  }, []);

  const handleGridView = () => {
    setLoading(true);
    axios
      .post(`${API_BASE}/filter/`, {
        template_name: templateName,
        sales_date_range: salesDateRange,
        filteration_details: filterationDetails,
        column_priority_details: columnPriorityDetails,
        row_priority_details: rowPriorityDetails,
        qty_details: qtyDetails,
      })
      .then((res) => {
        setGridData(res.data || []);
      })
      .catch((err) => {
        console.error("Filter error:", err);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="pur-root">
      <div className="pur-box-header" style={{ marginBottom: "6px" }}>
        Purchase Analysis
      </div>

      <div style={{ width: "320px", border: "1px solid #d5cebf", backgroundColor: "#fbf9f5", padding: "10px", borderRadius: "3px" }}>
        <fieldset style={{ border: "1px solid #d5cebf", padding: "8px 12px", borderRadius: "3px", marginBottom: "10px" }}>
          <legend style={{ fontSize: "10px", fontWeight: 600 }}>Options</legend>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
            <label className="pur-chk">
              <input type="checkbox" checked={salesDateRange} onChange={(e) => setSalesDateRange(e.target.checked)} />
              Sales Date Range
            </label>
            <label className="pur-chk">
              <input type="checkbox" checked={filterationDetails} onChange={(e) => setFilterationDetails(e.target.checked)} />
              Filteration Details
            </label>
            <label className="pur-chk">
              <input type="checkbox" checked={columnPriorityDetails} onChange={(e) => setColumnPriorityDetails(e.target.checked)} />
              Column Priority Details
            </label>
            <label className="pur-chk">
              <input type="checkbox" checked={rowPriorityDetails} onChange={(e) => setRowPriorityDetails(e.target.checked)} />
              Row Priority Details
            </label>
            <label className="pur-chk">
              <input type="checkbox" checked={qtyDetails} onChange={(e) => setQtyDetails(e.target.checked)} />
              Qty Details
            </label>
          </div>
        </fieldset>

        <div className="pur-col" style={{ width: "100%", marginBottom: "12px" }}>
          <label style={{ minWidth: "90px" }}>Template Name</label>
          <select
            className="pur-select"
            style={{ flex: 1 }}
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
          >
            <option value="">[SELECT]</option>
            {templatesList.map((t, idx) => (
              <option key={idx} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="pur-actions" style={{ justifyContent: "flex-start", gap: "8px" }}>
          <button className="pur-btn pur-btn-green" onClick={handleGridView}>
            Grid View
          </button>
          <button className="pur-btn pur-btn-tan" onClick={() => window.print()}>
            Print View
          </button>
          <button className="pur-btn pur-btn-red" onClick={onClose || onExit}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
