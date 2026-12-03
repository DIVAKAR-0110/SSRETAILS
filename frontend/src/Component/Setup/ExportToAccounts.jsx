import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

const MODULE_CARDS = [
  ["purchase", "PURCHASE", "Purchase"],
  ["purchase_return", "PURCHASE RETURN", "Purchase Return"],
  ["cr_dr_purchase", "CRDIT / DEBIT - PURCHASE", "Credit / Debit Note - Purchase"],
  ["cr_dr_sales", "CREDIT / DEBIT - SALES", "Credit / Debit Note - Sales"],
  ["sales", "SALES", "Sales"],
  ["sales_invoice", "SALES INVOICE", "Sales Invoice"],
  ["sales_invoice_return", "SALES INVOICE RETURN", "Sales Invoice Return"],
];

/**
 * Setup -> Accounts -> Export To Accounts / Accounts Posting screen (3 tabs).
 */
export default function ExportToAccounts({ onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("filter");
  const [lookups, setLookups] = useState({ locations: [], companies: [], account_types: [] });
  const [filter, setFilter] = useState({
    from_date: "2025-08-02",
    to_date: "2025-08-02",
    location_code: 4,
    company_code: 0,
    purchase: false,
    purchase_return: false,
    cr_dr_purchase: false,
    cr_dr_sales: false,
    sales: true,
    sales_invoice: false,
    sales_invoice_return: false,
    payment: false,
    export_to: "accounts",
  });
  const [moduleMeta, setModuleMeta] = useState(() =>
    Object.fromEntries(MODULE_CARDS.map(([k]) => [k, { with_al: true, account_type: 0 }]))
  );
  const [exportRows, setExportRows] = useState([]);
  const [pendingRows, setPendingRows] = useState([]);
  const [exportFilePath, setExportFilePath] = useState("AccountsExport.xml");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/setup/export-to-accounts/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setLookups(d || { locations: [], companies: [], account_types: [] });
        setFilter((p) => ({ ...p, location_code: d.locations?.[0]?.Code ?? 4 }));
      })
      .catch((err) => console.error("ExportToAccounts lookups error:", err));
  }, []);

  const handleApply = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/export-to-accounts/apply/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(filter),
    })
      .then((r) => r.json())
      .then((d) => {
        setExportRows(d.rows || []);
        setStatusMsg(`Fetched ${d.count ?? 0} posting row(s)`);
        setActiveTab("export");
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleExport = () => {
    setLoading(true);
    fetch(`${API_BASE}/setup/export-to-accounts/export/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows: exportRows, export_to: filter.export_to, file_path: exportFilePath }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.message || d.status || "Exported");
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const loadPending = () => {
    setLoading(true);
    fetch(`${API_BASE}/setup/export-to-accounts/pending/`)
      .then((r) => r.json())
      .then((d) => {
        setPendingRows(d.rows || []);
        setStatusMsg(`Loaded ${(d.rows || []).length} pending record(s)`);
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="setup-container">
      <div className="setup-header">ACCOUNTS POSTING</div>

      <div style={{ display: "flex", gap: 4, marginBottom: 8, borderBottom: "1px solid #c9c0ae", paddingBottom: 4 }}>
        {[
          ["filter", "Filteration Settings"],
          ["export", "Export Details"],
          ["pending", "Pending Details"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="setup-btn"
            style={{
              height: 23,
              background: activeTab === id ? "#fff" : "#ebe5d8",
              fontWeight: activeTab === id ? 700 : 500,
              borderBottom: activeTab === id ? "2px solid #2e6930" : undefined,
            }}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "filter" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px", marginBottom: 10 }}>
            <div className="setup-row" style={{ gridTemplateColumns: "75px 1fr" }}>
              <label>From Date</label>
              <input type="date" className="setup-input" value={filter.from_date} onChange={(e) => setFilter((p) => ({ ...p, from_date: e.target.value }))} />
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "75px 1fr" }}>
              <label>To Date</label>
              <input type="date" className="setup-input" value={filter.to_date} onChange={(e) => setFilter((p) => ({ ...p, to_date: e.target.value }))} />
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "75px 1fr" }}>
              <label>Location</label>
              <select className="setup-select" value={filter.location_code} onChange={(e) => setFilter((p) => ({ ...p, location_code: Number(e.target.value) }))}>
                {lookups.locations.map((l) => <option key={l.Code} value={l.Code}>{l.Name}</option>)}
              </select>
            </div>
            <div className="setup-row" style={{ gridTemplateColumns: "75px 1fr" }}>
              <label>Company</label>
              <select className="setup-select" value={filter.company_code} onChange={(e) => setFilter((p) => ({ ...p, company_code: Number(e.target.value) }))}>
                <option value={0}>[ALL]</option>
                {lookups.companies.map((c) => <option key={c.Code} value={c.Code}>{c.Name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {MODULE_CARDS.map(([key, title, checkLabel]) => (
              <div key={key} className="setup-group" style={{ marginBottom: 2 }}>
                <div className="setup-group-title">{title}</div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <label className="setup-check" style={{ fontWeight: 600 }}>
                    <input type="checkbox" checked={Boolean(filter[key])} onChange={(e) => setFilter((p) => ({ ...p, [key]: e.target.checked }))} />
                    {checkLabel}
                  </label>
                  <label className="setup-check">
                    <input
                      type="checkbox"
                      checked={Boolean(moduleMeta[key]?.with_al)}
                      onChange={(e) =>
                        setModuleMeta((m) => ({ ...m, [key]: { ...m[key], with_al: e.target.checked } }))
                      }
                    />
                    With A/L Amount
                  </label>
                </div>
                <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr", marginBottom: 0 }}>
                  <label>Account Type</label>
                  <select
                    className="setup-select"
                    value={moduleMeta[key]?.account_type || 0}
                    onChange={(e) =>
                      setModuleMeta((m) => ({ ...m, [key]: { ...m[key], account_type: Number(e.target.value) } }))
                    }
                  >
                    <option value={0}></option>
                    {lookups.account_types.map((t) => <option key={t.Code} value={t.Code}>{t.Name}</option>)}
                  </select>
                </div>
              </div>
            ))}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 6px" }}>
              <label className="setup-check" style={{ fontWeight: 600 }}>
                <input type="checkbox" checked={filter.payment} onChange={(e) => setFilter((p) => ({ ...p, payment: e.target.checked }))} />
                Payment
              </label>

              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span>Export To</span>
                <label className="setup-check">
                  <input type="radio" checked={filter.export_to === "accounts"} onChange={() => setFilter((p) => ({ ...p, export_to: "accounts" }))} />
                  Accounts
                </label>
                <label className="setup-check">
                  <input type="radio" checked={filter.export_to === "tally"} onChange={() => setFilter((p) => ({ ...p, export_to: "tally" }))} />
                  Tally
                </label>
              </div>

              <div className="setup-btn-bar">
                <button type="button" className="setup-btn setup-btn-green" onClick={handleApply} disabled={loading}>
                  {loading ? "Applying..." : "Apply"}
                </button>
                <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "export" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div className="setup-grid-wrap" style={{ marginBottom: 8 }}>
            <table className="setup-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th style={{ width: 85 }}>EntryType</th>
                  <th style={{ width: 110 }}>EntryNo</th>
                  <th style={{ width: 100 }}>EntryDate</th>
                  <th>AccHeadName</th>
                  <th style={{ width: 110, textAlign: "right" }}>Debit</th>
                  <th style={{ width: 110, textAlign: "right" }}>Credit</th>
                </tr>
              </thead>
              <tbody>
                {exportRows.map((r, idx) => (
                  <tr key={idx}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td>{r.entry_type}</td>
                    <td>{r.entry_no}</td>
                    <td>{r.entry_date}</td>
                    <td>{r.acc_head_name}</td>
                    <td style={{ textAlign: "right" }}>{r.debit.toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{r.credit.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "95px 1fr auto auto", gap: 8, alignItems: "center" }}>
            <label>Export File Path</label>
            <input className="setup-input" value={exportFilePath} onChange={(e) => setExportFilePath(e.target.value)} />
            <button type="button" className="setup-btn setup-btn-green" onClick={handleExport} disabled={loading}>
              Export
            </button>
            <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>Close</button>
          </div>
          <div style={{ display: "flex", gap: 18, marginTop: 6, fontWeight: 700, fontSize: 10 }}>
            <span style={{ color: "#27ae60" }}>Already Exported Records</span>
            <span style={{ color: "#2980b9" }}>Accounts Head Problem Records</span>
          </div>
        </div>
      )}

      {activeTab === "pending" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div className="setup-grid-wrap" style={{ marginBottom: 8 }}>
            <table className="setup-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th>Details</th>
                  <th>LedgerName</th>
                  <th>Inv No / Date</th>
                </tr>
              </thead>
              <tbody>
                {pendingRows.map((r, idx) => (
                  <tr key={idx}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td>{r.details}</td>
                    <td>{r.ledger_name}</td>
                    <td>{r.inv_no_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="setup-btn-bar" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="setup-btn setup-btn-green" onClick={loadPending} disabled={loading}>
              Show
            </button>
          </div>
        </div>
      )}

      {statusMsg && <div className="setup-status-msg" style={{ marginTop: 6 }}>{statusMsg}</div>}
    </div>
  );
}
