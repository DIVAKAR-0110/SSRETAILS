import React from "react";
import Tools from "../Tools";

const API_BASE = "http://127.0.0.1:8000/api/setup/margin/";

const MARGIN_COLUMNS = [
  { name: "name", label: "NAME", type: "text", required: true, maxLength: 50, default: "" },
  { name: "short_name", label: "SHORT NAME", type: "text", required: true, maxLength: 25, default: "" },
  { name: "profit_percent", label: "PROFIT %", type: "number", default: 0 },
  { name: "sales_discount_percent", label: "SALES DISC %", type: "number", default: 0 },
  { name: "fixed_discount_percent", label: "FIXED DISC %", type: "number", default: 0 },
  { name: "sales_discount_include", label: "INCLUDE SALES DISC", type: "boolean", default: false },
  { name: "whole_sale_percent", label: "WHOLESALE %", type: "number", default: 0 },
  { name: "mrp_percent", label: "MRP %", type: "number", default: 0 },
  { name: "allow_sale_disc_per", label: "ALLOW SALE DISC %", type: "number", default: 0 },
  { name: "active", label: "ACTIVE", type: "boolean", default: true },
];

/**
 * Setup -> Purchase -> Margin Setup Listing backed by MarginMas / SPMARGINMAS.
 */
export default function MarginSetup({ adminId = 1, onExit, onClose }) {
  return (
    <Tools
      title="Margin Setup"
      columns={MARGIN_COLUMNS}
      apiBase={API_BASE}
      extraPayload={{ admin_id: adminId }}
      onExit={onExit || onClose}
    />
  );
}
