import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

const FRIENDLY_COL_LABELS = {
  gcProduct: "Product",
  gcItem: "Item",
  gcQty: "Qty",
  gcRate: "Rate",
  gcItemAmount: "Amount",
  gcDiff: "Diff",
  gcItemDisplay: "Item Display",
  gcItemParticulars: "Item Particulars",
  gcRefCode: "Ref Code",
  gcDesignNo: "Design No.",
  gcSizeBarCode: "Bar Code",
  gcSizeSizeOrder: "Size",
  gcSizeMtrs: "Mtrs",
  gcSizeQty: "Qty",
  gcSizeNetRate: "Net Rate",
  gcSizeProfitPercent: "Profit(%)",
  gcSizeMRP: "MRP",
  gcSizeSalesPrice: "Sales Price",
  gcSizeAcceptedRate: "Accepted Rate",
  gcSizeActualReceivedQty: "Actual Received Qty",
};

const PRICE_DETAIL_FLAGS = [
  ["row_discount", "Row Discount 1"],
  ["row_discount2", "Row Discount 2"],
  ["allow_matrix_display", "Matrix Display"],
  ["purchase_tax2", "Purchase Tax 2"],
  ["purchase_tax3", "Purchase Tax 3"],
  ["allow_image_display", "Image Display"],
  ["sales_tax2", "Sales Tax 2"],
  ["sales_tax3", "Sales Tax 3"],
  ["allow_double_from_size", "Double From Size"],
  ["sales_discount", "Discount"],
  ["sales_fixed_discount", "Fixed Discount"],
  ["whole_sale", "Whole Sale"],
  ["allow_season_discount", "Allow Season Disc"],
  ["size_det_focus", "SizeDet Focus"],
  ["guarentee", "Guarantee"],
  ["change_product_in_festival", "Product Will Change In Festival"],
  ["dry_wash", "DryWash"],
  ["allow_size_diff_refresh", "Allow Size Diff Refresh For Edit"],
  ["discount_margin", "Discount Margin"],
  ["discount_markup", "Discount Markup"],
];

const MASTER_LEFT_FLAGS = [
  ["lr_details", "LR Details"],
  ["agent_details", "Agent Details"],
  ["margin_details", "Margin Details"],
  ["cash_discount", "Cash Discount"],
  ["allow_edit_of_add_percent", "Allow Editing OF Add (%)"],
  ["group_bill", "Group Bill?"],
  ["default_profit_percent_from", "Default Profit (%) from Supplier"],
  ["margin_setup_mas", "Margin Setup"],
  ["product_selection", "ProductBased on ShortName"],
  ["lr_inv_no_and_date", "LRInvNo And Date"],
  ["item_category_based_on_product", "Item Category Based on Product"],
  ["save_confirmation", "Save Confirmation"],
  ["festival_stock_check", "Festival Stock Check"],
];

/**
 * Setup -> Purchase -> Purchase Setup (General 1 & Detail 2 tabs).
 */
export default function PurchaseSetup({ onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("general1");
  const [lookups, setLookups] = useState({
    locations: [],
    tax_types: [],
    size_methods: [],
    duedate_options: ["InvoiceDate", "EntryDate", "LRDate"],
    roundoff_options: [],
    generation_types: ["", "YEARLY", "MONTHLY", "DAILY", "CONTINUOUS"],
    color_conditions: ["", "<", ">", "=", "<=", ">=", "BETWEEN"],
  });
  const [setup, setSetup] = useState({
    location_code: 4,
    size_method: "CL",
    duedate_option: "InvoiceDate",
    default_tax_type_code: 1,
    roundoff_option: 1,
  });
  const [itemCols, setItemCols] = useState([]);
  const [sizeCols, setSizeCols] = useState([]);
  const [colorRows, setColorRows] = useState([{ value1: 0, value2: 0, condition: "", color: 0 }]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc) => {
    fetch(`${API_BASE}/setup/purchase-setup/by_location/?location_code=${loc}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.setup) setSetup((prev) => ({ ...prev, ...d.setup, location_code: loc }));
        setItemCols(d.item_columns || []);
        setSizeCols(d.size_columns || []);
        setColorRows(d.color_rows?.length ? d.color_rows : [{ value1: 0, value2: 0, condition: "", color: 0 }]);
      })
      .catch((err) => console.error("PurchaseSetup load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/purchase-setup/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setLookups((prev) => ({ ...prev, ...d }));
        const initLoc = d.locations?.[0]?.Code ?? 4;
        loadByLocation(initLoc);
      })
      .catch((err) => console.error("PurchaseSetup lookups error:", err));
  }, []);

  const setField = (k, v) => setSetup((prev) => ({ ...prev, [k]: v }));

  const updateCol = (setter, idx, field, value) => {
    setter((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));
  };

  const resetDefaultColumns = (cols, coreCount) =>
    cols.map((c, idx) => ({
      ...c,
      visible: idx < coreCount,
      column_order: idx < coreCount ? idx : -1,
    }));

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/purchase-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        setup,
        item_columns: itemCols,
        size_columns: sizeCols,
        color_rows: colorRows,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "Purchase Setup saved" : d.error || JSON.stringify(d));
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

  const renderColumnTable = (title, cols, setter, coreCount) => (
    <div className="setup-group" style={{ marginBottom: 0 }}>
      <div className="setup-group-title">{title}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 18, height: 12, backgroundColor: "#ffc2cf", border: "1px solid #d494a3", display: "inline-block" }} />
          Mandatory
        </span>
        <button
          type="button"
          className="setup-btn"
          style={{ minWidth: 70, height: 22 }}
          onClick={() => setter((prev) => resetDefaultColumns(prev, coreCount))}
        >
          Default
        </button>
      </div>
      <div className="setup-grid-wrap" style={{ height: 230 }}>
        <table className="setup-table">
          <thead>
            <tr>
              <th style={{ width: 30 }}>#</th>
              <th>Column Name</th>
              <th style={{ width: 65, textAlign: "center" }}>Visible?</th>
              <th style={{ width: 95 }}>ColumnOrder</th>
            </tr>
          </thead>
          <tbody>
            {cols.map((c, idx) => {
              const isPink = Number(c.column_order) >= 0;
              return (
                <tr key={c.column_name} style={{ backgroundColor: isPink ? "#ffc2cf" : "#fff" }}>
                  <td className="setup-row-num">{idx + 1}</td>
                  <td>{FRIENDLY_COL_LABELS[c.column_name] || c.column_name}</td>
                  <td style={{ textAlign: "center" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(c.visible)}
                      onChange={(e) => updateCol(setter, idx, "visible", e.target.checked)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="setup-input"
                      value={c.column_order}
                      onChange={(e) => updateCol(setter, idx, "column_order", Number(e.target.value))}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="setup-container">
      <div className="setup-header">PURCHASE SETUP</div>

      <div style={{ display: "flex", gap: 4, marginBottom: 8, borderBottom: "1px solid #c9c0ae", paddingBottom: 4 }}>
        {[
          ["general1", "General 1"],
          ["detail2", "Detail 2"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="setup-btn"
            style={{
              height: 23,
              background: activeTab === id ? "#fff" : "#ebe5d8",
              fontWeight: activeTab === id ? 700 : 500,
              borderBottom: activeTab === id ? "2px solid #2e6930" : undefined,
            }}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "general1" ? (
        <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr", gap: 10 }}>
          <div>
            <div className="setup-row" style={{ gridTemplateColumns: "85px 1fr", marginBottom: 10 }}>
              <label style={{ fontWeight: 600 }}>Location</label>
              <select
                className="setup-select"
                value={setup.location_code || 4}
                onChange={(e) => {
                  const loc = Number(e.target.value);
                  setStatusMsg("");
                  loadByLocation(loc);
                }}
              >
                {lookups.locations.map((loc) => (
                  <option key={loc.Code} value={loc.Code}>
                    {loc.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="setup-group">
              <div className="setup-group-title">Master</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px", marginBottom: 8 }}>
                {MASTER_LEFT_FLAGS.map(([key, label]) => (
                  <label key={key} className="setup-check">
                    <input
                      type="checkbox"
                      checked={Boolean(setup[key])}
                      onChange={(e) => setField(key, e.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "105px 1fr", marginBottom: 0 }}>
                <label>DueDate Option</label>
                <select
                  className="setup-select"
                  value={setup.duedate_option || "InvoiceDate"}
                  onChange={(e) => setField("duedate_option", e.target.value)}
                >
                  {lookups.duedate_options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="setup-group">
              <div className="setup-group-title">Credit / Debit Note</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label className="setup-check">
                  <input
                    type="checkbox"
                    checked={Boolean(setup.consider_row_disc_for_accepted_rate)}
                    onChange={(e) => setField("consider_row_disc_for_accepted_rate", e.target.checked)}
                  />
                  Consider RowDiscount for Accepted Rate
                </label>
                <label className="setup-check">
                  <input
                    type="checkbox"
                    checked={Boolean(setup.crd_dbt_note_for_zero_qty_diff)}
                    onChange={(e) => setField("crd_dbt_note_for_zero_qty_diff", e.target.checked)}
                  />
                  Debit Credit Note for Zero Qty Diff?
                </label>
              </div>
            </div>

            <div className="setup-group">
              <div className="setup-group-title">Size Method</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, alignItems: "center" }}>
                <label className="setup-check">
                  <input
                    type="checkbox"
                    checked={Boolean(setup.allow_size_method)}
                    onChange={(e) => setField("allow_size_method", e.target.checked)}
                  />
                  Allow Size Method
                </label>
                <div className="setup-row" style={{ gridTemplateColumns: "80px 1fr", marginBottom: 0 }}>
                  <label>Size Method</label>
                  <select
                    className="setup-select"
                    value={setup.size_method || "CL"}
                    onChange={(e) => setField("size_method", e.target.value)}
                  >
                    {lookups.size_methods.map((sm) => (
                      <option key={sm.Code} value={sm.Code}>
                        {sm.Name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="setup-group">
              <div className="setup-group-title">Discount</div>
              <div className="setup-row" style={{ gridTemplateColumns: "130px 1fr 1fr" }}>
                <label>Apply Cash Discount On</label>
                <label className="setup-check">
                  <input
                    type="radio"
                    name="apply_discount_on"
                    checked={!setup.apply_discount_on}
                    onChange={() => setField("apply_discount_on", false)}
                  />
                  Item Value
                </label>
                <label className="setup-check">
                  <input
                    type="radio"
                    name="apply_discount_on"
                    checked={Boolean(setup.apply_discount_on)}
                    onChange={() => setField("apply_discount_on", true)}
                  />
                  Invoice
                </label>
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "130px 1fr 1fr" }}>
                <label>Discount Round Off</label>
                <label className="setup-check">
                  <input
                    type="radio"
                    name="apply_roundoff_on"
                    checked={!setup.apply_roundoff_on}
                    onChange={() => setField("apply_roundoff_on", false)}
                  />
                  Rupees
                </label>
                <label className="setup-check">
                  <input
                    type="radio"
                    name="apply_roundoff_on"
                    checked={Boolean(setup.apply_roundoff_on)}
                    onChange={() => setField("apply_roundoff_on", true)}
                  />
                  Product Based
                </label>
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "130px 1fr", marginBottom: 0 }}>
                <label>Round Off Option</label>
                <select
                  className="setup-select"
                  value={setup.roundoff_option ?? 1}
                  onChange={(e) => setField("roundoff_option", Number(e.target.value))}
                >
                  {lookups.roundoff_options.map((ro) => (
                    <option key={ro.Code} value={ro.Code}>
                      {ro.Name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <div className="setup-group">
              <div className="setup-group-title">Price Details</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "6px 8px" }}>
                {PRICE_DETAIL_FLAGS.map(([key, label]) => (
                  <label key={key} className="setup-check">
                    <input
                      type="checkbox"
                      checked={Boolean(setup[key])}
                      onChange={(e) => setField(key, e.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <div className="setup-group">
              <div className="setup-group-title">Encrypt Option</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px", marginBottom: 6 }}>
                {[
                  ["encrypt_cost_price", "Cost Price"],
                  ["encrypt_profit_percent", "Profit (%)"],
                  ["encrypt_landing_cost", "Landing Cost"],
                  ["encrypt_mrp", "Sales Price"],
                ].map(([key, label]) => (
                  <label key={key} className="setup-check">
                    <input
                      type="checkbox"
                      checked={Boolean(setup[key])}
                      onChange={(e) => setField(key, e.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "145px 95px 1fr", gap: 6, alignItems: "center" }}>
                <label className="setup-check">
                  <input
                    type="checkbox"
                    checked={Boolean(setup.star_encription)}
                    onChange={(e) => setField("star_encription", e.target.checked)}
                  />
                  Allow Star Encrypt
                </label>
                <label>DefaultAddorLess</label>
                <select
                  className="setup-select"
                  value={setup.default_tax_type_code || 1}
                  onChange={(e) => setField("default_tax_type_code", Number(e.target.value))}
                >
                  {lookups.tax_types.map((t) => (
                    <option key={t.Code} value={t.Code}>
                      {t.Name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="setup-group">
              <div className="setup-group-title">Allow Changes</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px" }}>
                {[
                  ["edit_sales_rate", "Sales Rate"],
                  ["edit_sd_rate", "SD Rate"],
                  ["edit_fd_rate", "FD Rate"],
                  ["edit_whole_sale_rate", "WholeSaleRate"],
                  ["edit_mrp", "MRP"],
                ].map(([key, label]) => (
                  <label key={key} className="setup-check">
                    <input
                      type="checkbox"
                      checked={Boolean(setup[key])}
                      onChange={(e) => setField(key, e.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <div className="setup-group">
              <div className="setup-group-title">Cash Invoice Numbering</div>
              <div style={{ display: "grid", gridTemplateColumns: "135px 80px 1fr", gap: 8, alignItems: "center", marginBottom: 6 }}>
                <label className="setup-check">
                  <input
                    type="checkbox"
                    checked={Boolean(setup.cash_inv_no_auto_gen)}
                    onChange={(e) => setField("cash_inv_no_auto_gen", e.target.checked)}
                  />
                  Cash InvNo AutoGen
                </label>
                <label>InvNo Prefix</label>
                <input
                  className="setup-input"
                  maxLength={10}
                  disabled={!setup.cash_inv_no_auto_gen}
                  value={setup.inv_no_prefix || ""}
                  onChange={(e) => setField("inv_no_prefix", e.target.value)}
                />
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "105px 1fr", marginBottom: 0 }}>
                <label>Generation Type</label>
                <select
                  className="setup-select"
                  disabled={!setup.cash_inv_no_auto_gen}
                  value={setup.generation_type || ""}
                  onChange={(e) => setField("generation_type", e.target.value)}
                >
                  {lookups.generation_types.map((gt) => (
                    <option key={gt} value={gt}>
                      {gt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
            {renderColumnTable("Item Details", itemCols, setItemCols, 8)}
            {renderColumnTable("Size Details", sizeCols, setSizeCols, 10)}
          </div>

          <div className="setup-group">
            <div className="setup-group-title">Coloring Option</div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 6 }}>
              <button
                type="button"
                className="setup-btn"
                style={{ height: 22 }}
                onClick={() =>
                  setColorRows((prev) => [...prev, { value1: 0, value2: 0, condition: "", color: 0 }])
                }
              >
                + Add Row
              </button>
            </div>
            <div className="setup-grid-wrap" style={{ minHeight: 110, maxHeight: 150 }}>
              <table className="setup-table">
                <thead>
                  <tr>
                    <th style={{ width: 30 }}>#</th>
                    <th>Condition</th>
                    <th style={{ width: 140 }}>Value1</th>
                    <th style={{ width: 140 }}>Value2</th>
                    <th style={{ width: 140 }}>Color</th>
                  </tr>
                </thead>
                <tbody>
                  {colorRows.map((c, idx) => (
                    <tr key={idx}>
                      <td className="setup-row-num">{idx + 1}</td>
                      <td>
                        <select
                          className="setup-select"
                          value={c.condition || ""}
                          onChange={(e) => updateCol(setColorRows, idx, "condition", e.target.value)}
                        >
                          {lookups.color_conditions.map((cond) => (
                            <option key={cond} value={cond}>
                              {cond}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          className="setup-input"
                          value={c.value1 ?? 0}
                          onChange={(e) => updateCol(setColorRows, idx, "value1", Number(e.target.value || 0))}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="setup-input"
                          value={c.value2 ?? 0}
                          onChange={(e) => updateCol(setColorRows, idx, "value2", Number(e.target.value || 0))}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="setup-input"
                          value={c.color ?? 0}
                          onChange={(e) => updateCol(setColorRows, idx, "color", Number(e.target.value || 0))}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="setup-btn-bar" style={{ justifyContent: "space-between", marginTop: 6 }}>
        <div className="setup-status-msg">{statusMsg}</div>
        <div className="setup-btn-bar">
          <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "OK"}
          </button>
          <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
