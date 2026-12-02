// frontend/src/Component/Reports/Sales/LoyaltySalesReport.jsx
import React, { useState, useEffect } from "react";
import "./LoyaltySalesReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function LoyaltySalesReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-02");
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [companyCode, setCompanyCode] = useState("");
  const [companies, setCompanies] = useState([{ CompanyCode: 1, CompanyName: "SRI GANESHAA SILKS" }]);
  const [customerCode, setCustomerCode] = useState("");
  const [customers, setCustomers] = useState([]);
  const [counterCode, setCounterCode] = useState("");
  const [counters, setCounters] = useState([
    { CounterCode: 1, CounterName: "- CASH" },
    { CounterCode: 2, CounterName: "COUNTER 1" },
  ]);
  const [systemName, setSystemName] = useState("");
  const [cardType, setCardType] = useState("");

  // Radio Loyalty Slab
  const [loyaltySlab, setLoyaltySlab] = useState("Points");

  // Checkboxes
  const [isSummary, setIsSummary] = useState(false);
  const [onGroupBillNo, setOnGroupBillNo] = useState(false);
  const [onlyCustomerReport, setOnlyCustomerReport] = useState(false);
  const [issuedCards, setIssuedCards] = useState(false);
  const [merged, setMerged] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [frequent, setFrequent] = useState(false);

  const [cardHistory, setCardHistory] = useState("");
  const [cardAddress, setCardAddress] = useState("");

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  // Load locations and customers
  useEffect(() => {
    fetch(`${API_BASE}/locations/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLocations(data);
      })
      .catch(() => {});

    fetch(`${API_BASE}/customermaster/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setCustomers(data);
      })
      .catch(() => {});
  }, []);

  const handleFetchGrid = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/sales/loyalty/sales/grid-view/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate,
        to_date: toDate,
        location_code: locationCode,
        company_code: companyCode || 0,
        customer_code: customerCode || 0,
        counter_code: counterCode || 0,
        system_name: systemName,
        card_type: cardType,
        loyalty_slab: loyaltySlab,
        is_summary: isSummary,
        on_group_bill_no: onGroupBillNo,
        only_customer_report: onlyCustomerReport,
        issued_cards: issuedCards,
        merged: merged,
        cancelled: cancelled,
        frequent: frequent,
        card_history: cardHistory,
        card_address: cardAddress,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
        } else {
          setRows(data.rows || []);
          setSummary(data.summary || null);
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
      ["BillNo,Date,Customer,Mobile,Barcode,Description,Qty,Rate,Amount,LoyaltyPts"]
        .concat(
          rows.map(
            (r) =>
              `"${r.entry_no}","${r.entry_date}","${r.customer_name}","${r.mobile_no}","${r.barcode}","${r.description}",${r.qty},${r.rate},${r.amount},${r.loyalty_points_amt}`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `LoyaltySalesReport_${fromDate}_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="loyalty-sales-container">
      <div className="loyalty-header-title">Loyalty Sales</div>

      <div className="loyalty-filter-box">
        <div className="loyalty-filter-legend">
          <input type="checkbox" defaultChecked /> Filter
        </div>

        <div className="loyalty-form-grid">
          {/* Row 1 */}
          <div className="loyalty-row">
            <div className="loyalty-field">
              <span className="loyalty-label">From Date</span>
              <input
                type="date"
                className="loyalty-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="loyalty-field">
              <span className="loyalty-label">To Date</span>
              <input
                type="date"
                className="loyalty-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            <div className="loyalty-field">
              <span className="loyalty-label">Location</span>
              <select
                className="loyalty-select"
                value={locationCode}
                onChange={(e) => setLocationCode(Number(e.target.value))}
              >
                {locations.map((loc) => (
                  <option key={loc.LocationCode || loc.id} value={loc.LocationCode || loc.id}>
                    {loc.LocationName || loc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2 */}
          <div className="loyalty-row">
            <div className="loyalty-field">
              <span className="loyalty-label">Company</span>
              <select
                className="loyalty-select"
                value={companyCode}
                onChange={(e) => setCompanyCode(e.target.value)}
              >
                <option value="">[ALL]</option>
                {companies.map((c) => (
                  <option key={c.CompanyCode} value={c.CompanyCode}>
                    {c.CompanyName}
                  </option>
                ))}
              </select>
            </div>
            <div className="loyalty-field">
              <span className="loyalty-label">Customer</span>
              <select
                className="loyalty-select"
                style={{ width: "160px" }}
                value={customerCode}
                onChange={(e) => setCustomerCode(e.target.value)}
              >
                <option value="">[ALL CUSTOMERS]</option>
                {customers.map((cu) => (
                  <option key={cu.CustomerCode || cu.id} value={cu.CustomerCode || cu.id}>
                    {cu.CustomerName || cu.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="loyalty-field">
              <span className="loyalty-label">Counter</span>
              <select
                className="loyalty-select"
                value={counterCode}
                onChange={(e) => setCounterCode(e.target.value)}
              >
                <option value="">[ALL]</option>
                {counters.map((c) => (
                  <option key={c.CounterCode} value={c.CounterCode}>
                    {c.CounterName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3 */}
          <div className="loyalty-row">
            <div className="loyalty-field">
              <span className="loyalty-label">System</span>
              <input
                type="text"
                className="loyalty-input"
                style={{ width: "110px" }}
                value={systemName}
                placeholder="POS System"
                onChange={(e) => setSystemName(e.target.value)}
              />
            </div>
            <div className="loyalty-field">
              <span className="loyalty-label">Card Type</span>
              <select
                className="loyalty-select"
                value={cardType}
                onChange={(e) => setCardType(e.target.value)}
              >
                <option value="">[ALL]</option>
                <option value="GOLD">GOLD</option>
                <option value="SILVER">SILVER</option>
                <option value="PLATINUM">PLATINUM</option>
              </select>
            </div>
            <div className="loyalty-field">
              <span className="loyalty-label">Loyalty Slab</span>
              <div className="loyalty-radio-group">
                <label className="loyalty-radio-label">
                  <input
                    type="radio"
                    name="loyaltySlab"
                    checked={loyaltySlab === "Points"}
                    onChange={() => setLoyaltySlab("Points")}
                  />
                  Points
                </label>
                <label className="loyalty-radio-label">
                  <input
                    type="radio"
                    name="loyaltySlab"
                    checked={loyaltySlab === "Amount"}
                    onChange={() => setLoyaltySlab("Amount")}
                  />
                  Amount
                </label>
                <label className="loyalty-radio-label">
                  <input
                    type="radio"
                    name="loyaltySlab"
                    checked={loyaltySlab === "Products"}
                    onChange={() => setLoyaltySlab("Products")}
                  />
                  Products
                </label>
              </div>
            </div>
          </div>

          {/* Row 4: Checkboxes */}
          <div className="loyalty-checkbox-group">
            <label className="loyalty-check-label">
              <input
                type="checkbox"
                checked={isSummary}
                onChange={(e) => setIsSummary(e.target.checked)}
              />
              Summary
            </label>
            <label className="loyalty-check-label">
              <input
                type="checkbox"
                checked={onGroupBillNo}
                onChange={(e) => setOnGroupBillNo(e.target.checked)}
              />
              On GroupBillNo
            </label>
            <label className="loyalty-check-label">
              <input
                type="checkbox"
                checked={onlyCustomerReport}
                onChange={(e) => setOnlyCustomerReport(e.target.checked)}
              />
              Only Customer Report
            </label>
            <label className="loyalty-check-label">
              <input
                type="checkbox"
                checked={issuedCards}
                onChange={(e) => setIssuedCards(e.target.checked)}
              />
              Issued Cards
            </label>
            <label className="loyalty-check-label">
              <input
                type="checkbox"
                checked={merged}
                onChange={(e) => setMerged(e.target.checked)}
              />
              Merged
            </label>
            <label className="loyalty-check-label">
              <input
                type="checkbox"
                checked={cancelled}
                onChange={(e) => setCancelled(e.target.checked)}
              />
              Cancelled
            </label>
            <label className="loyalty-check-label">
              <input
                type="checkbox"
                checked={frequent}
                onChange={(e) => setFrequent(e.target.checked)}
              />
              Frequent
            </label>
          </div>

          {/* Row 5: Action buttons */}
          <div className="loyalty-row" style={{ marginTop: "4px" }}>
            <div className="loyalty-field">
              <span className="loyalty-label">Card History</span>
              <input
                type="text"
                className="loyalty-input"
                style={{ width: "160px" }}
                value={cardHistory}
                onChange={(e) => setCardHistory(e.target.value)}
              />
            </div>
            <div className="loyalty-field">
              <span className="loyalty-label">Card Address</span>
              <input
                type="text"
                className="loyalty-input"
                style={{ width: "220px" }}
                value={cardAddress}
                onChange={(e) => setCardAddress(e.target.value)}
              />
            </div>
            <div className="loyalty-actions">
              <button
                type="button"
                className="loyalty-btn loyalty-btn-grid"
                onClick={handleFetchGrid}
                disabled={loading}
              >
                {loading ? "Loading..." : "Grid View"}
              </button>
              <button
                type="button"
                className="loyalty-btn"
                onClick={handlePrint}
              >
                Print View
              </button>
              <button
                type="button"
                className="loyalty-btn"
                onClick={handleExport}
              >
                Export
              </button>
              <button
                type="button"
                className="loyalty-btn loyalty-btn-close"
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Area */}
      <div className="loyalty-grid-panel">
        <table className="loyalty-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}>S.No</th>
              <th>Bill No</th>
              <th>Date</th>
              <th>Customer</th>
              <th>Mobile</th>
              <th>Barcode</th>
              <th>Description</th>
              <th style={{ textAlign: "right" }}>Qty</th>
              <th style={{ textAlign: "right" }}>Rate</th>
              <th style={{ textAlign: "right" }}>Amount</th>
              <th style={{ textAlign: "right" }}>Loyalty Pts</th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((r, i) => (
                <tr
                  key={i}
                  className={selectedIdx === i ? "selected" : ""}
                  onClick={() => setSelectedIdx(i)}
                >
                  <td>{i + 1}</td>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.customer_name}</td>
                  <td>{r.mobile_no}</td>
                  <td>{r.barcode}</td>
                  <td>{r.description}</td>
                  <td style={{ textAlign: "right" }}>{r.qty}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.rate).toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.amount).toFixed(2)}</td>
                  <td style={{ textAlign: "right" }}>{Number(r.loyalty_points_amt).toFixed(2)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={11} style={{ textAlign: "center", padding: "30px", color: "#888" }}>
                  {loading ? "Fetching loyalty records..." : "No loyalty sales records to display. Click 'Grid View' to search."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="loyalty-footer">
        F2 &gt;&gt;&gt; Document Report, F3 &gt;&gt;&gt; Over All Summary Report.
        {summary && (
          <span style={{ float: "right", color: "#333", fontWeight: 600 }}>
            Total Qty: {summary.total_qty} | Total Amt: ₹{summary.total_amount.toFixed(2)} | Total Points: {summary.total_loyalty_points.toFixed(2)}
          </span>
        )}
      </div>
    </div>
  );
}
