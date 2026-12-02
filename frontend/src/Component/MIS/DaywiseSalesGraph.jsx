import React, { useEffect, useState } from "react";
import "./MISReports.css";

const API_BASE = "http://127.0.0.1:8000/api";
const CHART_COLORS = ["#2f6bd8", "#2e6930", "#d97706", "#c0392b", "#7c3aed", "#0891b2"];

function fmtAmt(v) {
  return Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function DaywiseSalesGraph({ adminId = 1, onClose, onExit }) {
  const [lookups, setLookups] = useState({
    locations: [],
    companies: [],
    products: [],
    items: [],
    categories: {},
    group_by_options: [],
    chart_types: ["Line", "Bar", "Area", "Pie"],
  });

  const [form, setForm] = useState({
    date_as_on: "2025-07-25",
    time_from: "08:00",
    time_to: "23:59",
    interval: 1,
    group_by: "",
    location_code: "",
    company_code: "",
    product_code: "",
    item_code: "",
    item_category_code1: "",
    item_category_code2: "",
    item_category_code3: "",
    item_category_code4: "",
    item_category_code5: "",
    item_category_code6: "",
    item_category_code7: "",
    item_category_code8: "",
    item_category_code9: "",
    item_category_code10: "",
    chart_view_type: "Line",
    save_default: false,
  });

  const [groupItems, setGroupItems] = useState([]);
  const [selectedCodes, setSelectedCodes] = useState([]);
  const [metric, setMetric] = useState("amount"); // amount | qty
  const [graphData, setGraphData] = useState({ buckets: [], series: [], rows: [], totals: { sales_qty: 0, sales_amount: 0 } });
  const [loading, setLoading] = useState(false);

  const loadGroupItems = (gb) => {
    if (!gb) {
      setGroupItems([]);
      setSelectedCodes([]);
      return;
    }
    fetch(`${API_BASE}/mis/daywise-sales-graph/group_items/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ group_by: gb }),
    })
      .then((res) => res.json())
      .then((data) => {
        const items = data.items || [];
        setGroupItems(items);
        setSelectedCodes(items.slice(0, 5).map((x) => x.Code));
      })
      .catch((err) => console.error("Group items error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/mis/daywise-sales-graph/lookups/?user_code=${adminId || 1}`)
      .then((res) => res.json())
      .then((data) => {
        setLookups(data || {});
        const def = data?.default_settings;
        if (def) {
          setForm((prev) => ({
            ...prev,
            time_from: def.time_from || "08:00",
            time_to: def.time_to || "23:59",
            interval: def.interval || 1,
            group_by: def.group_by || "",
            chart_view_type: def.chart_view_type || "Line",
            location_code: def.location_code ? String(def.location_code) : "",
            company_code: def.company_code ? String(def.company_code) : "",
            product_code: def.product_code ? String(def.product_code) : "",
            item_code: def.item_code ? String(def.item_code) : "",
            item_category_code1: def.item_category_code1 ? String(def.item_category_code1) : "",
            item_category_code2: def.item_category_code2 ? String(def.item_category_code2) : "",
            item_category_code3: def.item_category_code3 ? String(def.item_category_code3) : "",
            item_category_code4: def.item_category_code4 ? String(def.item_category_code4) : "",
            item_category_code5: def.item_category_code5 ? String(def.item_category_code5) : "",
            item_category_code6: def.item_category_code6 ? String(def.item_category_code6) : "",
            item_category_code7: def.item_category_code7 ? String(def.item_category_code7) : "",
            item_category_code8: def.item_category_code8 ? String(def.item_category_code8) : "",
            item_category_code9: def.item_category_code9 ? String(def.item_category_code9) : "",
            item_category_code10: def.item_category_code10 ? String(def.item_category_code10) : "",
          }));
          if (def.group_by) loadGroupItems(def.group_by);
        } else if (data?.locations?.length > 0) {
          setForm((prev) => ({ ...prev, location_code: String(data.locations[0].Code) }));
        }
      })
      .catch((err) => console.error("Daywise Graph lookups error:", err));
  }, [adminId]);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const toggleGroupItem = (code) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const buildPayload = () => ({
    date_as_on: form.date_as_on,
    time_from: `${form.time_from}:00`,
    time_to: `${form.time_to}:00`,
    interval: Math.max(Number(form.interval || 1), 1),
    group_by: form.group_by,
    selected_codes: selectedCodes,
    location_code: form.location_code ? Number(form.location_code) : null,
    company_code: form.company_code ? Number(form.company_code) : null,
    product_code: form.product_code ? Number(form.product_code) : null,
    item_code: form.item_code ? Number(form.item_code) : null,
    item_category_code1: form.item_category_code1 ? Number(form.item_category_code1) : null,
    item_category_code2: form.item_category_code2 ? Number(form.item_category_code2) : null,
    item_category_code3: form.item_category_code3 ? Number(form.item_category_code3) : null,
    item_category_code4: form.item_category_code4 ? Number(form.item_category_code4) : null,
    item_category_code5: form.item_category_code5 ? Number(form.item_category_code5) : null,
    item_category_code6: form.item_category_code6 ? Number(form.item_category_code6) : null,
    item_category_code7: form.item_category_code7 ? Number(form.item_category_code7) : null,
    item_category_code8: form.item_category_code8 ? Number(form.item_category_code8) : null,
    item_category_code9: form.item_category_code9 ? Number(form.item_category_code9) : null,
    item_category_code10: form.item_category_code10 ? Number(form.item_category_code10) : null,
    chart_view_type: form.chart_view_type,
    save_default: form.save_default,
    user_code: Number(adminId || 1),
  });

  const handleAnalyze = () => {
    setLoading(true);
    fetch(`${API_BASE}/mis/daywise-sales-graph/analyze/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setGraphData(
          data || { buckets: [], series: [], rows: [], totals: { sales_qty: 0, sales_amount: 0 } }
        );
        setLoading(false);
      })
      .catch((err) => {
        console.error("Sales Graph analyze error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    fetch(`${API_BASE}/mis/daywise-sales-graph/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "DaywiseSalesGraph.csv";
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
    <div style={{ display: "grid", gridTemplateColumns: "74px 1fr", alignItems: "center", gap: 4 }}>
      <label>{label}</label>
      <select
        className="mis-select"
        value={form[key]}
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

  // SVG chart computation
  const buckets = graphData.buckets || [];
  const series = graphData.series || [];
  const maxVal = Math.max(
    1,
    ...series.flatMap((s) => (s.points || []).map((p) => Number(p[metric] || 0)))
  );
  const svgW = Math.max(660, buckets.length * 56 + 90);
  const svgH = 290;
  const padL = 62;
  const padR = 20;
  const padT = 20;
  const padB = 55;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  return (
    <div className="mis-container">
      <div className="mis-graph-workspace">
        {/* Left Settings Panel matching Image 5 */}
        <div className="mis-graph-left">
          <div className="mis-group-box" style={{ marginTop: 2 }}>
            <span className="mis-group-title">Settings</span>

            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <div style={{ display: "grid", gridTemplateColumns: "68px 1fr", alignItems: "center", gap: 4 }}>
                <label>Date As On</label>
                <input
                  type="date"
                  className="mis-input"
                  value={form.date_as_on}
                  onChange={(e) => setField("date_as_on", e.target.value)}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "40px 1fr 22px 1fr 44px 52px", alignItems: "center", gap: 4 }}>
                <label>From</label>
                <input
                  type="time"
                  className="mis-input"
                  value={form.time_from}
                  onChange={(e) => setField("time_from", e.target.value)}
                />
                <label>To</label>
                <input
                  type="time"
                  className="mis-input"
                  value={form.time_to}
                  onChange={(e) => setField("time_to", e.target.value)}
                />
                <label>Interval</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  className="mis-input"
                  value={form.interval}
                  onChange={(e) => setField("interval", e.target.value)}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "68px 1fr", alignItems: "center", gap: 4 }}>
                <label>Group By</label>
                <select
                  className="mis-select"
                  value={form.group_by}
                  onChange={(e) => {
                    const gb = e.target.value;
                    setField("group_by", gb);
                    loadGroupItems(gb);
                  }}
                >
                  <option value="">[SELECT]</option>
                  {(lookups.group_by_options || []).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mis-mini-grid" style={{ height: 170 }}>
                <table className="mis-mini-table">
                  <thead>
                    <tr>
                      <th style={{ width: 26 }}></th>
                      <th>Name</th>
                      <th style={{ width: 52 }}>Select</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupItems.length === 0 ? (
                      <tr>
                        <td colSpan={3} style={{ textAlign: "center", color: "#888", padding: 14 }}>
                          Select "Group By" to filter series
                        </td>
                      </tr>
                    ) : (
                      groupItems.map((it, idx) => {
                        const checked = selectedCodes.includes(it.Code);
                        return (
                          <tr key={it.Code}>
                            <td className="mis-row-num">{idx + 1}</td>
                            <td>{it.Name}</td>
                            <td style={{ textAlign: "center" }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleGroupItem(it.Code)}
                              />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
                {renderSel("Location", "location_code", lookups.locations)}
                {renderSel("Company", "company_code", lookups.companies)}
                {renderSel("Product", "product_code", lookups.products)}
                {renderSel("Item", "item_code", lookups.items)}
                {renderSel("Brand", "item_category_code1", cats.brand)}
                {renderSel("Type", "item_category_code2", cats.type)}
                {renderSel("Style", "item_category_code3", cats.style)}
                {renderSel("Pattern", "item_category_code4", cats.pattern)}
                {renderSel("Color", "item_category_code5", cats.color)}
                {renderSel("Hsn Code", "item_category_code6", cats.hsn_code)}
                {renderSel("Floor", "item_category_code7", cats.floor)}
                {renderSel("Section", "item_category_code8", cats.section)}
                {renderSel("Section Group", "item_category_code9", cats.section_group)}
                {renderSel("Size Order", "item_category_code10", cats.size_order)}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                <label style={{ whiteSpace: "nowrap" }}>Chart View Type</label>
                <select
                  className="mis-select"
                  style={{ width: 95 }}
                  value={form.chart_view_type}
                  onChange={(e) => setField("chart_view_type", e.target.value)}
                >
                  {(lookups.chart_types || ["Line", "Bar", "Area", "Pie"]).map((ct) => (
                    <option key={ct} value={ct}>
                      {ct}
                    </option>
                  ))}
                </select>
                <label className="mis-label-ctrl">
                  <input
                    type="checkbox"
                    checked={form.save_default}
                    onChange={(e) => setField("save_default", e.target.checked)}
                  />
                  Default
                </label>
                <button
                  type="button"
                  className="mis-btn mis-btn-green"
                  style={{ minWidth: 54 }}
                  onClick={handleAnalyze}
                  disabled={loading}
                >
                  {loading ? "..." : "OK"}
                </button>
                <button
                  type="button"
                  className="mis-btn mis-btn-red"
                  style={{ minWidth: 62 }}
                  onClick={handleClose}
                >
                  CANCEL
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Graph Display Panel */}
        <div className="mis-right-panel">
          <div className="mis-results-toolbar">
            <span>
              Day Wise Sales Graph ({form.date_as_on} | {form.time_from} - {form.time_to} | {form.chart_view_type})
            </span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <select
                className="mis-select"
                style={{ width: 115 }}
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
              >
                <option value="amount">Sales Amount</option>
                <option value="qty">Sales Qty</option>
              </select>
              <button type="button" className="mis-btn mis-btn-green" onClick={handleExport}>
                Export CSV
              </button>
            </div>
          </div>

          <div className="mis-chart-canvas">
            {series.length === 0 ? (
              <div style={{ textAlign: "center", color: "#777", padding: 50 }}>
                Configure Settings on the left and click "OK" to plot the Daywise Sales Graph.
              </div>
            ) : (
              <>
                {form.chart_view_type === "Pie" ? (
                  <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                      {series.map((s, si) => {
                        const val = metric === "qty" ? s.total_qty : s.total_amount;
                        const totalBase = metric === "qty" ? graphData.totals.sales_qty : graphData.totals.sales_amount;
                        const pct = totalBase > 0 ? ((val / totalBase) * 100).toFixed(1) : "0.0";
                        return (
                          <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span style={{ width: 12, height: 12, background: CHART_COLORS[si % CHART_COLORS.length], display: "inline-block" }} />
                            <span style={{ minWidth: 160, fontWeight: 600 }}>{s.name}</span>
                            <div style={{ flex: 1, height: 16, background: "#eee8dc" }}>
                              <div style={{ width: `${pct}%`, height: "100%", background: CHART_COLORS[si % CHART_COLORS.length] }} />
                            </div>
                            <span className="mis-num" style={{ minWidth: 110 }}>{fmtAmt(val)} ({pct}%)</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <svg width={svgW} height={svgH} style={{ background: "#fff", border: "1px solid #e5dfd2" }}>
                      {[0, 0.25, 0.5, 0.75, 1].map((t, gi) => {
                        const y = padT + plotH * (1 - t);
                        return (
                          <g key={gi}>
                            <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#ebe6dc" strokeDasharray="3,3" />
                            <text x={padL - 6} y={y + 3} fontSize="10" textAnchor="end" fill="#555">
                              {Math.round(maxVal * t)}
                            </text>
                          </g>
                        );
                      })}

                      {buckets.map((b, bi) => {
                        const stepX = buckets.length > 1 ? plotW / (buckets.length - 1) : plotW / 2;
                        const x = buckets.length > 1 ? padL + bi * stepX : padL + plotW / 2;
                        return (
                          <text
                            key={b.label}
                            x={x}
                            y={svgH - 22}
                            fontSize="9"
                            textAnchor="middle"
                            fill="#444"
                          >
                            {b.label.split(" ")[0]}
                          </text>
                        );
                      })}

                      {series.map((s, si) => {
                        const color = CHART_COLORS[si % CHART_COLORS.length];
                        const pts = (s.points || []).map((p, pi) => {
                          const stepX = buckets.length > 1 ? plotW / (buckets.length - 1) : plotW / 2;
                          const x = buckets.length > 1 ? padL + pi * stepX : padL + plotW / 2;
                          const val = Number(p[metric] || 0);
                          const y = padT + plotH - (val / maxVal) * plotH;
                          return { x, y, val, label: p.label };
                        });

                        if (form.chart_view_type === "Bar") {
                          const barGroupW = Math.min(28, plotW / Math.max(buckets.length, 1) - 4);
                          const barW = Math.max(barGroupW / Math.max(series.length, 1), 6);
                          return (
                            <g key={s.name}>
                              {pts.map((pt, pi) => (
                                <rect
                                  key={pi}
                                  x={pt.x - barGroupW / 2 + si * barW}
                                  y={pt.y}
                                  width={barW - 1}
                                  height={Math.max(padT + plotH - pt.y, 0)}
                                  fill={color}
                                  opacity={0.85}
                                >
                                  <title>{`${s.name} (${pt.label}): ${fmtAmt(pt.val)}`}</title>
                                </rect>
                              ))}
                            </g>
                          );
                        }

                        const polyline = pts.map((pt) => `${pt.x},${pt.y}`).join(" ");
                        const areaPath =
                          pts.length > 0
                            ? `M ${pts[0].x},${padT + plotH} ` +
                              pts.map((pt) => `L ${pt.x},${pt.y}`).join(" ") +
                              ` L ${pts[pts.length - 1].x},${padT + plotH} Z`
                            : "";

                        return (
                          <g key={s.name}>
                            {form.chart_view_type === "Area" && areaPath && (
                              <path d={areaPath} fill={color} opacity={0.18} />
                            )}
                            <polyline fill="none" stroke={color} strokeWidth="2.2" points={polyline} />
                            {pts.map((pt, pi) => (
                              <circle key={pi} cx={pt.x} cy={pt.y} r="3.5" fill={color}>
                                <title>{`${s.name} (${pt.label}): ${fmtAmt(pt.val)}`}</title>
                              </circle>
                            ))}
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                )}

                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", padding: "2px 4px" }}>
                  {series.map((s, si) => (
                    <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 600 }}>
                      <span style={{ width: 10, height: 10, background: CHART_COLORS[si % CHART_COLORS.length], display: "inline-block" }} />
                      <span>{s.name} ({fmtAmt(metric === "qty" ? s.total_qty : s.total_amount)})</span>
                    </div>
                  ))}
                </div>

                <div className="mis-results-scroll" style={{ maxHeight: 210, border: "1px solid #d5cebf" }}>
                  <table className="mis-results-table">
                    <thead>
                      <tr>
                        <th>Time Slot</th>
                        <th>Series</th>
                        <th className="mis-num">Sales Qty</th>
                        <th className="mis-num">Sales Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(graphData.rows || []).map((r, i) => (
                        <tr key={i}>
                          <td>{r.time_slot}</td>
                          <td>{r.series}</td>
                          <td className="mis-num">{fmtAmt(r.sales_qty)}</td>
                          <td className="mis-num">{fmtAmt(r.sales_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <div className="mis-status-footer">
            <span>Series: {series.length}</span>
            <span>
              Total Qty: {fmtAmt(graphData.totals?.sales_qty)} | Total Sales: {fmtAmt(graphData.totals?.sales_amount)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
