import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Master Export screen.
 */
export default function MasterExportData({ onClose, onExit }) {
  const [locations, setLocations] = useState([]);
  const [transferMode, setTransferMode] = useState("access");
  const [dataScope, setDataScope] = useState("master");
  const [filePath, setFilePath] = useState("SSRetails_MasterExport.json");
  const [fromLocation, setFromLocation] = useState(4);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/setup/master-export/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        const locs = d.locations || [];
        setLocations(locs);
        if (locs[0]?.Code) setFromLocation(locs[0].Code);
      })
      .catch((err) => console.error("MasterExport lookups error:", err));
  }, []);

  const handleExport = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/master-export/export_data/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        transfer_mode: transferMode,
        data_scope: dataScope,
        file_path: filePath,
        from_location: fromLocation,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "exported") {
          const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = filePath || `master_${dataScope}.${transferMode === "xml" ? "xml" : "json"}`;
          a.click();
          URL.revokeObjectURL(url);
          setStatusMsg(`Exported ${d.tables?.length || 0} active table(s)`);
        } else {
          setStatusMsg(d.error || "Export failed");
        }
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
      <div className="setup-header">MASTER EXPORT</div>
      <div style={{ maxWidth: 460 }}>
        <div className="setup-group" style={{ paddingTop: 10 }}>
          <div style={{ display: "flex", gap: 36, marginBottom: 8 }}>
            <label className="setup-check">
              <input type="radio" checked={transferMode === "access"} onChange={() => setTransferMode("access")} />
              Transfer To Access
            </label>
            <label className="setup-check">
              <input type="radio" checked={transferMode === "xml"} onChange={() => setTransferMode("xml")} />
              Transfer To XML
            </label>
          </div>
          <div style={{ display: "flex", gap: 68, marginBottom: 10 }}>
            <label className="setup-check">
              <input type="radio" checked={dataScope === "master"} onChange={() => setDataScope("master")} />
              Master
            </label>
            <label className="setup-check">
              <input type="radio" checked={dataScope === "holecode"} onChange={() => setDataScope("holecode")} />
              HoleCode
            </label>
          </div>
          <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr" }}>
            <label>File Path</label>
            <input className="setup-input" value={filePath} onChange={(e) => setFilePath(e.target.value)} />
          </div>
          <div className="setup-row" style={{ gridTemplateColumns: "90px 1fr", marginBottom: 12 }}>
            <label>From Location</label>
            <select className="setup-select" value={fromLocation} onChange={(e) => setFromLocation(Number(e.target.value))}>
              {locations.map((l) => <option key={l.Code} value={l.Code}>{l.Name}</option>)}
            </select>
          </div>
          <div className="setup-btn-bar" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="setup-btn setup-btn-green" onClick={handleExport} disabled={loading}>
              {loading ? "Exporting..." : "Export"}
            </button>
            <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
        {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
      </div>
    </div>
  );
}
