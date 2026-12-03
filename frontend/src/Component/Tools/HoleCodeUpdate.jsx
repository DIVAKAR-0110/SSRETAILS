import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../Tools.css";
import "../Setup/Setup.css";
import { exportRowsAsReport } from "./reportExport";

const API_BASE = "http://127.0.0.1:8000/api";

const CAT_LABELS = [
  "Brand",
  "Type",
  "Style",
  "Pattern",
  "Color",
  "Hsn Code",
  "Floor",
  "Section",
  "Section Group",
  "Size Order",
];

function createEmptyDetailRow() {
  return {
    barcode: "",
    product_code: 0,
    item_category_code1: 0,
    item_category_code2: 0,
    item_category_code3: 0,
    item_category_code4: 0,
    item_category_code5: 0,
    item_category_code6: 0,
    item_category_code7: 0,
    item_category_code8: 0,
    item_category_code9: 0,
    item_category_code10: 0,
    minimum_rate: 0,
    maximum_rate: 0,
  };
}

/**
 * Tools -> Hole Code Update (Listing with Country-style toolbar + Inline Entry Grid Form).
 */
export default function HoleCodeUpdate({ adminId, onClose, onExit }) {
  const today = new Date().toISOString().slice(0, 10);
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({});
  const [search, setSearch] = useState("");
  const [selectedBarcode, setSelectedBarcode] = useState(null);
  const [viewMode, setViewMode] = useState("list"); // "list" | "add" | "edit" | "view"
  const [showReportMenu, setShowReportMenu] = useState(false);
  const reportDropdownRef = useRef(null);

  const [header, setHeader] = useState({
    entry_date: today,
    location_code: 4,
    company_code: 1,
    supplier_code: 0,
  });
  const [detailRows, setDetailRows] = useState([createEmptyDetailRow()]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadList = useCallback(() => {
    setLoading(true);
    fetch(`${API_BASE}/tools/hole-code-update/`)
      .then((r) => r.json())
      .then((d) => {
        setRows(Array.isArray(d) ? d : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("HoleCode list error:", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/tools/hole-code-update/lookups/`)
      .then((r) => r.json())
      .then((d) => setLookups(d || {}))
      .catch((err) => console.error("HoleCode lookups error:", err));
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
      { name: "barcode", label: "Manual Code" },
      { name: "company_name", label: "Company" },
      { name: "product_name", label: "Product" },
      ...CAT_LABELS.map((lbl, i) => ({ name: `item_category${i + 1}`, label: lbl })),
      { name: "minimum_rate", label: "Minimum Rate", align: "right" },
      { name: "maximum_rate", label: "Maximum Rate", align: "right" },
    ],
    []
  );

  const openForm = useCallback(
    (mode) => {
      setStatusMsg("");
      if (mode === "add") {
        setHeader({
          entry_date: today,
          location_code: lookups.locations?.[0]?.Code || 4,
          company_code: lookups.companies?.[0]?.Code || 1,
          supplier_code: 0,
        });
        setDetailRows([createEmptyDetailRow()]);
        setViewMode("add");
        return;
      }
      if (!selectedBarcode) {
        setStatusMsg("Select a row first.");
        return;
      }
      fetch(`${API_BASE}/tools/hole-code-update/${encodeURIComponent(selectedBarcode)}/`)
        .then((r) => r.json())
        .then((d) => {
          setHeader({
            entry_date: d.entry_date || today,
            location_code: d.location_code || 4,
            company_code: d.company_code || 1,
            supplier_code: d.supplier_code || 0,
          });
          setDetailRows([
            {
              barcode: d.barcode || "",
              product_code: d.product_code || 0,
              ...Object.fromEntries(
                Array.from({ length: 10 }, (_, i) => [
                  `item_category_code${i + 1}`,
                  d[`item_category_code${i + 1}`] || 0,
                ])
              ),
              minimum_rate: d.minimum_rate || 0,
              maximum_rate: d.maximum_rate || 0,
            },
          ]);
          setViewMode(mode);
        })
        .catch((err) => setStatusMsg(String(err)));
    },
    [selectedBarcode, lookups, today]
  );

  const handleSave = () => {
    const validRows = detailRows.filter((r) => r.barcode.trim() && Number(r.product_code) > 0);
    if (validRows.length === 0) {
      setStatusMsg("Enter Manual Code and select Product for at least one row.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    const isEdit = viewMode === "edit";
    const url = isEdit
      ? `${API_BASE}/tools/hole-code-update/${encodeURIComponent(validRows[0].barcode)}/`
      : `${API_BASE}/tools/hole-code-update/`;

    fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entry_date: header.entry_date,
        location_code: Number(header.location_code || 4),
        company_code: Number(header.company_code || 1),
        supplier_code: Number(header.supplier_code || 0),
        user_id: Number(adminId || 1),
        rows: validRows,
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok && d.status === "saved") {
          setStatusMsg(`Saved ${d.count || validRows.length} Hole Code row(s).`);
          setViewMode("list");
          loadList();
        } else {
          setStatusMsg(d.error || JSON.stringify(d));
        }
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleClose = useCallback(() => {
    if (viewMode !== "list") {
      setViewMode("list");
      setStatusMsg("");
      return;
    }
    if (onClose) onClose();
    else if (onExit) onExit();
  }, [viewMode, onClose, onExit]);

  useEffect(() => {
    const onKey = (e) => {
      if (viewMode !== "list") return;
      if (e.key === "F2") {
        e.preventDefault();
        openForm("add");
      } else if (e.key === "F3") {
        e.preventDefault();
        openForm("edit");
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
  }, [viewMode, openForm, loadList]);

  if (viewMode !== "list") {
    const readOnly = viewMode === "view";
    return (
      <div className="setup-container">
        <div className="setup-header">HOLE CODE UPDATE</div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 8 }}>
          <div>
            <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr" }}>
              <label>Entry Date</label>
              <input
                type="date"
                className="setup-input"
                disabled={readOnly}
                value={header.entry_date}
                onChange={(e) => setHeader((p) => ({ ...p, entry_date: e.target.value }))}
              />
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr" }}>
              <label>Location</label>
              <select
                className="setup-select"
                disabled={readOnly}
                value={header.location_code}
                onChange={(e) => setHeader((p) => ({ ...p, location_code: Number(e.target.value) }))}
              >
                {(lookups.locations || []).map((l) => (
                  <option key={l.Code} value={l.Code}>{l.Name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr" }}>
              <label>Company</label>
              <select
                className="setup-select"
                disabled={readOnly}
                value={header.company_code}
                onChange={(e) => setHeader((p) => ({ ...p, company_code: Number(e.target.value) }))}
              >
                {(lookups.companies || []).map((c) => (
                  <option key={c.Code} value={c.Code}>{c.Name}</option>
                ))}
              </select>
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr" }}>
              <label>Supplier</label>
              <select
                className="setup-select"
                disabled={readOnly}
                value={header.supplier_code}
                onChange={(e) => setHeader((p) => ({ ...p, supplier_code: Number(e.target.value) }))}
              >
                <option value={0}>-- Select Supplier --</option>
                {(lookups.suppliers || []).map((s) => (
                  <option key={s.Code} value={s.Code}>{s.Name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="setup-group">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <div className="setup-group-title" style={{ marginBottom: 0 }}>Hole Code Details</div>
            {viewMode === "add" && (
              <button
                type="button"
                className="setup-btn"
                style={{ padding: "2px 8px", fontSize: 11 }}
                onClick={() => setDetailRows((p) => [...p, createEmptyDetailRow()])}
              >
                + Add Row
              </button>
            )}
          </div>

          <div className="setup-grid-wrap" style={{ minHeight: 330, maxHeight: 430, overflowX: "auto" }}>
            <table className="setup-table" style={{ minWidth: 1650 }}>
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th style={{ minWidth: 115 }}>Manual Code</th>
                  <th style={{ minWidth: 135 }}>Product</th>
                  {CAT_LABELS.map((lbl) => (
                    <th key={lbl} style={{ minWidth: 110 }}>{lbl}</th>
                  ))}
                  <th style={{ minWidth: 95, textAlign: "right" }}>Minimum Rate</th>
                  <th style={{ minWidth: 95, textAlign: "right" }}>Maximum Rate</th>
                  {viewMode === "add" && <th style={{ width: 42 }} />}
                </tr>
              </thead>
              <tbody>
                {detailRows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td style={{ padding: 2 }}>
                      <input
                        className="setup-input"
                        maxLength={50}
                        disabled={viewMode !== "add"}
                        value={row.barcode}
                        onChange={(e) =>
                          setDetailRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, barcode: e.target.value } : r))
                          )
                        }
                      />
                    </td>
                    <td style={{ padding: 2 }}>
                      <select
                        className="setup-select"
                        disabled={readOnly}
                        value={row.product_code}
                        onChange={(e) =>
                          setDetailRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, product_code: Number(e.target.value) } : r))
                          )
                        }
                      >
                        <option value={0}>[SELECT]</option>
                        {(lookups.products || []).map((pr) => (
                          <option key={pr.Code} value={pr.Code}>{pr.Name}</option>
                        ))}
                      </select>
                    </td>
                    {CAT_LABELS.map((_, cIdx) => {
                      const k = `item_category_code${cIdx + 1}`;
                      return (
                        <td key={k} style={{ padding: 2 }}>
                          <select
                            className="setup-select"
                            disabled={readOnly}
                            value={row[k] || 0}
                            onChange={(e) =>
                              setDetailRows((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, [k]: Number(e.target.value) } : r))
                              )
                            }
                          >
                            <option value={0}>[SELECT]</option>
                            {(lookups[`category${cIdx + 1}`] || []).map((opt) => (
                              <option key={opt.Code} value={opt.Code}>{opt.Name}</option>
                            ))}
                          </select>
                        </td>
                      );
                    })}
                    <td style={{ padding: 2 }}>
                      <input
                        type="number"
                        step="0.01"
                        className="setup-input"
                        style={{ textAlign: "right" }}
                        disabled={readOnly}
                        value={row.minimum_rate}
                        onChange={(e) =>
                          setDetailRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, minimum_rate: Number(e.target.value || 0) } : r))
                          )
                        }
                      />
                    </td>
                    <td style={{ padding: 2 }}>
                      <input
                        type="number"
                        step="0.01"
                        className="setup-input"
                        style={{ textAlign: "right" }}
                        disabled={readOnly}
                        value={row.maximum_rate}
                        onChange={(e) =>
                          setDetailRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, maximum_rate: Number(e.target.value || 0) } : r))
                          )
                        }
                      />
                    </td>
                    {viewMode === "add" && (
                      <td style={{ textAlign: "center" }}>
                        {detailRows.length > 1 && (
                          <button
                            type="button"
                            className="setup-btn setup-btn-red"
                            style={{ padding: "1px 6px", fontSize: 11 }}
                            onClick={() => setDetailRows((prev) => prev.filter((_, i) => i !== idx))}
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

        <button className="erp-tb-btn" onClick={() => openForm("edit")} disabled={!selectedBarcode} title="Edit (F3)">
          <span className="erp-tb-icon tb-edit">💾</span>
          <span className="erp-tb-label">Edit</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openForm("view")} disabled={!selectedBarcode} title="View (F7)">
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
                  exportRowsAsReport({ format: "html", title: "Hole Code Listing", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "csv", title: "Hole Code Listing", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "excel", title: "Hole Code Listing", columns: listingColumns, rows: filteredRows });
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
                const isSelected = row.barcode === selectedBarcode;
                return (
                  <tr
                    key={row.barcode}
                    className={`erp-row ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedBarcode(row.barcode)}
                    onDoubleClick={() => {
                      setSelectedBarcode(row.barcode);
                      openForm("edit");
                    }}
                  >
                    <td className="td-indicator">{isSelected ? "▶" : ""}</td>
                    <td className="td-num">{idx + 1}</td>
                    {listingColumns.map((c) => (
                      <td key={c.name} style={{ textAlign: c.align || "left" }}>
                        {c.align === "right" ? Number(row[c.name] || 0).toFixed(2) : row[c.name] ?? ""}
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
          <span>Shortcut Keys =&gt; &#123;F2-&gt;Add&#125; &#123;F3-&gt;Edit&#125; &#123;F5-&gt;Refresh&#125; &#123;F7-&gt;View&#125; &#123;F8-&gt;Report&#125; &#123;Ctrl+F4 / Esc -&gt; Close&#125;</span>
        </div>
        <button className="erp-footer-close-btn" onClick={handleClose}>Close</button>
      </footer>
    </div>
  );
}
