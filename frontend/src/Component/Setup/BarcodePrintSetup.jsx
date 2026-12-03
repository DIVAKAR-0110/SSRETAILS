import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../Tools.css";
import "./Setup.css";
import { exportRowsAsReport } from "../Tools/reportExport";

const API_BASE = "http://127.0.0.1:8000/api";

const EMPTY_DETAIL = (acrossCode = 1, order = 1) => ({
  across_code: acrossCode,
  prefix_content: "",
  particulars: "",
  suffix_content: "",
  entry_order_id: order,
  encrypt: false,
  round_off: "",
  decimal_place: true,
  max_length: 0,
});

const EMPTY_FORM = {
  code: 0,
  name: "",
  print_type: false, // false=Printer, true=Port
  no_of_copies: 1,
  across: 1,
  seperator: "",
  qty_prefix: "",
  qty_suffix: "",
  qty_length: 0,
  header_content: "",
  footer_content: "",
  header_content1: "",
  footer_content1: "",
  active: false,
  details: [EMPTY_DETAIL(1, 1)],
  append_details: [],
};

/**
 * Setup -> Purchase -> Barcode Print & Barcode Print Old (Country Listing + Full Across Tabs Form).
 */
export default function BarcodePrintSetup({
  adminId = 1,
  apiSubPath = "barcode-print",
  isOld = false,
  onClose,
  onExit,
}) {
  const [rows, setRows] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [lookups, setLookups] = useState({
    fields: ["BarCode", "ProductName", "ItemName", "ItemCategory10", "SDRate", "SalesRate", "MRP", "DesignNo"],
    alignments: ["LEFT", "CENTER", "RIGHT"],
    round_off_options: ["", "N", "U", "L"],
  });
  const [viewMode, setViewMode] = useState("list"); // "list" | "add" | "edit" | "view"
  const [form, setForm] = useState(EMPTY_FORM);
  const [activeAcross, setActiveAcross] = useState(1);
  const [appendTargetIdx, setAppendTargetIdx] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [showReportMenu, setShowReportMenu] = useState(false);
  const reportDropdownRef = useRef(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchRows = useCallback(() => {
    setLoading(true);
    fetch(`${API_BASE}/setup/${apiSubPath}/`)
      .then((r) => r.json())
      .then((d) => {
        setRows(Array.isArray(d) ? d : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(`${apiSubPath} load error:`, err);
        setLoading(false);
      });
  }, [apiSubPath]);

  useEffect(() => {
    fetchRows();
    fetch(`${API_BASE}/setup/${apiSubPath}/lookups/`)
      .then((r) => r.json())
      .then((d) => setLookups((prev) => ({ ...prev, ...d })))
      .catch((err) => console.error(`${apiSubPath} lookups error:`, err));
  }, [apiSubPath, fetchRows]);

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
    return rows.filter((r) => `${r.name} ${r.seperator}`.toLowerCase().includes(q));
  }, [rows, searchText]);

  const listingColumns = useMemo(
    () => [
      { name: "name", label: "NAME" },
      { name: "print_type", label: "PRINTTYPE" },
      { name: "no_of_copies", label: "NOOFCOPIES", align: "right" },
      { name: "across", label: "ACROSS", align: "right" },
      { name: "seperator", label: "SEPERATOR" },
      { name: "active", label: "ACTIVE" },
    ],
    []
  );

  const openRecord = useCallback(
    (mode) => {
      setStatusMsg("");
      if (mode === "add") {
        setForm({ ...EMPTY_FORM, details: [EMPTY_DETAIL(1, 1)], append_details: [] });
        setActiveAcross(1);
        setViewMode("add");
        return;
      }
      if (!selectedId) {
        setStatusMsg("Select a row first.");
        return;
      }
      fetch(`${API_BASE}/setup/${apiSubPath}/${selectedId}/`)
        .then((r) => r.json())
        .then((d) => {
          setForm({
            ...EMPTY_FORM,
            ...d,
            details: d.details?.length ? d.details : [EMPTY_DETAIL(1, 1)],
            append_details: d.append_details || [],
          });
          setActiveAcross(1);
          setViewMode(mode);
        })
        .catch((err) => setStatusMsg(String(err)));
    },
    [selectedId, apiSubPath]
  );

  const handleDelete = useCallback(() => {
    if (!selectedId) {
      setStatusMsg("Select a row to delete.");
      return;
    }
    if (!window.confirm("Delete selected Barcode Print template?")) return;
    fetch(`${API_BASE}/setup/${apiSubPath}/${selectedId}/`, { method: "DELETE" })
      .then(() => {
        setSelectedId(null);
        setStatusMsg("Deleted Barcode Print template.");
        fetchRows();
      })
      .catch((err) => setStatusMsg(String(err)));
  }, [selectedId, apiSubPath, fetchRows]);

  const acrossTabs = useMemo(() => {
    const count = Math.max(1, Number(form.across || 1));
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [form.across]);

  const currentAcrossDetails = useMemo(
    () =>
      form.details
        .map((row, idx) => ({ row, origIdx: idx }))
        .filter(({ row }) => Number(row.across_code || 1) === activeAcross),
    [form.details, activeAcross]
  );

  const handleSave = () => {
    if (!form.name.trim()) {
      setStatusMsg("Setup Name is required.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    const isEdit = viewMode === "edit";
    const url = isEdit
      ? `${API_BASE}/setup/${apiSubPath}/${form.code}/`
      : `${API_BASE}/setup/${apiSubPath}/`;
    fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, user_id: Number(adminId || 1) }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "saved") {
          setViewMode("list");
          setStatusMsg("Saved Barcode Print template.");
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
          <div className="setup-group-title">BarCode Print Setup</div>

          {/* Header Metadata */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 16, marginBottom: 8 }}>
            <div>
              <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
                <label>Setup Name</label>
                <input
                  className="setup-input"
                  maxLength={50}
                  disabled={readOnly}
                  value={form.name || ""}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
                <label>Copies</label>
                <input
                  type="number"
                  min={1}
                  className="setup-input"
                  style={{ textAlign: "right" }}
                  disabled={readOnly}
                  value={form.no_of_copies}
                  onChange={(e) => setForm((p) => ({ ...p, no_of_copies: Number(e.target.value || 1) }))}
                />
              </div>
            </div>

            <div>
              <div className="setup-row" style={{ gridTemplateColumns: "80px 1fr" }}>
                <label>Print Type</label>
                <div style={{ display: "flex", gap: 40, border: "1px solid #d4cfc4", padding: "2px 8px" }}>
                  <label className="setup-check">
                    <input
                      type="radio"
                      name="bpType"
                      disabled={readOnly}
                      checked={!form.print_type}
                      onChange={() => setForm((p) => ({ ...p, print_type: false }))}
                    />
                    Printer
                  </label>
                  <label className="setup-check">
                    <input
                      type="radio"
                      name="bpType"
                      disabled={readOnly}
                      checked={Boolean(form.print_type)}
                      onChange={() => setForm((p) => ({ ...p, print_type: true }))}
                    />
                    Port
                  </label>
                </div>
              </div>

              <div className="setup-row" style={{ gridTemplateColumns: "80px 1fr 75px 1fr" }}>
                <label>Across</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="setup-input"
                  style={{ textAlign: "right" }}
                  disabled={readOnly}
                  value={form.across}
                  onChange={(e) => {
                    const n = Math.max(1, Number(e.target.value || 1));
                    setForm((p) => ({ ...p, across: n }));
                    if (activeAcross > n) setActiveAcross(n);
                  }}
                />
                <label>Separator</label>
                <input
                  className="setup-input"
                  maxLength={10}
                  disabled={readOnly}
                  value={form.seperator || ""}
                  onChange={(e) => setForm((p) => ({ ...p, seperator: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Header Content (1 box for new, 2 side-by-side Header + Header 1 for Old) */}
          {isOld ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 8 }}>
              <div className="setup-row" style={{ gridTemplateColumns: "65px 1fr", alignItems: "start" }}>
                <label>Header</label>
                <textarea
                  rows={4}
                  className="setup-input"
                  style={{ height: "auto", padding: 6, fontFamily: "monospace", fontSize: 12 }}
                  disabled={readOnly}
                  value={form.header_content || ""}
                  onChange={(e) => setForm((p) => ({ ...p, header_content: e.target.value }))}
                />
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "65px 1fr", alignItems: "start" }}>
                <label>Header 1</label>
                <textarea
                  rows={4}
                  className="setup-input"
                  style={{ height: "auto", padding: 6, fontFamily: "monospace", fontSize: 12 }}
                  disabled={readOnly}
                  value={form.header_content1 || ""}
                  onChange={(e) => setForm((p) => ({ ...p, header_content1: e.target.value }))}
                />
              </div>
            </div>
          ) : (
            <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr", alignItems: "start", marginBottom: 8 }}>
              <label>Header</label>
              <textarea
                rows={4}
                className="setup-input"
                style={{ height: "auto", padding: 6, fontFamily: "monospace", fontSize: 12 }}
                disabled={readOnly}
                value={form.header_content || ""}
                onChange={(e) => setForm((p) => ({ ...p, header_content: e.target.value }))}
              />
            </div>
          )}

          {/* ACROSS Tabs & Detail Grid */}
          <div style={{ border: "1px solid #b5b0a4", padding: 6, background: "#f7f5f0", marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #b5b0a4", marginBottom: 6 }}>
              <div style={{ display: "flex", gap: 4 }}>
                {acrossTabs.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setActiveAcross(n)}
                    style={{
                      padding: "3px 12px",
                      fontSize: 11,
                      cursor: "pointer",
                      border: "1px solid #b5b0a4",
                      borderBottom: activeAcross === n ? "1px solid #fff" : "1px solid #b5b0a4",
                      background: activeAcross === n ? "#fff" : "#ece8dc",
                      fontWeight: activeAcross === n ? 700 : 400,
                      marginBottom: -1,
                    }}
                  >
                    ACROSS {n}
                  </button>
                ))}
              </div>
              {!readOnly && (
                <button
                  type="button"
                  className="setup-btn"
                  style={{ padding: "2px 8px", fontSize: 11, marginBottom: 3 }}
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      details: [...p.details, EMPTY_DETAIL(activeAcross, p.details.length + 1)],
                    }))
                  }
                >
                  + Add Row
                </button>
              )}
            </div>

            <div className="setup-grid-wrap" style={{ minHeight: 170, maxHeight: 230 }}>
              <table className="setup-table">
                <thead>
                  <tr>
                    <th style={{ width: 32 }}>#</th>
                    <th>Prefix</th>
                    <th>Particulars</th>
                    <th>Suffix</th>
                    <th style={{ width: 65, textAlign: "center" }}>Encrypt</th>
                    <th style={{ width: 80 }}>RoundOff</th>
                    <th style={{ width: 90, textAlign: "center" }}>Decimal Place</th>
                    <th style={{ width: 85, textAlign: "right" }}>MaxLength</th>
                    <th style={{ width: 65, textAlign: "center" }}>Append</th>
                    {!readOnly && <th style={{ width: 34 }} />}
                  </tr>
                </thead>
                <tbody>
                  {currentAcrossDetails.map(({ row, origIdx }, dispIdx) => (
                    <tr key={origIdx}>
                      <td className="setup-row-num">{dispIdx + 1}</td>
                      <td style={{ padding: 2 }}>
                        <input
                          className="setup-input"
                          disabled={readOnly}
                          value={row.prefix_content || ""}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              details: p.details.map((r, i) => (i === origIdx ? { ...r, prefix_content: e.target.value } : r)),
                            }))
                          }
                        />
                      </td>
                      <td style={{ padding: 2 }}>
                        <select
                          className="setup-select"
                          disabled={readOnly}
                          value={row.particulars || ""}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              details: p.details.map((r, i) => (i === origIdx ? { ...r, particulars: e.target.value } : r)),
                            }))
                          }
                        >
                          <option value="">-- Select --</option>
                          {lookups.fields.map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: 2 }}>
                        <input
                          className="setup-input"
                          disabled={readOnly}
                          value={row.suffix_content || ""}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              details: p.details.map((r, i) => (i === origIdx ? { ...r, suffix_content: e.target.value } : r)),
                            }))
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          disabled={readOnly}
                          checked={Boolean(row.encrypt)}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              details: p.details.map((r, i) => (i === origIdx ? { ...r, encrypt: e.target.checked } : r)),
                            }))
                          }
                        />
                      </td>
                      <td style={{ padding: 2 }}>
                        <select
                          className="setup-select"
                          disabled={readOnly}
                          value={row.round_off || ""}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              details: p.details.map((r, i) => (i === origIdx ? { ...r, round_off: e.target.value } : r)),
                            }))
                          }
                        >
                          {lookups.round_off_options.map((ro) => (
                            <option key={ro} value={ro}>{ro}</option>
                          ))}
                        </select>
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          disabled={readOnly}
                          checked={Boolean(row.decimal_place)}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              details: p.details.map((r, i) => (i === origIdx ? { ...r, decimal_place: e.target.checked } : r)),
                            }))
                          }
                        />
                      </td>
                      <td style={{ padding: 2 }}>
                        <input
                          type="number"
                          className="setup-input"
                          style={{ textAlign: "right" }}
                          disabled={readOnly}
                          value={row.max_length || 0}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              details: p.details.map((r, i) => (i === origIdx ? { ...r, max_length: Number(e.target.value || 0) } : r)),
                            }))
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          className="setup-btn"
                          style={{ padding: "1px 10px" }}
                          onClick={() => setAppendTargetIdx(origIdx)}
                        >
                          ...
                        </button>
                      </td>
                      {!readOnly && (
                        <td style={{ textAlign: "center" }}>
                          <button
                            type="button"
                            className="setup-btn setup-btn-red"
                            style={{ padding: "1px 6px", fontSize: 11 }}
                            onClick={() =>
                              setForm((p) => ({ ...p, details: p.details.filter((_, i) => i !== origIdx) }))
                            }
                          >
                            ×
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {currentAcrossDetails.length === 0 && (
                    <tr>
                      <td colSpan={readOnly ? 9 : 10} style={{ textAlign: "center", color: "#888", padding: 14 }}>
                        No rows for ACROSS {activeAcross}. Click &quot;+ Add Row&quot;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Qty Row for Old Barcode Print (Images 5 & 6) */}
          {isOld && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 180px 1fr", gap: 10, marginBottom: 8 }}>
              <div className="setup-row" style={{ gridTemplateColumns: "65px 1fr" }}>
                <label>Qty Prefix</label>
                <input
                  className="setup-input"
                  disabled={readOnly}
                  value={form.qty_prefix || ""}
                  onChange={(e) => setForm((p) => ({ ...p, qty_prefix: e.target.value }))}
                />
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "70px 1fr" }}>
                <label>Qty Length</label>
                <input
                  type="number"
                  className="setup-input"
                  style={{ textAlign: "right" }}
                  disabled={readOnly}
                  value={form.qty_length || 0}
                  onChange={(e) => setForm((p) => ({ ...p, qty_length: Number(e.target.value || 0) }))}
                />
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "65px 1fr" }}>
                <label>Qty suffix</label>
                <input
                  className="setup-input"
                  disabled={readOnly}
                  value={form.qty_suffix || ""}
                  onChange={(e) => setForm((p) => ({ ...p, qty_suffix: e.target.value }))}
                />
              </div>
            </div>
          )}

          {/* Footer Content */}
          {isOld ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="setup-row" style={{ gridTemplateColumns: "65px 1fr", alignItems: "start" }}>
                <label>Footer</label>
                <textarea
                  rows={3}
                  className="setup-input"
                  style={{ height: "auto", padding: 6, fontFamily: "monospace", fontSize: 12 }}
                  disabled={readOnly}
                  value={form.footer_content || ""}
                  onChange={(e) => setForm((p) => ({ ...p, footer_content: e.target.value }))}
                />
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "65px 1fr", alignItems: "start" }}>
                <label>Footer 1</label>
                <textarea
                  rows={3}
                  className="setup-input"
                  style={{ height: "auto", padding: 6, fontFamily: "monospace", fontSize: 12 }}
                  disabled={readOnly}
                  value={form.footer_content1 || ""}
                  onChange={(e) => setForm((p) => ({ ...p, footer_content1: e.target.value }))}
                />
              </div>
            </div>
          ) : (
            <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr", alignItems: "start" }}>
              <label>Footer</label>
              <textarea
                rows={3}
                className="setup-input"
                style={{ height: "auto", padding: 6, fontFamily: "monospace", fontSize: 12 }}
                disabled={readOnly}
                value={form.footer_content || ""}
                onChange={(e) => setForm((p) => ({ ...p, footer_content: e.target.value }))}
              />
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
            <label className="setup-check">
              <input
                type="checkbox"
                disabled={readOnly}
                checked={Boolean(form.active)}
                onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
              />
              ACTIVE
            </label>

            <div className="setup-btn-bar">
              {!readOnly && (
                <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
                  {loading ? "Saving..." : "OK"}
                </button>
              )}
              <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>
        </div>

        {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}

        {appendTargetIdx !== null && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1200,
            }}
          >
            <div className="setup-container" style={{ width: 420 }}>
              <div className="setup-header">APPEND FIELD OPTIONS (Row {appendTargetIdx + 1})</div>
              <p style={{ fontSize: 12, margin: "8px 0" }}>
                Append details configured: {form.append_details.length} rule(s).
              </p>
              <div className="setup-btn-bar" style={{ justifyContent: "flex-end" }}>
                <button type="button" className="setup-btn" onClick={() => setAppendTargetIdx(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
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
                  exportRowsAsReport({ format: "html", title: "Barcode Print Setup", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "csv", title: "Barcode Print Setup", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "excel", title: "Barcode Print Setup", columns: listingColumns, rows: filteredRows });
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
                    <td>{row.name}</td>
                    <td className="td-center">
                      <input type="checkbox" readOnly checked={Boolean(row.print_type)} tabIndex={-1} className="erp-grid-checkbox" />
                    </td>
                    <td style={{ textAlign: "right" }}>{row.no_of_copies}</td>
                    <td style={{ textAlign: "right" }}>{row.across}</td>
                    <td>{row.seperator}</td>
                    <td className="td-center">
                      <input type="checkbox" readOnly checked={Boolean(row.active)} tabIndex={-1} className="erp-grid-checkbox" />
                    </td>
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
