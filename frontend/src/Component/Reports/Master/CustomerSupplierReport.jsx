import React, { useState, useEffect } from "react";
import "../PurchaseOrder/PurchaseOrderReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function CustomerSupplierReport({ adminId, onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("CustomerReport");
  const [criteria, setCriteria] = useState("Customer");

  const [tinNo, setTinNo] = useState("");
  const [panNo, setPanNo] = useState("");
  const [name, setName] = useState("");
  const [nameLike, setNameLike] = useState("");
  const [areaCode, setAreaCode] = useState("");
  const [cityCode, setCityCode] = useState(0);
  const [stateCode, setStateCode] = useState(0);
  const [countryCode, setCountryCode] = useState(0);

  const [method, setMethod] = useState("Listing");
  const [numCols, setNumCols] = useState(1);
  const [linesPerSticker, setLinesPerSticker] = useState(1);
  const [horizSpace, setHorizSpace] = useState(1);
  const [vertSpace, setVertSpace] = useState(1);

  // Headers
  const [headers, setHeaders] = useState({
    Company: false,
    Dependant: false,
    DOB: false,
    DOA: false,
    Lookup: false,
    Address: true,
    City: true,
    Phone: true,
  });

  const [cities, setCities] = useState([]);
  const [states, setStates] = useState([]);
  const [countries, setCountries] = useState([]);

  const [rows, setRows] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/inventory-other/customer-supplier/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.cities) setCities(data.cities);
        if (data.states) setStates(data.states);
        if (data.countries) setCountries(data.countries);
      })
      .catch(() => {});
  }, []);

  const toggleHeader = (k) => {
    setHeaders((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const handleView = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/inventory-other/customer-supplier/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        criteria: criteria,
        tin_no: tinNo,
        pan_no: panNo,
        name: name,
        name_like: nameLike,
        area_code: areaCode,
        city_code: cityCode,
        state_code: stateCode,
        country_code: countryCode,
        method: method,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          setRows(data.rows || []);
          setActiveTab("GridShow");
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleClose = () => {
    if (onExit) onExit();
    else if (onClose) onClose();
  };

  return (
    <div className="erp-report-container">
      <div className="erp-report-panel" style={{ padding: "8px" }}>
        {/* Subtabs */}
        <div style={{ display: "flex", gap: "2px", borderBottom: "1px solid #d5cebf", marginBottom: "8px" }}>
          <button
            style={{
              padding: "4px 12px",
              fontSize: "11px",
              fontWeight: activeTab === "CustomerReport" ? "bold" : "normal",
              background: activeTab === "CustomerReport" ? "#fff" : "#ebe5d8",
              border: "1px solid #d5cebf",
              borderBottom: activeTab === "CustomerReport" ? "1px solid #fff" : "1px solid #d5cebf",
              cursor: "pointer",
            }}
            onClick={() => setActiveTab("CustomerReport")}
          >
            Customer REport
          </button>
          <button
            style={{
              padding: "4px 12px",
              fontSize: "11px",
              fontWeight: activeTab === "GridShow" ? "bold" : "normal",
              background: activeTab === "GridShow" ? "#fff" : "#ebe5d8",
              border: "1px solid #d5cebf",
              borderBottom: activeTab === "GridShow" ? "1px solid #fff" : "1px solid #d5cebf",
              cursor: "pointer",
            }}
            onClick={() => setActiveTab("GridShow")}
          >
            Grid Show
          </button>
        </div>

        {activeTab === "CustomerReport" ? (
          <div style={{ border: "1px solid #d5cebf", background: "#fbf9f5", padding: "12px", maxWidth: "900px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              {/* Left Column */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ border: "1px solid #d5cebf", padding: "6px 8px", background: "#fff", marginBottom: "6px" }}>
                  <span className="erp-label" style={{ fontWeight: "bold", display: "block", marginBottom: "4px" }}>Criteria</span>
                  <div style={{ display: "flex", gap: "16px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <input type="radio" name="cs_crit" checked={criteria === "Customer"} onChange={() => setCriteria("Customer")} />
                      Customer
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <input type="radio" name="cs_crit" checked={criteria === "Supplier"} onChange={() => setCriteria("Supplier")} />
                      Supplier
                    </label>
                  </div>
                </div>

                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>Agent</span>
                  <select className="erp-select" style={{ width: "200px" }}><option value="">[SELECT]</option></select>
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>Grade</span>
                  <select className="erp-select" style={{ width: "200px" }}><option value="">[SELECT]</option></select>
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>Name</span>
                  <select className="erp-select" style={{ width: "200px" }}><option value="">[SELECT]</option></select>
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>Name Like</span>
                  <input type="text" className="erp-input" style={{ width: "200px" }} value={nameLike} onChange={(e) => setNameLike(e.target.value)} />
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>Category</span>
                  <select className="erp-select" style={{ width: "200px" }}><option value="">[SELECT]</option></select>
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>Religion</span>
                  <select className="erp-select" style={{ width: "200px" }}><option value="">[SELECT]</option></select>
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>Area Code</span>
                  <input type="text" className="erp-input" style={{ width: "200px" }} value={areaCode} onChange={(e) => setAreaCode(e.target.value)} />
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>City</span>
                  <select className="erp-select" style={{ width: "200px" }} value={cityCode} onChange={(e) => setCityCode(Number(e.target.value))}>
                    <option value={0}>[SELECT]</option>
                    {cities.map((c) => (
                      <option key={c.CityCode} value={c.CityCode}>{c.CityName}</option>
                    ))}
                  </select>
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>State</span>
                  <select className="erp-select" style={{ width: "200px" }} value={stateCode} onChange={(e) => setStateCode(Number(e.target.value))}>
                    <option value={0}>[SELECT]</option>
                    {states.map((s) => (
                      <option key={s.StateCode} value={s.StateCode}>{s.StateName}</option>
                    ))}
                  </select>
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "80px" }}>Country</span>
                  <select className="erp-select" style={{ width: "200px" }} value={countryCode} onChange={(e) => setCountryCode(Number(e.target.value))}>
                    <option value={0}>[SELECT]</option>
                    {countries.map((c) => (
                      <option key={c.CountryCode} value={c.CountryCode}>{c.CountryName}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Right Column */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "90px" }}>Tinno</span>
                  <input type="text" className="erp-input" style={{ width: "220px" }} value={tinNo} onChange={(e) => setTinNo(e.target.value)} />
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "90px" }}>Panno</span>
                  <input type="text" className="erp-input" style={{ width: "220px" }} value={panNo} onChange={(e) => setPanNo(e.target.value)} />
                </div>
                <div className="erp-field">
                  <span className="erp-label" style={{ width: "90px" }}>Occupation</span>
                  <select className="erp-select" style={{ width: "220px" }}><option value="">[SELECT]</option></select>
                </div>

                {/* Header Checkboxes */}
                <div style={{ border: "1px solid #d5cebf", padding: "6px 8px", background: "#fff", marginTop: "8px" }}>
                  <span className="erp-label" style={{ fontWeight: "bold", display: "block", marginBottom: "4px" }}>Header</span>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 8px" }}>
                    {Object.keys(headers).map((h) => (
                      <label key={h} className="erp-field" style={{ cursor: "pointer" }}>
                        <input type="checkbox" checked={headers[h]} onChange={() => toggleHeader(h)} />
                        <span className="erp-label">{h}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Method */}
                <div style={{ border: "1px solid #d5cebf", padding: "6px 8px", background: "#fff", marginTop: "8px" }}>
                  <span className="erp-label" style={{ fontWeight: "bold", display: "block", marginBottom: "4px" }}>Method</span>
                  <div style={{ display: "flex", gap: "16px", marginBottom: "6px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <input type="radio" name="cs_meth" checked={method === "Listing"} onChange={() => setMethod("Listing")} />
                      Listing
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <input type="radio" name="cs_meth" checked={method === "Sticker"} onChange={() => setMethod("Sticker")} />
                      Sticker
                    </label>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px" }}>
                    <div className="erp-field">
                      <span className="erp-label" style={{ width: "80px" }}>No. of Columns</span>
                      <input type="number" className="erp-input" style={{ width: "40px" }} value={numCols} onChange={(e) => setNumCols(Number(e.target.value))} />
                    </div>
                    <div className="erp-field">
                      <span className="erp-label" style={{ width: "80px" }}>Lines Per Sticker</span>
                      <input type="number" className="erp-input" style={{ width: "40px" }} value={linesPerSticker} onChange={(e) => setLinesPerSticker(Number(e.target.value))} />
                    </div>
                    <div className="erp-field">
                      <span className="erp-label" style={{ width: "80px" }}>Horizontal Space</span>
                      <input type="number" className="erp-input" style={{ width: "40px" }} value={horizSpace} onChange={(e) => setHorizSpace(Number(e.target.value))} />
                    </div>
                    <div className="erp-field">
                      <span className="erp-label" style={{ width: "80px" }}>Vertical Space</span>
                      <input type="number" className="erp-input" style={{ width: "40px" }} value={vertSpace} onChange={(e) => setVertSpace(Number(e.target.value))} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px", marginTop: "16px", justifyContent: "center" }}>
              <button className="erp-btn erp-btn-green" style={{ minWidth: "80px" }} onClick={handleView}>{loading ? "Loading..." : "View"}</button>
              <button className="erp-btn" style={{ minWidth: "80px" }} onClick={() => window.print()}>Print</button>
              <button className="erp-btn erp-btn-red" style={{ minWidth: "80px" }} onClick={handleClose}>Close</button>
            </div>
          </div>
        ) : (
          <div className="erp-grid-wrapper" style={{ margin: 0 }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  {headers.Address && <th>Address</th>}
                  {headers.City && <th>City</th>}
                  {headers.Phone && <th>Phone</th>}
                  <th>Mobile</th>
                  <th>TinNo</th>
                  <th>PanNo</th>
                  <th style={{ textAlign: "right" }}>Discount %</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan={9} style={{ textAlign: "center", padding: "20px", color: "#888" }}>No records found</td></tr>
                ) : (
                  rows.map((r, i) => (
                    <tr key={i} className={selectedIdx === i ? "selected" : ""} onClick={() => setSelectedIdx(i)}>
                      <td>{r.Code}</td>
                      <td>{r.Name}</td>
                      {headers.Address && <td>{r.Address}</td>}
                      {headers.City && <td>{r.City}</td>}
                      {headers.Phone && <td>{r.Phone}</td>}
                      <td>{r.Mobile}</td>
                      <td>{r.TinNo}</td>
                      <td>{r.PanNo}</td>
                      <td style={{ textAlign: "right" }}>{Number(r.DiscountPercent || 0).toFixed(2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
