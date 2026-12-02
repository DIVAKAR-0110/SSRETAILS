import React, { useEffect, useState } from "react";
import "./CombineReports.css";
import {
  API_BASE,
  downloadCombineCsv,
  formatAmount,
} from "./combineReportUtils.jsx";

export default function SupplierChequePrintingReport({ adminId = 1, onClose, onExit }) {
  const [filterType, setFilterType] = useState("Entry No"); // Entry No, Cheque No, Bank
  const [fromDate, setFromDate] = useState("2026-12-01");
  const [toDate, setToDate] = useState("2026-12-01");
  const [fromEntryNo, setFromEntryNo] = useState("");
  const [toEntryNo, setToEntryNo] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [fromChequeNo, setFromChequeNo] = useState("");
  const [toChequeNo, setToChequeNo] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [path, setPath] = useState("");
  const [pathEditable, setPathEditable] = useState(false);

  const [isAll, setIsAll] = useState(true);
  const [dosBased, setDosBased] = useState(false);
  const [isAcPayee, setIsAcPayee] = useState(true);
  const [chequePrintType, setChequePrintType] = useState("Acc Cheque"); // Gen Cheque, Acc Cheque
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("0.00");
  const [chequeDate, setChequeDate] = useState("2026-12-01");

  const [companies, setCompanies] = useState([]);
  const [banks, setBanks] = useState([]);
  const [entryNos, setEntryNos] = useState([]);
  const [chequeNos, setChequeNos] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reports/supplier-cheque-printing/lookups/`)
      .then((res) => res.json())
      .then((data) => {
        setCompanies(data.companies || []);
        setBanks(data.banks || []);
        setEntryNos(data.entry_nos || []);
        setChequeNos(data.cheque_nos || []);
        if (data.design_paths && data.design_paths.length > 0) {
          setPath(data.design_paths[0].filepath || "");
        }
      })
      .catch((err) => console.error("Error loading Cheque Printing lookups:", err));
  }, []);

  const buildPayload = () => ({
    filter_type: filterType,
    from_date: fromDate || null,
    to_date: toDate || null,
    from_entry_no: fromEntryNo,
    to_entry_no: toEntryNo,
    company_code: companyCode ? parseInt(companyCode, 10) : null,
    from_cheque_no: fromChequeNo,
    to_cheque_no: toChequeNo,
    bank_code: bankCode ? parseInt(bankCode, 10) : null,
    is_all: isAll,
    dos_based: dosBased,
    is_ac_payee: isAcPayee,
    cheque_print_type: chequePrintType,
    name: name.slice(0, 100),
    amount: parseFloat(amount || 0) || 0,
    cheque_date: chequeDate || null,
  });

  const handleLoadGrid = () => {
    setLoading(true);
    fetch(`${API_BASE}/reports/supplier-cheque-printing/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    })
      .then((res) => res.json())
      .then((data) => {
        setRows(data.rows || []);
        setTotalAmount(data.total_amount || 0);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Filter error:", err);
        setLoading(false);
      });
  };

  const handleSaveGenCheque = async () => {
    if (!name.trim()) return;
    await fetch(`${API_BASE}/reports/supplier-cheque-printing/save_gen_cheque/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim().slice(0, 100),
        amount: parseFloat(amount || 0) || 0,
        cheque_date: chequeDate || null,
        user_id: adminId || 1,
      }),
    });
    handleLoadGrid();
  };

  const handleSavePath = () => {
    if (!pathEditable) {
      setPathEditable(true);
      return;
    }
    fetch(`${API_BASE}/reports/supplier-cheque-printing/save_path/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: "DefaultCheque", filepath: path }),
    })
      .then((r) => r.json())
      .then(() => setPathEditable(false))
      .catch((err) => console.error("Path save error:", err));
  };

  const toggleSelectRow = (idx) => {
    setRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, is_select: !r.is_select } : r))
    );
  };

  const handleExport = () => {
    downloadCombineCsv(
      "supplier-cheque-printing",
      buildPayload(),
      "ChequePrinting.csv"
    ).catch((err) => console.error("Export error:", err));
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="cmb-report-container">
      <div className="cmb-report-header">CHEQUE PRINTING</div>

      <fieldset className="cmb-filter-fieldset">
        <legend className="cmb-filter-legend">Filtering Details</legend>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.05fr 1.15fr 1.35fr",
            gap: "8px 16px",
            marginTop: "4px",
            alignItems: "start",
          }}
        >
          {/* Column 1 */}
          <div className="cmb-left-col">
            <div className="cmb-radio-box">
              <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
                Filter Type
              </label>
              <div className="cmb-radio-group-frame" style={{ gap: "12px", padding: "3px 8px" }}>
                {["Entry No", "Cheque No", "Bank"].map((ft) => (
                  <label key={ft} className="cmb-radio-label">
                    <input
                      type="radio"
                      name="chkFilterType"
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
              <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
                From Date
              </label>
              <input
                type="date"
                className="cmb-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
                To Date
              </label>
              <input
                type="date"
                className="cmb-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
                From EntryNo
              </label>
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
              <label className="cmb-field-label" style={{ width: "80px", minWidth: "80px" }}>
                To EntryNo
              </label>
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
          </div>

          {/* Column 2 */}
          <div className="cmb-left-col">
            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "92px", minWidth: "92px" }}>
                Company
              </label>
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
              <label className="cmb-field-label" style={{ width: "92px", minWidth: "92px" }}>
                From Cheque No
              </label>
              <select
                className="cmb-select"
                value={fromChequeNo}
                onChange={(e) => setFromChequeNo(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {chequeNos.map((cn) => (
                  <option key={cn} value={cn}>
                    {cn}
                  </option>
                ))}
              </select>
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "92px", minWidth: "92px" }}>
                To Cheque No
              </label>
              <select
                className="cmb-select"
                value={toChequeNo}
                onChange={(e) => setToChequeNo(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {chequeNos.map((cn) => (
                  <option key={cn} value={cn}>
                    {cn}
                  </option>
                ))}
              </select>
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "92px", minWidth: "92px" }}>
                Bank Cheque
              </label>
              <select
                className="cmb-select"
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value)}
              >
                <option value="">[SELECT]</option>
                {banks.map((b) => (
                  <option key={b.Code} value={b.Code}>
                    {b.Name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="cmb-btn cmb-btn-red"
                style={{ minWidth: "56px", height: "22px", padding: "0 8px" }}
                onClick={() => setBankCode("")}
              >
                Delete
              </button>
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "92px", minWidth: "92px" }}>
                Path
              </label>
              <input
                type="text"
                className="cmb-input"
                value={path}
                maxLength={500}
                readOnly={!pathEditable}
                onChange={(e) => setPath(e.target.value)}
              />
              <button
                type="button"
                className="cmb-btn"
                style={{ minWidth: "28px", height: "22px", padding: "0 6px" }}
                onClick={() => setPathEditable(true)}
              >
                ...
              </button>
              <button
                type="button"
                className="cmb-btn cmb-btn-green"
                style={{ minWidth: "64px", height: "22px", padding: "0 8px" }}
                onClick={handleSavePath}
              >
                {pathEditable ? "Save" : "Path Edit"}
              </button>
            </div>
          </div>

          {/* Column 3 */}
          <div className="cmb-left-col">
            <div className="cmb-field-row" style={{ gap: "24px", height: "22px" }}>
              <label className="cmb-check-label">
                <input
                  type="checkbox"
                  checked={isAll}
                  onChange={(e) => setIsAll(e.target.checked)}
                />
                IsAll
              </label>
              <label className="cmb-check-label">
                <input
                  type="checkbox"
                  checked={dosBased}
                  onChange={(e) => setDosBased(e.target.checked)}
                />
                Dos Based
              </label>
              <label className="cmb-check-label">
                <input
                  type="checkbox"
                  checked={isAcPayee}
                  onChange={(e) => setIsAcPayee(e.target.checked)}
                />
                IsA/cPayee
              </label>
            </div>

            <div className="cmb-radio-box">
              <label className="cmb-field-label" style={{ width: "98px", minWidth: "98px" }}>
                Cheque PrintType
              </label>
              <div className="cmb-radio-group-frame" style={{ gap: "30px", padding: "3px 10px" }}>
                {["Gen Cheque", "Acc Cheque"].map((pt) => (
                  <label key={pt} className="cmb-radio-label">
                    <input
                      type="radio"
                      name="chkPrintType"
                      value={pt}
                      checked={chequePrintType === pt}
                      onChange={() => setChequePrintType(pt)}
                    />
                    {pt}
                  </label>
                ))}
              </div>
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "98px", minWidth: "98px" }}>
                Name
              </label>
              <input
                type="text"
                className="cmb-input"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "98px", minWidth: "98px" }}>
                Amount
              </label>
              <input
                type="number"
                step="0.01"
                className="cmb-input"
                style={{ textAlign: "right" }}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="cmb-field-row">
              <label className="cmb-field-label" style={{ width: "98px", minWidth: "98px" }}>
                Cheque Date
              </label>
              <input
                type="date"
                className="cmb-input"
                value={chequeDate}
                onChange={(e) => setChequeDate(e.target.value)}
              />
            </div>
          </div>
        </div>
      </fieldset>

      {/* Grid */}
      <div className="cmb-grid-wrapper">
        <table className="cmb-table">
          <thead>
            <tr>
              <th>EntryNo</th>
              <th>EntryDate</th>
              <th>DD_ChequeDate</th>
              <th>Supplier Name</th>
              <th>CityName</th>
              <th>ChequeNo</th>
              <th className="cmb-num">Amount</th>
              <th style={{ textAlign: "center" }}>ISSelect</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="cmb-empty-cell">
                  {loading ? "Loading cheques..." : "Click Grid View to load cheque records."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.entry_no}</td>
                  <td>{r.entry_date}</td>
                  <td>{r.dd_cheque_date}</td>
                  <td>{r.supplier_name}</td>
                  <td>{r.city_name}</td>
                  <td>{r.cheque_no}</td>
                  <td className="cmb-num">{formatAmount(r.amount)}</td>
                  <td style={{ textAlign: "center" }}>
                    <input
                      type="checkbox"
                      checked={!!r.is_select}
                      onChange={() => toggleSelectRow(idx)}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Actions matching Image 1 */}
      <div className="cmb-status-bar">
        <span>
          Total Records: {rows.length} | Total Amount: ₹ {formatAmount(totalAmount)}
        </span>
        <div className="cmb-actions-row">
          {chequePrintType === "Gen Cheque" && (
            <button
              type="button"
              className="cmb-btn cmb-btn-green"
              onClick={handleSaveGenCheque}
            >
              Save Gen Cheque
            </button>
          )}
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            onClick={handleLoadGrid}
            disabled={loading}
          >
            {loading ? "Loading..." : "Grid View"}
          </button>
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            onClick={() => window.print()}
          >
            Print View
          </button>
          <button
            type="button"
            className="cmb-btn cmb-btn-green"
            onClick={handleExport}
          >
            ExportToXL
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
  );
}
