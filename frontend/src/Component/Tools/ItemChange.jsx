import React, { useEffect, useMemo, useRef, useState } from "react";
import "../Tools.css";
import "../Setup/Setup.css";
import { exportRowsAsReport } from "./reportExport";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Tools -> Item Change (Product Change on Trans_Sales_Det with Mode Warning Dialog).
 */
export default function ItemChange({ onClose, onExit }) {
  const today = new Date().toISOString().slice(0, 10);
  const [products, setProducts] = useState([]);
  const [entryMode, setEntryMode] = useState("Add"); // "Add" | "Edit" | "Cancel" | "View"
  const [salesDate, setSalesDate] = useState(today);
  const [productCode, setProductCode] = useState("");
  const [amount, setAmount] = useState(0);
  const [rows, setRows] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [newProductCode, setNewProductCode] = useState("");
  const [pendingModeChange, setPendingModeChange] = useState(null);
  const [showReportMenu, setShowReportMenu] = useState(false);
  const reportDropdownRef = useRef(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadLookups = () => {
    fetch(`${API_BASE}/tools/item-change/lookups/`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch((err) => console.error("ItemChange lookups error:", err));
  };

  useEffect(() => {
    loadLookups();
  }, []);

  useEffect(() => {
    const onOutside = (e) => {
      if (reportDropdownRef.current && !reportDropdownRef.current.contains(e.target)) {
        setShowReportMenu(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const hasDirtyInputs = useMemo(
    () =>
      Boolean(productCode) ||
      Number(amount || 0) > 0 ||
      rows.length > 0 ||
      Boolean(newProductCode),
    [productCode, amount, rows.length, newProductCode]
  );

  const totalSelectedAmount = useMemo(
    () => rows.filter((r) => r.selected).reduce((s, r) => s + Number(r.amount || 0), 0),
    [rows]
  );

  const handleSubmitFilter = () => {
    setLoading(true);
    setStatusMsg("");
    const qs = new URLSearchParams({
      sales_date: salesDate,
      product_code: productCode || "0",
      amount: String(amount || 0),
    });
    fetch(`${API_BASE}/tools/item-change/sales_bills/?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setRows(d.rows || []);
        setSelectAll(false);
        if ((d.rows || []).length === 0) setStatusMsg("No bills found for the selected date/product.");
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const applyModeChange = (nextMode) => {
    setEntryMode(nextMode);
    setProductCode("");
    setNewProductCode("");
    setAmount(0);
    setRows([]);
    setSelectAll(false);
    setStatusMsg("");
    setPendingModeChange(null);
  };

  const requestModeChange = (targetMode) => {
    if (hasDirtyInputs) {
      setPendingModeChange(targetMode);
      return;
    }
    applyModeChange(targetMode);
  };

  const handleToggleAll = (checked) => {
    setSelectAll(checked);
    setRows((prev) => prev.map((r) => ({ ...r, selected: checked })));
  };

  const handleSave = () => {
    const billIds = rows.filter((r) => r.selected).map((r) => String(r.entry_id));
    if (!productCode || !newProductCode) {
      setStatusMsg("Select both Product and New Product.");
      return;
    }
    if (billIds.length === 0) {
      setStatusMsg("Select at least one bill row to update.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/item-change/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sales_date: salesDate,
        product_code: Number(productCode),
        new_product_code: Number(newProductCode),
        bill_entry_ids: billIds,
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok && d.status === "saved") {
          setStatusMsg(`Updated ${d.updated_rows || 0} sales detail row(s).`);
          handleSubmitFilter();
        } else {
          setStatusMsg(d.error || JSON.stringify(d));
          setLoading(false);
        }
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

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "F2") {
        e.preventDefault();
        requestModeChange("Add");
      } else if (e.key === "F3") {
        e.preventDefault();
        requestModeChange("Edit");
      } else if (e.key === "F6") {
        e.preventDefault();
        requestModeChange("Cancel");
      } else if (e.key === "F7") {
        e.preventDefault();
        requestModeChange("View");
      } else if (e.key === "F5") {
        e.preventDefault();
        handleSubmitFilter();
      } else if (e.ctrlKey && e.key === "F4") {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const billColumns = [
    { name: "bill_no", label: "Bill No" },
    { name: "amount", label: "Amount", align: "right" },
    { name: "cumulative", label: "Cummulative", align: "right" },
    { name: "selected", label: "Select" },
  ];

  return (
    <div className="erp-tools-container">
      {/* Classic Country Listing Style Toolbar */}
      <div className="erp-toolbar">
        <button
          className={`erp-tb-btn ${entryMode === "Add" ? "active" : ""}`}
          onClick={() => requestModeChange("Add")}
          title="Add (F2)"
        >
          <span className="erp-tb-icon tb-add">⭐</span>
          <span className="erp-tb-label">Add</span>
        </button>

        <button
          className={`erp-tb-btn ${entryMode === "Edit" ? "active" : ""}`}
          onClick={() => requestModeChange("Edit")}
          title="Edit (F3)"
        >
          <span className="erp-tb-icon tb-edit">💾</span>
          <span className="erp-tb-label">Edit</span>
        </button>

        <button
          className={`erp-tb-btn ${entryMode === "Cancel" ? "active" : ""}`}
          onClick={() => requestModeChange("Cancel")}
          title="Cancel (F6)"
        >
          <span className="erp-tb-icon tb-del">❌</span>
          <span className="erp-tb-label">Cancel</span>
        </button>

        <button
          className={`erp-tb-btn ${entryMode === "View" ? "active" : ""}`}
          onClick={() => requestModeChange("View")}
          title="View (F7)"
        >
          <span className="erp-tb-icon tb-view">👁️</span>
          <span className="erp-tb-label">View</span>
        </button>

        <div className="erp-tb-dropdown-wrap" ref={reportDropdownRef}>
          <button
            type="button"
            className={`erp-tb-btn ${showReportMenu ? "active" : ""}`}
            onClick={() => setShowReportMenu((p) => !p)}
            disabled={!rows.length}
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
                  exportRowsAsReport({ format: "html", title: "Product Change", columns: billColumns, rows });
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
                  exportRowsAsReport({ format: "csv", title: "Product Change", columns: billColumns, rows });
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
                  exportRowsAsReport({ format: "excel", title: "Product Change", columns: billColumns, rows });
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

        <button className="erp-tb-btn" onClick={handleSubmitFilter} title="Refresh (F5)">
          <span className="erp-tb-icon tb-refresh">🔄</span>
          <span className="erp-tb-label">Refresh</span>
        </button>

        <button className="erp-tb-btn" onClick={handleClose} title="Exit (Ctrl+F4)">
          <span className="erp-tb-icon tb-exit">🚪</span>
          <span className="erp-tb-label">Exit</span>
        </button>
      </div>

      <div className="setup-container" style={{ border: "none", flex: 1 }}>
        <div className="setup-header">PRODUCT CHANGE ({entryMode.toUpperCase()})</div>

        <div className="setup-row" style={{ gridTemplateColumns: "85px 150px 65px 240px 70px 180px 80px" }}>
          <label>Sales Date</label>
          <input
            type="date"
            className="setup-input"
            disabled={entryMode === "View"}
            value={salesDate}
            onChange={(e) => setSalesDate(e.target.value)}
          />
          <label>Product</label>
          <select
            className="setup-select"
            disabled={entryMode === "View"}
            value={productCode}
            onChange={(e) => setProductCode(e.target.value)}
          >
            <option value="">-- Select Product --</option>
            {products.map((p) => (
              <option key={p.Code} value={p.Code}>{p.Name}</option>
            ))}
          </select>
          <label>Amount</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="setup-input"
            style={{ textAlign: "right" }}
            disabled={entryMode === "View"}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSubmitFilter} disabled={loading}>
            Submit
          </button>
        </div>

        <div className="setup-group" style={{ marginTop: 8 }}>
          <div className="setup-group-title">SALES DETAILS</div>
          <div className="setup-grid-wrap" style={{ minHeight: 270, maxHeight: 350 }}>
            <table className="setup-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th>Bill No</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th style={{ textAlign: "right" }}>Cummulative</th>
                  <th style={{ width: 80, textAlign: "center" }}>Select</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={r.entry_id}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td>{r.bill_no}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.amount || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.cumulative || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        disabled={entryMode === "View"}
                        checked={Boolean(r.selected)}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, selected: e.target.checked } : row))
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "#888", padding: 20 }}>
                      Select Sales Date &amp; Product, then click Submit.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr style={{ background: "#ede9dc", fontWeight: 600 }}>
                  <td colSpan={2} style={{ textAlign: "right" }}>Selected Total:</td>
                  <td style={{ textAlign: "right" }}>{totalSelectedAmount.toFixed(2)}</td>
                  <td colSpan={2} style={{ textAlign: "right" }}>{rows.length} bill(s)</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "150px 1fr 90px 240px 80px 80px", marginTop: 8 }}>
          <label className="setup-check">
            <input
              type="checkbox"
              disabled={entryMode === "View"}
              checked={selectAll}
              onChange={(e) => handleToggleAll(e.target.checked)}
            />
            Select All
          </label>
          <div />
          <label>New Product</label>
          <select
            className="setup-select"
            disabled={entryMode === "View"}
            value={newProductCode}
            onChange={(e) => setNewProductCode(e.target.value)}
          >
            <option value="">-- Select Product --</option>
            {products.map((p) => (
              <option key={p.Code} value={p.Code}>{p.Name}</option>
            ))}
          </select>
          {entryMode !== "View" && (
            <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
              OK
            </button>
          )}
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>

        {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
      </div>

      {/* Warning Popup when switching Add/Edit/Cancel/View mid-entry (Image 4) */}
      {pendingModeChange && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2500,
          }}
        >
          <div
            style={{
              width: 390,
              background: "#f0efe9",
              border: "2px solid #8a7f74",
              boxShadow: "0 6px 20px rgba(0,0,0,0.35)",
              borderRadius: 4,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "linear-gradient(180deg, #9b887b, #6e5c50)",
                color: "#fff",
                padding: "4px 8px",
                fontSize: 12,
                fontWeight: 600,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>Warning</span>
              <button
                type="button"
                onClick={() => setPendingModeChange(null)}
                style={{
                  background: "#c94a4a",
                  color: "#fff",
                  border: "none",
                  width: 18,
                  height: 18,
                  fontSize: 11,
                  cursor: "pointer",
                  borderRadius: 2,
                }}
              >
                ×
              </button>
            </div>
            <div style={{ padding: "16px 18px" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 16 }}>
                <span
                  style={{
                    minWidth: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: "#2d6cdf",
                    color: "#fff",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: 18,
                  }}
                >
                  ?
                </span>
                <div style={{ fontSize: 12, lineHeight: 1.5, color: "#111" }}>
                  <div>Are you sure to change the mode to &apos;{pendingModeChange}&apos;?</div>
                  <div>If you are in middle of the data entry, your data will be lose if you press YES!</div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "center", gap: 10 }}>
                <button
                  type="button"
                  className="setup-btn"
                  style={{ minWidth: 70 }}
                  onClick={() => applyModeChange(pendingModeChange)}
                >
                  Yes
                </button>
                <button
                  type="button"
                  autoFocus
                  className="setup-btn"
                  style={{ minWidth: 70, border: "2px solid #d99b26" }}
                  onClick={() => setPendingModeChange(null)}
                >
                  No
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
