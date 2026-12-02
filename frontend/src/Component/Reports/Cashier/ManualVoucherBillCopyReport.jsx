import React, { useState, useEffect } from "react";
import "./ManualVoucherBillCopyReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ManualVoucherBillCopyReport({ adminId, onClose, onExit }) {
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [voucherNo, setVoucherNo] = useState("");
  const [printerPort, setPrinterPort] = useState("LPT1");

  const [locations, setLocations] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [printerPorts, setPrinterPorts] = useState(["LPT1", "LPT2", "COM1", "USB001"]);

  const [voucherData, setVoucherData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/manual-voucher-bill-copy/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        if (data.locations) {
          setLocations(data.locations);
          if (data.locations.length > 0) setLocationCode(data.locations[0].LocationCode);
        }
        if (data.vouchers) setVouchers(data.vouchers);
        if (data.printer_ports) setPrinterPorts(data.printer_ports);
      })
      .catch((err) => console.error("Error loading lookups:", err));
  }, []);

  const handleView = () => {
    setLoading(true);
    fetch(`${API_BASE}/manual-voucher-bill-copy/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entry_date: entryDate || null,
        location_code: locationCode ? parseInt(locationCode) : null,
        voucher_no: voucherNo || "",
        printer_port: printerPort,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.rows && data.rows.length > 0) {
          setVoucherData(data.rows[0]);
        } else {
          setVoucherData(null);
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
    <div className="mvbc-container">
      <div className="mvbc-fieldset">
        <div className="mvbc-form-row">
          <label>Entry Date</label>
          <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
        </div>

        <div className="mvbc-form-row">
          <label>Location</label>
          <select value={locationCode} onChange={(e) => setLocationCode(e.target.value)}>
            {locations.map((loc) => (
              <option key={loc.LocationCode} value={loc.LocationCode}>
                {loc.LocationName}
              </option>
            ))}
          </select>
        </div>

        <div className="mvbc-form-row">
          <label>Voucher No</label>
          <select value={voucherNo} onChange={(e) => setVoucherNo(e.target.value)}>
            <option value="">[SELECT]</option>
            {vouchers.map((v, idx) => (
              <option key={idx} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="mvbc-form-row">
          <label>Printer Port</label>
          <select value={printerPort} onChange={(e) => setPrinterPort(e.target.value)}>
            {printerPorts.map((p, idx) => (
              <option key={idx} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="mvbc-btn-row">
          <button className="mvbc-btn mvbc-btn-view" onClick={handleView} disabled={loading}>
            {loading ? "Loading..." : "View"}
          </button>
          <button className="mvbc-btn mvbc-btn-print" onClick={handlePrint}>Print</button>
          <button className="mvbc-btn mvbc-btn-close" onClick={onClose || onExit}>Close</button>
        </div>
      </div>

      {voucherData && (
        <div className="mvbc-slip-preview">
          <div className="mvbc-slip-header">
            <h3>GANESH SS RETAILS</h3>
            <p>MANUAL VOUCHER RECEIPT</p>
          </div>
          <div className="mvbc-slip-body">
            <div className="mvbc-slip-line"><span>Voucher No:</span> <strong>{voucherData.voucher_no}</strong></div>
            <div className="mvbc-slip-line"><span>Date:</span> <span>{voucherData.entry_date}</span></div>
            <div className="mvbc-slip-line"><span>Issue Cashier:</span> <span>{voucherData.issue_cashier}</span></div>
            <div className="mvbc-slip-line"><span>Received Cashier:</span> <span>{voucherData.received_cashier}</span></div>
            <div className="mvbc-slip-line"><span>Status:</span> <span>{voucherData.status}</span></div>
            <hr />
            <div className="mvbc-slip-line" style={{ fontWeight: "bold", fontSize: "13px" }}>
              <span>Voucher Amount:</span> <span>Rs. {voucherData.voucher_amount?.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
