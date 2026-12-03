import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../Tools.css";
import "./Setup.css";
import { exportRowsAsReport } from "../Tools/reportExport";

const API_BASE = "http://127.0.0.1:8000/api";

const EMPTY_DETAIL = () => ({
  particulars: "",
  char_length: 0,
  char_type: "",
  prefix: "",
});

const EMPTY_FORM = {
  code: 0,
  company_code: 0,
  location_code: 4,
  valid_from: "2025-08-02",
  valid_to: "2025-08-02",
  is_date_wise: false,
  is_month_wise: false,
  increment_type: false, // false=Variable, true=Fixed
  fixed_length: 0,
  details: [EMPTY_DETAIL()],
  date_parts: [],
};

/**
 * Setup -> Purchase -> Barcode Setup (Country-style Listing + BARCODE SETUP Add/Edit/View Form).
 */
export default function BarcodeSetup({ adminId = 1, onClose, onExit }) {
  const [rows, setRows] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [lookups, setLookups] = useState({
    companies: [],
    locations: [],
    date_part_types: ["DAY", "MONTH", "YEAR"],
    char_types: ["0", "ALPHA", "NUMERIC"],
  });
  const [viewMode, setViewMode] = useState("list"); // "list" | "add" | "edit" | "view"
  const [form, setForm] = useState(EMPTY_FORM);
  const [searchText, setSearchText] = useState("");
  const [showReportMenu, setShowReportMenu] = useState(false);
  const reportDropdownRef = useRef(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchRows = useCallback(() => {
    setLoading(true);
    fetch(`${API_BASE}/setup/barcode-setup/`)
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d) ? d : [];
        setRows(list);
        setLoading(false);
      })
      .catch((err) => {
        console.error("BarcodeSetup load error:", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchRows();
    fetch(`${API_BASE}/setup/barcode-setup/lookups/`)
      .then((r) => r.json())
      .then((d) => setLookups((prev) => ({ ...prev, ...d })))
      .catch((err) => console.error("BarcodeSetup lookups error:", err));
  }, [fetchRows]);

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
    const q = searchText.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.company_name} ${r.location_name} ${r.valid_from} ${r.valid_to}`.toLowerCase().includes(q)
    );
  }, [rows, searchText]);

  const listingColumns = useMemo(
    () => [
      { name: "company_name", label: "COMPANY NAME" },
      { name: "valid_from", label: "VALID FROM" },
      { name: "valid_to", label: "VALID TO" },
      { name: "fixed_length", label: "FIXED LENGTH", align: "right" },
      { name: "location_name", label: "LOCATION" },
    ],
    []
  );

  const openRecord = useCallback(
    (mode) => {
      setStatusMsg("");
      if (mode === "add") {
        setForm({
          ...EMPTY_FORM,
          location_code: lookups.locations[0]?.Code ?? 4,
          details: [EMPTY_DETAIL()],
        });
        setViewMode("add");
        return;
      }
      if (!selectedId) {
        setStatusMsg("Select a row first.");
        return;
      }
      fetch(`${API_BASE}/setup/barcode-setup/${selectedId}/`)
        .then((r) => r.json())
        .then((d) => {
          setForm({
            ...EMPTY_FORM,
            ...d,
            details: d.details?.length ? d.details : [EMPTY_DETAIL()],
            date_parts: d.date_parts || [],
          });
          setViewMode(mode);
        })
        .catch((err) => setStatusMsg(String(err)));
    },
    [selectedId, lookups.locations]
  );

  const handleDelete = useCallback(() => {
    if (!selectedId) {
      setStatusMsg("Select a row to delete.");
      return;
    }
    if (!window.confirm("Delete selected Barcode Setup record?")) return;
    fetch(`${API_BASE}/setup/barcode-setup/${selectedId}/`, { method: "DELETE" })
      .then(() => {
        setSelectedId(null);
        setStatusMsg("Deleted Barcode Setup.");
        fetchRows();
      })
      .catch((err) => setStatusMsg(String(err)));
  }, [selectedId, fetchRows]);

  const totalCombinationWidth = useMemo(
    () => form.details.reduce((sum, d) => sum + Number(d.char_length || 0), 0),
    [form.details]
  );

  const barcodeTemplatePreview = useMemo(() => {
    const valid = form.details.filter((d) => (d.particulars || "").trim());
    if (valid.length === 0) return "SAMPLE";
    return valid
      .map((d) => {
        const part = (d.particulars || "").toUpperCase();
        if (part === "PREFIX") return d.prefix || "GA";
        if (part === "CODE") return "1";
        if (part === "DATE") return "02";
        if (part === "MONTH") return "08";
        if (part === "YEAR") return "25";
        return d.prefix || "X";
      })
      .join("");
  }, [form.details]);

  const handleSave = () => {
    if (!form.company_code) {
      setStatusMsg("Select a Company.");
      return;
    }
    const cleanDetails = form.details.filter((d) => (d.particulars || "").trim());
    if (cleanDetails.length === 0) {
      setStatusMsg("Add at least one Combination row.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    const isEdit = viewMode === "edit";
    const url = isEdit
      ? `${API_BASE}/setup/barcode-setup/${form.code}/`
      : `${API_BASE}/setup/barcode-setup/`;
    fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        fixed_length: totalCombinationWidth || form.fixed_length || 0,
        details: cleanDetails,
        user_id: Number(adminId || 1),
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "saved") {
          setViewMode("list");
          setStatusMsg("Saved Barcode Setup.");
          fetchRows();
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
    if (onExit) onExit();
    else if (onClose) onClose();
  }, [viewMode, onExit, onClose]);

  useEffect(() => {
    const onKey = (e) => {
      if (viewMode !== "list") return;
      if (e.key === "F2") {
        e.preventDefault();
        openRecord("add");
      } else if (e.key === "F3") {
        e.preventDefault();
        openRecord("edit");
      } else if (e.key === "F6") {
        e.preventDefault();
        handleDelete();
      } else if (e.key === "F5") {
        e.preventDefault();
        fetchRows();
      } else if (e.key === "F7") {
        e.preventDefault();
        openRecord("view");
      } else if (e.key === "F8") {
        e.preventDefault();
        setShowReportMenu((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewMode, openRecord, handleDelete, fetchRows]);

  if (viewMode !== "list") {
    const readOnly = viewMode === "view";
    return (
      <div className="setup-container">
        <div className="setup-group">
          <div className="setup-group-title">BARCODE SETUP</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
            <div>
              <div className="setup-row" style={{ gridTemplateColumns: "85px 220px" }}>
                <label>From Date</label>
                <input
                  type="date"
                  className="setup-input"
                  disabled={readOnly}
                  value={form.valid_from || ""}
                  onChange={(e) => setForm((p) => ({ ...p, valid_from: e.target.value }))}
                />
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "85px 220px" }}>
                <label>To Date</label>
                <input
                  type="date"
                  className="setup-input"
                  disabled={readOnly}
                  value={form.valid_to || ""}
                  onChange={(e) => setForm((p) => ({ ...p, valid_to: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <div className="setup-row" style={{ gridTemplateColumns: "80px 1fr" }}>
                <label>Location</label>
                <select
                  className="setup-select"
                  disabled={readOnly}
                  value={form.location_code}
                  onChange={(e) => setForm((p) => ({ ...p, location_code: Number(e.target.value) }))}
                >
                  {lookups.locations.map((l) => (
                    <option key={l.Code} value={l.Code}>{l.Name}</option>
                  ))}
                </select>
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "80px 1fr" }}>
                <label>Company</label>
                <select
                  className="setup-select"
                  disabled={readOnly}
                  value={form.company_code}
                  onChange={(e) => setForm((p) => ({ ...p, company_code: Number(e.target.value) }))}
                >
                  <option value={0}>[SELECT]</option>
                  {lookups.companies.map((c) => (
                    <option key={c.Code} value={c.Code}>{c.Name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="setup-group">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <div className="setup-group-title" style={{ marginBottom: 0 }}>CHOOSE COMBINATION</div>
            {!readOnly && (
              <button
                type="button"
                className="setup-btn"
                style={{ padding: "2px 8px", fontSize: 11 }}
                onClick={() => setForm((p) => ({ ...p, details: [...p.details, EMPTY_DETAIL()] }))}
              >
                + Add Row
              </button>
            )}
          </div>

          <div className="setup-grid-wrap" style={{ minHeight: 230, maxHeight: 310 }}>
            <table className="setup-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th>Combination</th>
                  <th style={{ width: 140, textAlign: "right" }}>Width</th>
                  <th>Character Type</th>
                  <th>Prefix</th>
                  {!readOnly && <th style={{ width: 36 }} />}
                </tr>
              </thead>
              <tbody>
                {form.details.map((row, idx) => (
                  <tr key={idx}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td style={{ padding: 2 }}>
                      <select
                        className="setup-select"
                        disabled={readOnly}
                        value={(row.particulars || "").toUpperCase()}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            details: p.details.map((d, i) => (i === idx ? { ...d, particulars: e.target.value } : d)),
                          }))
                        }
                      >
                        <option value="">[SELECT]</option>
                        <option value="PREFIX">Prefix</option>
                        <option value="CODE">Code</option>
                        <option value="DATE">Date</option>
                        <option value="MONTH">Month</option>
                        <option value="YEAR">Year</option>
                      </select>
                    </td>
                    <td style={{ padding: 2 }}>
                      <input
                        type="number"
                        className="setup-input"
                        style={{ textAlign: "right" }}
                        disabled={readOnly}
                        value={row.char_length || 0}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            details: p.details.map((d, i) =>
                              i === idx ? { ...d, char_length: Number(e.target.value || 0) } : d
                            ),
                          }))
                        }
                      />
                    </td>
                    <td style={{ padding: 2 }}>
                      <select
                        className="setup-select"
                        disabled={readOnly}
                        value={row.char_type || ""}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            details: p.details.map((d, i) => (i === idx ? { ...d, char_type: e.target.value } : d)),
                          }))
                        }
                      >
                        <option value="">""</option>
                        {lookups.char_types.map((ct) => (
                          <option key={ct} value={ct}>{ct === "0" ? "" : ct}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: 2 }}>
                      <input
                        className="setup-input"
                        maxLength={25}
                        disabled={readOnly}
                        value={row.prefix || ""}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            details: p.details.map((d, i) => (i === idx ? { ...d, prefix: e.target.value } : d)),
                          }))
                        }
                      />
                    </td>
                    {!readOnly && (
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
              <tfoot>
                <tr style={{ background: "#ede9dc", fontWeight: 600 }}>
                  <td colSpan={2} style={{ textAlign: "right" }}>Total Width:</td>
                  <td style={{ textAlign: "right" }}>{totalCombinationWidth}</td>
                  <td colSpan={readOnly ? 2 : 3} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          <div className="setup-group" style={{ marginBottom: 0 }}>
            <div className="setup-group-title">BARCODE LENGTH</div>
            <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
              <label>Length</label>
              <input
                type="number"
                readOnly
                className="setup-input"
                style={{ textAlign: "right", background: "#ede9dc" }}
                value={totalCombinationWidth}
              />
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
              <label>Length Type</label>
              <div style={{ display: "flex", gap: 18 }}>
                <label className="setup-check">
                  <input
                    type="radio"
                    name="bcLenType"
                    disabled={readOnly}
                    checked={!form.increment_type}
                    onChange={() => setForm((p) => ({ ...p, increment_type: false }))}
                  />
                  Variable
                </label>
                <label className="setup-check">
                  <input
                    type="radio"
                    name="bcLenType"
                    disabled={readOnly}
                    checked={Boolean(form.increment_type)}
                    onChange={() => setForm((p) => ({ ...p, increment_type: true }))}
                  />
                  Fixed
                </label>
              </div>
            </div>
          </div>

          <div className="setup-group" style={{ marginBottom: 0 }}>
            <div className="setup-group-title">REFRESH TYPE</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 4 }}>
              <label className="setup-check">
                <input
                  type="checkbox"
                  disabled={readOnly}
                  checked={Boolean(form.is_date_wise)}
                  onChange={(e) => setForm((p) => ({ ...p, is_date_wise: e.target.checked }))}
                />
                DATEWISE
              </label>
              <label className="setup-check">
                <input
                  type="checkbox"
                  disabled={readOnly}
                  checked={Boolean(form.is_month_wise)}
                  onChange={(e) => setForm((p) => ({ ...p, is_month_wise: e.target.checked }))}
                />
                MONTHWISE
              </label>
            </div>
          </div>

          <div className="setup-group" style={{ marginBottom: 0 }}>
            <div className="setup-group-title">BARCODE TEMPLATE</div>
            <div style={{ fontSize: 15, fontWeight: 700, padding: "12px 6px", letterSpacing: 1 }}>
              {barcodeTemplatePreview}
            </div>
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
        <button className="erp-tb-btn" onClick={() => openRecord("add")} title="Add (F2)">
          <span className="erp-tb-icon tb-add">⭐</span>
          <span className="erp-tb-label">Add</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openRecord("edit")} disabled={!selectedId} title="Edit (F3)">
          <span className="erp-tb-icon tb-edit">💾</span>
          <span className="erp-tb-label">Edit</span>
        </button>

        <button className="erp-tb-btn" onClick={handleDelete} disabled={!selectedId} title="Delete (F6)">
          <span className="erp-tb-icon tb-del">❌</span>
          <span className="erp-tb-label">Delete</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openRecord("view")} disabled={!selectedId} title="View (F7)">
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
                  exportRowsAsReport({ format: "html", title: "Barcode Setup", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "csv", title: "Barcode Setup", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "excel", title: "Barcode Setup", columns: listingColumns, rows: filteredRows });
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

        <button className="erp-tb-btn" onClick={fetchRows} title="Refresh (F5)">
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
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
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
                      openRecord("edit");
                    }}
                  >
                    <td className="td-indicator">{isSelected ? "▶" : ""}</td>
                    <td className="td-num">{idx + 1}</td>
                    <td>{row.company_name}</td>
                    <td>{row.valid_from}</td>
                    <td>{row.valid_to}</td>
                    <td style={{ textAlign: "right" }}>{row.fixed_length}</td>
                    <td>{row.location_name}</td>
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
