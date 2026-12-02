import React, { useState, useEffect } from "react";
import "./SettlementBillCopyReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function SettlementBillCopyReport({ adminId, onClose, onExit }) {
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [counterCode, setCounterCode] = useState("");
  const [settlementNo, setSettlementNo] = useState("");
  const [billNo, setBillNo] = useState("");
  const [printerPort, setPrinterPort] = useState("LPT1");

  const [locations, setLocations] = useState([]);
  const [counters, setCounters] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [bills, setBills] = useState([]);
  const [printerPorts, setPrinterPorts] = useState(["LPT1", "LPT2", "COM1", "USB001"]);

  const [receiptData, setReceiptData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/settlement-bill-copy/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) {
          setLocations(data.locations);
          if (data.locations.length > 0) setLocationCode(data.locations[0].LocationCode);
        }
        if (data.counters) setCounters(data.counters);
        if (data.settlements) setSettlements(data.settlements);
        if (data.bills) setBills(data.bills);
        if (data.printer_ports) setPrinterPorts(data.printer_ports);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleView = () => {
    setLoading(true);
    fetch(`${API_BASE}/settlement-bill-copy/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entry_date: entryDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        counter_code: counterCode ? parseInt(counterCode) : null,
        settlement_no: settlementNo || "",
        bill_no: billNo || "",
        printer_port: printerPort,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.rows && data.rows.length > 0) {
          setReceiptData(data.rows[0]);
        } else {
          setReceiptData(null);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("View error:", err);
        setLoading(false);
      });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="sbc-container">
      <div className="sbc-fieldset">
        <div className="sbc-form-row">
          <label>Entry Date</label>
          <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
        </div>

        <div className="sbc-form-row">
          <label>Location</label>
          <select value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
            {locations.map((loc) => (
              <option key={loc.LocationCode} value={loc.LocationCode}>
                {loc.LocationName}
              </option>
            ))}
          </select>
        </div>

        <div className="sbc-form-row">
          <label>Counter</label>
          <select value={counterCode} onChange={(e) => setCounterCode(e.target.value)}>
            <option value="">[SELECT]</option>
            {counters.map((c) => (
              <option key={c.CounterCode} value={c.CounterCode}>
                {c.ShortName}
              </option>
            ))}
          </select>
        </div>

        <div className="sbc-form-row">
          <label>Settlement No</label>
          <select value={settlementNo} onChange={(e) => setSettlementNo(e.target.value)}>
            <option value="">[SELECT]</option>
            {settlements.map((s, idx) => (
              <option key={idx} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="sbc-form-row">
          <label>Bill No</label>
          <select value={billNo} onChange={(e) => setBillNo(e.target.value)}>
            <option value="">[SELECT]</option>
            {bills.map((b, idx) => (
              <option key={idx} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div className="sbc-form-row">
          <label>Printer Port</label>
          <select value={printerPort} onChange={(e) => setPrinterPort(e.target.value)}>
            {printerPorts.map((p, idx) => (
              <option key={idx} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="sbc-btn-row">
          <button className="sbc-btn sbc-btn-view" onClick={handleView} disabled={loading}>
            {loading ? "Loading..." : "View"}
          </button>
          <button className="sbc-btn sbc-btn-print" onClick={handlePrint}>Print</button>
          <button className="sbc-btn sbc-btn-close" onClick={onClose || onExit}>Close</button>
        </div>
      </div>

      {receiptData && (
        <div className="sbc-receipt-preview">
          <div className="sbc-receipt-header">
            <h3>GANESH SS RETAILS</h3>
            <p>SETTLEMENT RECEIPT (COPY)</p>
          </div>
          <div className="sbc-receipt-body">
            <div className="sbc-receipt-line"><span>Settlement No:</span> <strong>{receiptData.settlement_no}</strong></div>
            <div className="sbc-receipt-line"><span>Date:</span> <span>{receiptData.settlement_date}</span></div>
            <div className="sbc-receipt-line"><span>Sales Bill No:</span> <strong>{receiptData.bill_no}</strong></div>
            <div className="sbc-receipt-line"><span>Counter:</span> <span>{receiptData.counter_name}</span></div>
            <div className="sbc-receipt-line"><span>Cashier:</span> <span>{receiptData.cashier_name}</span></div>
            <hr />
            <div className="sbc-receipt-line"><span>Bill Amount:</span> <span>{receiptData.bill_amount?.toFixed(2)}</span></div>
            <div className="sbc-receipt-line"><span>Cash Paid:</span> <span>{receiptData.cash?.toFixed(2)}</span></div>
            <div className="sbc-receipt-line"><span>Card Paid:</span> <span>{receiptData.card?.toFixed(2)}</span></div>
            <div className="sbc-receipt-line"><span>Cheque Paid:</span> <span>{receiptData.cheque?.toFixed(2)}</span></div>
            <div className="sbc-receipt-line"><span>Others:</span> <span>{receiptData.others?.toFixed(2)}</span></div>
            <div className="sbc-receipt-line"><span>Refund:</span> <span>{receiptData.refund?.toFixed(2)}</span></div>
            <hr />
            <div className="sbc-receipt-line" style={{ fontWeight: "bold", fontSize: "12px" }}>
              <span>Net Settlement:</span> <span>{receiptData.net_amount?.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
