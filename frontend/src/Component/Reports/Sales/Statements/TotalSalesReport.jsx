// frontend/src/Component/Reports/Sales/Statements/TotalSalesReport.jsx
import React, { useState, useEffect } from "react";
import "./TotalSalesReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function TotalSalesReport({ adminId, onClose, onExit }) {
  const [recordDate, setRecordDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);

  const [totalSalesData, setTotalSalesData] = useState([
    { sno: 1, type: "SALES", no_of_bills: 5, bill_amount: 576.0 },
    { sno: 2, type: "CANCELLED", no_of_bills: 0, bill_amount: 0.0 },
  ]);
  const [netTotal, setNetTotal] = useState({ no_of_bills: 5, bill_amount: 576.0 });
  const [unsettledData, setUnsettledData] = useState([
    { sno: 1, no_of_bills: 0, bill_amount: 0.0 },
  ]);
  const [unsettledTotal, setUnsettledTotal] = useState({ no_of_bills: 0, bill_amount: 0.0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/locations/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLocations(data);
      })
      .catch(() => {});
    handleSubmit();
  }, []);

  const handleSubmit = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/sales/statements/total-sales/summary/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        record_date: recordDate,
        location_code: locationCode,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          alert(`Error: ${data.error}`);
        } else {
          if (data.total_sales) setTotalSalesData(data.total_sales);
          if (data.net_total) setNetTotal(data.net_total);
          if (data.unsettled) setUnsettledData(data.unsettled);
          if (data.unsettled_total) setUnsettledTotal(data.unsettled_total);
        }
      })
      .catch(() => {
        setLoading(false);
      });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="total-sales-container">
      <div className="ts-panel">
        <div className="ts-title">TOTAL SALES REPORT</div>

        {/* Top Controls */}
        <div className="ts-top-row">
          <div className="ts-field">
            <span className="ts-label">Show Records on:</span>
            <input
              type="date"
              className="ts-input"
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
            />
          </div>

          <div className="ts-field">
            <span className="ts-label">Location</span>
            <select
              className="ts-select"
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

          <button
            type="button"
            className="ts-btn-submit"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? "..." : "Submit"}
          </button>
        </div>

        {/* Group 1: TOTAL SALES */}
        <div className="ts-box">
          <div className="ts-box-title">TOTAL SALES</div>
          <table className="ts-table">
            <thead>
              <tr>
                <th style={{ width: "35px" }}>#</th>
                <th>Type</th>
                <th>No Of Bills</th>
                <th>Bill Amount</th>
              </tr>
            </thead>
            <tbody>
              {totalSalesData.map((row) => (
                <tr
                  key={row.sno}
                  className={row.type === "SALES" ? "row-sales" : "row-cancel"}
                >
                  <td>{row.sno}</td>
                  <td>{row.type}</td>
                  <td>{row.no_of_bills}</td>
                  <td>{Number(row.bill_amount).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ts-summary-bar">
            <span>NET TOTAL</span>
            <span>{netTotal.no_of_bills}</span>
            <span>{Number(netTotal.bill_amount).toFixed(2)}</span>
          </div>
        </div>

        {/* Group 2: UNSETTLED */}
        <div className="ts-box">
          <div className="ts-box-title">UNSETTLED</div>
          <table className="ts-table">
            <thead>
              <tr>
                <th style={{ width: "35px" }}>#</th>
                <th style={{ textAlign: "right" }}>No Of Bills</th>
                <th style={{ textAlign: "right" }}>Bill Amount</th>
              </tr>
            </thead>
            <tbody>
              {unsettledData.map((row) => (
                <tr key={row.sno} className="row-sales">
                  <td>{row.sno}</td>
                  <td style={{ textAlign: "right" }}>{row.no_of_bills}</td>
                  <td style={{ textAlign: "right" }}>{Number(row.bill_amount).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ts-summary-bar">
            <span>UNSETTLED TOTAL</span>
            <span>{unsettledTotal.no_of_bills}</span>
            <span>{Number(unsettledTotal.bill_amount).toFixed(2)}</span>
          </div>
        </div>

        {/* Bottom Action Buttons */}
        <div className="ts-bottom-actions">
          <button
            type="button"
            className="ts-action-btn ts-btn-print"
            onClick={handlePrint}
          >
            Print View
          </button>
          <button
            type="button"
            className="ts-action-btn ts-btn-close"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
