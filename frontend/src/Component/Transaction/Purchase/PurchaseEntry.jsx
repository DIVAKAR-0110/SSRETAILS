// frontend/src/Component/Transaction/Purchase/PurchaseEntry.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./PurchaseEntry.css";

const API_BASE = "http://localhost:8000";

export default function PurchaseEntry({ adminId, isUpdation = false, onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("Purchase");

  // Masters
  const [locations, setLocations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // Form Header State
  const [selectedLocation, setSelectedLocation] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState(1);
  const [purchaseType, setPurchaseType] = useState("PURCHASE");
  const [entryDate, setEntryDate] = useState("2025-08-02");
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [selectedSubSupplier, setSelectedSubSupplier] = useState("");
  const [supplierAddress, setSupplierAddress] = useState("");
  const [entryType, setEntryType] = useState("DIRECT");
  const [template, setTemplate] = useState("");
  const [lastEntryNo, setLastEntryNo] = useState("");
  const [entryNo, setEntryNo] = useState("");
  const [invNo, setInvNo] = useState("");
  const [invDate, setInvDate] = useState("2025-08-02");
  const [dueDate, setDueDate] = useState("2025-08-02");
  const [dueDays, setDueDays] = useState("0.00");
  const [dcExists, setDcExists] = useState(false);
  const [dcNo, setDcNo] = useState("");
  const [dcDate, setDcDate] = useState("2025-08-02");
  const [agentName, setAgentName] = useState("");
  const [agentAddress, setAgentAddress] = useState("");
  const [agentCommPer, setAgentCommPer] = useState("0.00");
  const [billDefaultMargin, setBillDefaultMargin] = useState("0.00");
  const [additionalPer, setAdditionalPer] = useState("0.00");
  const [rowDiscount, setRowDiscount] = useState(false);
  const [remarks, setRemarks] = useState("");

  // Sub grids
  const [lrDetails, setLrDetails] = useState([
    { transport_name: "DIRECT", lr_no: "", lr_date: "2025-08-02", no_of_bundles: 0, opened: false }
  ]);
  const [marginDetails, setMarginDetails] = useState([
    { particulars: "GST 5%", type: "+", percent: 5, amount_on: 0, amount: 0, roundoff: 0, net_amount: 0, include: true, inv: true }
  ]);
  const [discountDetails, setDiscountDetails] = useState([
    { days: 30, percent: 2, include: true }
  ]);

  // Items grid (Details Tab)
  const [barcodeInput, setBarcodeInput] = useState("");
  const [items, setItems] = useState([]);

  // Recall / Updation
  const [recallEntryNo, setRecallEntryNo] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleClose = onClose || onExit || (() => {});

  useEffect(() => {
    // 1. Fetch Locations
    axios.get(`${API_BASE}/locations/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setLocations(data);
        if (data.length > 0) setSelectedLocation(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading locations:", err));

    // 2. Fetch Companies
    axios.get(`${API_BASE}/company/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setCompanies(data);
        if (data.length > 0) setSelectedCompany(data[0].id || data[0].code || 1);
      })
      .catch((err) => console.error("Error loading companies:", err));

    // 3. Fetch Suppliers
    axios.get(`${API_BASE}/suppliers/`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setSuppliers(data);
        if (data.length > 0) {
          setSelectedSupplier(data[0].id || data[0].SupplierCode || 1);
          setSupplierAddress(data[0].Address || "KOLLEGAL");
        }
      })
      .catch((err) => console.error("Error loading suppliers:", err));

    // 4. Fetch Next Entry No
    fetchNextEntryNo(1);
  }, []);

  const fetchNextEntryNo = (locCode) => {
    axios.get(`${API_BASE}/api/purchase-entry/next-entry-no/`, {
      params: { location_code: locCode }
    })
      .then((res) => {
        if (res.data?.next_entry_no) {
          setEntryNo(res.data.next_entry_no);
          setLastEntryNo(res.data.next_entry_no);
        }
      })
      .catch((err) => console.error("Error fetching next entry no:", err));
  };

  const handleSupplierChange = (e) => {
    const code = e.target.value;
    setSelectedSupplier(code);
    const supp = suppliers.find((s) => String(s.id || s.SupplierCode) === String(code));
    if (supp) {
      setSupplierAddress(supp.Address || "");
    }
  };

  const handleAddBarcode = () => {
    if (!barcodeInput.trim()) return;
    axios.get(`${API_BASE}/api/purchase-entry/lookup-barcode/`, {
      params: { barcode: barcodeInput.trim() }
    })
      .then((res) => {
        if (res.data?.success && res.data?.item) {
          const it = res.data.item;
          setItems((prev) => [
            ...prev,
            {
              barcode: it.barcode,
              particulars: it.particulars,
              product_code: 1,
              design_no: "",
              qty: 1,
              mtrs: 0,
              rate: it.rate || 100,
              discount_per: 0,
              discount: 0,
              landed_cost: it.rate || 100,
              amount: it.rate || 100,
              sales_rate: it.sale_rate || 150,
              mrp: it.mrp || 150,
            }
          ]);
          setBarcodeInput("");
        }
      })
      .catch((err) => console.error("Barcode lookup error:", err));
  };

  const handleItemChange = (idx, field, val) => {
    const updated = [...items];
    const num = parseFloat(val) || 0;
    updated[idx][field] = num;
    if (field === "qty" || field === "rate" || field === "discount_per") {
      const qty = updated[idx].qty || 0;
      const rate = updated[idx].rate || 0;
      const discPer = updated[idx].discount_per || 0;
      const gross = qty * rate;
      const disc = (gross * discPer) / 100;
      updated[idx].discount = disc;
      updated[idx].amount = gross - disc;
      updated[idx].landed_cost = qty > 0 ? (gross - disc) / qty : rate;
    }
    setItems(updated);
  };

  const handleRecall = () => {
    if (!recallEntryNo.trim()) return;
    axios.get(`${API_BASE}/api/purchase-entry/lookup-purchase/`, {
      params: { entry_no: recallEntryNo.trim(), location_code: selectedLocation }
    })
      .then((res) => {
        if (res.data?.success && res.data?.purchase) {
          const p = res.data.purchase;
          setEntryNo(p.entry_no);
          setEntryDate(p.entry_date);
          setSelectedSupplier(p.supplier_code);
          setInvNo(p.inv_no);
          setInvDate(p.inv_date);
          setDueDate(p.due_date);
          setDcExists(p.dc_exists);
          setDcNo(p.dc_no);
          setRemarks(p.remarks);
          setItems(res.data.items || []);
          setStatusMsg(`Purchase Entry ${p.entry_no} loaded successfully.`);
          setIsSuccess(true);
        } else {
          setStatusMsg(res.data?.message || "Entry not found.");
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Recall failed: " + err.message);
        setIsSuccess(false);
      });
  };

  const totalItemValue = items.reduce((acc, it) => acc + (parseFloat(it.amount) || 0), 0);
  const totalQty = items.reduce((acc, it) => acc + (parseFloat(it.qty) || 0), 0);
  const totalMtrs = items.reduce((acc, it) => acc + (parseFloat(it.mtrs) || 0), 0);

  const handleSave = () => {
    if (items.length === 0) {
      setStatusMsg("Please add at least one line item before saving.");
      setIsSuccess(false);
      return;
    }
    setLoading(true);
    setStatusMsg("");

    const payload = {
      location_code: parseInt(selectedLocation) || 1,
      company_code: parseInt(selectedCompany) || 1,
      supplier_code: parseInt(selectedSupplier) || 1,
      sub_supplier_code: parseInt(selectedSubSupplier) || 0,
      entry_date: entryDate,
      inv_no: invNo,
      inv_date: invDate,
      due_date: dueDate,
      dc_exists: dcExists,
      dc_no: dcNo,
      dc_date: dcDate,
      agent_code: 0,
      agent_comm_per: parseFloat(agentCommPer) || 0,
      margin_per: parseFloat(billDefaultMargin) || 0,
      additional_per: parseFloat(additionalPer) || 0,
      remarks: remarks,
      items: items.map((it) => ({
        barcode: it.barcode,
        particulars: it.particulars,
        product_code: it.product_code || 1,
        item_code: 1,
        design_no: it.design_no || "",
        qty: parseFloat(it.qty) || 1,
        mtrs: parseFloat(it.mtrs) || 0,
        rate: parseFloat(it.rate) || 0,
        discount_per: parseFloat(it.discount_per) || 0,
        discount: parseFloat(it.discount) || 0,
        landed_cost: parseFloat(it.landed_cost) || 0,
        amount: parseFloat(it.amount) || 0,
        sales_rate: parseFloat(it.sales_rate) || 0,
        mrp: parseFloat(it.mrp) || 0,
      })),
      lr_details: lrDetails.map((lr) => ({
        transport_code: 0,
        lr_no: lr.lr_no || "DIRECT",
        lr_date: lr.lr_date || entryDate,
        no_of_bundles: parseInt(lr.no_of_bundles) || 0,
        opened: !!lr.opened,
      })),
      discount_details: discountDetails.map((d) => ({
        days: parseInt(d.days) || 0,
        percent: parseFloat(d.percent) || 0,
        include: !!d.include,
      }))
    };

    axios.post(`${API_BASE}/api/purchase-entry/save-purchase/`, payload)
      .then((res) => {
        if (res.data?.success) {
          setStatusMsg(res.data.message);
          setIsSuccess(true);
          setItems([]);
          fetchNextEntryNo(selectedLocation);
        } else {
          setStatusMsg(res.data?.message || "Save failed.");
          setIsSuccess(false);
        }
      })
      .catch((err) => {
        setStatusMsg("Error saving purchase entry: " + (err.response?.data?.message || err.message));
        setIsSuccess(false);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="pe-root">
      <fieldset className="pe-fieldset">
        <legend className="pe-legend">
          {isUpdation ? "PURCHASE UPDATION (T/R)" : "PURCHASE (T/R)"}
        </legend>

        {statusMsg && (
          <div className={`pe-status-banner ${isSuccess ? "success" : "error"}`}>
            {statusMsg}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="pe-tab-header">
          {["Purchase", "Details", "Summary", "Accounts"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`pe-tab-btn ${activeTab === tab ? "active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab Content: Purchase */}
        {activeTab === "Purchase" && (
          <div>
            <div className="pe-form-row">
              <div className="pe-field-group">
                <label>Location</label>
                <select
                  className="pe-select"
                  value={selectedLocation}
                  onChange={(e) => {
                    setSelectedLocation(e.target.value);
                    fetchNextEntryNo(e.target.value);
                  }}
                  style={{ width: "130px" }}
                >
                  {locations.map((loc) => (
                    <option key={loc.id || loc.code} value={loc.id || loc.code}>
                      {loc.name || loc.loc_name || "KOLLEGAL"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pe-field-group">
                <label>Supplier Name</label>
                <select
                  className="pe-select"
                  value={selectedSupplier}
                  onChange={handleSupplierChange}
                  style={{ width: "180px" }}
                >
                  <option value="">[SELECT]</option>
                  {suppliers.map((s) => (
                    <option key={s.id || s.SupplierCode} value={s.id || s.SupplierCode}>
                      {s.SupplierName || s.name || `Supplier ${s.id}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pe-field-group">
                <label>Sub Supplier</label>
                <select
                  className="pe-select"
                  value={selectedSubSupplier}
                  onChange={(e) => setSelectedSubSupplier(e.target.value)}
                  style={{ width: "130px" }}
                >
                  <option value="">[SELECT]</option>
                </select>
              </div>

              <div className="pe-field-group">
                <label>Last Entry No.</label>
                <input
                  type="text"
                  className="pe-input"
                  value={lastEntryNo}
                  readOnly
                  style={{ width: "100px", backgroundColor: "#f0ede6" }}
                />
              </div>
            </div>

            <div className="pe-form-row">
              <div className="pe-field-group">
                <label>Company Name</label>
                <select
                  className="pe-select"
                  value={selectedCompany}
                  onChange={(e) => setSelectedCompany(e.target.value)}
                  style={{ width: "130px" }}
                >
                  {companies.map((c) => (
                    <option key={c.id || c.code} value={c.id || c.code}>
                      {c.name || c.comp_name || "SRI GANESHAA SILKS"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pe-field-group" style={{ flex: 1 }}>
                <label>Address</label>
                <textarea
                  className="pe-textarea"
                  rows={2}
                  value={supplierAddress}
                  onChange={(e) => setSupplierAddress(e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>

              <div className="pe-field-group">
                <label>Invoice No.</label>
                <input
                  type="text"
                  className="pe-input"
                  value={invNo}
                  onChange={(e) => setInvNo(e.target.value)}
                  style={{ width: "100px" }}
                />
              </div>

              <div className="pe-field-group">
                <label>Invoice Date</label>
                <input
                  type="date"
                  className="pe-input"
                  value={invDate}
                  onChange={(e) => setInvDate(e.target.value)}
                  style={{ width: "110px" }}
                />
              </div>
            </div>

            <div className="pe-form-row">
              <div className="pe-field-group">
                <label>Purchase Type</label>
                <select
                  className="pe-select"
                  value={purchaseType}
                  onChange={(e) => setPurchaseType(e.target.value)}
                  style={{ width: "130px" }}
                >
                  <option value="PURCHASE">PURCHASE</option>
                  <option value="CONSIGNMENT">CONSIGNMENT</option>
                </select>
              </div>

              <div className="pe-field-group">
                <label>Entry Type</label>
                <select
                  className="pe-select"
                  value={entryType}
                  onChange={(e) => setEntryType(e.target.value)}
                  style={{ width: "100px" }}
                >
                  <option value="DIRECT">DIRECT</option>
                  <option value="PO">PO</option>
                  <option value="DC">DC</option>
                </select>
              </div>

              <div className="pe-field-group">
                <label>Template</label>
                <select
                  className="pe-select"
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                  style={{ width: "100px" }}
                >
                  <option value="">[SELECT]</option>
                </select>
              </div>

              <div className="pe-field-group">
                <label>Entry Date</label>
                <input
                  type="date"
                  className="pe-input"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  style={{ width: "110px" }}
                />
              </div>

              <div className="pe-field-group">
                <label>Due Date</label>
                <input
                  type="date"
                  className="pe-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  style={{ width: "110px" }}
                />
              </div>

              <div className="pe-field-group">
                <label>Due Days</label>
                <input
                  type="text"
                  className="pe-input"
                  value={dueDays}
                  onChange={(e) => setDueDays(e.target.value)}
                  style={{ width: "60px", textAlign: "right" }}
                />
              </div>
            </div>

            <div className="pe-form-row">
              <div className="pe-field-group">
                <label>
                  <input
                    type="checkbox"
                    checked={dcExists}
                    onChange={(e) => setDcExists(e.target.checked)}
                  />{" "}
                  DC
                </label>
                <input
                  type="text"
                  className="pe-input"
                  value={dcNo}
                  onChange={(e) => setDcNo(e.target.value)}
                  placeholder="DC No."
                  disabled={!dcExists}
                  style={{ width: "100px" }}
                />
                <input
                  type="date"
                  className="pe-input"
                  value={dcDate}
                  onChange={(e) => setDcDate(e.target.value)}
                  disabled={!dcExists}
                  style={{ width: "110px" }}
                />
              </div>

              <div className="pe-field-group">
                <label>Agent Name</label>
                <select
                  className="pe-select"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  style={{ width: "130px" }}
                >
                  <option value="">[SELECT]</option>
                </select>
              </div>

              <div className="pe-field-group">
                <label>Agent (%)</label>
                <input
                  type="text"
                  className="pe-input"
                  value={agentCommPer}
                  onChange={(e) => setAgentCommPer(e.target.value)}
                  style={{ width: "60px", textAlign: "right" }}
                />
              </div>
            </div>

            {/* Split Grids: LR & Margins | Cash Discount */}
            <div className="pe-grids-split">
              <div className="pe-grid-left">
                {/* LR Details */}
                <div>
                  <div className="pe-subheading">
                    <span>LR DETAILS</span>
                    <label>
                      <input type="checkbox" /> Load All LR
                    </label>
                  </div>
                  <div className="pe-table-container">
                    <table className="pe-table">
                      <thead>
                        <tr>
                          <th>Transport</th>
                          <th>LR No.</th>
                          <th>LR Date</th>
                          <th>Bundles</th>
                          <th>Opened</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lrDetails.map((lr, idx) => (
                          <tr key={idx}>
                            <td>
                              <input
                                type="text"
                                className="pe-input"
                                value={lr.transport_name}
                                onChange={(e) => {
                                  const upd = [...lrDetails];
                                  upd[idx].transport_name = e.target.value;
                                  setLrDetails(upd);
                                }}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                className="pe-input"
                                value={lr.lr_no}
                                onChange={(e) => {
                                  const upd = [...lrDetails];
                                  upd[idx].lr_no = e.target.value;
                                  setLrDetails(upd);
                                }}
                              />
                            </td>
                            <td>
                              <input
                                type="date"
                                className="pe-input"
                                value={lr.lr_date}
                                onChange={(e) => {
                                  const upd = [...lrDetails];
                                  upd[idx].lr_date = e.target.value;
                                  setLrDetails(upd);
                                }}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                className="pe-input"
                                value={lr.no_of_bundles}
                                onChange={(e) => {
                                  const upd = [...lrDetails];
                                  upd[idx].no_of_bundles = e.target.value;
                                  setLrDetails(upd);
                                }}
                                style={{ width: "50px" }}
                              />
                            </td>
                            <td style={{ textAlign: "center" }}>
                              <input
                                type="checkbox"
                                checked={lr.opened}
                                onChange={(e) => {
                                  const upd = [...lrDetails];
                                  upd[idx].opened = e.target.checked;
                                  setLrDetails(upd);
                                }}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Margin Details */}
                <div>
                  <div className="pe-subheading">
                    <span>MARGIN DETAILS</span>
                    <span>Item Value: {totalItemValue.toFixed(2)}</span>
                  </div>
                  <div className="pe-table-container">
                    <table className="pe-table">
                      <thead>
                        <tr>
                          <th>Particulars</th>
                          <th>Type</th>
                          <th>Percent</th>
                          <th>Amount On</th>
                          <th>Amount</th>
                          <th>RoundOff</th>
                          <th>Net Amount</th>
                          <th>Include</th>
                          <th>Inv</th>
                        </tr>
                      </thead>
                      <tbody>
                        {marginDetails.map((m, idx) => (
                          <tr key={idx}>
                            <td>{m.particulars}</td>
                            <td>{m.type}</td>
                            <td>{m.percent}</td>
                            <td>{totalItemValue.toFixed(2)}</td>
                            <td>{((totalItemValue * m.percent) / 100).toFixed(2)}</td>
                            <td>0.00</td>
                            <td>{((totalItemValue * m.percent) / 100).toFixed(2)}</td>
                            <td style={{ textAlign: "center" }}>
                              <input type="checkbox" checked={m.include} readOnly />
                            </td>
                            <td style={{ textAlign: "center" }}>
                              <input type="checkbox" checked={m.inv} readOnly />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Cash Discount Details */}
              <div className="pe-grid-right">
                <div className="pe-subheading">
                  <span>CASH DISCOUNT DETAILS</span>
                </div>
                <div className="pe-table-container">
                  <table className="pe-table">
                    <thead>
                      <tr>
                        <th>Days</th>
                        <th>Percent</th>
                        <th>Include</th>
                      </tr>
                    </thead>
                    <tbody>
                      {discountDetails.map((d, idx) => (
                        <tr key={idx}>
                          <td>{d.days}</td>
                          <td>{d.percent}</td>
                          <td style={{ textAlign: "center" }}>
                            <input type="checkbox" checked={d.include} readOnly />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div className="pe-field-group">
                    <label>Bill Default Margin (%)</label>
                    <input
                      type="text"
                      className="pe-input"
                      value={billDefaultMargin}
                      onChange={(e) => setBillDefaultMargin(e.target.value)}
                      style={{ width: "60px", textAlign: "right" }}
                    />
                  </div>
                  <div className="pe-field-group">
                    <label>Additional (%)</label>
                    <input
                      type="text"
                      className="pe-input"
                      value={additionalPer}
                      onChange={(e) => setAdditionalPer(e.target.value)}
                      style={{ width: "60px", textAlign: "right" }}
                    />
                    <label>
                      <input
                        type="checkbox"
                        checked={rowDiscount}
                        onChange={(e) => setRowDiscount(e.target.checked)}
                      />{" "}
                      Row Discount
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content: Details */}
        {activeTab === "Details" && (
          <div>
            <div className="pe-form-row">
              <div className="pe-field-group">
                <label>Scan Barcode</label>
                <input
                  type="text"
                  className="pe-input"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddBarcode();
                  }}
                  placeholder="Enter barcode & press Enter"
                  style={{ width: "200px" }}
                />
                <button type="button" className="pe-btn" onClick={handleAddBarcode}>
                  Add Item
                </button>
              </div>
            </div>

            <div className="pe-table-container" style={{ maxHeight: "300px" }}>
              <table className="pe-table">
                <thead>
                  <tr>
                    <th>Barcode</th>
                    <th>Particulars</th>
                    <th>Qty</th>
                    <th>Mtrs</th>
                    <th>Rate</th>
                    <th>Disc (%)</th>
                    <th>Disc Amt</th>
                    <th>Landed Cost</th>
                    <th>Amount</th>
                    <th>Sales Rate</th>
                    <th>MRP</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={12} style={{ textAlign: "center", color: "#888", padding: "16px" }}>
                        No items added. Scan a barcode above or recall an existing entry.
                      </td>
                    </tr>
                  ) : (
                    items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{it.barcode}</td>
                        <td>{it.particulars}</td>
                        <td>
                          <input
                            type="number"
                            className="pe-input"
                            value={it.qty}
                            onChange={(e) => handleItemChange(idx, "qty", e.target.value)}
                            style={{ width: "50px", textAlign: "right" }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="pe-input"
                            value={it.mtrs}
                            onChange={(e) => handleItemChange(idx, "mtrs", e.target.value)}
                            style={{ width: "50px", textAlign: "right" }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="pe-input"
                            value={it.rate}
                            onChange={(e) => handleItemChange(idx, "rate", e.target.value)}
                            style={{ width: "70px", textAlign: "right" }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="pe-input"
                            value={it.discount_per}
                            onChange={(e) => handleItemChange(idx, "discount_per", e.target.value)}
                            style={{ width: "50px", textAlign: "right" }}
                          />
                        </td>
                        <td style={{ textAlign: "right" }}>{(it.discount || 0).toFixed(2)}</td>
                        <td style={{ textAlign: "right" }}>{(it.landed_cost || 0).toFixed(2)}</td>
                        <td style={{ textAlign: "right", fontWeight: "600" }}>
                          {(it.amount || 0).toFixed(2)}
                        </td>
                        <td>
                          <input
                            type="number"
                            className="pe-input"
                            value={it.sales_rate}
                            onChange={(e) => handleItemChange(idx, "sales_rate", e.target.value)}
                            style={{ width: "70px", textAlign: "right" }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="pe-input"
                            value={it.mrp}
                            onChange={(e) => handleItemChange(idx, "mrp", e.target.value)}
                            style={{ width: "70px", textAlign: "right" }}
                          />
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            type="button"
                            className="pe-btn pe-btn-close"
                            onClick={() => setItems(items.filter((_, i) => i !== idx))}
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab Content: Summary */}
        {activeTab === "Summary" && (
          <div style={{ padding: "12px", background: "#fff", border: "1px solid #dcd7ce" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", maxWidth: "450px" }}>
              <label>Total Items:</label>
              <strong>{items.length}</strong>
              <label>Total Quantity:</label>
              <strong>{totalQty}</strong>
              <label>Total Meters:</label>
              <strong>{totalMtrs.toFixed(2)}</strong>
              <label>Gross Item Value:</label>
              <strong>{totalItemValue.toFixed(2)}</strong>
              <label>Round Off:</label>
              <strong>0.00</strong>
              <label>Invoice Net Total:</label>
              <strong style={{ fontSize: "14px", color: "#004080" }}>
                {totalItemValue.toFixed(2)}
              </strong>
            </div>
          </div>
        )}

        {/* Tab Content: Accounts */}
        {activeTab === "Accounts" && (
          <div style={{ padding: "12px", background: "#fff", border: "1px solid #dcd7ce" }}>
            <table className="pe-table">
              <thead>
                <tr>
                  <th>Account Head</th>
                  <th>Debit (₹)</th>
                  <th>Credit (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Purchase A/c</td>
                  <td>{totalItemValue.toFixed(2)}</td>
                  <td>0.00</td>
                </tr>
                <tr>
                  <td>Supplier Ledger (Credit)</td>
                  <td>0.00</td>
                  <td>{totalItemValue.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Action Bar */}
        <div className="pe-footer-bar">
          <div className="pe-footer-left">
            <label>Recall / Prev No:</label>
            <input
              type="text"
              className="pe-input"
              value={recallEntryNo}
              onChange={(e) => setRecallEntryNo(e.target.value)}
              placeholder="e.g. PE-00001"
              style={{ width: "110px" }}
            />
            <button type="button" className="pe-btn" onClick={handleRecall}>
              Recall
            </button>
            <button type="button" className="pe-btn" onClick={() => window.print()}>
              Print
            </button>
          </div>

          <div className="pe-footer-right">
            <span style={{ fontWeight: "700", marginRight: "12px" }}>
              Invoice Total: {totalItemValue.toFixed(2)}
            </span>
            <button
              type="button"
              className="pe-btn pe-btn-ok"
              onClick={handleSave}
              disabled={loading}
            >
              💾 {loading ? "Saving..." : "OK"}
            </button>
            <button type="button" className="pe-btn pe-btn-close" onClick={handleClose}>
              ✕ Close
            </button>
          </div>
        </div>
      </fieldset>
    </div>
  );
}
