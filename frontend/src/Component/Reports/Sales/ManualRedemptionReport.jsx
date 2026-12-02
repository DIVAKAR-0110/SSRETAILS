// frontend/src/Component/Reports/Sales/ManualRedemptionReport.jsx
import React, { useState, useEffect } from "react";
import "./ManualRedemptionReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ManualRedemptionReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [companyCode, setCompanyCode] = useState("");
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [reportType, setReportType] = useState("Redemption");
  const [cancel, setCancel] = useState(false);
  const [summary, setSummary] = useState(false);

  const [rows, setRows] = useState([]);
  const [summaryData, setSummaryData] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFetchGrid = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/sales/loyalty/manual-redemption/grid-view/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        company_code: companyCode || 0,
        report_type: reportType,
        cancel: cancel,
        summary: summary,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
        } else {
          setRows(data.rows || []);
          setSummaryData(data.summary || null);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(`Failed to load grid: ${err.message}`);
      });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    if (rows.length === 0) {
      alert("No data to export.");
      return;
    }
    const csvContent =
      "data:text/csv;charset=utf-8," +
      ["EntryNo,Date,CardNo,Customer,AvailablePts,RedeemedPts,BalancePts,VoucherID,Remarks,Cancelled"]
        .concat(
          rows.map(
            (r) =>
              `"${r.entry_no}","${r.entry_date}","${r.loyalty_card_no}","${r.customer_name}",${r.available_points},${r.redemption_points},${r.balance_points},"${r.voucher_id}","${r.remarks}",${r.cancel}`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ManualRedemptionReport_${fromDate}_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="manual-redemption-container">
      <div className="mr-filter-box">
        <div className="mr-title">Filter Detail</div>

        <div className="mr-form-grid">
          {/* Row 1 */}
          <div className="mr-row">
            <div className="mr-field">
              <span className="mr-label">From Date</span>
              <input
                type="date"
                className="mr-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="mr-field">
              <span className="mr-label">To Date</span>
              <input
                type="date"
                className="mr-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>

          {/* Row 2 */}
          <div className="mr-row">
            <div className="mr-field">
              <span className="mr-label">Company</span>
              <select
                className="mr-select"
                style={{ width: "180px" }}
                value={companyCode}
                onChange={(e) => setCompanyCode(e.target.value)}
              >
                <option value="">[ALL COMPANIES]</option>
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>
                    {c.CompanyName}
                  </option>
                ))}
              </select>
            </div>

            {/* Radio group */}
            <div className="mr-radio-group">
              <label className="mr-radio-label">
                <input
                  type="radio"
                  name="reportType"
                  checked={reportType === "Redemption"}
                  onChange={() => setReportType("Redemption")}
                />
                Redemption
              </label>
              <label className="mr-radio-label">
                <input
                  type="radio"
                  name="reportType"
                  checked={reportType === "Manual"}
                  onChange={() => setReportType("Manual")}
                />
                Manual
              </label>
              <label className="mr-radio-label">
                <input
                  type="radio"
                  name="reportType"
                  checked={reportType === "Settlement"}
                  onChange={() => setReportType("Settlement")}
                />
                Settlement
              </label>
              <label className="mr-radio-label">
                <input
                  type="radio"
                  name="reportType"
                  checked={reportType === "Company Wise"}
                  onChange={() => setReportType("Company Wise")}
                />
                Company Wise
              </label>
            </div>
          </div>

          {/* Row 3 */}
          <div className="mr-row">
            <div className="mr-field" style={{ gap: "12px" }}>
              <label className="mr-radio-label">
                <input
                  type="checkbox"
                  checked={cancel}
                  onChange={(e) => setCancel(e.target.checked)}
                />
                Cancel
              </label>
              <label className="mr-radio-label">
                <input
                  type="checkbox"
                  checked={summary}
                  onChange={(e) => setSummary(e.target.checked)}
                />
                Summary
              </label>
            </div>

            <div className="mr-actions">
              <button
                type="button"
                className="mr-btn mr-btn-grid"
                onClick={handleFetchGrid}
                disabled={loading}
              >
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button
                type="button"
                className="mr-btn"
                onClick={handlePrint}
              >
                Print View
              </button>
              <button
                type="button"
                className="mr-btn"
                onClick={handleExport}
              >
                Export To XL
              </button>
              <button
                type="button"
                className="mr-btn mr-btn-close"
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Data Grid */}
      <div className="mr-grid-panel">
        <table className="mr-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}>S.No</th>
              <th>Entry No</th>
              <th>Date</th>
              <th>Card No</th>
              <th>Customer</th>
              <th style={{ textAlign: "right" }}>Available Pts</th>
              <th style={{ textAlign: "right" }}>Redeemed Pts</th>
              <th style={{ textAlign: "right" }}>Balance Pts</th>
              <th>Voucher ID</th>
              <th>Remarks</th>
              <th style={{ textAlign: "center" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((r, idx) => (
                <tr
                  key={idx}
                  className={selectedIdx === idx ? "selected" : ""}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <td>{idx + 1}</td>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.loyalty_card_no}</td>
                  <td>{r.customer_name}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.available_points).toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.redemption_points).toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.balance_points).toFixed(2)}</td>
                  <td>{r.voucher_id || "-"}</td>
                  <td>{r.remarks || "-"}</td>
                  <td style={{ textAlign: "center", color: r.cancel ? "#c00" : "#080", fontWeight: 600 }}>
                    {r.cancel ? "CANCELLED" : "ACTIVE"}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={11} style={{ textAlign: "center", padding: "30px", color: "#888" }}>
                  {loading ? "Loading redemption records..." : "No records to display. Click 'Grid View' to search."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {summaryData && (
        <div style={{ marginTop: "6px", fontSize: "11px", fontWeight: 600, color: "#333", textAlign: "right" }}>
          Total Available: {summaryData.total_available_points.toFixed(2)} | Total Redeemed: {summaryData.total_redemption_points.toFixed(2)} | Total Balance: {summaryData.total_balance_points.toFixed(2)}
        </div>
      )}
    </div>
  );
}
