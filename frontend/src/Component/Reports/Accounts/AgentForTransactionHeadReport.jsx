import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function AgentForTransactionHeadReport({ onClose, onExit }) {
  const [companyName, setCompanyName] = useState("");
  const [shortname, setShortname] = useState("");
  const [agentCode, setAgentCode] = useState("");
  const [activeMode, setActiveMode] = useState("grid");

  const [companies, setCompanies] = useState([]);
  const [shortnames, setShortnames] = useState([]);
  const [agents, setAgents] = useState([]);
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/agent-transaction-head/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        const compList = data.companies || [];
        setCompanies(compList);
        if (compList.length > 0) setCompanyName(compList[0].Name);
        setAgents(data.agents || []);
        setShortnames(data.shortnames || []);
      })
      .catch((err) => console.error("Error loading Agent For Transaction Head lookups:", err));
  }, []);

  const buildPayload = (mode = activeMode) => ({
    company_name: companyName,
    shortname,
    agent_code: agentCode ? parseInt(agentCode, 10) : null,
    view_mode: mode,
  });

  const handleFetch = (mode = "grid") => {
    setActiveMode(mode);
    setLoading(true);
    fetch(`${API_BASE}/reports/agent-transaction-head/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload(mode)),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotals(data.totals || {});
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    downloadCombineCsv(
      "agent-transaction-head",
      buildPayload(),
      "AgentForTransactionHead.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">AGENT FOR TRANSACTION HEAD</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">FILTERING DETAILS</legend>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            maxWidth: "560px",
            marginTop: "4px",
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "12px" }}>
            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "70px", minWidth: "70px" }}>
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
              <label className="cmb-field-label" style={{ width: "68px", minWidth: "68px" }}>
                ShortName
              </label>
              <select
                className="cmb-select"
                value={shortname}
                onChange={(e) => setShortname(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {shortnames.map((sn) => (
                  <option key={sn} value={sn}>
                    {sn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="cmb-field-row" style={{ maxWidth: "330px" }}>
            <label className="cmb-field-label" style={{ width: "70px", minWidth: "70px" }}>
              Agent
            </label>
            <select
              className="cmb-select"
              value={agentCode}
              onChange={(e) => setAgentCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {agents.map((a) => (
                <option key={a.Code} value={a.Code}>
                  {a.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="cmb-actions-row" style={{ marginTop: "8px", justifyContent: "flex-start" }}>
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            onClick={() => handleFetch("grid")}
            disabled={loading}
          >
            {loading && activeMode === "grid" ? "Loading..." : "Grid View"}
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
            className="cmb-btn cmb-btn-green"
            onClick={() => handleFetch("agent_wise")}
            disabled={loading}
          >
            Agent wise
          </button>
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            onClick={() => handleFetch("agent_details")}
            disabled={loading}
          >
            Agent Details
          </button>
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            onClick={handleExport}
          >
            ExportTOXL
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
              <th>Agent Name</th>
              <th>ShortName</th>
              <th className="cmb-num">Comm %</th>
              {activeMode !== "agent_wise" && (
                <>
                  <th>City</th>
                  <th>Mobile</th>
                </>
              )}
              <th>Head Code</th>
              <th>Transaction Head</th>
              <th>Company</th>
              <th className="cmb-num">Opening Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={activeMode !== "agent_wise" ? 10 : 8} className="cmb-empty-cell">
                  {loading ? "Loading agent mapping..." : "No records found."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.agent_code}</td>
                  <td>{r.agent_name}</td>
                  <td>{r.shortname}</td>
                  <td className="cmb-num">{Number(r.commission_percent || 0).toFixed(2)}%</td>
                  {activeMode !== "agent_wise" && (
                    <>
                      <td>{r.city_name}</td>
                      <td>{r.mobile}</td>
                    </>
                  )}
                  <td>{r.acc_head_code}</td>
                  <td>{r.acc_head_name}</td>
                  <td>{r.company_name}</td>
                  <td className="cmb-num">{formatAmount(r.opening_balance)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="cmb-status-bar">
        <span>Total Records: {rows.length} ({activeMode.replace("_", " ")})</span>
        <span>Total Opening Balance: ₹ {formatAmount(totals.opening_balance)}</span>
      </div>
    </div>
  );
}
