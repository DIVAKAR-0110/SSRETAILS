import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Tools -> Port Mapping (Printer Port Mapping / SystemPrintDet).
 */
export default function PortMapping({ onClose, onExit }) {
  const [printers, setPrinters] = useState([]);
  const [ports, setPorts] = useState(["LPT1", "LPT2", "LPT3", "COM1", "COM2", "USB001", "USB002", "RAW"]);
  const [systemCode, setSystemCode] = useState(0);
  const [printerName, setPrinterName] = useState("");
  const [printerPort, setPrinterPort] = useState("LPT1");
  const [entryType, setEntryType] = useState("0");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/tools/port-mapping/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        const list = d.printers || [];
        setPrinters(list);
        if (d.ports?.length) setPorts(d.ports);
        if (d.current) {
          setSystemCode(d.current.system_code ?? 0);
          setPrinterPort(d.current.printer_port || "LPT1");
          setEntryType(d.current.entry_type || "0");
        }
        if (list.length > 0 && !printerName) {
          setPrinterName(list[0].Name);
        }
      })
      .catch((err) => console.error("PortMapping lookups error:", err));
  }, []);

  const handleSave = () => {
    const resolvedPrinter = (printerName || "").trim() || (printers[0]?.Name || "DEFAULT");
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/port-mapping/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_code: Number(systemCode || 0),
        printer_name: resolvedPrinter.slice(0, 50),
        printer_port: (printerPort || "LPT1").slice(0, 10),
        entry_type: (entryType || "0").slice(0, 10),
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        setStatusMsg(ok && d.status === "saved" ? "Printer Port Mapping saved." : d.error || JSON.stringify(d));
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="setup-container">
      <div className="setup-header">Printer Port Mapping</div>
      <div style={{ maxWidth: 420, padding: 8 }}>
        <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr" }}>
          <label>Printer Name</label>
          <select
            className="setup-select"
            value={printerName}
            onChange={(e) => setPrinterName(e.target.value)}
          >
            <option value="">-- Select Printer --</option>
            {printers.map((p) => (
              <option key={p.Code} value={p.Name}>{p.Name}</option>
            ))}
          </select>
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr" }}>
          <label>Select Port</label>
          <select
            className="setup-select"
            value={printerPort}
            onChange={(e) => setPrinterPort(e.target.value)}
          >
            {ports.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "center", marginTop: 14 }}>
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Ok"}
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>

        {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
      </div>
    </div>
  );
}
