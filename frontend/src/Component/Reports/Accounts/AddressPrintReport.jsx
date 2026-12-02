import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import { API_BASE, downloadCombineCsv } from "./combineReportUtils.jsx";

export default function AddressPrintReport({ onClose, onExit }) {
  const [filterType, setFilterType] = useState("EntryNo"); // EntryNo, Party, General
  const [fromDate, setFromDate] = useState("2025-04-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [companyCode, setCompanyCode] = useState("");
  const [fromEntryNo, setFromEntryNo] = useState("");
  const [toEntryNo, setToEntryNo] = useState("");
  const [accountNo, setAccountNo] = useState("");
  const [supplierCode, setSupplierCode] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [path, setPath] = useState("");
  const [pathEditable, setPathEditable] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [entryNos, setEntryNos] = useState([]);
  const [accNos, setAccNos] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/address-print/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setCompanies(data.companies || []);
        setSuppliers(data.suppliers || []);
        setEntryNos(data.entry_nos || []);
        setAccNos(data.acc_nos || []);
      })
      .catch((err) => console.error("Error loading Address Print lookups:", err));
  }, []);

  const handleSelectSupplier = (val) => {
    setSupplierCode(val);
    const found = suppliers.find((s) => String(s.Code) === String(val));
    if (found) {
      setName(found.Name || "");
      const formattedAddr = [found.Address, found.CityName, found.Pincode]
        .filter(Boolean)
        .join(", ");
      setAddress(formattedAddr);
      if (found.AccountNo) setAccountNo(found.AccountNo);
    } else {
      setName("");
      setAddress("");
    }
  };

  const buildPayload = () => ({
    filter_type: filterType,
    from_date: fromDate || null,
    to_date: toDate || null,
    company_code: companyCode ? parseInt(companyCode, 10) : null,
    from_entry_no: fromEntryNo,
    to_entry_no: toEntryNo,
    account_no: accountNo,
    supplier_code: supplierCode ? parseInt(supplierCode, 10) : null,
    name: name.slice(0, 100),
    address: address.slice(0, 400),
    path: path.slice(0, 500),
  });

  const handleFetchAndPrint = (shouldPrint = false) => {
    setLoading(true);
    fetch(`${API_BASE}/reports/address-print/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setLoading(false);
        if (shouldPrint) {
          setTimeout(() => window.print(), 100);
        }
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleExport = () => {
    downloadCombineCsv("address-print", buildPayload(), "AddressPrint.csv").catch((err) =>
      console.error("Export error:", err)
    );
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">ADDRESS PRINT</div>

      <div className="cmb-filter-fieldset" style={{ maxWidth: "700px" }}>
        <div className="cmb-left-col" style={{ gap: "7px" }}>
          <div className="cmb-radio-box">
            <label className="cmb-field-label">Filter Type</label>
            <div className="cmb-radio-group-frame" style={{ gap: "60px", padding: "3px 12px" }}>
              {["EntryNo", "Party", "General"].map((ft) => (
                <label key={ft} className="cmb-radio-label">
                  <input
                    type="radio"
                    name="addrFilterType"
                    value={ft}
                    checked={filterType === ft}
                    onChange={() => setFilterType(ft)}
                  />
                  {ft}
                </label>
              ))}
            </div>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label">From Date 1</label>
            <input
              type="date"
              className="cmb-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label">To Date 2</label>
            <input
              type="date"
              className="cmb-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label">Company</label>
            <select
              className="cmb-select"
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {companies.map((c) => (
                <option key={c.Code} value={c.Code}>
                  {c.Name}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label">From Entry No 3</label>
            <select
              className="cmb-select"
              value={fromEntryNo}
              onChange={(e) => setFromEntryNo(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {entryNos.map((en) => (
                <option key={en} value={en}>
                  {en}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label">To Entry No 4</label>
            <select
              className="cmb-select"
              value={toEntryNo}
              onChange={(e) => setToEntryNo(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {entryNos.map((en) => (
                <option key={en} value={en}>
                  {en}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label">Account No</label>
            <select
              className="cmb-select"
              value={accountNo}
              onChange={(e) => setAccountNo(e.target.value)}
            >
              <option value="">[SELECT]</option>
              {accNos.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label">Name</label>
            {filterType === "General" ? (
              <input
                type="text"
                className="cmb-input"
                maxLength={100}
                placeholder="Enter recipient name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            ) : (
              <select
                className="cmb-select"
                value={supplierCode}
                onChange={(e) => handleSelectSupplier(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {suppliers.map((s) => (
                  <option key={s.Code} value={s.Code}>
                    {s.Name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="cmb-field-row" style={{ alignItems: "flex-start" }}>
            <label className="cmb-field-label" style={{ marginTop: "4px" }}>
              Address
            </label>
            <textarea
              className="cmb-input"
              maxLength={400}
              rows={3}
              style={{ height: "54px", padding: "4px 6px", resize: "vertical" }}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="cmb-field-row">
            <label className="cmb-field-label">Path</label>
            <input
              type="text"
              className="cmb-input"
              maxLength={500}
              value={path}
              readOnly={!pathEditable}
              onChange={(e) => setPath(e.target.value)}
            />
            <button
              type="button"
              className="cmb-btn"
              style={{ minWidth: "38px", height: "22px", padding: "0 8px" }}
              onClick={() => setPathEditable(true)}
            >
              ...
            </button>
            <button
              type="button"
              className="cmb-btn cmb-btn-green"
              style={{ minWidth: "90px", height: "22px" }}
              onClick={() => setPathEditable(!pathEditable)}
            >
              {pathEditable ? "Done" : "Path Edit"}
            </button>
          </div>

          <div className="cmb-actions-row" style={{ marginLeft: "118px", justifyContent: "flex-start", marginTop: "4px" }}>
            <button
              type="button"
              className="cmb-btn cmb-btn-green"
              onClick={() => handleFetchAndPrint(true)}
              disabled={loading}
            >
              {loading ? "Loading..." : "Print View"}
            </button>
            <button
              type="button"
              className="cmb-btn cmb-btn-green"
              onClick={() => handleFetchAndPrint(false)}
              disabled={loading}
            >
              Preview
            </button>
            <button
              type="button"
              className="cmb-btn cmb-btn-green"
              onClick={handleExport}
            >
              ExportTOXL
            </button>
            <button
              type="button"
              className="cmb-btn cmb-btn-red"
              onClick={handleClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Mailing Address Label Preview Grid */}
      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>Ref / Entry No</th>
              <th>Name</th>
              <th>Address</th>
              <th>City</th>
              <th>Pincode</th>
              <th>Mobile</th>
              <th>Account No</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="cmb-empty-cell">
                  Select Filter criteria and click <strong>Preview</strong> or <strong>Print View</strong>.
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.entry_no}</td>
                  <td>{r.name}</td>
                  <td>{r.address}</td>
                  <td>{r.city_name}</td>
                  <td>{r.pincode}</td>
                  <td>{r.mobile}</td>
                  <td>{r.account_no}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
