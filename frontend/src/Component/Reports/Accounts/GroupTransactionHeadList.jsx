import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import { API_BASE, downloadCombineCsv } from "./combineReportUtils.jsx";

export default function GroupTransactionHeadList({ onClose, onExit }) {
  const [locationCode, setLocationCode] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [groupHeadCode, setGroupHeadCode] = useState("");
  const [lookup, setLookup] = useState("");

  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [groups, setGroups] = useState([]);
  const [lookupsList, setLookupsList] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/group-transaction-head-list/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const locList = data.locations || [];
        const compList = data.companies || [];
        setLocations(locList);
        setCompanies(compList);
        if (locList.length > 0) setLocationCode(String(locList[0].Code));
        if (compList.length > 0) setCompanyName(compList[0].Name);
        setGroups(data.groups || []);
        setLookupsList(data.lookups || []);
      })
      .catch((err) => console.error("Error loading Group Transaction Head List lookups:", err));
  }, []);

  const buildPayload = () => ({
    location_code: locationCode ? parseInt(locationCode, 10) : null,
    company_name: companyName,
    group_head_code: groupHeadCode ? parseInt(groupHeadCode, 10) : null,
    lookup,
  });

  const handleGridView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/group-transaction-head-list/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">TRANSACTION HEAD LIST</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">FILTERING DETAILS</legend>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px 24px",
            marginTop: "4px",
          }}
        >
          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "90px", minWidth: "90px" }}>
              Location
            </label>
            <select
              className="cmb-select"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {locations.map((loc) => (
                <option key={loc.Code} value={loc.Code}>
                  {loc.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
              Company
            </label>
            <select
              className="cmb-select"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {companies.map((c) => (
                <option key={c.Code} value={c.Name}>
                  {c.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "90px", minWidth: "90px" }}>
              Group Head :
            </label>
            <select
              className="cmb-select"
              value={groupHeadCode}
              onChange={(e) => setGroupHeadCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {groups.map((g) => (
                <option key={g.Code} value={g.Code}>
                  {g.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
              LookUp
            </label>
            <select
              className="cmb-select"
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {lookupsList.map((lk) => (
                <option key={lk} value={lk}>
                  {lk}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="cmb-actions-row" style={{ marginTop: "10px", justifyContent: "center" }}>
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            onClick={handleGridView}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            onClick={() => window.print()}
          >
            Print View
          </button>
          <button
            type="button"
            className="cmb-btn cmb-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </fieldset>

      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Transaction Head</th>
              <th>ShortName / LookUp</th>
              <th>Group Head</th>
              <th>AC Type</th>
              <th>Head Type</th>
              <th>Location</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="cmb-empty-cell">
                  {loading ? "Loading transaction heads..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.code}</td>
                  <td>{r.name}</td>
                  <td>{r.shortname}</td>
                  <td>{r.group_head_name}</td>
                  <td>{r.ac_type}</td>
                  <td>{r.head_type}</td>
                  <td>{r.location_name}</td>
                  <td>{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Total Records: {rows.length}</span>
        <span>
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            style={{ height: "20px", fontSize: "10.5px" }}
            onClick={() =>
              downloadCombineCsv(
                "group-transaction-head-list",
                buildPayload(),
                "GroupTransactionHeadList.csv"
              ).catch((err) => console.error("Export error:", err))
            }
          >
            Export CSV
          </button>
        </span>
      </div>
    </div>
  );
}
