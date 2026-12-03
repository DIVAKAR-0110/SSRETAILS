import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../Tools.css";
import "./Setup.css";
import { exportRowsAsReport } from "../Tools/reportExport";

const API_BASE = "http://127.0.0.1:8000/api/setup/user-rights";

const EMPTY_FORM = {
  id: null,
  name: "",
  shortname: "",
  editing_no_of_days: 0,
  access_time_from_str: "00:00:00",
  access_time_to_str: "23:59:59",
  default_page: "",
  sales_less_cost_in_pur: false,
  sales_less_cost_in_sales: false,
  profit_from_cost: false,
  allow_sales_discount: false,
  desc_edit: false,
  old_bill_cancel: false,
  stock_verification: false,
  report_column_change: false,
  allow_all_user: false,
  apply_to_users: false,
  system_restrict: false,
  allow_change_location: false,
  approved: false,
  display_company_form: false,
  change_emp_rights: false,
  allow_view_actual_sales: false,
  allow_view_cost: false,
  allow_multi_systems: false,
  active: true,
  allow_lock_date: false,
  is_admin: false,
  no_of_systems: 0,
  location_code: 4,
};

function parseRightsCode(str = "") {
  const s = (str || "").toUpperCase();
  const hasM = s.includes("M") || (s.includes("A") && s.includes("E") && s.includes("V") && s.includes("C"));
  return {
    all: hasM,
    A: hasM || s.includes("A"),
    E: hasM || s.includes("E"),
    V: hasM || s.includes("V"),
    C: hasM || s.includes("C"),
  };
}

function encodeRightsCode(flags) {
  let res = "";
  if (flags.A) res += "A";
  if (flags.E) res += "E";
  if (flags.V) res += "V";
  if (flags.C) res += "C";
  return res;
}

/**
 * Setup -> General -> User Rights (Country-style Listing + Full WinForms USER RIGHTS Form).
 */
export default function UserRights({ adminId = 1, onExit, onClose }) {
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({
    companies: [],
    mac_systems: [],
    default_screens: [],
    menu_tree: [],
  });
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [viewMode, setViewMode] = useState("list"); // "list" | "add" | "edit" | "view"
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [rightsMap, setRightsMap] = useState({}); // { menu_name: { all, A, E, V, C } }
  const [expandedNodes, setExpandedNodes] = useState({ Master: false, Transaction: false });
  const [selectedMacs, setSelectedMacs] = useState([]); // macids
  const [showReportMenu, setShowReportMenu] = useState(false);
  const reportDropdownRef = useRef(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadList = useCallback(() => {
    setLoading(true);
    fetch(`${API_BASE}/`)
      .then((r) => r.json())
      .then((d) => {
        setRows(Array.isArray(d) ? d : d.results || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("UserRights list error:", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/lookups/`)
      .then((r) => r.json())
      .then((d) =>
        setLookups({
          companies: d.companies || [],
          mac_systems: d.mac_systems || [],
          default_screens: d.default_screens || [],
          menu_tree: d.menu_tree || [],
        })
      )
      .catch((err) => console.error("UserRights lookups error:", err));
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
      { name: "name", label: "USER GROUP" },
      { name: "shortname", label: "SHORT NAME" },
      { name: "editing_no_of_days", label: "EDIT DAYS", align: "right" },
      { name: "is_admin", label: "IS ADMIN" },
      { name: "active", label: "ACTIVE" },
    ],
    []
  );

  const openForm = useCallback(
    (mode) => {
      setStatusMsg("");
      if (mode === "add") {
        setForm({ ...EMPTY_FORM });
        setSelectedCompanies([]);
        setRightsMap({});
        setSelectedMacs([]);
        setViewMode("add");
        return;
      }
      if (!selectedId) {
        setStatusMsg("Select a row first.");
        return;
      }
      fetch(`${API_BASE}/${selectedId}/`)
        .then((r) => r.json())
        .then((d) => {
          setForm({ ...EMPTY_FORM, ...d });
          setSelectedCompanies(d.company_codes || []);
          const nextMap = {};
          (d.rights_items || []).forEach((it) => {
            nextMap[it.menu_name] = parseRightsCode(it.rights);
          });
          setRightsMap(nextMap);
          setSelectedMacs((d.mac_items || []).map((m) => m.macid));
          setViewMode(mode);
        })
        .catch((err) => setStatusMsg(String(err)));
    },
    [selectedId]
  );

  const handleDelete = useCallback(() => {
    if (!selectedId) {
      setStatusMsg("Select a row to delete.");
      return;
    }
    if (!window.confirm("Delete selected User Group?")) return;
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

  const handleParentToggle = (section, checked) => {
    setRightsMap((prev) => {
      const next = { ...prev, [section.menu_name]: { all: checked, A: checked, E: checked, V: checked, C: checked } };
      (section.children || []).forEach((ch) => {
        next[ch.menu_name] = { all: checked, A: checked, E: checked, V: checked, C: checked };
      });
      return next;
    });
  };

  const handleChildCellToggle = (menuName, col, checked) => {
    setRightsMap((prev) => {
      const cur = prev[menuName] || { all: false, A: false, E: false, V: false, C: false };
      let updated;
      if (col === "all") {
        updated = { all: checked, A: checked, E: checked, V: checked, C: checked };
      } else {
        updated = { ...cur, [col]: checked };
        updated.all = updated.A && updated.E && updated.V && updated.C;
      }
      return { ...prev, [menuName]: updated };
    });
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      setStatusMsg("User Group name is required.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    const isEdit = viewMode === "edit";
    const url = isEdit ? `${API_BASE}/${form.id}/` : `${API_BASE}/`;

    const rightsItems = [];
    lookups.menu_tree.forEach((sec) => {
      const secFlags = rightsMap[sec.menu_name];
      if (secFlags?.all) {
        rightsItems.push({ menu_name: sec.menu_name, rights: "M" });
      }
      (sec.children || []).forEach((ch) => {
        const cf = rightsMap[ch.menu_name];
        const code = cf ? encodeRightsCode(cf) : "";
        if (code) rightsItems.push({ menu_name: ch.menu_name, rights: code });
      });
    });

    const macItems = lookups.mac_systems
      .filter((m) => selectedMacs.includes(m.macid))
      .map((m) => ({ macid: m.macid, system_name: m.system_name }));

    fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        admin_id: Number(adminId || 1),
        company_codes: selectedCompanies,
        rights_items: rightsItems,
        mac_items: macItems,
      }),
    })
      .then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e))))
      .then(() => {
        setStatusMsg(isEdit ? "User Rights updated." : "User Rights created.");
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
    const renderCheck = (label, key, disabledExtra = false) => (
      <label className="setup-check">
        <input
          type="checkbox"
          disabled={readOnly || disabledExtra}
          checked={Boolean(form[key])}
          onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.checked }))}
        />
        {label}
      </label>
    );

    return (
      <div className="setup-container">
        <div className="setup-header">USER RIGHTS</div>

        {/* Header Strip */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 8 }}>
          <div>
            <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr" }}>
              <label>User Group</label>
              <input
                className="setup-input"
                maxLength={50}
                disabled={readOnly}
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr", alignItems: "start" }}>
              <label>Company</label>
              <div
                style={{
                  border: "1px solid #999",
                  background: "#fff",
                  height: 76,
                  overflowY: "auto",
                  padding: 2,
                }}
              >
                {lookups.companies.map((c) => {
                  const checked = selectedCompanies.includes(c.Code);
                  return (
                    <label
                      key={c.Code}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "2px 6px",
                        background: checked ? "#2866c7" : "transparent",
                        color: checked ? "#fff" : "#111",
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        disabled={readOnly}
                        checked={checked}
                        onChange={(e) =>
                          setSelectedCompanies((prev) =>
                            e.target.checked ? [...prev, c.Code] : prev.filter((id) => id !== c.Code)
                          )
                        }
                      />
                      <span>{c.Name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <div className="setup-row" style={{ gridTemplateColumns: "110px 1fr" }}>
              <label>Edit, No of Days</label>
              <input
                type="number"
                className="setup-input"
                style={{ textAlign: "right" }}
                disabled={readOnly}
                value={form.editing_no_of_days}
                onChange={(e) => setForm((p) => ({ ...p, editing_no_of_days: Number(e.target.value || 0) }))}
              />
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "110px 1fr" }}>
              <label>Access Time From</label>
              <input
                type="time"
                step="1"
                className="setup-input"
                disabled={readOnly}
                value={form.access_time_from_str}
                onChange={(e) => setForm((p) => ({ ...p, access_time_from_str: e.target.value }))}
              />
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "110px 1fr" }}>
              <label>Access Time To</label>
              <input
                type="time"
                step="1"
                className="setup-input"
                disabled={readOnly}
                value={form.access_time_to_str}
                onChange={(e) => setForm((p) => ({ ...p, access_time_to_str: e.target.value }))}
              />
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "110px 1fr" }}>
              <label>Default Screen</label>
              <select
                className="setup-select"
                disabled={readOnly}
                value={form.default_page || ""}
                onChange={(e) => setForm((p) => ({ ...p, default_page: e.target.value }))}
              >
                {lookups.default_screens.map((sc) => (
                  <option key={sc} value={sc}>{sc}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Permission Checkboxes Section */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 8 }}>
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "145px 1fr", gap: 8, marginBottom: 8 }}>
              <div className="setup-group" style={{ marginBottom: 0 }}>
                <div className="setup-group-title">Purchase</div>
                {renderCheck("Sales < Cost", "sales_less_cost_in_pur")}
              </div>

              <div className="setup-group" style={{ marginBottom: 0 }}>
                <div className="setup-group-title">Sales</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {renderCheck("Sales < Cost", "sales_less_cost_in_sales")}
                  {renderCheck("Desc Edit", "desc_edit")}
                  {renderCheck("Profit From Cost", "profit_from_cost")}
                  {renderCheck("Old Bill Cancel", "old_bill_cancel")}
                  {renderCheck("Sales Discount", "allow_sales_discount")}
                  {renderCheck("Stock Verification", "stock_verification")}
                </div>
              </div>
            </div>

            <div className="setup-group" style={{ marginBottom: 0 }}>
              <div className="setup-group-title">Report</div>
              <div style={{ display: "flex", gap: 36 }}>
                {renderCheck("Column Changing", "report_column_change")}
                {renderCheck("All User", "allow_all_user")}
              </div>
            </div>
          </div>

          <div className="setup-group" style={{ marginBottom: 0 }}>
            <div className="setup-group-title">General</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
              {renderCheck("Apply to Users", "apply_to_users")}
              {renderCheck("Change Employee Rights", "change_emp_rights")}
              {renderCheck("Active", "active")}

              {renderCheck("Sys Wise Restrict", "system_restrict")}
              {renderCheck("Allow View Actual Sales", "allow_view_actual_sales")}
              {renderCheck("Lock Date", "allow_lock_date")}

              {renderCheck("Change Location", "allow_change_location")}
              {renderCheck("Allow View Cost", "allow_view_cost")}
              {renderCheck("Is Admin", "is_admin")}

              {renderCheck("Approved", "approved")}
              {renderCheck("Allow Multi System", "allow_multi_systems")}
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <label style={{ fontSize: 11 }}>No of Sys.</label>
                <input
                  type="number"
                  className="setup-input"
                  style={{ width: 65, textAlign: "right" }}
                  disabled={readOnly || !form.allow_multi_systems}
                  value={form.no_of_systems}
                  onChange={(e) => setForm((p) => ({ ...p, no_of_systems: Number(e.target.value || 0) }))}
                />
              </div>
            </div>
            <div style={{ marginTop: 6 }}>
              {renderCheck("Display Account Company Selection Form", "display_company_form")}
            </div>
          </div>
        </div>

        {/* Select User Rights & MAC Details */}
        <div style={{ display: "grid", gridTemplateColumns: "1.65fr 1fr", gap: 12 }}>
          <div className="setup-group" style={{ marginBottom: 0 }}>
            <div className="setup-group-title">Select User Rights</div>
            <div className="setup-grid-wrap" style={{ height: 225 }}>
              <table className="setup-table">
                <thead>
                  <tr>
                    <th style={{ width: 28 }} />
                    <th>Particulars</th>
                    <th style={{ width: 45, textAlign: "center" }}>All</th>
                    <th style={{ width: 45, textAlign: "center" }}>Add</th>
                    <th style={{ width: 45, textAlign: "center" }}>Edit</th>
                    <th style={{ width: 45, textAlign: "center" }}>View</th>
                    <th style={{ width: 55, textAlign: "center" }}>Cancel</th>
                  </tr>
                </thead>
                <tbody>
                  {lookups.menu_tree.map((sec) => {
                    const secFlags = rightsMap[sec.menu_name] || { all: false };
                    const isExpanded = Boolean(expandedNodes[sec.key]);
                    return (
                      <React.Fragment key={sec.menu_name}>
                        <tr style={{ background: "#f4f2ec", fontWeight: 600 }}>
                          <td
                            style={{ textAlign: "center", cursor: "pointer" }}
                            onClick={() => setExpandedNodes((p) => ({ ...p, [sec.key]: !p[sec.key] }))}
                          >
                            {isExpanded ? "−" : "+"}
                          </td>
                          <td>{sec.label}</td>
                          <td style={{ textAlign: "center" }}>
                            <input
                              type="checkbox"
                              disabled={readOnly}
                              checked={Boolean(secFlags.all)}
                              onChange={(e) => handleParentToggle(sec, e.target.checked)}
                            />
                          </td>
                          <td colSpan={4} />
                        </tr>
                        {isExpanded &&
                          (sec.children || []).map((ch) => {
                            const cf = rightsMap[ch.menu_name] || { all: false, A: false, E: false, V: false, C: false };
                            return (
                              <tr key={ch.menu_name}>
                                <td />
                                <td style={{ paddingLeft: 20 }}>{ch.label}</td>
                                {["all", "A", "E", "V", "C"].map((col) => (
                                  <td key={col} style={{ textAlign: "center" }}>
                                    <input
                                      type="checkbox"
                                      disabled={readOnly}
                                      checked={Boolean(cf[col])}
                                      onChange={(e) => handleChildCellToggle(ch.menu_name, col, e.target.checked)}
                                    />
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="setup-group" style={{ marginBottom: 0 }}>
            <div className="setup-group-title">MAC Details</div>
            <div className="setup-grid-wrap" style={{ height: 225 }}>
              <table className="setup-table">
                <thead>
                  <tr>
                    <th style={{ width: 28 }}>#</th>
                    <th>MACID</th>
                    <th>System Name</th>
                    <th style={{ width: 55, textAlign: "center" }}>Select</th>
                  </tr>
                </thead>
                <tbody>
                  {lookups.mac_systems.map((m, idx) => (
                    <tr key={m.macid}>
                      <td className="setup-row-num">{idx + 1}</td>
                      <td>{m.macid}</td>
                      <td>{m.system_name}</td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          disabled={readOnly}
                          checked={selectedMacs.includes(m.macid)}
                          onChange={(e) =>
                            setSelectedMacs((prev) =>
                              e.target.checked ? [...prev, m.macid] : prev.filter((id) => id !== m.macid)
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                  {lookups.mac_systems.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: "center", color: "#888", padding: 16 }}>
                        No MAC entries registered.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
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
        <button className="erp-tb-btn" onClick={() => openForm("add")} title="Add (F2)">
          <span className="erp-tb-icon tb-add">⭐</span>
          <span className="erp-tb-label">Add</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openForm("edit")} disabled={!selectedId} title="Edit (F3)">
          <span className="erp-tb-icon tb-edit">💾</span>
          <span className="erp-tb-label">Edit</span>
        </button>

        <button className="erp-tb-btn" onClick={handleDelete} disabled={!selectedId} title="Delete (F6)">
          <span className="erp-tb-icon tb-del">❌</span>
          <span className="erp-tb-label">Delete</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openForm("view")} disabled={!selectedId} title="View (F7)">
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
                  exportRowsAsReport({ format: "html", title: "User Rights", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "csv", title: "User Rights", columns: listingColumns, rows: filteredRows });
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
                  exportRowsAsReport({ format: "excel", title: "User Rights", columns: listingColumns, rows: filteredRows });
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
                    <td>{row.name}</td>
                    <td>{row.shortname}</td>
                    <td style={{ textAlign: "right" }}>{row.editing_no_of_days}</td>
                    <td className="td-center">
                      <input type="checkbox" readOnly checked={Boolean(row.is_admin)} tabIndex={-1} className="erp-grid-checkbox" />
                    </td>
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
