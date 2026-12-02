import React, { useState, useEffect } from "react";
import "./LedgerReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function LedgerReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2026-11-29");
  const [companyName, setCompanyName] = useState("SRI GANESHAA SILKS");
  const [groupHeadCode, setGroupHeadCode] = useState("");
  const [lookupCode, setLookupCode] = useState("");
  const [transactionHeadCode, setTransactionHeadCode] = useState("");
  const [isNil, setIsNil] = useState(false);

  const [activeTab, setActiveTab] = useState("grid"); // 'tree' or 'grid'

  const [companies, setCompanies] = useState([]);
  const [groups, setGroups] = useState([]);
  const [heads, setHeads] = useState([]);
  const [filteredHeads, setFilteredHeads] = useState([]);

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/accounts/ledger-report/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.companies) {
          setCompanies(data.companies);
          if (data.companies.length > 0 && !companyName) {
            setCompanyName(data.companies[0].CompanyName);
          }
        }
        if (data.groups) setGroups(data.groups);
        if (data.heads) {
          setHeads(data.heads);
          setFilteredHeads(data.heads);
        }
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleGroupChange = (val) => {
    setGroupHeadCode(val);
    if (!val) {
      setFilteredHeads(heads);
    } else {
      setFilteredHeads(heads.filter((h) => String(h.GroupHeadCode) === String(val)));
    }
  };

  const handleFetchReport = () => {
    setLoading(true);
    fetch(`${API_BASE}/accounts/ledger-report/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        group_head_code: groupHeadCode ? parseInt(groupHeadCode) : null,
        lookup_code: lookupCode,
        transaction_head_code: transactionHeadCode ? parseInt(transactionHeadCode) : null,
        is_nil: isNil,
      }),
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
    fetch(`${API_BASE}/accounts/ledger-report/export_excel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        company_name: companyName,
        group_head_code: groupHeadCode ? parseInt(groupHeadCode) : null,
        lookup_code: lookupCode,
        transaction_head_code: transactionHeadCode ? parseInt(transactionHeadCode) : null,
        is_nil: isNil,
      }),
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "LedgerReport.csv";
        a.click();
      });
  };

  return (
    <div className="lr-container">
      <div className="lr-title">LEDGER REPORT</div>
      <div className="lr-fieldset">
        <legend className="lr-legend">FILTERING DETAILS</legend>
        <div className="lr-filter-row">
          <div className="lr-field">
            <label>From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="lr-field">
            <label>Lookup</label>
            <select value={lookupCode} onChange={(e) => setLookupCode(e.target.value)}>
              <option value="">[SELECT]</option>
              {filteredHeads.map((h) => (
                <option key={h.Code} value={h.ShortName}>
                  {h.ShortName || h.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="lr-filter-row">
          <div className="lr-field">
            <label>To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div className="lr-field">
            <label>TransactionHead</label>
            <select value={transactionHeadCode} onChange={(e) => setTransactionHeadCode(e.target.value)}>
              <option value="">[SELECT]</option>
              {filteredHeads.map((h) => (
                <option key={h.Code} value={h.Code}>
                  {h.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="lr-filter-row">
          <div className="lr-field">
            <label>Company</label>
            <select value={companyName} onChange={(e) => setCompanyName(e.target.value)}>
              <option value="">[SELECT]</option>
              {companies.map((c) => (
                <option key={c.CompanyCode} value={c.CompanyName}>
                  {c.CompanyName}
                </option>
              ))}
            </select>
          </div>
          <div className="lr-checkbox-field">
            <label>
              <input type="checkbox" checked={isNil} onChange={(e) => setIsNil(e.target.checked)} />
              IsNil
            </label>
          </div>
        </div>

        <div className="lr-filter-row lr-bottom-row">
          <div className="lr-field">
            <label>Group Head</label>
            <select value={groupHeadCode} onChange={(e) => handleGroupChange(e.target.value)}>
              <option value="">[SELECT]</option>
              {groups.map((g) => (
                <option key={g.Code} value={g.Code}>
                  {g.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="lr-btn-group">
            <button className="lr-btn lr-btn-grid" onClick={() => { setActiveTab("grid"); handleFetchReport(); }} disabled={loading}>
              GridView
            </button>
            <button className="lr-btn lr-btn-tree" onClick={() => setActiveTab("tree")}>
              TreeView
            </button>
            <button className="lr-btn lr-btn-view" onClick={handleFetchReport} disabled={loading}>
              View
            </button>
            <button className="lr-btn lr-btn-export" onClick={handleExport}>
              ExportTOXL
            </button>
            <button className="lr-btn lr-btn-close" onClick={onClose || onExit}>
              Close
            </button>
          </div>
        </div>
      </div>

      <div className="lr-tab-headers">
        <button className={`lr-tab-btn ${activeTab === "tree" ? "active" : ""}`} onClick={() => setActiveTab("tree")}>
          TREE VIEW LEDGER 1
        </button>
        <button className={`lr-tab-btn ${activeTab === "grid" ? "active" : ""}`} onClick={() => setActiveTab("grid")}>
          GRID VIEW LEDGER 2
        </button>
      </div>

      <div className="lr-content-area">
        <div className="lr-section-header">Grid Ledger</div>
        {activeTab === "tree" ? (
          <div className="lr-tree-view">
            <div className="lr-tree-node">📁 <strong>Accounts Directory</strong></div>
            {groups.map((g) => (
              <div key={g.Code} className="lr-tree-group">
                <span>📁 {g.Name}</span>
                <div className="lr-tree-children">
                  {heads
                    .filter((h) => String(h.GroupHeadCode) === String(g.Code))
                    .map((h) => (
                      <div
                        key={h.Code}
                        className={`lr-tree-leaf ${String(transactionHeadCode) === String(h.Code) ? "selected" : ""}`}
                        onClick={() => {
                          setTransactionHeadCode(h.Code);
                          setActiveTab("grid");
                          handleFetchReport();
                        }}
                      >
                        📄 {h.Name} ({h.ShortName || h.Code})
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="lr-grid-wrapper">
            <table className="lr-table">
              <thead>
                <tr>
                  <th style={{ width: "30px" }}></th>
                  <th>Passed Date</th>
                  <th>Entry Date</th>
                  <th>Entry No</th>
                  <th>Particulars</th>
                  <th>Debit</th>
                  <th>Credit</th>
                  <th>Balance</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="lr-no-data">No data found</td>
                  </tr>
                ) : (
                  rows.map((r, i) => (
                    <tr key={i} className={i % 2 === 1 ? "lr-tr-alt" : ""}>
                      <td style={{ textAlign: "center" }}>{i + 1}</td>
                      <td>{r.passed_date}</td>
                      <td>{r.entry_date}</td>
                      <td>{r.entry_no}</td>
                      <td>{r.particulars}</td>
                      <td className="lr-num">{r.debit.toFixed(2)}</td>
                      <td className="lr-num">{r.credit.toFixed(2)}</td>
                      <td className="lr-num" style={{ fontWeight: "bold", color: r.balance < 0 ? "#c0392b" : "#2e6930" }}>
                        {r.balance.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {activeTab === "grid" && (
        <div className="lr-footer-summary">
          <div style={{ flex: 4, fontWeight: "bold" }}>Total:</div>
          <div className="lr-total-cell">Debit: {(totals.debit || 0).toFixed(2)}</div>
          <div className="lr-total-cell">Credit: {(totals.credit || 0).toFixed(2)}</div>
          <div className="lr-total-cell" style={{ fontWeight: "bold" }}>
            Closing Balance: {(totals.closing_balance || 0).toFixed(2)}
          </div>
        </div>
      )}
    </div>
  );
}
