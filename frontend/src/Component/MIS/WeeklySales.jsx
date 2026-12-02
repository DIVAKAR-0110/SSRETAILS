import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function WeeklySales({ onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("Filter Settings"); // Filter Settings | Results
  const [chartMode, setChartMode] = useState(false);

  const [lookups, setLookups] = useState({
    locations: [],
    companies: [],
    suppliers: [],
    items: [],
    products: [],
    categories: {},
  });

  const [filters, setFilters] = useState({
    month_year: "2025-07",
    location_code: "",
    company_code: "",
    supplier_code: "",
    item_code: "",
    product_code: "",
    brand_code: "",
    type_code: "",
    style_code: "",
    pattern_code: "",
    color_code: "",
    hsn_code: "",
    floor_code: "",
    section_code: "",
    section_group_code: "",
    size_order_code: "",
  });

  const [data, setData] = useState({
    weekly_rows: [],
    detail_rows: [],
    totals: { bills: 0, sales_qty: 0, sales_amount: 0 },
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/mis/weekly-sales/lookups/`)
      .then((res) => res.json())
      .then((resData) => {
        setLookups(resData || {});
        if (resData?.locations?.length > 0) {
          setFilters((prev) => ({
            ...prev,
            location_code: String(resData.locations[0].Code),
          }));
        }
      })
      .catch((err) => console.error("Weekly Sales lookups error:", err));
  }, []);

  const setField = (k, v) => setFilters((prev) => ({ ...prev, [k]: v }));

  const buildPayload = () => ({
    month_year: filters.month_year,
    location_code: filters.location_code ? Number(filters.location_code) : null,
    company_code: filters.company_code ? Number(filters.company_code) : null,
    supplier_code: filters.supplier_code ? Number(filters.supplier_code) : null,
    item_code: filters.item_code ? Number(filters.item_code) : null,
    product_code: filters.product_code ? Number(filters.product_code) : null,
    brand_code: filters.brand_code ? Number(filters.brand_code) : null,
    type_code: filters.type_code ? Number(filters.type_code) : null,
    style_code: filters.style_code ? Number(filters.style_code) : null,
    pattern_code: filters.pattern_code ? Number(filters.pattern_code) : null,
    color_code: filters.color_code ? Number(filters.color_code) : null,
    hsn_code: filters.hsn_code ? Number(filters.hsn_code) : null,
    floor_code: filters.floor_code ? Number(filters.floor_code) : null,
    section_code: filters.section_code ? Number(filters.section_code) : null,
    section_group_code: filters.section_group_code ? Number(filters.section_group_code) : null,
    size_order_code: filters.size_order_code ? Number(filters.size_order_code) : null,
  });

  const handleApply = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/weekly-sales/analyze/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((resData) => {
        setData(
          resData || {
            weekly_rows: [],
            detail_rows: [],
            totals: { bills: 0, sales_qty: 0, sales_amount: 0 },
          }
        );
        setLoading(false);
        setChartMode(false);
        setActiveTab("Results");
      })
      .catch((err) => {
        console.error("Weekly Sales analyze error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/weekly-sales/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "WeeklySalesAnalysis.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      })
      .catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  const cats = lookups.categories || {};
  const renderSel = (label, key, items) => (
    <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", alignItems: "center", gap: 6 }}>
      <label>{label}</label>
      <select
        className="mis-select"
        value={filters[key]}
        onChange={(e) => setField(key, e.target.value)}
      >
        <option value="">[SELECT]</option>
        {(items || []).map((it) => (
          <option key={it.Code} value={it.Code}>
            {it.Name}
          </option>
        ))}
      </select>
    </div>
  );

  const weeklyRows = data.weekly_rows || [];
  const detailRows = data.detail_rows || [];
  const maxWeekAmt = Math.max(...weeklyRows.map((w) => Number(w.sales_amount || 0)), 1);

  return (
    <div className="mis-container">
      <div className="mis-subtabs">
        <button
          type="button"
          className={`mis-subtab ${activeTab === "Filter Settings" ? "active" : ""}`}
          onClick={() => setActiveTab("Filter Settings")}
        >
          Filter Settings
        </button>
        <button
          type="button"
          className={`mis-subtab ${activeTab === "Results" ? "active" : ""}`}
          onClick={() => setActiveTab("Results")}
        >
          Results
        </button>
      </div>

      {activeTab === "Filter Settings" ? (
        <div className="mis-card-frame">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 18px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", alignItems: "center", gap: 6 }}>
              <label>Month & Year</label>
              <input
                type="month"
                className="mis-input"
                value={filters.month_year}
                onChange={(e) => setField("month_year", e.target.value)}
              />
            </div>
            {renderSel("Location", "location_code", lookups.locations)}
            {renderSel("Company", "company_code", lookups.companies)}
            {renderSel("Supplier", "supplier_code", lookups.suppliers)}
            {renderSel("Item", "item_code", lookups.items)}
            {renderSel("Product", "product_code", lookups.products)}
            {renderSel("Brand", "brand_code", cats.brand)}
            {renderSel("Type", "type_code", cats.type)}
            {renderSel("Style", "style_code", cats.style)}
            {renderSel("Pattern", "pattern_code", cats.pattern)}
            {renderSel("Color", "color_code", cats.color)}
            {renderSel("Hsn Code", "hsn_code", cats.hsn_code)}
            {renderSel("Floor", "floor_code", cats.floor)}
            {renderSel("Section", "section_code", cats.section)}
            {renderSel("Section Group", "section_group_code", cats.section_group)}
            {renderSel("Size Order", "size_order_code", cats.size_order)}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
            <button
              type="button"
              className="mis-btn mis-btn-green"
              style={{ minWidth: 96 }}
              onClick={handleApply}
              disabled={loading}
            >
              {loading ? "Applying..." : "Apply"}
            </button>
            <button
              type="button"
              className="mis-btn mis-btn-red"
              style={{ minWidth: 96 }}
              onClick={handleClose}
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <div className="mis-card-frame" style={{ gap: 8 }}>
          <div className="mis-right-panel" style={{ flex: 1 }}>
            <div className="mis-results-toolbar">
              <span>Weekly Sales Analysis ({filters.month_year})</span>
              <span>
                Bills: {data.totals?.bills || 0} | Qty: {fmtAmt(data.totals?.sales_qty)} | Sales: {fmtAmt(data.totals?.sales_amount)}
              </span>
            </div>

            {chartMode ? (
              <div className="mis-chart-canvas">
                {weeklyRows.map((w) => {
                  const pct = Math.max((Number(w.sales_amount || 0) / maxWeekAmt) * 100, 1);
                  return (
                    <div
                      key={w.week_no}
                      style={{ display: "grid", gridTemplateColumns: "160px 1fr 130px", gap: 10, alignItems: "center" }}
                    >
                      <div style={{ fontWeight: 600 }}>{w.week_label}</div>
                      <div style={{ background: "#eee8dc", height: 22, borderRadius: 2 }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: "100%",
                            background: "linear-gradient(90deg, #2e6930 0%, #52a855 100%)",
                          }}
                        />
                      </div>
                      <div className="mis-num" style={{ fontWeight: 600 }}>
                        {fmtAmt(w.sales_amount)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mis-results-scroll" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <table className="mis-results-table">
                  <thead>
                    <tr>
                      <th>Week</th>
                      <th className="mis-num">Bills</th>
                      <th className="mis-num">Sales Qty</th>
                      <th className="mis-num">Sales Amount</th>
                      <th className="mis-num">Avg Bill</th>
                      <th className="mis-num">Share %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weeklyRows.map((w) => (
                      <tr key={w.week_no}>
                        <td style={{ fontWeight: 600 }}>{w.week_label}</td>
                        <td className="mis-num">{w.bills}</td>
                        <td className="mis-num">{fmtAmt(w.sales_qty)}</td>
                        <td className="mis-num">{fmtAmt(w.sales_amount)}</td>
                        <td className="mis-num">{fmtAmt(w.avg_bill)}</td>
                        <td className="mis-num">{fmtAmt(w.pct_share)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {detailRows.length > 0 && (
                  <table className="mis-results-table">
                    <thead>
                      <tr>
                        <th>Product Breakdown</th>
                        <th className="mis-num">Week 1</th>
                        <th className="mis-num">Week 2</th>
                        <th className="mis-num">Week 3</th>
                        <th className="mis-num">Week 4</th>
                        <th className="mis-num">Week 5</th>
                        <th className="mis-num">Total Qty</th>
                        <th className="mis-num">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailRows.map((p, idx) => (
                        <tr key={idx}>
                          <td>{p.product}</td>
                          <td className="mis-num">{fmtAmt(p.week1)}</td>
                          <td className="mis-num">{fmtAmt(p.week2)}</td>
                          <td className="mis-num">{fmtAmt(p.week3)}</td>
                          <td className="mis-num">{fmtAmt(p.week4)}</td>
                          <td className="mis-num">{fmtAmt(p.week5)}</td>
                          <td className="mis-num">{fmtAmt(p.total_qty)}</td>
                          <td className="mis-num" style={{ fontWeight: 600 }}>{fmtAmt(p.total_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="mis-btn mis-btn-green" onClick={handleExport}>
              Export View
            </button>
            <button type="button" className="mis-btn mis-btn-green" onClick={() => setChartMode(!chartMode)}>
              {chartMode ? "Grid View" : "Chart View"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
