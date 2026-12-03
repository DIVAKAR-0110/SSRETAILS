import React, { useEffect, useState } from "react";
import "../Setup/Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Tools -> City Merge (CityMas duplicate consolidation).
 */
export default function CityMerge({ onClose, onExit }) {
  const [nameLike, setNameLike] = useState("");
  const [cities, setCities] = useState([]);
  const [targetCityCode, setTargetCityCode] = useState("");
  const [selectedCodes, setSelectedCodes] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadCities = (filterText = "") => {
    const qs = filterText ? `?name_like=${encodeURIComponent(filterText)}` : "";
    fetch(`${API_BASE}/tools/city-merge/list_cities/${qs}`)
      .then((r) => r.json())
      .then((d) => setCities(d.cities || []))
      .catch((err) => console.error("CityMerge load error:", err));
  };

  useEffect(() => {
    loadCities("");
  }, []);

  const toggleCode = (code) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleMerge = () => {
    if (!targetCityCode) {
      setStatusMsg("Select a Merge With target city.");
      return;
    }
    const sources = selectedCodes.filter((c) => Number(c) !== Number(targetCityCode));
    if (sources.length === 0) {
      setStatusMsg("Check at least one source city different from Merge With.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/tools/city-merge/merge/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target_city_code: Number(targetCityCode),
        source_city_codes: sources,
      }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok && d.status === "merged") {
          setStatusMsg(`Merged ${d.merged_count} city record(s).`);
          setSelectedCodes([]);
          loadCities(nameLike);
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

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="setup-container">
      <div className="setup-header">Merge Updation</div>
      <div style={{ maxWidth: 460 }}>
        <div className="setup-row" style={{ gridTemplateColumns: "80px 1fr" }}>
          <label>Name Like</label>
          <input
            className="setup-input"
            maxLength={50}
            value={nameLike}
            onChange={(e) => setNameLike(e.target.value)}
          />
        </div>

        <div className="setup-row" style={{ gridTemplateColumns: "80px 1fr 90px" }}>
          <label>Merge With</label>
          <select
            className="setup-select"
            value={targetCityCode}
            onChange={(e) => setTargetCityCode(e.target.value)}
          >
            <option value="">-- Select Target City --</option>
            {cities.map((c) => (
              <option key={c.Code} value={c.Code}>{c.Name}</option>
            ))}
          </select>
          <button type="button" className="setup-btn setup-btn-green" onClick={() => loadCities(nameLike)}>
            Submit
          </button>
        </div>

        <div
          style={{
            border: "1px solid #999",
            background: "#fff",
            height: 290,
            overflowY: "auto",
            marginTop: 8,
            padding: 4,
          }}
        >
          {cities.map((c) => (
            <label
              key={c.Code}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "2px 6px",
                fontSize: 12,
                cursor: "pointer",
                background: selectedCodes.includes(c.Code) ? "#e8f0fe" : "transparent",
              }}
            >
              <input
                type="checkbox"
                checked={selectedCodes.includes(c.Code)}
                onChange={() => toggleCode(c.Code)}
              />
              <span>{c.Name}</span>
            </label>
          ))}
        </div>

        <div className="setup-btn-bar" style={{ justifyContent: "center", marginTop: 10 }}>
          <button type="button" className="setup-btn setup-btn-green" onClick={handleMerge} disabled={loading}>
            {loading ? "Merging..." : "Ok"}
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
