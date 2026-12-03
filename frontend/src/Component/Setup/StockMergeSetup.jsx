import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../Tools.css";
import "./Setup.css";
import { exportRowsAsReport } from "../Tools/reportExport";

const API_BASE = "http://127.0.0.1:8000/api/setup/stock-merge-setup";

function createEmptyDetRow() {
  return {
    table_name: "",
    saved_order: 0,
    condition_table: "",
    join_table: "",
    condition_column: "",
    join_column: "",
    join_table_condition: "",
  };
}

const EMPTY_FORM = {
  id: null,
  location_code: 4,
  table_name: "",
  actual_col: "",
  mapped_col: "",
  condition: "",
  having_det_table: 0,
  date_based: 0,
  details: [createEmptyDetRow()],
};

/**
 * Setup -> General -> Stock Merge Setup (Country-style Listing + STOCK MERGE Add/Edit/View Form).
 */
export default function StockMergeSetup({ onExit, onClose }) {
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ locations: [], tables: [] });
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [viewMode, setViewMode] = useState("list"); // "list" | "add" | "edit" | "view"
  const [form, setForm] = useState(EMPTY_FORM);
  const [showReportMenu, setShowReportMenu] = useState(false);
  const reportDropdownRef = useRef(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadList = useCallback(() => {
    setLoading(true);
    fetch(`${API_BASE}/`)
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d) ? d : d.results || [];
        setRows(list);
        setLoading(false);
      })
      .catch((err) => {
        console.error("StockMerge list error:", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/lookups/`)
      .then((r) => r.json())
      .then((d) => setLookups({ locations: d.locations || [], tables: d.tables || [] }))
      .catch((err) => console.error("StockMerge lookups error:", err));
    loadList();
  }, [loadList]);

  useEffect(() => {
    const onOutside = (e) => {
      if (reportDropdownRef.current && !reportDropdownRef.current.contains(e.target)) {
        setShowReportMenu(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => Object.values(r).some((v) => String(v ?? "").toLowerCase().includes(q)));
  }, [rows, search]);

  const listingColumns = useMemo(
    () => [
      { name: "table_name", label: "TABLENAME" },
      { name: "actual_col", label: "ActualCol" },
      { name: "mapped_col", label: "MappedCol" },
      { name: "date_based", label: "DateBased", align: "right" },
      { name: "having_det_table", label: "HavingDetTable", align: "right" },
      { name: "condition", label: "Condition" },
      { name: "location_code", label: "LocationCode", align: "right" },
    ],
    []
  );

  const openForm = useCallback(
    (mode) => {
      setStatusMsg("");
      if (mode === "add") {
        setForm({
          ...EMPTY_FORM,
          location_code: lookups.locations?.[0]?.Code || 4,
          details: [createEmptyDetRow()],
        });
        setViewMode("add");
        return;
      }
      if (selectedId === null || selectedId === undefined) {
        setStatusMsg("Select a row first.");
        return;
      }
      fetch(`${API_BASE}/${selectedId}/`)
        .then((r) => r.json())
        .then((d) => {
          setForm({
            ...EMPTY_FORM,
            ...d,
            details: d.details?.length ? d.details : [createEmptyDetRow()],
          });
          setViewMode(mode);
        })
        .catch((err) => setStatusMsg(String(err)));
    },
    [selectedId, lookups.locations]
  );

  const handleDelete = useCallback(() => {
    if (selectedId === null || selectedId === undefined) {
      setStatusMsg("Select a row to delete.");
      return;
    }
    if (!window.confirm("Delete selected Stock Merge Setup?")) return;
    fetch(`${API_BASE}/${selectedId}/`, { method: "DELETE" })
      .then((r) => {
        if (r.ok) {
          setSelectedId(null);
          setStatusMsg("Record deleted.");
          loadList();
        } else {
          setStatusMsg("Delete failed.");
        }
      })
      .catch((err) => setStatusMsg(String(err)));
  }, [selectedId, loadList]);

  const handleTableSelect = (tblName) => {
    setForm((p) => ({ ...p, table_name: tblName }));
    if (viewMode === "add" && tblName && !form.actual_col) {
      fetch(`${API_BASE}/table_columns/?table_name=${encodeURIComponent(tblName)}`)
        .then((r) => r.json())
        .then((d) => {
          const joined = (d.columns || []).join(",");
          if (joined) {
            setForm((p) => ({
              ...p,
              actual_col: p.actual_col || joined.slice(0, 1000),
              mapped_col: p.mapped_col || joined.slice(0, 1000),
            }));
          }
        })
        .catch(() => {});
    }
  };

  const handleSave = () => {
    if (!form.table_name.trim()) {
      setStatusMsg("Table Name is required.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    const isEdit = viewMode === "edit";
    const url = isEdit ? `${API_BASE}/${form.id}/` : `${API_BASE}/`;
    const cleanDetails = form.having_det_table
      ? form.details.filter((r) => r.table_name.trim())
      : [];

    fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: Number(form.location_code || 1),
        table_name: form.table_name.trim(),
        actual_col: form.actual_col || "",
        mapped_col: form.mapped_col || "",
        condition: form.condition || "",
        having_det_table: form.having_det_table ? 1 : 0,
        date_based: form.date_based ? 1 : 0,
        details: cleanDetails,
      }),
    })
      .then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e))))
      .then(() => {
        setStatusMsg(isEdit ? "Stock Merge Setup updated." : "Stock Merge Setup created.");
        setViewMode("list");
        loadList();
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(typeof err === "string" ? err : JSON.stringify(err));
        setLoading(false);
      });
  };

  const handleClose = useCallback(() => {
    if (viewMode !== "list") {
      setViewMode("list");
      setStatusMsg("");
      return;
    }
    if (onExit) onExit();
    else if (onClose) onClose();
  }, [viewMode, onExit, onClose]);

  useEffect(() => {
    const onKey = (e) => {
      if (viewMode !== "list") return;
      if (e.key === "F2") {
        e.preventDefault();
        openForm("add");
      } else if (e.key === "F3") {
        e.preventDefault();
        openForm("edit");
      } else if (e.key === "F6") {
        e.preventDefault();
        handleDelete();
      } else if (e.key === "F5") {
        e.preventDefault();
        loadList();
      } else if (e.key === "F7") {
        e.preventDefault();
        openForm("view");
      } else if (e.key === "F8") {
        e.preventDefault();
        setShowReportMenu((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewMode, openForm, handleDelete, loadList]);

  if (viewMode !== "list") {
    const readOnly = viewMode === "view";
    return (
      <div className="setup-container">
        <div className="setup-group">
          <div className="setup-group-title">Stock Merge Setup</div>

          <div className="setup-row" style={{ gridTemplateColumns: "105px 1fr" }}>
            <label>Location</label>
            <select
              className="setup-select"
              disabled={readOnly}
              value={form.location_code}
              onChange={(e) => setForm((p) => ({ ...p, location_code: Number(e.target.value) }))}
            >
              {lookups.locations.map((loc) => (
                <option key={loc.Code} value={loc.Code}>{loc.Name}</option>
              ))}
            </select>
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "105px 1fr" }}>
            <label>Table Name</label>
            <select
              className="setup-select"
              disabled={readOnly}
              value={form.table_name}
              onChange={(e) => handleTableSelect(e.target.value)}
            >
              <option value="">-- Select Table --</option>
              {lookups.tables.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "105px 1fr" }}>
            <label>Actual Column</label>
            <input
              className="setup-input"
              maxLength={1000}
              disabled={readOnly}
              value={form.actual_col || ""}
              onChange={(e) => setForm((p) => ({ ...p, actual_col: e.target.value }))}
            />
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "105px 1fr" }}>
            <label>Mapped Column</label>
            <input
              className="setup-input"
              maxLength={1000}
              disabled={readOnly}
              value={form.mapped_col || ""}
              onChange={(e) => setForm((p) => ({ ...p, mapped_col: e.target.value }))}
            />
          </div>

          <div className="setup-row" style={{ gridTemplateColumns: "105px 1fr" }}>
            <label>Condition</label>
            <input
              className="setup-input"
              maxLength={100}
              disabled={readOnly}
              value={form.condition || ""}
              onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))}
            />
          </div>

          <div style={{ display: "flex", gap: 36, alignItems: "center", margin: "6px 0 8px" }}>
            <label className="setup-check">
              <input
                type="checkbox"
                disabled={readOnly}
                checked={Boolean(form.having_det_table)}
                onChange={(e) => setForm((p) => ({ ...p, having_det_table: e.target.checked ? 1 : 0 }))}
              />
              Having Det Table
            </label>
            <label className="setup-check">
              <input
                type="checkbox"
                disabled={readOnly}
                checked={Boolean(form.date_based)}
                onChange={(e) => setForm((p) => ({ ...p, date_based: e.target.checked ? 1 : 0 }))}
              />
              Date Based
            </label>
            {Boolean(form.having_det_table) && !readOnly && (
              <button
                type="button"
                className="setup-btn"
                style={{ padding: "2px 8px", fontSize: 11, marginLeft: "auto" }}
                onClick={() => setForm((p) => ({ ...p, details: [...p.details, createEmptyDetRow()] }))}
              >
                + Add Detail Row
              </button>
            )}
          </div>

          <div className="setup-grid-wrap" style={{ minHeight: 230, maxHeight: 320, overflowX: "auto" }}>
            <table className="setup-table" style={{ minWidth: 960 }}>
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th>Table Name</th>
                  <th style={{ width: 95, textAlign: "right" }}>Saved Order</th>
                  <th>Condition Table</th>
                  <th>Join Table</th>
                  <th>Condition Column</th>
                  <th>Join Column</th>
                  <th>Join Table Condition</th>
                  {!readOnly && Boolean(form.having_det_table) && <th style={{ width: 36 }} />}
                </tr>
              </thead>
              <tbody>
                {form.details.map((row, idx) => (
                  <tr key={idx}>
                    <td className="setup-row-num">{idx + 1}</td>
                    {[
                      ["table_name", "text", 100],
                      ["saved_order", "number", 10],
                      ["condition_table", "text", 1000],
                      ["join_table", "text", 1000],
                      ["condition_column", "text", 1000],
                      ["join_column", "text", 1000],
                      ["join_table_condition", "text", 1000],
                    ].map(([k, tp, maxLen]) => (
                      <td key={k} style={{ padding: 2 }}>
                        <input
                          type={tp}
                          maxLength={maxLen}
                          disabled={readOnly || !form.having_det_table}
                          className="setup-input"
                          style={{ textAlign: tp === "number" ? "right" : "left" }}
                          value={row[k] ?? ""}
                          onChange={(e) => {
                            const val = tp === "number" ? Number(e.target.value || 0) : e.target.value;
                            setForm((p) => ({
                              ...p,
                              details: p.details.map((r, i) => (i === idx ? { ...r, [k]: val } : r)),
                            }));
                          }}
                        />
                      </td>
                    ))}
                    {!readOnly && Boolean(form.having_det_table) && (
                      <td style={{ textAlign: "center" }}>
                        {form.details.length > 1 && (
                          <button
                            type="button"
                            className="setup-btn setup-btn-red"
                            style={{ padding: "1px 6px", fontSize: 11 }}
                            onClick={() =>
                              setForm((p) => ({ ...p, details: p.details.filter((_, i) => i !== idx) }))
                            }
                          >
                            ×
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 10 }}>
          {!readOnly && (
            <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
              {loading ? "Saving..." : "OK"}
            </button>
          )}
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>

        {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
      </div>
    );
  }

  return (
    <div className="erp-tools-container">
      <div className="erp-toolbar">
        <button className="erp-tb-btn" onClick={() => openForm("add")} title="Add (F2)">
          <span className="erp-tb-icon tb-add">⭐</span>
          <span className="erp-tb-label">Add</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openForm("edit")} disabled={selectedId === null} title="Edit (F3)">
          <span className="erp-tb-icon tb-edit">💾</span>
          <span className="erp-tb-label">Edit</span>
        </button>

        <button className="erp-tb-btn" onClick={handleDelete} disabled={selectedId === null} title="Delete (F6)">
          <span className="erp-tb-icon tb-del">❌</span>
          <span className="erp-tb-label">Delete</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openForm("view")} disabled={selectedId === null} title="View (F7)">
          <span className="erp-tb-icon tb-view">👁️</span>
          <span className="erp-tb-label">View</span>
        </button>

        <div className="erp-tb-dropdown-wrap" ref={reportDropdownRef}>
          <button
            type="button"
            className={`erp-tb-btn ${showReportMenu ? "active" : ""}`}
            onClick={() => setShowReportMenu((p) => !p)}
            disabled={!filteredRows.length}
            title="Report Options (F8)"
          >
            <span className="erp-tb-icon tb-report">📋</span>
            <span className="erp-tb-label">Report ▾</span>
          </button>
          {showReportMenu && (
            <div className="erp-report-dropdown">
              <div className="erp-report-header">Download / View Format</div>
              <button
                type="button"
                className="erp-report-item"
                onClick={() => {
                  setShowReportMenu(false);
                  exportRowsAsReport({ format: "html", title: "STOCK MERGE", columns: listingColumns, rows: filteredRows });
                }}
              >
                <span className="erp-report-icon">🌐</span>
                <div className="erp-report-item-text">
                  <strong>HTML View</strong>
                  <span>Formatted printable document (.html)</span>
                </div>
              </button>
              <button
                type="button"
                className="erp-report-item"
                onClick={() => {
                  setShowReportMenu(false);
                  exportRowsAsReport({ format: "csv", title: "STOCK MERGE", columns: listingColumns, rows: filteredRows });
                }}
              >
                <span className="erp-report-icon">🗂️</span>
                <div className="erp-report-item-text">
                  <strong>Grid View</strong>
                  <span>Data grid records (.csv)</span>
                </div>
              </button>
              <button
                type="button"
                className="erp-report-item"
                onClick={() => {
                  setShowReportMenu(false);
                  exportRowsAsReport({ format: "excel", title: "STOCK MERGE", columns: listingColumns, rows: filteredRows });
                }}
              >
                <span className="erp-report-icon">📊</span>
                <div className="erp-report-item-text">
                  <strong>Excel View</strong>
                  <span>Microsoft Excel spreadsheet (.xls)</span>
                </div>
              </button>
            </div>
          )}
        </div>

        <button className="erp-tb-btn" onClick={loadList} title="Refresh (F5)">
          <span className="erp-tb-icon tb-refresh">🔄</span>
          <span className="erp-tb-label">Refresh</span>
        </button>

        <button className="erp-tb-btn" onClick={handleClose} title="Exit (Ctrl+F4)">
          <span className="erp-tb-icon tb-exit">🚪</span>
          <span className="erp-tb-label">Exit</span>
        </button>
      </div>

      {statusMsg && <div className="erp-status-msg">{statusMsg}</div>}

      <div className="erp-grid-header-row">
        <span className="erp-group-hint">Drag a column header here to group by that column</span>
        <div className="erp-search-box">
          <input
            type="text"
            placeholder="Search in records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="erp-grid-wrapper">
        {loading ? (
          <div className="erp-grid-state">Loading records...</div>
        ) : filteredRows.length === 0 ? (
          <div className="erp-grid-state">No records found.</div>
        ) : (
          <table className="erp-grid">
            <thead>
              <tr>
                <th className="th-indicator"></th>
                <th className="th-num">#</th>
                {listingColumns.map((c) => (
                  <th key={c.name} className="th-data">{c.label.toUpperCase()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => {
                const isSelected = row.id === selectedId;
                return (
                  <tr
                    key={row.id}
                    className={`erp-row ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedId(row.id)}
                    onDoubleClick={() => {
                      setSelectedId(row.id);
                      openForm("edit");
                    }}
                  >
                    <td className="td-indicator">{isSelected ? "▶" : ""}</td>
                    <td className="td-num">{idx + 1}</td>
                    {listingColumns.map((c) => (
                      <td key={c.name} style={{ textAlign: c.align || "left" }}>
                        {row[c.name] ?? ""}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <footer className="erp-footer-bar">
        <div className="erp-shortcuts">
          <span className="erp-info-icon">ℹ️</span>
          <span>Shortcut Keys =&gt; &#123;F2-&gt;Add&#125; &#123;F3-&gt;Edit&#125; &#123;F6-&gt;Delete&#125; &#123;F5-&gt;Refresh&#125; &#123;F7-&gt;View&#125; &#123;F8-&gt;Report&#125; &#123;Ctrl+F4 / Esc -&gt; Close&#125;</span>
        </div>
        <button className="erp-footer-close-btn" onClick={handleClose}>Close</button>
      </footer>
    </div>
  );
}
