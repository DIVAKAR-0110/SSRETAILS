import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Shared prefix configuration screen for Sales Prefix, Sales Return Prefix,
 * Settlement Prefix, and Sales Unaccountable Prefix.
 */
export function SalesPrefixGrid({
  endpoint = "sales-prefix",
  title = "SALES PREFIX SETUP",
  showSelectionAndCompany = true,
  onClose,
  onExit,
}) {
  const [locations, setLocations] = useState([]);
  const [locationCode, setLocationCode] = useState(4);
  const [header, setHeader] = useState({
    no_generation_type: true,
    payment_type: false,
    tax_wise: false,
    month_wise: false,
    refresh_type: 2,
  });
  const [baseOnType, setBaseOnType] = useState(true);
  const [updateLastNo, setUpdateLastNo] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [rows, setRows] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc, allFlag, baseType) => {
    const baseQuery = baseType === null ? "" : `&base_on_type=${baseType ? 1 : 0}`;
    fetch(`${API_BASE}/setup/${endpoint}/by_location/?location_code=${loc}&all=${allFlag ? 1 : 0}${baseQuery}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.header) setHeader(d.header);
        if (typeof d.base_on_type === "boolean") setBaseOnType(d.base_on_type);
        setRows(d.rows || []);
      })
      .catch((err) => console.error(`${endpoint} load error:`, err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/${endpoint}/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        const initLoc = locs[0]?.Code ?? 4;
        setLocationCode(initLoc);
        loadByLocation(initLoc, false, null);
      })
      .catch((err) => console.error(`${endpoint} lookups error:`, err));
  }, [endpoint]);

  const updateRow = (idx, field, val) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/${endpoint}/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        header: { ...header, location_code: locationCode },
        base_on_type: baseOnType,
        update_last_no: updateLastNo,
        rows,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? `Saved ${d.count} prefix row(s)` : d.error || "Save failed");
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
      <div className="setup-header">{title}</div>

      <div style={{ display: "grid", gridTemplateColumns: "340px 1fr 120px", gap: 10, alignItems: "start", marginBottom: 8 }}>
        <div>
          {showSelectionAndCompany && (
            <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr 1fr" }}>
              <label>Selection Type</label>
              <label className="setup-check">
                <input
                  type="radio"
                  checked={Boolean(header.no_generation_type)}
                  onChange={() => setHeader((p) => ({ ...p, no_generation_type: true }))}
                />
                Common
              </label>
              <label className="setup-check">
                <input
                  type="radio"
                  checked={!header.no_generation_type}
                  onChange={() => setHeader((p) => ({ ...p, no_generation_type: false }))}
                />
                Cash/Others
              </label>
            </div>
          )}

          <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr 1fr" }}>
            <label>Kind</label>
            <label className="setup-check">
              <input
                type="radio"
                checked={!baseOnType}
                onChange={() => {
                  setBaseOnType(false);
                  loadByLocation(locationCode, showAll, false);
                }}
              />
              System Based
            </label>
            <label className="setup-check">
              <input
                type="radio"
                checked={baseOnType}
                onChange={() => {
                  setBaseOnType(true);
                  loadByLocation(locationCode, showAll, true);
                }}
              />
              Counter Based
            </label>
          </div>

          {showSelectionAndCompany && (
            <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
              <span>Group by</span>
              <label className="setup-check">
                <input
                  type="checkbox"
                  checked={Boolean(header.tax_wise)}
                  onChange={(e) => setHeader((p) => ({ ...p, tax_wise: e.target.checked }))}
                />
                Tax
              </label>
              <label className="setup-check">
                <input
                  type="checkbox"
                  checked={Boolean(header.month_wise)}
                  onChange={(e) => setHeader((p) => ({ ...p, month_wise: e.target.checked }))}
                />
                Month
              </label>
            </div>
          )}
        </div>

        <div>
          <div className="setup-row" style={{ gridTemplateColumns: "70px 1fr" }}>
            <label style={{ fontWeight: 600 }}>Location</label>
            <select
              className="setup-select"
              value={locationCode}
              onChange={(e) => {
                const loc = Number(e.target.value);
                setLocationCode(loc);
                loadByLocation(loc, showAll, baseOnType);
              }}
            >
              {locations.map((l) => (
                <option key={l.Code} value={l.Code}>{l.Name}</option>
              ))}
            </select>
          </div>
          {showSelectionAndCompany && (
            <label className="setup-check">
              <input
                type="checkbox"
                checked={updateLastNo}
                onChange={(e) => setUpdateLastNo(e.target.checked)}
              />
              Last Number Update
            </label>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 18 }}>
          <button
            type="button"
            className="setup-btn"
            style={{ fontWeight: showAll ? 700 : 500 }}
            onClick={() => {
              const next = !showAll;
              setShowAll(next);
              loadByLocation(locationCode, next, baseOnType);
            }}
          >
            {showAll ? "SAVED ONLY" : "ALL"}
          </button>
        </div>
      </div>

      <div className="setup-group" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div className="setup-group-title">Prefix Details</div>
        <div className="setup-grid-wrap">
          <table className="setup-table">
            <thead>
              <tr>
                <th style={{ width: 32 }}>#</th>
                {showSelectionAndCompany && <th>Company</th>}
                <th>{baseOnType ? "Counter" : "System"}</th>
                <th style={{ width: 160 }}>Prefix</th>
                {showSelectionAndCompany && <th style={{ width: 120 }}>Cash Last No</th>}
                <th style={{ width: 70, textAlign: "center" }}>Active</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={`${r.system_code}-${idx}`}>
                  <td className="setup-row-num">{idx + 1}</td>
                  {showSelectionAndCompany && <td>{r.company_name}</td>}
                  <td>{r.target_name}</td>
                  <td>
                    <input
                      className="setup-input"
                      maxLength={25}
                      value={r.prefix || ""}
                      onChange={(e) => updateRow(idx, "prefix", e.target.value)}
                    />
                  </td>
                  {showSelectionAndCompany && (
                    <td>
                      <input
                        type="number"
                        className="setup-input"
                        disabled={!updateLastNo}
                        value={r.last_no ?? 0}
                        onChange={(e) => updateRow(idx, "last_no", Number(e.target.value || 0))}
                      />
                    </td>
                  )}
                  <td style={{ textAlign: "center" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(r.active)}
                      onChange={(e) => updateRow(idx, "active", e.target.checked)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span>Refreshment Type</span>
          {[["Daily", 0], ["Monthly", 1], ["Yearly", 2]].map(([lbl, val]) => (
            <label key={val} className="setup-check">
              <input
                type="radio"
                name="refresh_type"
                checked={Number(header.refresh_type) === val}
                onChange={() => setHeader((p) => ({ ...p, refresh_type: val }))}
              />
              {lbl}
            </label>
          ))}
        </div>

        <div className="setup-btn-bar">
          <span className="setup-status-msg">{statusMsg}</span>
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

export default function SalesPrefixSetup(props) {
  return <SalesPrefixGrid endpoint="sales-prefix" title="SALES PREFIX SETUP" showSelectionAndCompany={true} {...props} />;
}

export function SalesReturnPrefixSetup(props) {
  return <SalesPrefixGrid endpoint="sales-return-prefix" title="SALES RETURN PREFIX SETUP" showSelectionAndCompany={false} {...props} />;
}

export function SettlementPrefixSetup(props) {
  return <SalesPrefixGrid endpoint="settlement-prefix" title="SETTLEMENT PREFIX SETUP" showSelectionAndCompany={false} {...props} />;
}

export function SalesUnaccountablePrefixSetup(props) {
  return <SalesPrefixGrid endpoint="sales-unaccountable-prefix" title="SALES PREFIX SETUP" showSelectionAndCompany={true} {...props} />;
}
