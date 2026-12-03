import React, { useCallback, useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

const EMPTY_SCHEME = {
  code: 0,
  name: "",
  short_name: "",
  valid_from: "2025-07-01",
  valid_to: "2026-03-31",
  scheme_type: 1,
  qty_base_type: 1,
  happy_hours_type: 1,
  from_time: "00:00",
  to_time: "23:59",
  allowed_days: "",
  applied_type: "State",
  allow_impose_discount: false,
  active: true,
  areas: [{ entry_type: "STATE", entry_type_code: 0 }],
  payment_mode_codes: [],
  discount_details: [],
  qty_base_details: [],
};

/**
 * Setup -> Sales -> Scheme Definition Listing & editor modal.
 */
export default function SchemeDefinition({ adminId = 1, onClose, onExit }) {
  const [rows, setRows] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [lookups, setLookups] = useState({ states: [], products: [], payment_modes: [], applied_types: ["State", "City", "Location"] });
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState(EMPTY_SCHEME);
  const [searchText, setSearchText] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const fetchRows = useCallback(() => {
    fetch(`${API_BASE}/setup/scheme-definition/`)
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d) ? d : [];
        setRows(list);
        if (list.length > 0 && !selectedId) setSelectedId(list[0].id);
      })
      .catch((err) => console.error("Scheme list error:", err));
  }, [selectedId]);

  useEffect(() => {
    fetchRows();
    fetch(`${API_BASE}/setup/scheme-definition/lookups/`)
      .then((r) => r.json())
      .then((d) => setLookups((p) => ({ ...p, ...d })))
      .catch((err) => console.error("Scheme lookups error:", err));
  }, [fetchRows]);

  const openRecord = (mode) => {
    if (mode === "add") {
      setForm(EMPTY_SCHEME);
      setModalMode("add");
      return;
    }
    if (!selectedId) return;
    fetch(`${API_BASE}/setup/scheme-definition/${selectedId}/`)
      .then((r) => r.json())
      .then((d) => {
        setForm({ ...EMPTY_SCHEME, ...d });
        setModalMode(mode);
      })
      .catch((err) => setStatusMsg(String(err)));
  };

  const handleDelete = () => {
    if (!selectedId || !window.confirm("Delete selected Scheme?")) return;
    fetch(`${API_BASE}/setup/scheme-definition/${selectedId}/`, { method: "DELETE" })
      .then(() => {
        setSelectedId(null);
        setStatusMsg("Deleted Scheme");
        fetchRows();
      })
      .catch((err) => setStatusMsg(String(err)));
  };

  const handleSave = (e) => {
    e.preventDefault();
    const isEdit = modalMode === "edit";
    const url = isEdit
      ? `${API_BASE}/setup/scheme-definition/${form.code}/`
      : `${API_BASE}/setup/scheme-definition/`;
    fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, user_id: Number(adminId || 1) }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "saved") {
          setModalMode(null);
          setStatusMsg("Saved Scheme Definition");
          fetchRows();
        } else {
          setStatusMsg(d.error || JSON.stringify(d));
        }
      })
      .catch((err) => setStatusMsg(String(err)));
  };

  const handleExit = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  const filtered = rows.filter((r) =>
    `${r.name} ${r.short_name}`.toLowerCase().includes(searchText.toLowerCase())
  );

  const updateSub = (key, idx, field, val) => {
    setForm((p) => ({
      ...p,
      [key]: p[key].map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  return (
    <div className="setup-container" style={{ justifyContent: "space-between" }}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "4px 6px",
            background: "#efeae0",
            border: "1px solid #cfc6b4",
            marginBottom: 6,
          }}
        >
          <div className="setup-btn-bar">
            <button type="button" className="setup-btn" onClick={() => openRecord("add")}>Add</button>
            <button type="button" className="setup-btn" disabled={!selectedId} onClick={() => openRecord("edit")}>Edit</button>
            <button type="button" className="setup-btn setup-btn-red" disabled={!selectedId} onClick={handleDelete}>Delete</button>
            <button type="button" className="setup-btn" disabled={!selectedId} onClick={() => openRecord("view")}>View</button>
            <button type="button" className="setup-btn" onClick={fetchRows}>Refresh</button>
            <button type="button" className="setup-btn setup-btn-red" onClick={handleExit}>Exit</button>
          </div>
          <input
            className="setup-input"
            style={{ width: 220 }}
            placeholder="Filter Scheme..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>

        <div className="setup-grid-wrap">
          <table className="setup-table">
            <thead>
              <tr>
                <th style={{ width: 32 }}>#</th>
                <th>NAME</th>
                <th style={{ width: 220 }}>SHORTNAME</th>
                <th style={{ width: 120 }}>VALID FROM</th>
                <th style={{ width: 120 }}>VALID TO</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, idx) => (
                <tr
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  onDoubleClick={() => {
                    setSelectedId(r.id);
                    openRecord("edit");
                  }}
                  style={{
                    cursor: "pointer",
                    backgroundColor: selectedId === r.id ? "#316ac5" : "#fff",
                    color: selectedId === r.id ? "#fff" : "#222",
                  }}
                >
                  <td className="setup-row-num" style={{ color: "#333" }}>{idx + 1}</td>
                  <td>{r.name}</td>
                  <td>{r.short_name}</td>
                  <td>{r.valid_from}</td>
                  <td>{r.valid_to}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div
        style={{
          marginTop: 6,
          padding: "5px 8px",
          background: "#fffcd6",
          border: "1px solid #d5cebf",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontWeight: 600 }}>
          Shortcut Keys =&gt; {"{F2->Add}"} {"{F3->Edit}"} {"{F6->Delete}"} {"{F5->Refresh}"} {"{F7-View}"} {"{Ctrl+F4 -> Close}"}
        </span>
        <span className="setup-status-msg">{statusMsg}</span>
      </div>

      {modalMode && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <form
            onSubmit={handleSave}
            style={{
              width: 820,
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#f7f4ed",
              border: "2px solid #8f8776",
              padding: 12,
            }}
          >
            <div className="setup-header">SCHEME DEFINITION ({modalMode.toUpperCase()})</div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 14px", marginBottom: 10 }}>
              <div className="setup-row">
                <label>Name</label>
                <input className="setup-input" required maxLength={50} disabled={modalMode === "view"} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="setup-row">
                <label>Short Name</label>
                <input className="setup-input" required maxLength={25} disabled={modalMode === "view"} value={form.short_name} onChange={(e) => setForm({ ...form, short_name: e.target.value })} />
              </div>
              <div className="setup-row">
                <label>Valid From</label>
                <input type="date" className="setup-input" required disabled={modalMode === "view"} value={form.valid_from} onChange={(e) => setForm({ ...form, valid_from: e.target.value })} />
              </div>
              <div className="setup-row">
                <label>Valid To</label>
                <input type="date" className="setup-input" required disabled={modalMode === "view"} value={form.valid_to} onChange={(e) => setForm({ ...form, valid_to: e.target.value })} />
              </div>
              <div className="setup-row">
                <label>Applied Type</label>
                <select className="setup-select" disabled={modalMode === "view"} value={form.applied_type} onChange={(e) => setForm({ ...form, applied_type: e.target.value })}>
                  {lookups.applied_types.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <label className="setup-check">
                  <input type="checkbox" disabled={modalMode === "view"} checked={Boolean(form.allow_impose_discount)} onChange={(e) => setForm({ ...form, allow_impose_discount: e.target.checked })} />
                  Allow Impose Discount
                </label>
                <label className="setup-check">
                  <input type="checkbox" disabled={modalMode === "view"} checked={Boolean(form.active)} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                  Active
                </label>
              </div>
            </div>

            <div className="setup-group">
              <div className="setup-group-title">Qty Base Slabs</div>
              {modalMode !== "view" && (
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}>
                  <button
                    type="button"
                    className="setup-btn"
                    style={{ height: 21 }}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        qty_base_details: [
                          ...p.qty_base_details,
                          { buy_item_qty: 2, offer_item_qty: 1, product_code: 0, item_category_code1: 0, discount_per: 0, discount_amount: 0, sales_rate: 0, range_from: 0, range_to: 0, above_qty: 0 },
                        ],
                      }))
                    }
                  >
                    + Add Qty Slab
                  </button>
                </div>
              )}
              <table className="setup-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th style={{ width: 90 }}>Buy Qty</th>
                    <th style={{ width: 90 }}>Offer Qty</th>
                    <th style={{ width: 85 }}>Disc %</th>
                    <th style={{ width: 95 }}>Disc Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {form.qty_base_details.map((q, idx) => (
                    <tr key={idx}>
                      <td>
                        <select className="setup-select" disabled={modalMode === "view"} value={q.product_code} onChange={(e) => updateSub("qty_base_details", idx, "product_code", Number(e.target.value))}>
                          <option value={0}>ALL</option>
                          {lookups.products.map((p) => (
                            <option key={p.Code} value={p.Code}>{p.Name}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input type="number" className="setup-input" disabled={modalMode === "view"} value={q.buy_item_qty} onChange={(e) => updateSub("qty_base_details", idx, "buy_item_qty", Number(e.target.value || 0))} />
                      </td>
                      <td>
                        <input type="number" className="setup-input" disabled={modalMode === "view"} value={q.offer_item_qty} onChange={(e) => updateSub("qty_base_details", idx, "offer_item_qty", Number(e.target.value || 0))} />
                      </td>
                      <td>
                        <input type="number" className="setup-input" disabled={modalMode === "view"} value={q.discount_per} onChange={(e) => updateSub("qty_base_details", idx, "discount_per", Number(e.target.value || 0))} />
                      </td>
                      <td>
                        <input type="number" className="setup-input" disabled={modalMode === "view"} value={q.discount_amount} onChange={(e) => updateSub("qty_base_details", idx, "discount_amount", Number(e.target.value || 0))} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="setup-btn-bar" style={{ justifyContent: "flex-end" }}>
              {modalMode !== "view" && (
                <button type="submit" className="setup-btn setup-btn-green">Save</button>
              )}
              <button type="button" className="setup-btn setup-btn-red" onClick={() => setModalMode(null)}>
                Close
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
