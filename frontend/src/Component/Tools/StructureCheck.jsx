import React, { useRef, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Tools -> DataBase -> Structure Check (VWOBJECTS & VWOBJECTSTRUCT).
 */
export default function StructureCheck() {
  const [activeTab, setActiveTab] = useState("Settings");
  const [mode, setMode] = useState("Import"); // Export | Import
  const [dbType, setDbType] = useState("Master"); // Master | Transaction
  const [filePath, setFilePath] = useState("");
  const [objects, setObjects] = useState([]);
  const [importedSchema, setImportedSchema] = useState([]);
  const [nameFilter, setNameFilter] = useState("");
  const [selectAll, setSelectAll] = useState(false);
  const [summaryText, setSummaryText] = useState("");
  const [scriptsText, setScriptsText] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  const handleLoad = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/structure-check/objects/?db_type=${encodeURIComponent(dbType)}`)
      .then((r) => r.json())
      .then((d) => {
        const list = d.objects || [];
        setObjects(list);
        setSelectAll(false);
        setStatusMsg(`Loaded ${list.length} database object(s) from ${dbType}.`);
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleFilePicked = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilePath(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "[]"));
        const schemaArr = Array.isArray(parsed) ? parsed : parsed.schema_snapshot || [];
        setImportedSchema(schemaArr);
        const uniqueNames = Array.from(new Set(schemaArr.map((c) => c.object_name).filter(Boolean)));
        setObjects(
          uniqueNames.map((nm) => ({
            name: nm,
            object_type: schemaArr.find((c) => c.object_name === nm)?.object_type || "TABLE",
            selected: true,
          }))
        );
        setSelectAll(true);
        setStatusMsg(`Parsed ${schemaArr.length} column definition(s) from ${file.name}.`);
      } catch {
        setStatusMsg(`Selected file ${file.name}. Use JSON schema export format for offline diffing.`);
      }
    };
    reader.readAsText(file);
  };

  const handleAnalyze = () => {
    const selectedObjects = objects.filter((o) => o.selected);
    if (mode === "Export" && selectedObjects.length === 0) {
      setStatusMsg("Select at least one object or click Load first.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/structure-check/analyze/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        db_type: dbType,
        objects: selectedObjects,
        imported_schema: importedSchema,
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok) {
          setSummaryText(d.summary || "");
          setScriptsText(d.scripts || "");
          setActiveTab("Summary");
          if (mode === "Export" && Array.isArray(d.schema_snapshot)) {
            setImportedSchema(d.schema_snapshot);
          }
        } else {
          setStatusMsg(d.error || JSON.stringify(d));
        }
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(String(err));
        setLoading(false);
      });
  };

  const handleDownloadSnapshot = () => {
    const blob = new Blob([JSON.stringify(importedSchema, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filePath || `${dbType.toLowerCase()}_schema_snapshot.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const visibleObjects = objects.filter((o) =>
    !nameFilter ? true : o.name.toLowerCase().includes(nameFilter.toLowerCase())
  );

  const toggleAll = (checked) => {
    setSelectAll(checked);
    const visNames = new Set(visibleObjects.map((v) => v.name));
    setObjects((prev) => prev.map((o) => (visNames.has(o.name) ? { ...o, selected: checked } : o)));
  };

  return (
    <div className="setup-container">
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid #b5b0a4", marginBottom: 8 }}>
        {["Settings", "Summary", "Scripts"].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            style={{
              padding: "4px 12px",
              fontSize: 12,
              cursor: "pointer",
              border: "1px solid #b5b0a4",
              borderBottom: activeTab === tab ? "1px solid #fff" : "1px solid #b5b0a4",
              background: activeTab === tab ? "#fff" : "#ece8dc",
              fontWeight: activeTab === tab ? 600 : 400,
              marginBottom: -1,
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Settings" && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <div style={{ display: "flex", gap: 10, border: "1px solid #c9c3b8", padding: "3px 8px", borderRadius: 2 }}>
              {["Export", "Import"].map((opt) => (
                <label key={opt} className="setup-check">
                  <input type="radio" name="scMode" checked={mode === opt} onChange={() => setMode(opt)} />
                  {opt}
                </label>
              ))}
            </div>

            <div style={{ display: "flex", gap: 10, border: "1px solid #c9c3b8", padding: "3px 8px", borderRadius: 2 }}>
              {["Master", "Transaction"].map((opt) => (
                <label key={opt} className="setup-check">
                  <input type="radio" name="scDb" checked={dbType === opt} onChange={() => setDbType(opt)} />
                  {opt}
                </label>
              ))}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1, minWidth: 260 }}>
              <label style={{ fontSize: 12 }}>File Path</label>
              <input
                className="setup-input"
                style={{ flex: 1 }}
                value={filePath}
                onChange={(e) => setFilePath(e.target.value)}
                placeholder="Select or enter schema snapshot file..."
              />
              <input ref={fileInputRef} type="file" accept=".json,.xml,.sql" style={{ display: "none" }} onChange={handleFilePicked} />
              <button type="button" className="setup-btn" style={{ padding: "2px 8px" }} onClick={() => fileInputRef.current?.click()}>
                ...
              </button>
            </div>

            <button type="button" className="setup-btn setup-btn-green" onClick={handleLoad} disabled={loading}>
              Load
            </button>
            <button type="button" className="setup-btn setup-btn-green" onClick={handleAnalyze} disabled={loading}>
              Analyze
            </button>
          </div>

          <div className="setup-grid-wrap" style={{ minHeight: 360, maxHeight: 460 }}>
            <table className="setup-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }}>#</th>
                  <th>Name</th>
                  <th style={{ width: 140 }}>Object Type</th>
                  <th style={{ width: 70, textAlign: "center" }}>
                    <label className="setup-check" style={{ justifyContent: "center" }}>
                      <input type="checkbox" checked={selectAll} onChange={(e) => toggleAll(e.target.checked)} />
                      Select
                    </label>
                  </th>
                </tr>
                <tr>
                  <th />
                  <th style={{ padding: 2 }}>
                    <input
                      className="setup-input"
                      style={{ height: 20, fontSize: 11 }}
                      placeholder="Filter object name..."
                      value={nameFilter}
                      onChange={(e) => setNameFilter(e.target.value)}
                    />
                  </th>
                  <th colSpan={2} />
                </tr>
              </thead>
              <tbody>
                {visibleObjects.map((o, idx) => (
                  <tr key={o.name}>
                    <td className="setup-row-num">{idx + 1}</td>
                    <td>{o.name}</td>
                    <td>{o.object_type}</td>
                    <td style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(o.selected)}
                        onChange={(e) =>
                          setObjects((prev) =>
                            prev.map((item) =>
                              item.name === o.name ? { ...item, selected: e.target.checked } : item
                            )
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
                {visibleObjects.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: "center", color: "#888", padding: 24 }}>
                      Choose Master / Transaction and click Load.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === "Summary" && (
        <div>
          <textarea
            readOnly
            className="setup-input"
            style={{ width: "100%", height: 420, padding: 8, fontFamily: "monospace", fontSize: 12 }}
            value={summaryText}
          />
          {mode === "Export" && importedSchema.length > 0 && (
            <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 8 }}>
              <button type="button" className="setup-btn" onClick={handleDownloadSnapshot}>
                Save Schema Snapshot (.json)
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === "Scripts" && (
        <div>
          <textarea
            className="setup-input"
            style={{ width: "100%", height: 420, padding: 8, fontFamily: "monospace", fontSize: 12 }}
            value={scriptsText}
            onChange={(e) => setScriptsText(e.target.value)}
          />
        </div>
      )}

      {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
    </div>
  );
}
