import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

const EMPTY_ROW = {
  product_code: 0,
  old_from_date: "2025-08-02",
  old_to_date: "2025-08-02",
  new_from_date: "2025-08-02",
  new_to_date: "2025-08-02",
  old_com_per: 0,
  old_com_amt: 0,
  new_com_per: 0,
  new_com_amt: 0,
};

/**
 * Setup -> Sales -> Product Incentive Setup backed by SPPRODUCTINCENTIVESETUP.
 */
export default function ProductIncentiveSetup({ onClose, onExit }) {
  const [lookups, setLookups] = useState({ locations: [], products: [] });
  const [locationCode, setLocationCode] = useState(4);
  const [rows, setRows] = useState([EMPTY_ROW]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc) => {
    fetch(`${API_BASE}/setup/product-incentive/by_location/?location_code=${loc}`)
      .then((r) => r.json())
      .then((d) => setRows(d.rows?.length ? d.rows : [{ ...EMPTY_ROW }]))
      .catch((err) => console.error("ProductIncentive load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/product-incentive/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setLookups(d || { locations: [], products: [] });
        const initLoc = d.locations?.[0]?.Code ?? 4;
        setLocationCode(initLoc);
        loadByLocation(initLoc);
      })
      .catch((err) => console.error("ProductIncentive lookups error:", err));
  }, []);

  const updateRow = (idx, field, val) => {
    setRows((p) => p.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleExportCsv = () => {
    const header = "ProductCode,OldFromDate,OldToDate,NewFromDate,NewToDate,OldComPer,OldComAmt,NewComPer,NewComAmt";
    const lines = rows.map(
      (r) => `${r.product_code},${r.old_from_date},${r.old_to_date},${r.new_from_date},${r.new_to_date},${r.old_com_per},${r.old_com_amt},${r.new_com_per},${r.new_com_amt}`
    );
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `product_incentive_loc_${locationCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    const validRows = rows.filter((r) => Number(r.product_code) > 0);
    fetch(`${API_BASE}/setup/product-incentive/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location_code: locationCode, rows: validRows }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Saved ${d.count} product incentive row(s)` : d.error || "Save failed");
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
      <div className="setup-header">PRODUCT INCENTIVE SETUP</div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label style={{ fontWeight: 600 }}>Location</label>
          <select
            className="setup-select"
            style={{ width: 240 }}
            value={locationCode}
            onChange={(e) => {
              const loc = Number(e.target.value);
              setLocationCode(loc);
              loadByLocation(loc);
            }}
          >
            {lookups.locations.map((l) => (
              <option key={l.Code} value={l.Code}>{l.Name}</option>
            ))}
          </select>
        </div>

        <div className="setup-btn-bar">
          <button type="button" className="setup-btn" onClick={() => setRows((p) => [...p, { ...EMPTY_ROW }])}>+ Add Row</button>
          <button type="button" className="setup-btn" onClick={handleExportCsv}>ExportTOXL</button>
        </div>
      </div>

      <div className="setup-grid-wrap" style={{ marginBottom: 10 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th style={{ width: 190 }}>Product</th>
              <th>OldFromDate</th>
              <th>OldToDate</th>
              <th>NewFromDate</th>
              <th>NewToDate</th>
              <th style={{ width: 85 }}>OldComPer</th>
              <th style={{ width: 85 }}>OldComAmt</th>
              <th style={{ width: 85 }}>NewComPer</th>
              <th style={{ width: 85 }}>NewComAmt</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={idx}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>
                  <select className="setup-select" value={r.product_code} onChange={(e) => updateRow(idx, "product_code", Number(e.target.value))}>
                    <option value={0}>[SELECT]</option>
                    {lookups.products.map((p) => (
                      <option key={p.Code} value={p.Code}>{p.Name}</option>
                    ))}
                  </select>
                </td>
                {["old_from_date", "old_to_date", "new_from_date", "new_to_date"].map((fk) => (
                  <td key={fk}>
                    <input type="date" className="setup-input" value={r[fk] || ""} onChange={(e) => updateRow(idx, fk, e.target.value || null)} />
                  </td>
                ))}
                {["old_com_per", "old_com_amt", "new_com_per", "new_com_amt"].map((nk) => (
                  <td key={nk}>
                    <input type="number" step="0.01" className="setup-input" value={r[nk] ?? 0} onChange={(e) => updateRow(idx, nk, Number(e.target.value || 0))} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="setup-btn-bar" style={{ justifyContent: "space-between" }}>
        <div className="setup-status-msg">{statusMsg}</div>
        <div className="setup-btn-bar">
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
