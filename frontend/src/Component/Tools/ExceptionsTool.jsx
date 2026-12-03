import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

const OPTIONS = [
  { key: "Company", lookupKey: "companies" },
  { key: "Supplier", lookupKey: "suppliers" },
  { key: "Product", lookupKey: "products" },
  { key: "Item", lookupKey: "items" },
  { key: "Category1", lookupKey: "category1" },
  { key: "Category2", lookupKey: "category2" },
  { key: "Category3", lookupKey: "category3" },
  { key: "Category4", lookupKey: "category4" },
  { key: "Category5", lookupKey: "category5" },
  { key: "Category6", lookupKey: "category6" },
  { key: "Category7", lookupKey: "category7" },
  { key: "Category8", lookupKey: "category8" },
  { key: "Category9", lookupKey: "category9" },
  { key: "Size", lookupKey: "category10" },
];

const FILTER_FIELDS = [
  { label: "Company", stateKey: "company_code", lookupKey: "companies" },
  { label: "Supplier", stateKey: "supplier_code", lookupKey: "suppliers" },
  { label: "Product", stateKey: "product_code", lookupKey: "products" },
  { label: "Item", stateKey: "item_code", lookupKey: "items" },
  { label: "Category 1", stateKey: "category1_code", lookupKey: "category1" },
  { label: "Category 2", stateKey: "category2_code", lookupKey: "category2" },
  { label: "Category 3", stateKey: "category3_code", lookupKey: "category3" },
  { label: "Category 4", stateKey: "category4_code", lookupKey: "category4" },
  { label: "Category 5", stateKey: "category5_code", lookupKey: "category5" },
  { label: "Category 6", stateKey: "category6_code", lookupKey: "category6" },
  { label: "Category 7", stateKey: "category7_code", lookupKey: "category7" },
  { label: "Category 8", stateKey: "category8_code", lookupKey: "category8" },
  { label: "Category 9", stateKey: "category9_code", lookupKey: "category9" },
  { label: "Size", stateKey: "category10_code", lookupKey: "category10" },
];

/**
 * Tools -> Exceptions (bulk StockMas attribute filter and update).
 */
export default function ExceptionsTool({ onClose, onExit }) {
  const [lookups, setLookups] = useState({});
  const [option, setOption] = useState("Company");
  const [filters, setFilters] = useState({});
  const [rows, setRows] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [targetValue, setTargetValue] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/tools/exceptions/lookups/`)
      .then((r) => r.json())
      .then((d) => setLookups(d || {}))
      .catch((err) => console.error("Exceptions lookups error:", err));
  }, []);

  const currentOptObj = OPTIONS.find((o) => o.key === option) || OPTIONS[0];
  const targetOptions = lookups[currentOptObj.lookupKey] || [];

  const handleViewStock = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/exceptions/view_stock/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(filters),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok) {
          const list = (d.rows || []).map((r) => ({ ...r, selected: false }));
          setRows(list);
          setSelectAll(false);
          if (list.length === 0) setStatusMsg("No stock records match selected filters.");
        } else {
          setStatusMsg(d.error || "Failed to load stock.");
        }
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleUpdate = () => {
    const barcodes = rows.filter((r) => r.selected).map((r) => r.barcode);
    if (!targetValue) {
      setStatusMsg(`Select an Update ${option} value.`);
      return;
    }
    if (barcodes.length === 0) {
      setStatusMsg("Select at least one barcode row in the grid.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/exceptions/update_stock/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        option,
        barcodes,
        target_value: Number(targetValue),
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok && d.status === "updated") {
          setStatusMsg(`Updated ${d.updated_rows || 0} StockMas row(s).`);
          handleViewStock();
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

  const handleToggleAll = (checked) => {
    setSelectAll(checked);
    setRows((prev) => prev.map((r) => ({ ...r, selected: checked })));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="setup-container">
      <div className="setup-header">Exceptions</div>

      <div className="setup-group">
        <div className="setup-group-title">Option</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(95px, 1fr))", gap: 6 }}>
          {OPTIONS.map((opt) => (
            <label key={opt.key} className="setup-check">
              <input
                type="radio"
                name="excOption"
                checked={option === opt.key}
                onChange={() => {
                  setOption(opt.key);
                  setTargetValue("");
                }}
              />
              {opt.key}
            </label>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "330px 1fr", gap: 12 }}>
        <div className="setup-group">
          <div className="setup-group-title">Filter Criteria</div>
          {FILTER_FIELDS.map((f) => (
            <div key={f.stateKey} className="setup-row" style={{ gridTemplateColumns: "85px 1fr", marginBottom: 4 }}>
              <label>{f.label}</label>
              <select
                className="setup-select"
                value={filters[f.stateKey] || ""}
                onChange={(e) => setFilters((p) => ({ ...p, [f.stateKey]: e.target.value }))}
              >
                <option value="">-- All --</option>
                {(lookups[f.lookupKey] || []).map((item) => (
                  <option key={item.Code} value={item.Code}>{item.Name}</option>
                ))}
              </select>
            </div>
          ))}
          <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 8 }}>
            <button type="button" className="setup-btn" onClick={handleViewStock} disabled={loading}>
              View
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div className="setup-row" style={{ gridTemplateColumns: "70px 1fr 110px", marginBottom: 6 }}>
            <label>Update</label>
            <select
              className="setup-select"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
            >
              <option value="">-- Select Target {option} --</option>
              {targetOptions.map((item) => (
                <option key={item.Code} value={item.Code}>{item.Name}</option>
              ))}
            </select>
            <label className="setup-check" style={{ justifyContent: "flex-end" }}>
              <input
                type="checkbox"
                checked={selectAll}
                onChange={(e) => handleToggleAll(e.target.checked)}
              />
              Select All
            </label>
          </div>

          <div className="setup-grid-wrap" style={{ flex: 1, minHeight: 330, maxHeight: 400 }}>
            <table className="setup-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th style={{ width: 55, textAlign: "center" }}>Select</th>
                  <th>Barcode</th>
                  <th>Product</th>
                  <th>Company</th>
                  <th style={{ textAlign: "right" }}>Stock Qty</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={r.barcode}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(r.selected)}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, selected: e.target.checked } : row))
                          )
                        }
                      />
                    </td>
                    <td>{r.barcode}</td>
                    <td>{r.product}</td>
                    <td>{r.company}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.stock_qty || 0).toFixed(2)}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "#888", padding: 24 }}>
                      Select filters and click View to preview matching barcodes.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 10 }}>
            <button type="button" className="setup-btn setup-btn-green" onClick={handleUpdate} disabled={loading}>
              OK
            </button>
            <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
      </div>

      {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
    </div>
  );
}
