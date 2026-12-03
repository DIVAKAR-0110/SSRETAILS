/**
 * Shared report exporters (HTML View, CSV Grid View, Excel View) matching Country Listing (Tools.jsx).
 */
export function exportRowsAsReport({ format, title, columns, rows }) {
  if (!rows || rows.length === 0) return;
  const printDate = new Date().toLocaleString("en-IN");

  if (format === "csv") {
    const header = ["#", ...columns.map((c) => c.label.toUpperCase())].join(",");
    const body = rows.map((r, idx) => {
      const cells = columns.map((c) => {
        let v = r[c.name];
        if (typeof v === "boolean") v = v ? "YES" : "NO";
        if (v === null || v === undefined) v = "";
        return `"${String(v).replace(/"/g, '""')}"`;
      });
      return [idx + 1, ...cells].join(",");
    });
    const blob = new Blob(["\uFEFF" + [header, ...body].join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/\s+/g, "_")}_Grid_Report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const headerHtml = columns
    .map(
      (c) =>
        `<th style="background:#744e36;color:#fff;padding:7px 9px;font-size:12px;border:1px solid #5a3b27;text-align:${c.align || "left"}">${c.label.toUpperCase()}</th>`
    )
    .join("");

  const rowsHtml = rows
    .map((r, idx) => {
      const bg = idx % 2 === 0 ? "#ffffff" : "#faf7f2";
      const cells = columns
        .map((c) => {
          let v = r[c.name];
          if (typeof v === "boolean") v = v ? "YES" : "NO";
          return `<td style="padding:6px 9px;font-size:12px;border:1px solid #e2d9cd;text-align:${c.align || "left"}">${v ?? ""}</td>`;
        })
        .join("");
      return `<tr style="background:${bg}"><td style="padding:6px 8px;font-size:11px;border:1px solid #e2d9cd;text-align:center">${idx + 1}</td>${cells}</tr>`;
    })
    .join("");

  if (format === "excel") {
    const xls = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><h3>${title} Listing Report (${printDate})</h3><table border="1"><thead><tr><th>#</th>${headerHtml}</tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
    const blob = new Blob([xls], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/\s+/g, "_")}_Report.xls`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${title} - Report View</title></head><body style="font-family:Segoe UI,sans-serif;padding:20px"><h2>SSRETAIL - GANESH TEXTILES</h2><p>${title} Listing Report (${printDate})</p><table style="width:100%;border-collapse:collapse"><thead><tr><th style="background:#744e36;color:#fff;padding:7px;border:1px solid #5a3b27">#</th>${headerHtml}</tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
}
