import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

function buildDefaultFileName(dbName) {
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mmm = months[now.getMonth()];
  const yyyy = now.getFullYear();
  return `${dbName || "GANESHSSRETAIL"}ON${dd}${mmm}${yyyy}.BAK`;
}

/**
 * Tools -> DataBase -> Backup Database.
 */
export default function BackupDatabase({ onClose, onExit }) {
  const [databases, setDatabases] = useState(["GANESHSSRETAIL", "GANESHSSRETAILTRAN"]);
  const [databaseName, setDatabaseName] = useState("GANESHSSRETAIL");
  const [backupPath, setBackupPath] = useState("");
  const [backupFileName, setBackupFileName] = useState(buildDefaultFileName("GANESHSSRETAIL"));
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/tools/backup-database/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        if (d.databases?.length) setDatabases(d.databases);
        if (d.default_database) setDatabaseName(d.default_database);
        if (d.default_path !== undefined) setBackupPath(d.default_path);
        if (d.default_file_name) setBackupFileName(d.default_file_name);
      })
      .catch((err) => console.error("BackupDatabase lookups error:", err));
  }, []);

  const handleDbChange = (val) => {
    setDatabaseName(val);
    setBackupFileName(buildDefaultFileName(val));
  };

  const handleBackup = () => {
    if (!databaseName || !backupFileName.trim()) {
      setStatusMsg("Database Name and Backup Database Name are required.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/backup-database/run/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        database_name: databaseName,
        backup_path: backupPath.trim(),
        backup_file_name: backupFileName.trim(),
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        setStatusMsg(ok ? d.message || "Backup completed." : d.backup_path?.[0] || d.error || "Backup failed.");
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
      <div className="setup-header" style={{ textAlign: "center" }}>BACKUP DATABASE</div>

      <div style={{ maxWidth: 460, padding: "8px 4px" }}>
        <div className="setup-row" style={{ gridTemplateColumns: "145px 1fr" }}>
          <label>Database Name</label>
          <select className="setup-select" value={databaseName} onChange={(e) => handleDbChange(e.target.value)}>
            {databases.map((db) => (
              <option key={db} value={db}>{db}</option>
            ))}
          </select>
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "145px 1fr" }}>
          <label>BackUp Path</label>
          <input
            className="setup-input"
            maxLength={500}
            value={backupPath}
            onChange={(e) => setBackupPath(e.target.value)}
            placeholder="SQL Server Backup Folder Path..."
          />
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "145px 1fr" }}>
          <label>Backup Database Name</label>
          <input
            className="setup-input"
            maxLength={260}
            value={backupFileName}
            onChange={(e) => setBackupFileName(e.target.value)}
          />
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "center", marginTop: 14 }}>
          <button type="button" className="setup-btn setup-btn-green" onClick={handleBackup} disabled={loading}>
            {loading ? "Backing up..." : "Backup"}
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
