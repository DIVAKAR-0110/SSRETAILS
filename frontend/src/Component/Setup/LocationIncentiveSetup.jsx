import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Sales -> Location Based Incentive screen backed by SPLOCATIONBASEDINCENTIVEMAS.
 */
export default function LocationIncentiveSetup({ onClose, onExit }) {
  const [lookups, setLookups] = useState({ locations: [], products: [], entry_types: [] });
  const [locationCode, setLocationCode] = useState(4);
  const [loadFrom, setLoadFrom] = useState("");
  const [entryType, setEntryType] = useState("P");
  const [qtyBased, setQtyBased] = useState(false);
  const [rateBased, setRateBased] = useState(true);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [slabs, setSlabs] = useState([{ range_from: 1, range_to: 2000000, incentive_percentage: 0.6, incentive_amount: 0 }]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadData = (loc, eType, qBased) => {
    fetch(`${API_BASE}/setup/location-incentive/fetch/?location_code=${loc}&entry_type=${eType}&qty_based=${qBased ? 1 : 0}`)
      .then((r) => r.json())
      .then((d) => {
        setRateBased(Boolean(d.incentive_rate_based));
        setSelectedProducts(d.products?.length ? d.products : [{ product_code: 0, name: "", short_name: "" }]);
        setSlabs(
          d.slabs?.length
            ? d.slabs
            : [{ range_from: 1, range_to: 2000000, incentive_percentage: 0, incentive_amount: 0 }]
        );
      })
      .catch((err) => console.error("LocationIncentive fetch error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/location-incentive/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setLookups(d || { locations: [], products: [], entry_types: [] });
        const initLoc = d.locations?.[0]?.Code ?? 4;
        setLocationCode(initLoc);
        loadData(initLoc, "P", false);
      })
      .catch((err) => console.error("LocationIncentive lookups error:", err));
  }, []);

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    const codes = selectedProducts.map((p) => Number(p.product_code || 0)).filter((c) => c > 0);
    fetch(`${API_BASE}/setup/location-incentive/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location_code: locationCode,
        entry_type: entryType,
        incentive_qty_based: qtyBased,
        incentive_rate_based: rateBased,
        product_codes: codes.length ? codes : [0],
        slabs,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Saved ${d.count} incentive rule(s)` : d.error || "Save failed");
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

  const updateProduct = (idx, pCode) => {
    const match = lookups.products.find((p) => Number(p.Code) === Number(pCode));
    setSelectedProducts((prev) =>
      prev.map((r, i) => (i === idx ? { product_code: Number(pCode), name: match?.Name || "", short_name: match?.Shortname || "" } : r))
    );
  };

  const updateSlab = (idx, field, val) => {
    setSlabs((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: Number(val || 0) } : r)));
  };

  return (
    <div className="setup-container">
      <div className="setup-header">LOCATION BASED INCENITIVE</div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <label style={{ fontWeight: 600 }}>Location</label>
          <select
            className="setup-select"
            style={{ width: 170 }}
            value={locationCode}
            onChange={(e) => {
              const loc = Number(e.target.value);
              setLocationCode(loc);
              loadData(loc, entryType, qtyBased);
            }}
          >
            {lookups.locations.map((l) => (
              <option key={l.Code} value={l.Code}>{l.Name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <label style={{ fontWeight: 600 }}>Entry Type</label>
          <select
            className="setup-select"
            style={{ width: 160 }}
            value={entryType}
            onChange={(e) => {
              setEntryType(e.target.value);
              loadData(locationCode, e.target.value, qtyBased);
            }}
          >
            {lookups.entry_types.map((t) => (
              <option key={t.Code} value={t.Code}>{t.Name}</option>
            ))}
          </select>
        </div>

        <label className="setup-check">
          <input
            type="checkbox"
            checked={qtyBased}
            onChange={(e) => {
              setQtyBased(e.target.checked);
              loadData(locationCode, entryType, e.target.checked);
            }}
          />
          Quantity Based
        </label>

        <label className="setup-check">
          <input type="checkbox" checked={rateBased} onChange={(e) => setRateBased(e.target.checked)} />
          Rate Based
        </label>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <label>Load From</label>
          <select className="setup-select" style={{ width: 140 }} value={loadFrom} onChange={(e) => setLoadFrom(e.target.value)}>
            <option value=""></option>
            {lookups.locations.map((l) => (
              <option key={l.Code} value={l.Code}>{l.Name}</option>
            ))}
          </select>
          <button
            type="button"
            className="setup-btn"
            style={{ minWidth: 60, height: 22 }}
            onClick={() => loadFrom && loadData(Number(loadFrom), entryType, qtyBased)}
          >
            Load
          </button>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontWeight: 700, fontSize: 10 }}>PRODUCT DETAILS 1</span>
        <button
          type="button"
          className="setup-btn"
          style={{ height: 21 }}
          onClick={() => setSelectedProducts((p) => [...p, { product_code: 0, name: "", short_name: "" }])}
        >
          + Add Product
        </button>
      </div>
      <div className="setup-grid-wrap" style={{ maxHeight: 210, marginBottom: 10 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th style={{ width: 260 }}>Name</th>
              <th>ShortName</th>
            </tr>
          </thead>
          <tbody>
            {selectedProducts.map((p, idx) => (
              <tr key={idx}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>
                  <select className="setup-select" value={p.product_code} onChange={(e) => updateProduct(idx, e.target.value)}>
                    <option value={0}></option>
                    {lookups.products.map((prod) => (
                      <option key={prod.Code} value={prod.Code}>{prod.Name}</option>
                    ))}
                  </select>
                </td>
                <td>{p.short_name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontWeight: 700, fontSize: 10 }}>INCENTIVE DETAILS 2</span>
        <button
          type="button"
          className="setup-btn"
          style={{ height: 21 }}
          onClick={() => setSlabs((s) => [...s, { range_from: 0, range_to: 0, incentive_percentage: 0, incentive_amount: 0 }])}
        >
          + Add Slab
        </button>
      </div>
      <div className="setup-grid-wrap" style={{ minHeight: 130, marginBottom: 10 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>#</th>
              <th>Range From</th>
              <th>Range To</th>
              <th>Percentage</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {slabs.map((s, idx) => (
              <tr key={idx}>
                <td className="setup-row-num">{idx + 1}</td>
                <td>
                  <input type="number" step="0.01" className="setup-input" value={s.range_from} onChange={(e) => updateSlab(idx, "range_from", e.target.value)} />
                </td>
                <td>
                  <input type="number" step="0.01" className="setup-input" value={s.range_to} onChange={(e) => updateSlab(idx, "range_to", e.target.value)} />
                </td>
                <td>
                  <input type="number" step="0.01" className="setup-input" value={s.incentive_percentage} onChange={(e) => updateSlab(idx, "incentive_percentage", e.target.value)} />
                </td>
                <td>
                  <input type="number" step="0.01" className="setup-input" value={s.incentive_amount} onChange={(e) => updateSlab(idx, "incentive_amount", e.target.value)} />
                </td>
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
