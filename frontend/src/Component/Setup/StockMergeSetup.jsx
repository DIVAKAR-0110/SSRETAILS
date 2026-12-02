import React from "react";
import Tools from "../Tools";

const API_BASE = "http://127.0.0.1:8000/api/setup/stock-merge-setup/";

const STOCK_MERGE_COLUMNS = [
  { name: "table_name", label: "TABLENAME", type: "text", required: true, maxLength: 100, default: "" },
  { name: "actual_col", label: "ActualCol", type: "text", maxLength: 50, default: "" },
  { name: "mapped_col", label: "MappedCol", type: "text", maxLength: 50, default: "" },
  { name: "date_based", label: "DateBased", type: "number", default: 0 },
  { name: "having_det_table", label: "HavingDetTable", type: "number", default: 0 },
  { name: "condition", label: "Condition", type: "text", maxLength: 100, default: "" },
  { name: "location_code", label: "LocationCode", type: "number", default: 4 },
];

/**
 * Setup -> General -> Stock Merge Setup Listing screen backed by StockMergeMas / SPSTOCKMERGESETUPMAS.
 */
export default function StockMergeSetup({ onExit, onClose }) {
  return (
    <Tools
      title="STOCK MERGE"
      columns={STOCK_MERGE_COLUMNS}
      apiBase={API_BASE}
      onExit={onExit || onClose}
    />
  );
}
