import React, { useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Setup -> Master Import screen.
 */
export default function MasterImportData({ onClose, onExit }) {
  const [importMode, setImportMode] = useState("direct");
  const [dataScope, setDataScope] = useState("master");
  const [fileName, setFileName] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleImport = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/master-import/import_data/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ import_mode: importMode, data_scope: dataScope, file_name: fileName }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.message || d.status || "Import completed");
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
      <div className="setup-header">IMPORT MASTER</div>
      <div style={{ maxWidth: 460 }}>
        <div className="setup-group" style={{ paddingTop: 10 }}>
          <div style={{ display: "flex", gap: 36, marginBottom: 8 }}>
            <label className="setup-check">
              <input type="radio" checked={importMode === "direct"} onChange={() => setImportMode("direct")} />
              Direct Import
            </label>
            <label className="setup-check">
              <input type="radio" checked={importMode === "access"} onChange={() => setImportMode("access")} />
              Access
            </label>
            <label className="setup-check">
              <input type="radio" checked={importMode === "xml"} onChange={() => setImportMode("xml")} />
              XML
            </label>
          </div>
          <div style={{ display: "flex", gap: 58, marginBottom: 10 }}>
            <label className="setup-check">
              <input type="radio" checked={dataScope === "master"} onChange={() => setDataScope("master")} />
              Master
            </label>
            <label className="setup-check">
              <input type="radio" checked={dataScope === "holecode"} onChange={() => setDataScope("holecode")} />
              Holecode
            </label>
          </div>
          <div className="setup-row" style={{ gridTemplateColumns: "75px 1fr auto", marginBottom: 12 }}>
            <label>File Name</label>
            <input className="setup-input" value={fileName} onChange={(e) => setFileName(e.target.value)} />
            <label className="setup-btn" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 34, padding: "0 8px" }}>
              ...
              <input
                type="file"
                hidden
                onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
              />
            </label>
          </div>
          <div className="setup-btn-bar" style={{ justifyContent: "center" }}>
            <button type="button" className="setup-btn setup-btn-green" onClick={handleImport} disabled={loading}>
              {loading ? "Importing..." : "Import"}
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
