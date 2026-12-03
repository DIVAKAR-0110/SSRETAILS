import React, { useEffect, useState } from "react";
import "./Setup.css";

const API_BASE = "http://127.0.0.1:8000/api";

const SALES_FLAGS_COL1 = [
  ["row_wise_round_off", "Row Wise Round Off"],
  ["display_pay_mode", "Display Pay Mode"],
  ["remarks", "Remarks"],
  ["get_print_name", "Print Name"],
  ["allow_negative_bill", "Allow Negative Bill"],
  ["reason_compulsory", "Allow Cancel Bill Reason"],
  ["allow_discount_type", "Allow Discount Type"],
  ["change_rate_option", "Change Rate Option"],
  ["allow_salesman_duplication", "Allow Sales Man Duplication in Same Row"],
  ["allow_sale_inv_rate_change", "Allow SalesInvoiceRateChange"],
  ["allow_sales_discount_key_based", "Sales Discount Key Based"],
  ["line_display", "Line Display"],
];

const SALES_FLAGS_COL2 = [
  ["total_round_off", "Total Round Off"],
  ["show_image", "Image Display"],
  ["billing_settlement", "Settlement in Billing"],
  ["allow_ref_bill", "Allow Reference"],
  ["allow_print_bill", "Direct Print From Billing"],
  ["agent", "Agent"],
  ["allow_manual_billing", "Allow Manual Billing"],
  ["lock_hole_code_rate", "Lock Hole Code Rate"],
  ["default_salesman", "DefaultSalesMan"],
  ["auto_settle_credit_mode", "AutoSettlementCreditMode"],
  ["confirmation_msg", "Confirmation Message"],
  ["sales_bill_reference", "SalesBillReference"],
];

const SALES_FLAGS_COL3 = [
  ["allow_final_discount", "Allow Final Discount"],
  ["allow_delivery_man", "Allow Delivery Man Name"],
  ["full_screen_view", "Full Screen"],
  ["auto_previous_row", "AutoPreviousRow"],
  ["apply_scheme", "Scheme Mandatory"],
  ["disable_discount_for_last_bit", "Disable Discount For Last Bit"],
  ["change_print_function", "Change Print Function"],
  ["allow_account_company", "Allow Account Company For Billing"],
  ["auto_settle_card_mode", "AutoSettlementCardMode"],
  ["cr_limit_in_sales", "Check Credit Limit"],
  ["sales_bill_reference_print", "SalesBillReferencePrint"],
];

const SCAS_LABELS = {
  gcBarcode: "BarCode",
  gcDescription: "Description",
  gcSalesman: "Salesman",
  gcMcm: "Mcm",
  gcQty: "Qty",
  gcRate: "Rate",
  gcAmount: "Amount",
  gcLastBit: "Last Bit",
  gcSalesDiscountPercent: "Sales Discount(%)",
  gcSalesDiscountAmount: "Sales Discount Amount",
  gcFixedDiscountPercent: "Fixed Discount(%)",
  gcFixedDiscountAmount: "Fixed Discount Amount",
  gcSecondarySalesman: "Secondary Salesman",
};

/**
 * Setup -> Sales -> Sales Setup / Settlement Setup (5-tab configuration).
 */
export default function SalesSetup({ onClose, onExit }) {
  const [activeTab, setActiveTab] = useState("sales");
  const [lookups, setLookups] = useState({
    locations: [],
    tax_types: [],
    departments: [],
    price_types: [],
    roundoff_methods: [],
    inv_tax_types: ["", "I", "E"],
    refresh_types: ["", "YEARLY", "MONTHLY", "DAILY"],
  });
  const [setup, setSetup] = useState({ location_code: 4, round_off_type: 2, default_qty: 1, max_qty: 5000 });
  const [settlementModes, setSettlementModes] = useState([]);
  const [columnAlign, setColumnAlign] = useState([]);
  const [billCombination, setBillCombination] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const loadByLocation = (loc) => {
    fetch(`${API_BASE}/setup/sales-setup/by_location/?location_code=${loc}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.setup) setSetup((prev) => ({ ...prev, ...d.setup, location_code: loc }));
        setSettlementModes(d.settlement_modes || []);
        setColumnAlign(d.column_align || []);
        setBillCombination(d.bill_combination || []);
      })
      .catch((err) => console.error("SalesSetup load error:", err));
  };

  useEffect(() => {
    fetch(`${API_BASE}/setup/sales-setup/lookups/`)
      .then((r) => r.json())
      .then((d) => {
        setLookups((prev) => ({ ...prev, ...d }));
        const initLoc = d.locations?.[0]?.Code ?? 4;
        loadByLocation(initLoc);
      })
      .catch((err) => console.error("SalesSetup lookups error:", err));
  }, []);

  const setField = (k, v) => setSetup((prev) => ({ ...prev, [k]: v }));

  const updateRow = (setter, idx, field, val) => {
    setter((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const resetDefaults = (setter, coreCount) => {
    setter((prev) =>
      prev.map((r, i) => ({
        ...r,
        visible: i < coreCount,
        column_order: i < coreCount ? i : -1,
      }))
    );
  };

  const handleSave = () => {
    setLoading(true);
    setStatusMsg("");
    fetch(`${API_BASE}/setup/sales-setup/save/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        setup,
        settlement_modes: settlementModes,
        column_align: columnAlign,
        bill_combination: billCombination,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        setStatusMsg(d.status === "saved" ? "Sales Setup saved" : d.error || JSON.stringify(d));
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

  const renderCheckList = (items) =>
    items.map(([key, label]) => (
      <label key={key} className="setup-check">
        <input
          type="checkbox"
          checked={Boolean(setup[key])}
          onChange={(e) => setField(key, e.target.checked)}
        />
        {label}
      </label>
    ));

  return (
    <div className="setup-container">
      <div className="setup-header">SALES SETUP/SETTLEMENT SETUP</div>

      <div className="setup-row" style={{ gridTemplateColumns: "75px 240px", marginBottom: 8 }}>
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
          {lookups.locations.map((l) => (
            <option key={l.Code} value={l.Code}>{l.Name}</option>
          ))}
        </select>
      </div>

      <div style={{ display: "flex", gap: 4, marginBottom: 8, borderBottom: "1px solid #c9c0ae", paddingBottom: 4 }}>
        {[
          ["sales", "SALES SETUP"],
          ["return", "SALES RETURN"],
          ["settlement", "SETTLEMENT SETUP"],
          ["general", "GENERAL SETUP"],
          ["invoice", "SALES INVOICE"],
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

      {activeTab === "sales" && (
        <div>
          <div className="setup-group" style={{ paddingTop: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1.05fr", gap: 12 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{renderCheckList(SALES_FLAGS_COL1)}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{renderCheckList(SALES_FLAGS_COL2)}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {renderCheckList(SALES_FLAGS_COL3)}
                <div className="setup-row" style={{ gridTemplateColumns: "75px 1fr", marginTop: 4 }}>
                  <label>Default Qty</label>
                  <input
                    type="number"
                    className="setup-input"
                    value={setup.default_qty ?? 1}
                    onChange={(e) => setField("default_qty", Number(e.target.value || 0))}
                  />
                </div>
              </div>
              <div>
                {[
                  ["Final Discount", "final_discount_percent", !setup.allow_final_discount],
                  ["Sales Bill (No Of Lines)", "max_no_of_lines", false],
                  ["Alert.. Max Bill Value", "alert_message_on_value", false],
                  ["Max No Of SalesMan", "max_no_of_salesman", false],
                  ["Consider Amount", "consider_amount", false],
                  ["Grid Header Font", "grid_header_font", false],
                  ["Grid Row Font", "grid_row_font", false],
                  ["Max Qty", "max_qty", false],
                  ["Min SalesBill Amount", "min_sales_bill_amount", false],
                  ["Default Discount", "default_discount_per", false],
                  ["Redemption Bill Value", "redemption_bill_value", false],
                ].map(([label, key, dis]) => (
                  <div key={key} className="setup-row" style={{ gridTemplateColumns: "125px 1fr" }}>
                    <label>{label}</label>
                    <input
                      type="number"
                      className="setup-input"
                      disabled={dis}
                      value={setup[key] ?? 0}
                      onChange={(e) => setField(key, Number(e.target.value || 0))}
                    />
                  </div>
                ))}
                <div className="setup-row" style={{ gridTemplateColumns: "125px 1fr" }}>
                  <label>Delivery Man Dept</label>
                  <select
                    className="setup-select"
                    disabled={!setup.allow_delivery_man}
                    value={setup.delivery_man_department_code || 0}
                    onChange={(e) => setField("delivery_man_department_code", Number(e.target.value))}
                  >
                    <option value={0}></option>
                    {lookups.departments.map((d) => (
                      <option key={d.Code} value={d.Code}>{d.Name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="setup-group" style={{ marginTop: 8, marginBottom: 0 }}>
              <div className="setup-group-title">Group Bill</div>
              <div style={{ display: "grid", gridTemplateColumns: "160px 90px 220px", gap: 8, alignItems: "center" }}>
                <label className="setup-check">
                  <input
                    type="checkbox"
                    checked={Boolean(setup.group_wise_bill)}
                    onChange={(e) => setField("group_wise_bill", e.target.checked)}
                  />
                  Group Wise BillNo
                </label>
                <label>Refresh Type</label>
                <select
                  className="setup-select"
                  disabled={!setup.group_wise_bill}
                  value={setup.group_bill_no_refresh_type || ""}
                  onChange={(e) => setField("group_bill_no_refresh_type", e.target.value)}
                >
                  {lookups.refresh_types.map((rt) => (
                    <option key={rt} value={rt}>{rt}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: 10 }}>
            <div>
              <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr 1fr 1fr" }}>
                <label>Round Off</label>
                {[["25P", 0], ["50P", 1], ["1 Re", 2]].map(([lbl, val]) => (
                  <label key={val} className="setup-check">
                    <input
                      type="radio"
                      name="round_off_type"
                      checked={Number(setup.round_off_type) === val}
                      onChange={() => setField("round_off_type", val)}
                    />
                    {lbl}
                  </label>
                ))}
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "95px 1fr 1fr" }}>
                <label>Above Max Qty</label>
                {[["Ignore", false], ["Alert", true]].map(([lbl, val]) => (
                  <label key={lbl} className="setup-check">
                    <input
                      type="radio"
                      name="above_max_qty"
                      checked={Boolean(setup.above_max_qty) === val}
                      onChange={() => setField("above_max_qty", val)}
                    />
                    {lbl}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="setup-row" style={{ gridTemplateColumns: "120px 1fr 1fr 1fr" }}>
                <label>Row Level Duplicate</label>
                {[["Allow", 0], ["Message", 1], ["Auto Update", 2]].map(([lbl, val]) => (
                  <label key={val} className="setup-check">
                    <input
                      type="radio"
                      name="allow_duplicate"
                      checked={Number(setup.allow_duplicate) === val}
                      onChange={() => setField("allow_duplicate", val)}
                    />
                    {lbl}
                  </label>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "120px 80px 110px 1fr", gap: 8, alignItems: "center" }}>
                <label>Save Button Click</label>
                <input
                  className="setup-input"
                  maxLength={10}
                  value={setup.save_shortcut_keycode || "0"}
                  onChange={(e) => setField("save_shortcut_keycode", e.target.value)}
                />
                <label>Round Off Method</label>
                <select
                  className="setup-select"
                  value={setup.round_off_method ?? 0}
                  onChange={(e) => setField("round_off_method", Number(e.target.value))}
                >
                  {lookups.roundoff_methods.map((rm) => (
                    <option key={rm.Code} value={rm.Code}>{rm.Name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "return" && (
        <div className="setup-group" style={{ maxWidth: 520 }}>
          <div className="setup-group-title">Sales Return</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={Boolean(setup.sales_return_type_compulsory)}
                onChange={(e) => setField("sales_return_type_compulsory", e.target.checked)}
              />
              Capture Type of Sales Return(Damage,,)
            </label>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={Boolean(setup.allow_sales_bill_verification)}
                onChange={(e) => setField("allow_sales_bill_verification", e.target.checked)}
              />
              Allow Sales Bill Verification
            </label>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={Boolean(setup.sales_return_password)}
                onChange={(e) => setField("sales_return_password", e.target.checked)}
              />
              Enter Password for Approve
            </label>
            <label className="setup-check">
              <input
                type="checkbox"
                checked={Boolean(setup.consider_ret_for_final_discount)}
                onChange={(e) => setField("consider_ret_for_final_discount", e.target.checked)}
              />
              Consider Return For Final Discount
            </label>

            <div className="setup-row" style={{ gridTemplateColumns: "130px 1fr 1fr" }}>
              <label>Sales Exchange</label>
              <label className="setup-check">
                <input
                  type="radio"
                  name="sales_exchange_type"
                  checked={!setup.sales_exchange_type}
                  onChange={() => setField("sales_exchange_type", false)}
                />
                In Sales
              </label>
              <label className="setup-check">
                <input
                  type="radio"
                  name="sales_exchange_type"
                  checked={Boolean(setup.sales_exchange_type)}
                  onChange={() => setField("sales_exchange_type", true)}
                />
                Through Sales Returns
              </label>
            </div>
            <div className="setup-row">
              <label>Return Default Prefix</label>
              <input
                className="setup-input"
                maxLength={10}
                value={setup.default_ret_prefix || ""}
                onChange={(e) => setField("default_ret_prefix", e.target.value)}
              />
            </div>
            <div className="setup-row">
              <label>Sales Return Type</label>
              <select
                className="setup-select"
                value={setup.sales_return_type ? "1" : "0"}
                onChange={(e) => setField("sales_return_type", e.target.value === "1")}
              >
                <option value="0">All</option>
                <option value="1">Specific</option>
              </select>
            </div>
            <div className="setup-row">
              <label>Days</label>
              <input
                type="number"
                className="setup-input"
                value={setup.days ?? 0}
                onChange={(e) => setField("days", Number(e.target.value || 0))}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === "settlement" && (
        <div className="setup-group">
          <div className="setup-group-title">Settlement Setup</div>
          <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 14 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 18, height: 12, backgroundColor: "#ffc2cf", border: "1px solid #d494a3", display: "inline-block" }} />
                  Mandatory
                </span>
                <button type="button" className="setup-btn" style={{ height: 21 }} onClick={() => resetDefaults(setSettlementModes, 3)}>
                  Default
                </button>
              </div>
              <div className="setup-grid-wrap" style={{ height: 220 }}>
                <table className="setup-table">
                  <thead>
                    <tr>
                      <th style={{ width: 28 }}>#</th>
                      <th>Type</th>
                      <th style={{ width: 60, textAlign: "center" }}>Visible?</th>
                      <th style={{ width: 75 }}>Row Order</th>
                    </tr>
                  </thead>
                  <tbody>
                    {settlementModes.map((m, idx) => (
                      <tr key={m.column_name} style={{ backgroundColor: Number(m.column_order) >= 0 ? "#ffc2cf" : "#fff" }}>
                        <td className="setup-row-num">{idx + 1}</td>
                        <td>{m.column_name}</td>
                        <td style={{ textAlign: "center" }}>
                          <input
                            type="checkbox"
                            checked={Boolean(m.visible)}
                            onChange={(e) => updateRow(setSettlementModes, idx, "visible", e.target.checked)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="setup-input"
                            value={m.column_order}
                            onChange={(e) => updateRow(setSettlementModes, idx, "column_order", Number(e.target.value))}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              {[
                ["Cashier Max RefundAmt", "cashier_max_refund_amt", "number"],
                ["Default Sales Prefix", "default_sal_prefix_for_set", "text"],
                ["Default Ret Prefix", "default_ret_prefix_for_set", "text"],
              ].map(([lbl, key, type]) => (
                <div key={key} className="setup-row" style={{ gridTemplateColumns: "160px 1fr" }}>
                  <label>{lbl}</label>
                  <input
                    type={type}
                    maxLength={type === "text" ? 10 : undefined}
                    className="setup-input"
                    value={setup[key] ?? (type === "number" ? 0 : "")}
                    onChange={(e) => setField(key, type === "number" ? Number(e.target.value || 0) : e.target.value)}
                  />
                </div>
              ))}
              <div className="setup-row" style={{ gridTemplateColumns: "160px 1fr" }}>
                <label>Authorization Department</label>
                <select
                  className="setup-select"
                  value={setup.auth_dept_code || 0}
                  onChange={(e) => setField("auth_dept_code", Number(e.target.value))}
                >
                  <option value={0}></option>
                  {lookups.departments.map((d) => (
                    <option key={d.Code} value={d.Code}>{d.Name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 8 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {renderCheckList([
                    ["refund_voucher", "Refund Voucher"],
                    ["settlement_print", "Settlement Print"],
                    ["allow_service_charge", "Allow Service Charge"],
                    ["hide_zero_before_point", "Hide Zero After Points in Set"],
                    ["ref_no_date_compulsory", "Ref No, Date Compulsory"],
                    ["allow_return_in_settlement", "Return"],
                    ["auto_calculate", "AutoCalculate"],
                    ["view_sold_time_and_billing_counter", "ViewSoldTime and BillingCounter"],
                  ])}
                </div>
                <div>
                  {[
                    ["AlertSettlementDiscAmt", "alert_settle_discount_amt", false],
                    ["AlertSettleDiscountPer", "alert_settle_discount_per", false],
                    ["Service Charge (%)", "service_charge_percent", !setup.allow_service_charge],
                    ["Sales Bill Selection Days", "prev_settlement_days", false],
                    ["Settlement Days", "previous_day_settlement", false],
                  ].map(([lbl, key, dis]) => (
                    <div key={key} className="setup-row" style={{ gridTemplateColumns: "145px 1fr" }}>
                      <label>{lbl}</label>
                      <input
                        type="number"
                        className="setup-input"
                        disabled={dis}
                        value={setup[key] ?? 0}
                        onChange={(e) => setField(key, Number(e.target.value || 0))}
                      />
                    </div>
                  ))}
                  <div className="setup-row" style={{ gridTemplateColumns: "145px 1fr 1fr" }}>
                    <label>Sales Return From</label>
                    <label className="setup-check">
                      <input type="radio" checked={Number(setup.return_in_settlement_type) === 0} onChange={() => setField("return_in_settlement_type", 0)} />
                      Sales
                    </label>
                    <label className="setup-check">
                      <input type="radio" checked={Number(setup.return_in_settlement_type) === 1} onChange={() => setField("return_in_settlement_type", 1)} />
                      Return
                    </label>
                  </div>
                  <div className="setup-row" style={{ gridTemplateColumns: "145px 1fr 1fr" }}>
                    <label>Allow Max Discount</label>
                    <label className="setup-check">
                      <input type="radio" checked={!setup.allow_max_discount} onChange={() => setField("allow_max_discount", false)} />
                      Not Allowed
                    </label>
                    <label className="setup-check">
                      <input type="radio" checked={Boolean(setup.allow_max_discount)} onChange={() => setField("allow_max_discount", true)} />
                      Alert
                    </label>
                  </div>
                  <label className="setup-check">
                    <input
                      type="checkbox"
                      checked={Boolean(setup.bill_scanning_in_settlement)}
                      onChange={(e) => setField("bill_scanning_in_settlement", e.target.checked ? 1 : 0)}
                    />
                    Bill Scanning in Settlement
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "general" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr", gap: 10 }}>
          <div>
            <div className="setup-group">
              <div className="setup-group-title">Column Align Setup</div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 18, height: 12, backgroundColor: "#ffc2cf", border: "1px solid #d494a3", display: "inline-block" }} />
                  Mandatory
                </span>
                <button type="button" className="setup-btn" style={{ height: 21 }} onClick={() => resetDefaults(setColumnAlign, 7)}>
                  Default
                </button>
              </div>
              <div className="setup-grid-wrap" style={{ height: 220 }}>
                <table className="setup-table">
                  <thead>
                    <tr>
                      <th style={{ width: 28 }}>#</th>
                      <th>Column Name</th>
                      <th style={{ width: 55, textAlign: "center" }}>Visible?</th>
                      <th style={{ width: 80 }}>Column Order</th>
                      <th style={{ width: 95 }}>Focused Col</th>
                      <th style={{ width: 95 }}>HC Focused Col</th>
                    </tr>
                  </thead>
                  <tbody>
                    {columnAlign.map((c, idx) => (
                      <tr key={c.column_name} style={{ backgroundColor: Number(c.column_order) >= 0 ? "#ffc2cf" : "#fff" }}>
                        <td className="setup-row-num">{idx + 1}</td>
                        <td>{SCAS_LABELS[c.column_name] || c.column_name}</td>
                        <td style={{ textAlign: "center" }}>
                          <input
                            type="checkbox"
                            checked={Boolean(c.visible)}
                            onChange={(e) => updateRow(setColumnAlign, idx, "visible", e.target.checked)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="setup-input"
                            value={c.column_order}
                            onChange={(e) => updateRow(setColumnAlign, idx, "column_order", Number(e.target.value))}
                          />
                        </td>
                        <td>
                          <input
                            className="setup-input"
                            maxLength={50}
                            value={c.focus_column || ""}
                            onChange={(e) => updateRow(setColumnAlign, idx, "focus_column", e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            className="setup-input"
                            maxLength={50}
                            value={c.hc_focus_column || ""}
                            onChange={(e) => updateRow(setColumnAlign, idx, "hc_focus_column", e.target.value)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="setup-group" style={{ marginBottom: 0 }}>
              <div className="setup-group-title">Buyer Registration</div>
              <div className="setup-row">
                <label>Buyer Reg No</label>
                <input className="setup-input" maxLength={50} value={setup.buyer_reg_no || ""} onChange={(e) => setField("buyer_reg_no", e.target.value)} />
              </div>
              <div className="setup-row">
                <label>Buyer Reg Name</label>
                <input className="setup-input" maxLength={50} value={setup.buyer_reg_name || ""} onChange={(e) => setField("buyer_reg_name", e.target.value)} />
              </div>
              <div className="setup-row" style={{ marginBottom: 0 }}>
                <label>Buyer Reg Address</label>
                <textarea rows={2} maxLength={100} className="setup-input" style={{ height: "auto" }} value={setup.buyer_reg_address || ""} onChange={(e) => setField("buyer_reg_address", e.target.value)} />
              </div>
            </div>
          </div>

          <div>
            <div className="setup-group">
              <div className="setup-group-title">Print Bill Combination Setup</div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 18, height: 12, backgroundColor: "#ffc2cf", border: "1px solid #d494a3", display: "inline-block" }} />
                  Mandatory
                </span>
                <button type="button" className="setup-btn" style={{ height: 21 }} onClick={() => resetDefaults(setBillCombination, 2)}>
                  Default
                </button>
              </div>
              <div className="setup-grid-wrap" style={{ height: 195 }}>
                <table className="setup-table">
                  <thead>
                    <tr>
                      <th style={{ width: 28 }}>#</th>
                      <th>Category</th>
                      <th style={{ width: 60, textAlign: "center" }}>Visible?</th>
                      <th style={{ width: 90 }}>CombinationOrder</th>
                    </tr>
                  </thead>
                  <tbody>
                    {billCombination.map((c, idx) => (
                      <tr key={c.column_name} style={{ backgroundColor: Number(c.column_order) >= 0 ? "#ffc2cf" : "#fff" }}>
                        <td className="setup-row-num">{idx + 1}</td>
                        <td>{c.column_name}</td>
                        <td style={{ textAlign: "center" }}>
                          <input
                            type="checkbox"
                            checked={Boolean(c.visible)}
                            onChange={(e) => updateRow(setBillCombination, idx, "visible", e.target.checked)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="setup-input"
                            value={c.column_order}
                            onChange={(e) => updateRow(setBillCombination, idx, "column_order", Number(e.target.value))}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="setup-group" style={{ marginBottom: 0 }}>
              <div className="setup-group-title">Greeting Line</div>
              <div className="setup-row">
                <label>Sales</label>
                <input className="setup-input" maxLength={500} value={setup.greetings || ""} onChange={(e) => setField("greetings", e.target.value)} />
              </div>
              <div className="setup-row">
                <label>Return</label>
                <input className="setup-input" maxLength={500} value={setup.ret_greetings || ""} onChange={(e) => setField("ret_greetings", e.target.value)} />
              </div>
              <div className="setup-row" style={{ marginBottom: 0 }}>
                <label>Settlement</label>
                <input className="setup-input" maxLength={500} value={setup.set_greetings || ""} onChange={(e) => setField("set_greetings", e.target.value)} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "invoice" && (
        <div className="setup-group">
          <div className="setup-group-title">Sales Invoice</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.2fr", gap: 14 }}>
            <div>
              <div className="setup-row">
                <label>Sales Invoice Price Type</label>
                <select className="setup-select" value={setup.sales_invoice_price_type ?? 7} onChange={(e) => setField("sales_invoice_price_type", Number(e.target.value))}>
                  {lookups.price_types.map((p) => (
                    <option key={p.Code} value={p.Code}>{p.Name}</option>
                  ))}
                </select>
              </div>
              <div className="setup-row">
                <label>InvoicePayTermHead</label>
                <select className="setup-select" value={setup.inv_pay_term_head ?? 3} onChange={(e) => setField("inv_pay_term_head", Number(e.target.value))}>
                  {lookups.tax_types.map((t) => (
                    <option key={t.Code} value={t.Code}>{t.Name}</option>
                  ))}
                </select>
              </div>
              <label className="setup-check">
                <input type="checkbox" checked={Boolean(setup.inv_pay_mode_msg)} onChange={(e) => setField("inv_pay_mode_msg", e.target.checked)} />
                Invoice PayMode Message
              </label>
            </div>

            <div>
              <div className="setup-row">
                <label>SalesInvTaxType</label>
                <select className="setup-select" value={(setup.sales_inv_tax_type || "").trim()} onChange={(e) => setField("sales_inv_tax_type", e.target.value)}>
                  {lookups.inv_tax_types.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="setup-row">
                <label>Invoice Roundoff Method</label>
                <select className="setup-select" value={setup.inv_round_off_method ?? 2} onChange={(e) => setField("inv_round_off_method", Number(e.target.value))}>
                  {lookups.roundoff_methods.map((rm) => (
                    <option key={rm.Code} value={rm.Code}>{rm.Name}</option>
                  ))}
                </select>
              </div>
              <label className="setup-check">
                <input type="checkbox" checked={Boolean(setup.inv_round_off)} onChange={(e) => setField("inv_round_off", e.target.checked)} />
                Invoice Round Off
              </label>
            </div>

            <div>
              <div className="setup-row">
                <label>Symbol For Sales</label>
                <input className="setup-input" maxLength={10} value={setup.symbol_for_sales || ""} onChange={(e) => setField("symbol_for_sales", e.target.value)} />
              </div>
              <div className="setup-row">
                <label>Round Off Head</label>
                <select className="setup-select" value={setup.inv_round_off_head ?? 1} onChange={(e) => setField("inv_round_off_head", Number(e.target.value))}>
                  {lookups.tax_types.map((t) => (
                    <option key={t.Code} value={t.Code}>{t.Name}</option>
                  ))}
                </select>
              </div>
              <div className="setup-row" style={{ gridTemplateColumns: "125px 1fr 1fr 1fr" }}>
                <label>Roundoff Type</label>
                {[["25p", 0], ["50p", 1], ["1Rs", 2]].map(([lbl, val]) => (
                  <label key={val} className="setup-check">
                    <input type="radio" name="inv_round_off_type" checked={Number(setup.inv_round_off_type) === val} onChange={() => setField("inv_round_off_type", val)} />
                    {lbl}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="setup-btn-bar" style={{ justifyContent: "space-between", marginTop: 8 }}>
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
