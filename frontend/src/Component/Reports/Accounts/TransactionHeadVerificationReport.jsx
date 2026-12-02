import React, { useState, useEffect } from "react";
import "./TransactionHeadVerificationReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function TransactionHeadVerificationReport({ adminId, onClose, onExit }) {
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");
  const [tranHeadCode, setTranHeadCode] = useState("");
  const [accNo, setAccNo] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");

  const [transactionHeads, setTransactionHeads] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalDebit, setTotalDebit] = useState("0.00");
  const [totalCredit, setTotalCredit] = useState("0.00");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/transaction-verification/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.transaction_heads) setTransactionHeads(data.transaction_heads);
        if (data.employees) setEmployees(data.employees);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleLoadGrid = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/transaction-verification/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_date: fromDate || null,
        to_date: toDate || null,
        tran_head_code: tranHeadCode ? parseInt(tranHeadCode) : null,
        acc_no: accNo,
        employee_code: employeeCode ? parseInt(employeeCode) : null,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalRecords(data.total_records || 0);
        setTotalDebit(data.total_debit || "0.00");
        setTotalCredit(data.total_credit || "0.00");
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error filtering report:", err);
        setLoading(false);
      });
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="tran-verif-container">
      <div className="tran-verif-filter-panel">
        <div className="tran-verif-form-row">
          <div className="tran-verif-field">
            <label>From Date:</label>
            <input
              type="date"
              className="tran-verif-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="tran-verif-field">
            <label>To Date:</label>
            <input
              type="date"
              className="tran-verif-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="tran-verif-field">
            <label>Tran Head</label>
            <select
              className="tran-verif-select"
              value={tranHeadCode}
              onChange={(e) => setTranHeadCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {transactionHeads.map((h, i) => (
                <option key={i} value={h.Code}>
                  {h.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="tran-verif-field">
            <label>Acc No:</label>
            <input
              type="text"
              style={{ width: "110px" }}
              className="tran-verif-input"
              value={accNo}
              placeholder="[SELECT]"
              onChange={(e) => setAccNo(e.target.value)}
            />
          </div>

          <div className="tran-verif-field">
            <label>Employee</label>
            <select
              className="tran-verif-select"
              value={employeeCode}
              onChange={(e) => setEmployeeCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {employees.map((emp, i) => (
                <option key={i} value={emp.Code}>
                  {emp.Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="tran-verif-actions">
          <button
            className="tran-verif-btn tran-verif-btn-green"
            onClick={handleLoadGrid}
            disabled={loading}
          >
            {loading ? "Loading..." : "LoadGrid"}
          </button>
          <button
            className="tran-verif-btn tran-verif-btn-red"
            onClick={handleClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="tran-verif-grid-area">
        <table className="tran-verif-table">
          <thead>
            <tr>
              <th style={{ width: "10%" }}>Entry No</th>
              <th style={{ width: "10%" }}>Entry Date</th>
              <th style={{ width: "22%" }}>Transaction Head</th>
              <th style={{ width: "10%" }}>Account No</th>
              <th style={{ width: "20%" }}>Narration</th>
              <th style={{ width: "8%", textAlign: "right" }}>Debit</th>
              <th style={{ width: "8%", textAlign: "right" }}>Credit</th>
              <th style={{ width: "12%" }}>Employee</th>
              <th style={{ width: "8%", textAlign: "center" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.entry_no}</td>
                <td>{r.entry_date}</td>
                <td>{r.transaction_head}</td>
                <td>{r.acc_no}</td>
                <td>{r.narration}</td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.debit}
                </td>
                <td style={{ textAlign: "right", fontFamily: "Consolas, monospace" }}>
                  {r.credit}
                </td>
                <td>{r.employee_name}</td>
                <td style={{ textAlign: "center" }}>
                  <span
                    style={{
                      padding: "2px 6px",
                      borderRadius: "3px",
                      fontSize: "10px",
                      backgroundColor:
                        r.verification_status === "Verified" ? "#d4edda" : "#fff3cd",
                      color:
                        r.verification_status === "Verified" ? "#155724" : "#856404",
                    }}
                  >
                    {r.verification_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="tran-verif-status-bar">
        <span>Total Records: {totalRecords}</span>
        <span>Total Debit: ₹ {totalDebit}</span>
        <span>Total Credit: ₹ {totalCredit}</span>
      </div>
    </div>
  );
}
