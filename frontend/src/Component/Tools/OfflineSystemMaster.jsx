import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../Tools.css";
import "../Setup/Setup.css";
import { exportRowsAsReport } from "./reportExport";

const API_BASE = "http://127.0.0.1:8000/api";

const EMPTY_FORM = {
  code: 0,
  location_code: 4,
  name: "",
  short_name: "",
  server_name: "",
  db_name: "",
  server_uid: "",
  server_pwd: "",
  server_mode: "",
  protocol: "",
  ip_address: "",
  prefix: "",
  active: true,
};

/**
 * Tools -> OffLine -> Offline System Master (Country-style Toolbar + OFFLINE SYSTEM Form).
 */
export default function OfflineSystemMaster({ adminId, onClose, onExit }) {
  const [rows, setRows] = useState([]);
  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCode, setSelectedCode] = useState(null);
  const [viewMode, setViewMode] = useState("list"); // "list" | "add" | "edit" | "view"
  const [showReportMenu, setShowReportMenu] = useState(false);
  const reportDropdownRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadList = useCallback(() => {
    setLoading(true);
    fetch(`${API_BASE}/tools/offline-system-master/`)
      .then((r) => r.json())
      .then((d) => {
        setRows(Array.isArray(d) ? d : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("OfflineSystemMaster list error:", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/tools/offline-system-master/lookups/`)
      .then((r) => r.json())
      .then((d) => setLocations(d.locations || []))
      .catch((err) => console.error("OfflineSystemMaster lookups error:", err));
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
    return rows.filter(
      (r) =>
        r.location_name.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.short_name.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const listingColumns = useMemo(
    () => [
      { name: "location_name", label: "LOCATION" },
      { name: "name", label: "NAME" },
      { name: "short_name", label: "SHORT NAME" },
      { name: "active", label: "ACTIVE" },
    ],
    []
  );

  const openForm = useCallback(
    (mode) => {
      setStatusMsg("");
      if (mode === "add") {
        setForm({
          ...EMPTY_FORM,
          location_code: locations[0]?.Code || 4,
        });
        setViewMode("add");
        return;
      }
      if (!selectedCode) {
        setStatusMsg("Select a row first.");
        return;
      }
      fetch(`${API_BASE}/tools/offline-system-master/${selectedCode}/`)
        .then((r) => r.json())
        .then((d) => {
          setForm({ ...EMPTY_FORM, ...d });
          setViewMode(mode);
        })
        .catch((err) => setStatusMsg(String(err)));
    },
    [selectedCode, locations]
  );

  const handleDelete = useCallback(() => {
    if (!selectedCode) {
      setStatusMsg("Select a row to delete.");
      return;
    }
    if (!window.confirm("Delete selected Offline System Master record?")) return;
    fetch(`${API_BASE}/tools/offline-system-master/${selectedCode}/`, { method: "DELETE" })
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "deleted") {
          setSelectedCode(null);
          setStatusMsg("Record deleted.");
          loadList();
        } else {
          setStatusMsg(d.error || "Delete failed.");
        }
      })
      .catch((err) => setStatusMsg(String(err)));
  }, [selectedCode, loadList]);

  const handleSave = () => {
    if (!form.name.trim()) {
      setStatusMsg("Name is required.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    const isEdit = viewMode === "edit";
    const url = isEdit
      ? `${API_BASE}/tools/offline-system-master/${form.code}/`
      : `${API_BASE}/tools/offline-system-master/`;
    fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, user_id: Number(adminId || 1) }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok) {
          setStatusMsg(isEdit ? "Offline System updated." : "Offline System created.");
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
    const textFields = [
      ["Name", "name", 50],
      ["Short Name", "short_name", 25],
      ["ServerName", "server_name", 50],
      ["DB Name", "db_name", 50],
      ["Server UID", "server_uid", 50],
      ["Server Password", "server_pwd", 50],
      ["Server Mode", "server_mode", 50],
      ["Protocol", "protocol", 50],
      ["IP Address", "ip_address", 50],
      ["Prefix", "prefix", 1],
    ];

    return (
      <div className="setup-container">
        <div className="setup-header">OFFLINE SYSTEM</div>
        <div style={{ maxWidth: 380, padding: 6 }}>
          <div className="setup-row" style={{ gridTemplateColumns: "105px 1fr" }}>
            <label>Location</label>
            <select
              className="setup-select"
              disabled={readOnly}
              value={form.location_code}
              onChange={(e) => setForm((p) => ({ ...p, location_code: Number(e.target.value) }))}
            >
              {locations.map((loc) => (
                <option key={loc.Code} value={loc.Code}>{loc.Name}</option>
              ))}
            </select>
          </div>

          {textFields.map(([lbl, key, maxLen]) => (
            <div key={key} className="setup-row" style={{ gridTemplateColumns: "105px 1fr" }}>
              <label>{lbl}</label>
              <input
                type={key === "server_pwd" ? "password" : "text"}
                className="setup-input"
                maxLength={maxLen}
                disabled={readOnly}
                value={form[key] || ""}
                onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
              />
            </div>
          ))}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
            <label className="setup-check">
              <input
                type="checkbox"
                disabled={readOnly}
                checked={Boolean(form.active)}
                onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
              />
              Active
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

          {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
        </div>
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

        <button className="erp-tb-btn" onClick={() => openForm("edit")} disabled={!selectedCode} title="Edit (F3)">
          <span className="erp-tb-icon tb-edit">💾</span>
          <span className="erp-tb-label">Edit</span>
        </button>

        <button className="erp-tb-btn" onClick={handleDelete} disabled={!selectedCode} title="Delete (F6)">
          <span className="erp-tb-icon tb-del">❌</span>
          <span className="erp-tb-label">Delete</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openForm("view")} disabled={!selectedCode} title="View (F7)">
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
                  exportRowsAsReport({ format: "html", title: "Offline SystemMas", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "csv", title: "Offline SystemMas", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "excel", title: "Offline SystemMas", columns: listingColumns, rows: filteredRows });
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
                <th className="th-data">LOCATION</th>
                <th className="th-data">NAME</th>
                <th className="th-data">SHORT NAME</th>
                <th className="th-data">ACTIVE</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => {
                const isSelected = row.code === selectedCode;
                return (
                  <tr
                    key={row.code}
                    className={`erp-row ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedCode(row.code)}
                    onDoubleClick={() => {
                      setSelectedCode(row.code);
                      openForm("edit");
                    }}
                  >
                    <td className="td-indicator">{isSelected ? "▶" : ""}</td>
                    <td className="td-num">{idx + 1}</td>
                    <td>{row.location_name}</td>
                    <td>{row.name}</td>
                    <td>{row.short_name}</td>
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
