import React, { useState, useEffect } from "react";
import "./StickerPrintingReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function StickerPrintingReport({ adminId, onClose, onExit }) {
  const [printMode, setPrintMode] = useState("Manual"); // Manual, Invoice
  const [printerPort, setPrinterPort] = useState("LPT1");
  const [locationCode, setLocationCode] = useState(1);
  const [fromDate, setFromDate] = useState("2025-08-01");
  const [toDate, setToDate] = useState("2025-08-02");

  // Order Details
  const [printType, setPrintType] = useState("Entry"); // Entry, Barcode
  const [entryPrefix, setEntryPrefix] = useState("PUR");
  const [entryNo, setEntryNo] = useState("");
  const [supplier, setSupplier] = useState("");
  const [fromBarcode, setFromBarcode] = useState("");
  const [toBarcode, setToBarcode] = useState("");

  const [selectAll, setSelectAll] = useState(true);
  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [printers, setPrinters] = useState(["LPT1", "LPT2", "COM1", "USB001", "Default"]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/sticker/sticker-printing/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
        if (data.printers) setPrinters(data.printers);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = () => {
    setLoading(true);
    fetch(`${API_BASE}/sticker/sticker-printing/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        print_mode: printMode,
        printer_port: printerPort,
        location_code: locationCode,
        from_date: fromDate,
        to_date: toDate,
        print_type: printType,
        entry_prefix: entryPrefix,
        entry_no: entryNo,
        supplier: supplier,
        from_barcode: fromBarcode,
        to_barcode: toBarcode,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          const fetched = (data.rows || []).map((r) => ({ ...r, Print: true }));
          setRows(fetched);
          setSummary(data.summary || null);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleToggleSelectAll = (checked) => {
    setSelectAll(checked);
    setRows(rows.map((r) => ({ ...r, Print: checked })));
  };

  const handleRowCheck = (idx) => {
    const updated = [...rows];
    updated[idx].Print = !updated[idx].Print;
    setRows(updated);
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  const totalStickersCount = rows.reduce(
    (acc, r) => (r.Print ? acc + Number(r.NoOfStickers || 1) : acc),
    0
  );
  const totalAmountSum = rows.reduce(
    (acc, r) => (r.Print ? acc + Number(r.Rate || 0) * Number(r.NoOfStickers || 1) : acc),
    0
  );

  return (
    <div className="sticker-container">
      <div className="sticker-panel">
        <div className="stn-header-title">STICKER PRINTING</div>

        <div className="stn-filter-box">
          <div className="stn-row">
            <div className="stn-field">
              <span className="stn-label">Type</span>
              <div className="stn-radio-group">
                <label>
                  <input
                    type="radio"
                    name="stkMode"
                    checked={printMode === "Manual"}
                    onChange={() => setPrintMode("Manual")}
                  />
                  Manual
                </label>
                <label>
                  <input
                    type="radio"
                    name="stkMode"
                    checked={printMode === "Invoice"}
                    onChange={() => setPrintMode("Invoice")}
                  />
                  Invoice
                </label>
              </div>
            </div>

            <div className="stn-field">
              <span className="stn-label">Printer Port</span>
              <select
                className="stn-select"
                value={printerPort}
                onChange={(e) => setPrinterPort(e.target.value)}
                style={{ minWidth: "90px" }}
              >
                {printers.map((p, idx) => (
                  <option key={idx} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="stn-field">
              <span className="stn-label">Location</span>
              <select
                className="stn-select"
                value={locationCode}
                onChange={(e) => setLocationCode(Number(e.target.value))}
              >
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>
                    {l.LocationName}
                  </option>
                ))}
              </select>
            </div>

            <div className="stn-field">
              <span className="stn-label">From Date</span>
              <input
                type="date"
                className="stn-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="stn-field">
              <span className="stn-label">To Date</span>
              <input
                type="date"
                className="stn-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>

          <div className="sticker-order-box">
            <div className="sticker-order-title">Order Details</div>
            <div className="stn-row">
              <div className="stn-field">
                <span className="stn-label">Print Type</span>
                <div className="stn-radio-group">
                  <label>
                    <input
                      type="radio"
                      name="stkPrintType"
                      checked={printType === "Entry"}
                      onChange={() => setPrintType("Entry")}
                    />
                    Entry
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="stkPrintType"
                      checked={printType === "Barcode"}
                      onChange={() => setPrintType("Barcode")}
                    />
                    Barcode
                  </label>
                </div>
              </div>

              <div className="stn-field">
                <span className="stn-label">Entry</span>
                <select
                  className="stn-select"
                  value={entryPrefix}
                  onChange={(e) => setEntryPrefix(e.target.value)}
                  style={{ minWidth: "70px" }}
                >
                  <option value="PUR">PUR</option>
                  <option value="STN">STN</option>
                  <option value="OPN">OPN</option>
                </select>
              </div>

              <div className="stn-field">
                <span className="stn-label">Entry No</span>
                <input
                  type="text"
                  className="stn-input"
                  value={entryNo}
                  onChange={(e) => setEntryNo(e.target.value)}
                  style={{ width: "90px" }}
                />
              </div>

              <div className="stn-field">
                <span className="stn-label">Supplier</span>
                <input
                  type="text"
                  className="stn-input"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="[Optional]"
                  style={{ width: "120px" }}
                />
              </div>

              <button className="stn-btn stn-btn-grid" onClick={handleSubmit} disabled={loading}>
                {loading ? "Loading..." : "Submit"}
              </button>
            </div>

            <div className="stn-row" style={{ marginTop: "4px" }}>
              <div className="stn-field">
                <span className="stn-label">FromBarcode</span>
                <input
                  type="text"
                  className="stn-input"
                  value={fromBarcode}
                  onChange={(e) => setFromBarcode(e.target.value)}
                  style={{ width: "120px" }}
                />
              </div>

              <div className="stn-field">
                <span className="stn-label">To Barcode</span>
                <input
                  type="text"
                  className="stn-input"
                  value={toBarcode}
                  onChange={(e) => setToBarcode(e.target.value)}
                  style={{ width: "120px" }}
                />
              </div>

              <button className="stn-btn stn-btn-print" onClick={handleSubmit}>
                Load Range
              </button>
            </div>
          </div>
        </div>

        <div className="stn-grid-wrapper">
          <table className="stn-table">
            <thead>
              <tr>
                <th style={{ width: "24px" }}>#</th>
                <th>Barcode</th>
                <th>Product</th>
                <th>Item</th>
                <th style={{ textAlign: "right" }}>Cost</th>
                <th style={{ textAlign: "right" }}>Rate</th>
                <th style={{ textAlign: "right" }}>SD Percent</th>
                <th style={{ textAlign: "right" }}>SD Rate</th>
                <th>Design No</th>
                <th style={{ textAlign: "right" }}>No of Stick...</th>
                <th style={{ textAlign: "center" }}>Print</th>
                <th>Item Category1</th>
                <th>Item Category2</th>
                <th>Item Category3</th>
                <th>Item Category6</th>
                <th>Item Category4</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="16" style={{ textAlign: "center", color: "#888", padding: "20px" }}>
                    No sticker barcode rows loaded. Specify filter and click Submit or Load Range.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr
                    key={idx}
                    className={selectedIdx === idx ? "selected" : ""}
                    onClick={() => setSelectedIdx(idx)}
                  >
                    <td className="stn-row-indicator">{idx + 1}</td>
                    <td>{r.Barcode}</td>
                    <td>{r.Product}</td>
                    <td>{r.Item}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Cost || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.Rate || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.SDPercent || 0).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>{Number(r.SDRate || 0).toFixed(2)}</td>
                    <td>{r.DesignNo}</td>
                    <td style={{ textAlign: "right" }}>{r.NoOfStickers || 1}</td>
                    <td style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={!!r.Print}
                        onChange={() => handleRowCheck(idx)}
                      />
                    </td>
                    <td>{r.ItemCategory1}</td>
                    <td>{r.ItemCategory2}</td>
                    <td>{r.ItemCategory3}</td>
                    <td>{r.ItemCategory6}</td>
                    <td>{r.ItemCategory4}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="sticker-footer-bar">
          <div className="sticker-footer-left">
            <div className="stn-field">
              <span className="stn-label">Total Amount</span>
              <input
                type="text"
                className="stn-input"
                readOnly
                value={totalAmountSum.toFixed(2)}
                style={{ width: "80px", textAlign: "right" }}
              />
            </div>
            <div className="stn-field">
              <span className="stn-label">Total Stickers</span>
              <input
                type="text"
                className="stn-input"
                readOnly
                value={totalStickersCount}
                style={{ width: "60px", textAlign: "right" }}
              />
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="checkbox"
                checked={selectAll}
                onChange={(e) => handleToggleSelectAll(e.target.checked)}
              />
              Select All
            </label>
          </div>

          <div className="sticker-footer-right">
            <button
              className="stn-btn sticker-btn-sticker"
              onClick={() => alert(`Sending ${totalStickersCount} stickers to port ${printerPort}...`)}
            >
              Sticker
            </button>
            <button className="stn-btn stn-btn-close" onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
