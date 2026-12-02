import React, { useState } from "react";

export const API_BASE = "http://127.0.0.1:8000/api";

/**
 * Format numeric values cleanly with 2 decimals matching SQL numeric(18,2).
 */
export function formatAmount(val) {
  const num = Number(val || 0);
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Trigger a CSV/Excel export download for a Combine report endpoint.
 */
export async function downloadCombineCsv(endpoint, payload, filename) {
  const res = await fetch(`${API_BASE}/reports/${endpoint}/export_excel/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Export failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

/**
 * Reusable WinForms-style multi-select company CheckedListBox.
 */
export function CompanyChecklistBox({
  companies,
  selectedCompanies,
  onChange,
  disabled = false,
}) {
  const [focusedCode, setFocusedCode] = useState(null);

  const toggleCompany = (name) => {
    if (disabled) return;
    if (selectedCompanies.includes(name)) {
      onChange(selectedCompanies.filter((item) => item !== name));
    } else {
      onChange([...selectedCompanies, name]);
    }
  };

  return (
    <div className="cmb-company-listbox" role="listbox" aria-label="Companies">
      {companies.length === 0 ? (
        <div className="cmb-company-item" style={{ color: "#888" }}>
          No active companies found
        </div>
      ) : (
        companies.map((c) => {
          const isChecked = selectedCompanies.includes(c.Name);
          const isFocused = focusedCode === c.Code;
          return (
            <label
              key={c.Code}
              className={`cmb-company-item ${isFocused ? "active" : ""}`}
              onClick={() => setFocusedCode(c.Code)}
            >
              <input
                type="checkbox"
                checked={isChecked}
                disabled={disabled}
                onChange={() => toggleCompany(c.Name)}
              />
              <span>{c.Name}</span>
            </label>
          );
        })
      )}
    </div>
  );
}
