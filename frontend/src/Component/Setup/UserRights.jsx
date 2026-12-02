import React from "react";
import Tools from "../Tools";

const API_BASE = "http://127.0.0.1:8000/api/setup/user-rights/";

const USER_RIGHTS_COLUMNS = [
  { name: "name", label: "NAME", type: "text", required: true, maxLength: 50, default: "" },
  { name: "shortname", label: "SHORTNAME", type: "text", maxLength: 25, default: "" },
  { name: "editing_no_of_days", label: "EDITINGNOOFDAYS", type: "number", default: 0 },
  { name: "profit_from_cost", label: "PROFITFROMCOST", type: "boolean", default: false },
  { name: "apply_to_users", label: "APPLYTOUSERS", type: "boolean", default: false },
  { name: "system_restrict", label: "SYSTEMRESTRICT", type: "boolean", default: false },
  { name: "sales_less_cost_in_pur", label: "SALESLESSCOSTINPUR", type: "boolean", default: false },
  { name: "sales_less_cost_in_sales", label: "SALESLESSCOSTINSALES", type: "boolean", default: false },
  { name: "old_bill_cancel", label: "OLDBILLCANCEL", type: "boolean", default: false },
  { name: "default_page", label: "DEFAULTPAGE", type: "text", maxLength: 100, default: "" },
  { name: "desc_edit", label: "DESCEDIT", type: "boolean", default: false },
  { name: "change_emp_rights", label: "CHANGEEMPRIGHTS", type: "boolean", default: false },
  { name: "active", label: "ACTIVE", type: "boolean", default: true },
  { name: "location_code", label: "LOCATIONCODE", type: "number", default: 4 },
  { name: "allow_sales_discount", label: "ALLOWSALESDISCOUNT", type: "boolean", default: false },
  { name: "stock_verification", label: "STOCKVERIFICATION", type: "boolean", default: false },
  { name: "allow_lock_date", label: "ALLOWLOCKDATE", type: "boolean", default: false },
  { name: "allow_change_location", label: "ALLOWCHANGELOCATION", type: "boolean", default: false },
  { name: "allow_view_actual_sales", label: "ALLOWVIEWACTUALSALES", type: "boolean", default: false },
  { name: "report_column_change", label: "REPORTCOLUMNCHANGE", type: "boolean", default: false },
  { name: "allow_all_user", label: "ALLOWALLUSER", type: "boolean", default: false },
  { name: "allow_view_cost", label: "ALLOWVIEWCOST", type: "boolean", default: false },
  { name: "is_admin", label: "ISADMIN", type: "boolean", default: false },
  { name: "approved", label: "APPROVED", type: "boolean", default: false },
  { name: "allow_multi_systems", label: "ALLOWMULTISYSTEMS", type: "boolean", default: false },
  { name: "no_of_systems", label: "NOOFSYSTEMS", type: "number", default: 1 },
  { name: "display_company_form", label: "DISPLAYCOMPANYFORM", type: "boolean", default: false },
];

/**
 * Setup -> General -> User Rights Listing screen backed by UserGroup / SPUSERGROUP.
 */
export default function UserRights({ adminId = 1, onExit, onClose }) {
  return (
    <Tools
      title="User Rights"
      columns={USER_RIGHTS_COLUMNS}
      apiBase={API_BASE}
      extraPayload={{ admin_id: adminId }}
      onExit={onExit || onClose}
    />
  );
}
