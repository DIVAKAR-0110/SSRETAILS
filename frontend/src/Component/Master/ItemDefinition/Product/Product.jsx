import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../../../Tools.css";
import "../../../Setup/Setup.css";
import "./Product.css";
import { exportRowsAsReport } from "../../../Tools/reportExport";

const API_ROOT = "http://127.0.0.1:8000";

const CATEGORY_DEFS = [
  { code: 1, label: "Category 1", name: "BRAND", endpoint: "brand" },
  { code: 2, label: "Category 2", name: "TYPE", endpoint: "type" },
  { code: 3, label: "Category 3", name: "STYLE", endpoint: "style" },
  { code: 4, label: "Category 4", name: "PATTERN", endpoint: "pattern" },
  { code: 5, label: "Category 5", name: "COLOR", endpoint: "color" },
  { code: 6, label: "Category 6", name: "HSN CODE", endpoint: "hsn_code" },
  { code: 7, label: "Category 7", name: "FLOOR", endpoint: "floor_category" },
  { code: 8, label: "Section", name: "SECTION", endpoint: "section" },
  { code: 9, label: "Section Group", name: "SECTION GROUP", endpoint: "section_group" },
  { code: 10, label: "Size Order", name: "SIZE ORDER", endpoint: "sizeorder" },
];

const EMPTY_FIXED_ROW = () => ({
  barcode: "",
  category_code1: 0,
  category_code2: 0,
  category_code3: 0,
  category_code4: 0,
  category_code5: 0,
  category_code6: 0,
  category_code7: 0,
  category_code8: 0,
  category_code9: 0,
  category_code10: 0,
  rate: 0,
  tax_type_code: 0,
  mrp: 0,
  land_cost: 0,
  sal_rate: 0,
  image_path: "",
  uom_code: 0,
});

const EMPTY_MARGIN_ROW = () => ({ range_from: 0, range_to: 0, margin: 0, markup: false });
const EMPTY_COMPANY_ROW = () => ({ company_code: 0, rack_ref_no: "" });
const EMPTY_INCENTIVE_ROW = () => ({ range_from: 0, range_to: 0, incentive_percentage: 0, incentive_amount: 0 });
const EMPTY_UOM_ROW = () => ({ uom_code: 0, conversion_uom_code: 0, conversion_symbol: "", factor: 1 });
const EMPTY_TAX_ROW = () => ({
  entry_type: "",
  range_from: 1,
  range_to: 200000,
  tax_type_code: 0,
  tax_percentage: 0,
  on_item_value_percentage: 0,
  secondary_tax_code: 0,
  secondary_tax_percentage: 0,
  secondary_tax_on: 0,
  third_level_tax_code: 0,
  third_level_tax_percentage: 0,
  third_level_tax_on: 0,
  print_tax_type_code: 0,
  secondary_print_tax_type_code: 0,
  third_level_print_tax_type_code: 0,
  commodity_code: 0,
});

const EMPTY_FORM = {
  id: null,
  name: "",
  shortname: "",
  print_name: "",
  item_code: 0,
  item_type_code: 0,
  multiple_size: false,
  jump_ratio: 0,
  barcode_type: "Unique",
  barcode_count: 0,
  last_bit_length: 0,
  decimal_length_in_rate: 2,
  star_item: "",
  hsn_code: "",
  allow_sales: true,
  secondary_qty: false,
  stock_maintain: true,
  allow_sales_rate_edit: false,
  fixed_or_variable_sal_rate: false,
  repackable: false,
  batch_no: false,
  manufacture_details: false,
  expiry_date: false,
  expiry_days: 0,
  packing_date: false,
  core_item: false,
  company_depend: false,
  round_off: false,
  round_off_type: 0,
  round_calc_type: 0,
  rupee_or_paise: false,
  round_rupee: 0,
  round_paise: 0,
  image_display: false,
  image_name: "",
  product_sale_rate: 0,
  sales_disc_per: 0,
  add_sales_disc_per: 0,
  add_sales_disc_per_include: false,
  loyalty_card_disc: 0,
  loyalty_card_disc_include: false,
  allow_lock_sales_discount: false,
  margin_setup_reqd: false,
  salesman_incentive: false,
  incentive_qty_based: false,
  incentive_percentage: 0,
  incentive_amount: 0,
  unit_conversion: false,
  base_uom_code: 0,
  purchase_uom_code: 0,
  sales_uom_code: 0,
  active: true,
  category_values: [],
  category_mas: [],
  fixed_codes: [EMPTY_FIXED_ROW()],
  margins: [EMPTY_MARGIN_ROW()],
  companies: [EMPTY_COMPANY_ROW()],
  incentives: [EMPTY_INCENTIVE_ROW()],
  uom_conversions: [EMPTY_UOM_ROW()],
  taxes: [EMPTY_TAX_ROW()],
};

/**
 * Master -> Item Definition -> Product (Country Listing + Full Multi-Section Form matching WinForms UI).
 */
export default function Product({ adminId = 1, onExit, onClose }) {
  const [rows, setRows] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [viewMode, setViewMode] = useState("list"); // "list" | "add" | "edit" | "view"
  const [searchText, setSearchText] = useState("");
  const [showReportMenu, setShowReportMenu] = useState(false);
  const reportDropdownRef = useRef(null);

  const [items, setItems] = useState([]);
  const [itemTypes, setItemTypes] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [companiesList, setCompaniesList] = useState([]);
  const [taxTypes, setTaxTypes] = useState([]);
  const [commodities, setCommodities] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState({});

  const [form, setForm] = useState(EMPTY_FORM);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [selectAllCats, setSelectAllCats] = useState(false);
  const [allCatFlags, setAllCatFlags] = useState({}); // { [catCode]: bool }
  const [catModalCode, setCatModalCode] = useState(null);
  const [catModalSelections, setCatModalSelections] = useState([]); // [{ value_code, is_default }]
  const [expanded, setExpanded] = useState({
    margin: false,
    company: true,
    incentive: false,
    uom: false,
    tax: true,
  });

  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const mainImageInputRef = useRef(null);

  const fetchRows = useCallback(() => {
    setLoading(true);
    fetch(`${API_ROOT}/products/`)
      .then((r) => r.json())
      .then((d) => {
        setRows(Array.isArray(d) ? d : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Product load error:", err);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchRows();
    Promise.all([
      fetch(`${API_ROOT}/items/`).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API_ROOT}/item-types/`).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API_ROOT}/uoms/`).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API_ROOT}/companies/`).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API_ROOT}/tax-types/`).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API_ROOT}/commodity-codes/`).then((r) => (r.ok ? r.json() : [])),
      ...CATEGORY_DEFS.map((cat) =>
        fetch(`${API_ROOT}/${cat.endpoint}/`)
          .then((r) => (r.ok ? r.json() : []))
          .then((data) => ({ code: cat.code, data: Array.isArray(data) ? data : [] }))
      ),
    ])
      .then(([itRes, typRes, uomRes, compRes, taxRes, comRes, ...catResults]) => {
        setItems(Array.isArray(itRes) ? itRes : []);
        setItemTypes(Array.isArray(typRes) ? typRes : []);
        setUoms(Array.isArray(uomRes) ? uomRes : []);
        setCompaniesList(Array.isArray(compRes) ? compRes : []);
        setTaxTypes(Array.isArray(taxRes) ? taxRes : []);
        setCommodities(Array.isArray(comRes) ? comRes : []);
        const map = {};
        catResults.forEach((cr) => {
          map[cr.code] = cr.data;
        });
        setCategoryOptions(map);
      })
      .catch((err) => console.error("Product lookups error:", err));
  }, [fetchRows]);

  useEffect(() => {
    const onOutside = (e) => {
      if (reportDropdownRef.current && !reportDropdownRef.current.contains(e.target)) {
        setShowReportMenu(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const listingColumns = useMemo(
    () => [
      { name: "name", label: "PRODUCT NAME" },
      { name: "shortname", label: "SHORT NAME" },
      { name: "item_name", label: "ITEM" },
      { name: "item_type_name", label: "TYPE" },
      { name: "barcode_type", label: "BARCODE TYPE" },
      { name: "hsn_code", label: "HSN CODE" },
      { name: "product_sale_rate", label: "SALE RATE", align: "right" },
      { name: "base_uom_name", label: "BASE UOM" },
      { name: "active", label: "ACTIVE" },
    ],
    []
  );

  const filteredRows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.name} ${r.shortname} ${r.item_name} ${r.hsn_code}`.toLowerCase().includes(q)
    );
  }, [rows, searchText]);

  const openForm = useCallback(
    (mode) => {
      setStatusMsg("");
      setImagePreviewUrl("");
      if (mode === "add") {
        setForm({ ...EMPTY_FORM });
        setAllCatFlags({});
        setSelectAllCats(false);
        setExpanded({ margin: false, company: true, incentive: false, uom: false, tax: true });
        setViewMode("add");
        return;
      }
      if (!selectedId) {
        setStatusMsg("Select a row first.");
        return;
      }
      fetch(`${API_ROOT}/products/${selectedId}/`)
        .then((r) => r.json())
        .then((d) => {
          setForm({
            ...EMPTY_FORM,
            ...d,
            allow_lock_sales_discount: Boolean(d.allow_lock_sales_discount),
            fixed_codes: d.fixed_codes?.length ? d.fixed_codes : [EMPTY_FIXED_ROW()],
            margins: d.margins?.length ? d.margins : [EMPTY_MARGIN_ROW()],
            companies: d.companies?.length ? d.companies : [EMPTY_COMPANY_ROW()],
            incentives: d.incentives?.length ? d.incentives : [EMPTY_INCENTIVE_ROW()],
            uom_conversions: d.uom_conversions?.length ? d.uom_conversions : [EMPTY_UOM_ROW()],
            taxes: d.taxes?.length ? d.taxes : [EMPTY_TAX_ROW()],
          });
          setExpanded({
            margin: Boolean(d.margin_setup_reqd),
            company: Boolean(d.company_depend || d.companies?.length),
            incentive: Boolean(d.salesman_incentive || d.incentive_qty_based),
            uom: Boolean(d.unit_conversion),
            tax: true,
          });
          setViewMode(mode);
        })
        .catch((err) => setStatusMsg(String(err)));
    },
    [selectedId]
  );

  const handleDelete = useCallback(() => {
    if (!selectedId) {
      setStatusMsg("Select a row to delete.");
      return;
    }
    if (!window.confirm("Delete selected Product?")) return;
    fetch(`${API_ROOT}/products/${selectedId}/`, { method: "DELETE" })
      .then((r) => {
        if (r.ok) {
          setSelectedId(null);
          setStatusMsg("Product deleted.");
          fetchRows();
        } else {
          setStatusMsg("Cannot delete: Product may be referenced by transactions.");
        }
      })
      .catch((err) => setStatusMsg(String(err)));
  }, [selectedId, fetchRows]);

  const handleMainImagePicked = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm((p) => ({ ...p, image_name: file.name.slice(0, 50) }));
    const reader = new FileReader();
    reader.onload = () => setImagePreviewUrl(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleFixedCodeImagePicked = (idx, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm((p) => ({
      ...p,
      fixed_codes: p.fixed_codes.map((r, i) => (i === idx ? { ...r, image_path: file.name.slice(0, 50) } : r)),
    }));
  };

  const handleLoadExisting = (prodId) => {
    if (!prodId) return;
    fetch(`${API_ROOT}/products/${prodId}/`)
      .then((r) => r.json())
      .then((d) => {
        setForm((p) => ({
          ...p,
          item_code: d.item_code || p.item_code,
          item_type_code: d.item_type_code || p.item_type_code,
          multiple_size: Boolean(d.multiple_size),
          jump_ratio: d.jump_ratio || 0,
          barcode_type: d.barcode_type || "Unique",
          base_uom_code: d.base_uom_code || 0,
          purchase_uom_code: d.purchase_uom_code || 0,
          sales_uom_code: d.sales_uom_code || 0,
          round_off: Boolean(d.round_off),
          round_off_type: d.round_off_type || 0,
          round_calc_type: d.round_calc_type || 0,
          rupee_or_paise: Boolean(d.rupee_or_paise),
          round_rupee: d.round_rupee || 0,
          round_paise: d.round_paise || 0,
          product_sale_rate: d.product_sale_rate || 0,
          sales_disc_per: d.sales_disc_per || 0,
          category_values: d.category_values || [],
          taxes: d.taxes?.length ? d.taxes : p.taxes,
        }));
      })
      .catch(() => { });
  };

  const toggleAllCategory = (catCode, checked) => {
    setAllCatFlags((p) => ({ ...p, [catCode]: checked }));
    const opts = categoryOptions[catCode] || [];
    setForm((p) => {
      const others = (p.category_values || []).filter((v) => v.item_category_code !== catCode);
      if (!checked) return { ...p, category_values: others };
      const allVals = opts.map((opt, idx) => ({
        item_category_code: catCode,
        item_category_value_code: opt.id,
        is_default: idx === 0,
      }));
      return { ...p, category_values: [...others, ...allVals] };
    });
  };

  const handleToggleSelectAllCats = (checked) => {
    setSelectAllCats(checked);
    const nextFlags = {};
    const nextValues = [];
    CATEGORY_DEFS.forEach((cat) => {
      nextFlags[cat.code] = checked;
      if (checked) {
        (categoryOptions[cat.code] || []).forEach((opt, idx) => {
          nextValues.push({
            item_category_code: cat.code,
            item_category_value_code: opt.id,
            is_default: idx === 0,
          });
        });
      }
    });
    setAllCatFlags(nextFlags);
    setForm((p) => ({ ...p, category_values: nextValues }));
  };

  const openCategoryValuesModal = (catCode) => {
    const existing = (form.category_values || [])
      .filter((v) => v.item_category_code === catCode)
      .map((v) => ({ value_code: Number(v.item_category_value_code), is_default: Boolean(v.is_default) }));
    setCatModalSelections(existing.length ? existing : [{ value_code: 0, is_default: false }]);
    setCatModalCode(catCode);
  };

  const applyCategoryModal = () => {
    const clean = catModalSelections.filter((s) => Number(s.value_code) > 0);
    setForm((p) => {
      const others = (p.category_values || []).filter((v) => v.item_category_code !== catModalCode);
      const mapped = clean.map((s) => ({
        item_category_code: catModalCode,
        item_category_value_code: Number(s.value_code),
        is_default: Boolean(s.is_default),
      }));
      return { ...p, category_values: [...others, ...mapped] };
    });
    setCatModalCode(null);
  };

  const getCategoryDefaultLabel = (catCode) => {
    const vals = (form.category_values || []).filter((v) => v.item_category_code === catCode);
    if (!vals.length) return "";
    const def = vals.find((v) => v.is_default) || vals[0];
    const opt = (categoryOptions[catCode] || []).find((o) => Number(o.id) === Number(def.item_category_value_code));
    return opt ? opt.name : "";
  };

  const isTextileFabric = (typeCode) => {
    const found = itemTypes.find((t) => Number(t.id) === Number(typeCode));
    return Boolean(found && String(found.name || "").trim().toUpperCase() === "TEXTILE-FABRIC");
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.shortname.trim() || !form.item_code || !form.item_type_code) {
      setStatusMsg("Name, Short Name, Item Name, and Item Type are required.");
      return;
    }
    setLoading(true);
    setStatusMsg("");
    const isEdit = viewMode === "edit";
    const url = isEdit ? `${API_ROOT}/products/${form.id}/` : `${API_ROOT}/products/`;

    const categoryMas = CATEGORY_DEFS.map((cat) => {
      const vals = (form.category_values || []).filter((v) => v.item_category_code === cat.code);
      const def = vals.find((v) => v.is_default) || vals[0];
      return {
        item_category_code: cat.code,
        item_category_name: cat.name,
        default_value_code: def ? Number(def.item_category_value_code) : 0,
      };
    });

    const payload = {
      ...form,
      allow_lock_sales_discount: form.allow_lock_sales_discount ? 1 : 0,
      admin_id: Number(adminId || 1),
      category_mas: categoryMas,
      barcode_type: isTextileFabric(form.item_type_code) ? "Unique" : (form.barcode_type || "Unique"),
      fixed_codes: form.barcode_type === "Fixed" && !isTextileFabric(form.item_type_code) ? form.fixed_codes.filter((r) => r.barcode.trim()) : [],
      margins: form.margin_setup_reqd ? form.margins : [],
      companies: form.companies.filter((r) => Number(r.company_code) > 0),
      incentives: form.salesman_incentive || form.incentive_qty_based ? form.incentives : [],
      uom_conversions: form.unit_conversion
        ? form.uom_conversions.filter((r) => Number(r.uom_code) > 0 && Number(r.conversion_uom_code) > 0)
        : [],
      taxes: form.taxes.filter((r) => (r.entry_type || "").trim()),
    };

    fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e))))
      .then(() => {
        setViewMode("list");
        setStatusMsg(isEdit ? "Product updated successfully." : "Product created successfully.");
        fetchRows();
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg(typeof err === "string" ? err : JSON.stringify(err));
        setLoading(false);
      });
  };

  const handleClose = useCallback(() => {
    if (viewMode !== "list") {
      setViewMode("list");
      setStatusMsg("");
      return;
    }
    if (onExit) onExit();
    else if (onClose) onClose();
  }, [viewMode, onExit, onClose]);

  useEffect(() => {
    const onKey = (e) => {
      if (viewMode !== "list") return;
      if (e.key === "F2") {
        e.preventDefault();
        openForm("add");
      } else if (e.key === "F3") {
        e.preventDefault();
        openForm("edit");
      } else if (e.key === "F6") {
        e.preventDefault();
        handleDelete();
      } else if (e.key === "F5") {
        e.preventDefault();
        fetchRows();
      } else if (e.key === "F7") {
        e.preventDefault();
        openForm("view");
      } else if (e.key === "F8") {
        e.preventDefault();
        setShowReportMenu((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewMode, openForm, handleDelete, fetchRows]);

  if (viewMode !== "list") {
    const ro = viewMode === "view";
    const roundDisabled = ro || !form.round_off;
    const incentiveEnabled = form.salesman_incentive || form.incentive_qty_based;

    return (
      <div className="erp-tools-container" style={{ overflowY: "auto" }}>
        <div className="product-form-container">
          {/* PRODUCT MASTER Top Section */}
          <fieldset className="product-fieldset">
            <legend className="product-legend">PRODUCT MASTER</legend>

            <div className="product-two-col-layout">
              {/* Left Column */}
              <div>
                {[
                  ["Name", "name", 50, true],
                  ["Short Name", "shortname", 25, true],
                  ["Print Name", "print_name", 50, false],
                ].map(([lbl, key, maxLen, req]) => (
                  <div key={key} className="product-form-row">
                    <label className={`product-form-label ${req ? "required" : ""}`}>{lbl}</label>
                    <input
                      className="product-form-input"
                      maxLength={maxLen}
                      disabled={ro}
                      value={form[key] || ""}
                      onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value.toUpperCase() }))}
                    />
                  </div>
                ))}

                {viewMode === "add" && (
                  <div className="product-form-row">
                    <label className="product-form-label">Load From Existing</label>
                    <select className="product-form-select" onChange={(e) => handleLoadExisting(e.target.value)} defaultValue="">
                      <option value="">[SELECT]</option>
                      {rows.map((pr) => (
                        <option key={pr.id} value={pr.id}>{pr.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="product-form-row">
                  <label className="product-form-label required">Item Name</label>
                  <select
                    className="product-form-select"
                    disabled={ro}
                    value={form.item_code || 0}
                    onChange={(e) => setForm((p) => ({ ...p, item_code: Number(e.target.value) }))}
                  >
                    <option value={0}>[SELECT]</option>
                    {items.map((it) => (
                      <option key={it.id} value={it.id}>{it.name}</option>
                    ))}
                  </select>
                </div>

                <div className="product-form-row">
                  <label className="product-form-label required">Item Type</label>
                  <select
                    className="product-form-select"
                    disabled={ro}
                    value={form.item_type_code || 0}
                    onChange={(e) => {
                      const nextCode = Number(e.target.value);
                      const forceUnique = isTextileFabric(nextCode);
                      setForm((p) => ({
                        ...p,
                        item_type_code: nextCode,
                        barcode_type: forceUnique ? "Unique" : p.barcode_type,
                      }));
                    }}
                  >
                    <option value={0}>[SELECT]</option>
                    {itemTypes.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div className="product-form-row">
                  <label className="product-checkbox-label" style={{ width: 135, flexShrink: 0 }}>
                    <input
                      type="checkbox"
                      disabled={ro}
                      checked={Boolean(form.multiple_size)}
                      onChange={(e) => {
                        const chk = e.target.checked;
                        setForm((p) => ({
                          ...p,
                          multiple_size: chk,
                          jump_ratio: chk ? p.jump_ratio : 0,
                          secondary_qty: chk ? false : p.secondary_qty,
                        }));
                      }}
                    />
                    Multiple Size
                  </label>
                  <span style={{ width: 68 }}>Jump Ratio</span>
                  <input
                    type="number"
                    className="product-form-input"
                    style={{ textAlign: "right" }}
                    disabled={ro || !form.multiple_size}
                    value={form.jump_ratio}
                    onChange={(e) => setForm((p) => ({ ...p, jump_ratio: Number(e.target.value || 0) }))}
                  />
                </div>

                <div className="product-form-row">
                  <label className="product-form-label">Barcode Type</label>
                  <select
                    className="product-form-select"
                    disabled={ro || isTextileFabric(form.item_type_code)}
                    title={isTextileFabric(form.item_type_code) ? "Barcode Type is always Unique for TEXTILE-FABRIC" : undefined}
                    value={isTextileFabric(form.item_type_code) ? "Unique" : (form.barcode_type || "Unique")}
                    onChange={(e) => setForm((p) => ({ ...p, barcode_type: e.target.value }))}
                  >
                    <option value="Unique">Unique</option>
                    <option value="Batch">Batch</option>
                    <option value="Fixed">Fixed</option>
                  </select>
                </div>

                {[
                  ["Barcode Count", "barcode_count", "number"],
                  ["Last Bit Length", "last_bit_length", "number"],
                  ["Decimal Length in Rate", "decimal_length_in_rate", "number"],
                  ["Star Item", "star_item", "text", 10],
                  ["HSN CODE", "hsn_code", "text", 15],
                ].map(([lbl, key, tp, maxLen]) => (
                  <div key={key} className="product-form-row">
                    <label className="product-form-label">{lbl}</label>
                    <input
                      type={tp}
                      step={tp === "number" ? "0.01" : undefined}
                      maxLength={maxLen}
                      className="product-form-input"
                      style={{ textAlign: tp === "number" ? "right" : "left" }}
                      disabled={ro}
                      value={form[key] ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          [key]: tp === "number" ? Number(e.target.value || 0) : e.target.value.toUpperCase(),
                        }))
                      }
                    />
                  </div>
                ))}

                {/* OPTIONS Group */}
                <fieldset className="product-fieldset" style={{ marginTop: 8 }}>
                  <legend className="product-legend">OPTIONS</legend>
                  <div className="product-options-grid">
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.allow_sales)} onChange={(e) => setForm((p) => ({ ...p, allow_sales: e.target.checked }))} />
                      Allow Sales
                    </label>
                    <label className="product-checkbox-label" style={{ opacity: form.multiple_size ? 0.5 : 1 }}>
                      <input
                        type="checkbox"
                        disabled={ro || form.multiple_size}
                        checked={Boolean(form.secondary_qty)}
                        onChange={(e) => setForm((p) => ({ ...p, secondary_qty: e.target.checked }))}
                      />
                      Secondary Qty
                    </label>
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.stock_maintain)} onChange={(e) => setForm((p) => ({ ...p, stock_maintain: e.target.checked }))} />
                      Stock Maintain
                    </label>
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.allow_sales_rate_edit)} onChange={(e) => setForm((p) => ({ ...p, allow_sales_rate_edit: e.target.checked }))} />
                      Allow Sales Rate Edit
                    </label>
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.fixed_or_variable_sal_rate)} onChange={(e) => setForm((p) => ({ ...p, fixed_or_variable_sal_rate: e.target.checked }))} />
                      Variable Sales Rate
                    </label>
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.repackable)} onChange={(e) => setForm((p) => ({ ...p, repackable: e.target.checked }))} />
                      Repackable
                    </label>
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.batch_no)} onChange={(e) => setForm((p) => ({ ...p, batch_no: e.target.checked }))} />
                      Batch No
                    </label>
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.manufacture_details)} onChange={(e) => setForm((p) => ({ ...p, manufacture_details: e.target.checked }))} />
                      Manufacture Details
                    </label>
                    <label className="product-checkbox-label">
                      <input
                        type="checkbox"
                        disabled={ro}
                        checked={Boolean(form.expiry_date)}
                        onChange={(e) => setForm((p) => ({ ...p, expiry_date: e.target.checked, expiry_days: e.target.checked ? p.expiry_days : 0 }))}
                      />
                      Expiry Date
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span>Expiry Days</span>
                      <input
                        type="number"
                        className="product-form-input"
                        style={{ textAlign: "right" }}
                        disabled={ro || !form.expiry_date}
                        value={form.expiry_days}
                        onChange={(e) => setForm((p) => ({ ...p, expiry_days: Number(e.target.value || 0) }))}
                      />
                    </div>
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.packing_date)} onChange={(e) => setForm((p) => ({ ...p, packing_date: e.target.checked }))} />
                      Packing Date
                    </label>
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.core_item)} onChange={(e) => setForm((p) => ({ ...p, core_item: e.target.checked }))} />
                      Core Item
                    </label>
                    <label className="product-checkbox-label">
                      <input
                        type="checkbox"
                        disabled={ro}
                        checked={Boolean(form.company_depend)}
                        onChange={(e) => {
                          const chk = e.target.checked;
                          setForm((p) => ({ ...p, company_depend: chk }));
                          setExpanded((ex) => ({ ...ex, company: chk || ex.company }));
                        }}
                      />
                      Company Depend
                    </label>
                  </div>
                </fieldset>
              </div>

              {/* Right Column */}
              <div>
                {/* ROUND OFF */}
                <fieldset className={`product-fieldset ${!form.round_off ? "disabled-box" : ""}`}>
                  <legend className="product-legend">ROUND OFF</legend>
                  <div className="product-form-row">
                    <label className="product-checkbox-label" style={{ width: 95 }}>
                      <input
                        type="checkbox"
                        disabled={ro}
                        checked={Boolean(form.round_off)}
                        onChange={(e) => setForm((p) => ({ ...p, round_off: e.target.checked }))}
                      />
                      Round Off
                    </label>
                    <span style={{ width: 90 }}>Round Off Type</span>
                    <div className="product-radio-group">
                      <label className="product-checkbox-label">
                        <input type="radio" name="roType" disabled={roundDisabled} checked={Number(form.round_off_type) === 0} onChange={() => setForm((p) => ({ ...p, round_off_type: 0 }))} />
                        Amt Round
                      </label>
                      <label className="product-checkbox-label">
                        <input type="radio" name="roType" disabled={roundDisabled} checked={Number(form.round_off_type) === 1} onChange={() => setForm((p) => ({ ...p, round_off_type: 1 }))} />
                        Amt End
                      </label>
                    </div>
                  </div>

                  <div className="product-form-row">
                    <label className="product-form-label">Round Calc Type</label>
                    <div className="product-radio-group">
                      {[
                        [0, "Normal"],
                        [1, "Upper"],
                        [2, "Lower"],
                      ].map(([val, lbl]) => (
                        <label key={val} className="product-checkbox-label">
                          <input type="radio" name="rcType" disabled={roundDisabled} checked={Number(form.round_calc_type) === val} onChange={() => setForm((p) => ({ ...p, round_calc_type: val }))} />
                          {lbl}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="product-form-row">
                    <label className="product-form-label">Rupee Or Paise Round Off</label>
                    <div className="product-radio-group">
                      <label className="product-checkbox-label">
                        <input type="radio" name="rpMode" disabled={roundDisabled} checked={!form.rupee_or_paise} onChange={() => setForm((p) => ({ ...p, rupee_or_paise: false }))} />
                        Rupee
                      </label>
                      <label className="product-checkbox-label">
                        <input type="radio" name="rpMode" disabled={roundDisabled} checked={Boolean(form.rupee_or_paise)} onChange={() => setForm((p) => ({ ...p, rupee_or_paise: true }))} />
                        Paise
                      </label>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div className="product-form-row" style={{ marginBottom: 0 }}>
                      <label style={{ width: 65 }}>Rupees</label>
                      <input
                        type="number"
                        step="1"
                        className="product-form-input"
                        style={{ textAlign: "right" }}
                        disabled={roundDisabled || form.rupee_or_paise}
                        value={form.round_rupee}
                        onChange={(e) => setForm((p) => ({ ...p, round_rupee: Number(e.target.value || 0) }))}
                      />
                    </div>
                    <div className="product-form-row" style={{ marginBottom: 0 }}>
                      <label style={{ width: 65 }}>Paise</label>
                      <input
                        type="number"
                        step="0.01"
                        className="product-form-input"
                        style={{ textAlign: "right" }}
                        disabled={roundDisabled || !form.rupee_or_paise}
                        value={form.round_paise}
                        onChange={(e) => setForm((p) => ({ ...p, round_paise: Number(e.target.value || 0) }))}
                      />
                    </div>
                  </div>
                </fieldset>

                {/* IMAGE (File Picker Only — Not Manually Typed) */}
                <fieldset className="product-fieldset" style={{ marginTop: 8 }}>
                  <legend className="product-legend">IMAGE</legend>
                  <div className="product-form-row">
                    <label className="product-checkbox-label" style={{ width: 110 }}>
                      <input
                        type="checkbox"
                        disabled={ro}
                        checked={Boolean(form.image_display)}
                        onChange={(e) => setForm((p) => ({ ...p, image_display: e.target.checked }))}
                      />
                      Image Display
                    </label>
                    <span style={{ width: 78 }}>Image Name</span>
                    <input
                      readOnly
                      className="product-form-input"
                      placeholder="Select image from system..."
                      value={form.image_name || ""}
                    />
                    <input
                      ref={mainImageInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={handleMainImagePicked}
                    />
                    <button
                      type="button"
                      className="setup-btn"
                      style={{ padding: "2px 10px" }}
                      disabled={ro || !form.image_display}
                      onClick={() => mainImageInputRef.current?.click()}
                      title="Browse system image"
                    >
                      ...
                    </button>
                  </div>
                  <div className="product-image-box">
                    {imagePreviewUrl ? (
                      <img src={imagePreviewUrl} alt={form.image_name || "Product"} />
                    ) : form.image_name ? (
                      <span>Selected: {form.image_name}</span>
                    ) : (
                      <span>No image data</span>
                    )}
                  </div>
                </fieldset>

                {/* Rate Option */}
                <fieldset className="product-fieldset" style={{ marginTop: 8 }}>
                  <legend className="product-legend">Rate Option</legend>
                  <div className="product-form-row" style={{ marginBottom: 0 }}>
                    <label className="product-form-label">Sale Rate</label>
                    <input
                      type="number"
                      step="0.01"
                      className="product-form-input"
                      style={{ textAlign: "right" }}
                      disabled={ro}
                      value={form.product_sale_rate}
                      onChange={(e) => setForm((p) => ({ ...p, product_sale_rate: Number(e.target.value || 0) }))}
                    />
                  </div>
                </fieldset>

                {/* DISCOUNT DETAILS */}
                <fieldset className="product-fieldset" style={{ marginTop: 8 }}>
                  <legend className="product-legend">DISCOUNT DETAILS</legend>
                  <div className="product-form-row">
                    <label className="product-form-label">Sales Discount (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="product-form-input"
                      style={{ textAlign: "right", maxWidth: 160 }}
                      disabled={ro}
                      value={form.sales_disc_per}
                      onChange={(e) => setForm((p) => ({ ...p, sales_disc_per: Number(e.target.value || 0) }))}
                    />
                  </div>
                  <div className="product-form-row">
                    <label className="product-form-label">Addl. Sales Discount (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="product-form-input"
                      style={{ textAlign: "right", maxWidth: 160 }}
                      disabled={ro}
                      value={form.add_sales_disc_per}
                      onChange={(e) => setForm((p) => ({ ...p, add_sales_disc_per: Number(e.target.value || 0) }))}
                    />
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.add_sales_disc_per_include)} onChange={(e) => setForm((p) => ({ ...p, add_sales_disc_per_include: e.target.checked }))} />
                      Include
                    </label>
                  </div>
                  <div className="product-form-row">
                    <label className="product-form-label">Loyalty Card Discount (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="product-form-input"
                      style={{ textAlign: "right", maxWidth: 160 }}
                      disabled={ro}
                      value={form.loyalty_card_disc}
                      onChange={(e) => setForm((p) => ({ ...p, loyalty_card_disc: Number(e.target.value || 0) }))}
                    />
                    <label className="product-checkbox-label">
                      <input type="checkbox" disabled={ro} checked={Boolean(form.loyalty_card_disc_include)} onChange={(e) => setForm((p) => ({ ...p, loyalty_card_disc_include: e.target.checked }))} />
                      Include
                    </label>
                  </div>
                  <label className="product-checkbox-label">
                    <input type="checkbox" disabled={ro} checked={Boolean(form.allow_lock_sales_discount)} onChange={(e) => setForm((p) => ({ ...p, allow_lock_sales_discount: e.target.checked }))} />
                    Lock Sales Discount
                  </label>
                </fieldset>
              </div>
            </div>
          </fieldset>

          {/* SELECT ALL CATEGORIES & CATEGORY DETAILS */}
          <div style={{ paddingLeft: 4 }}>
            <label className="product-checkbox-label" style={{ fontWeight: 600 }}>
              <input type="checkbox" disabled={ro} checked={selectAllCats} onChange={(e) => handleToggleSelectAllCats(e.target.checked)} />
              SELECT ALL CATEGORIES
            </label>
          </div>

          <fieldset className="product-fieldset">
            <legend className="product-legend">CATEGORY DETAILS</legend>
            <div className="product-table-wrapper">
              <table className="product-grid-table">
                <thead>
                  <tr>
                    <th style={{ width: 32 }}>#</th>
                    <th style={{ width: 150 }}>Category</th>
                    <th style={{ width: 170 }}>Name</th>
                    <th style={{ width: 65, textAlign: "center" }}>All</th>
                    <th style={{ width: 140, textAlign: "center" }}>Values</th>
                    <th>Default</th>
                  </tr>
                </thead>
                <tbody>
                  {CATEGORY_DEFS.map((cat, idx) => (
                    <tr key={cat.code}>
                      <td style={{ textAlign: "center" }}>{idx + 1}</td>
                      <td>{cat.label}</td>
                      <td>{cat.name}</td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          disabled={ro}
                          checked={Boolean(allCatFlags[cat.code])}
                          onChange={(e) => toggleAllCategory(cat.code, e.target.checked)}
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          className="setup-btn"
                          style={{ width: "100%", padding: "1px 8px" }}
                          onClick={() => openCategoryValuesModal(cat.code)}
                        >
                          +
                        </button>
                      </td>
                      <td>{getCategoryDefaultLabel(cat.code)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </fieldset>

          {/* FIXED CODE DETAILS (enabled when Barcode Type === 'Fixed') */}
          <fieldset className={`product-fieldset ${form.barcode_type !== "Fixed" ? "disabled-box" : ""}`}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <legend className="product-legend">FIXED CODE DETAILS</legend>
              {form.barcode_type === "Fixed" && !ro && (
                <button
                  type="button"
                  className="setup-btn"
                  style={{ padding: "1px 8px", fontSize: 11 }}
                  onClick={() => setForm((p) => ({ ...p, fixed_codes: [...p.fixed_codes, EMPTY_FIXED_ROW()] }))}
                >
                  + Add Row
                </button>
              )}
            </div>
            <div className="product-table-wrapper">
              <table className="product-grid-table">
                <thead>
                  <tr>
                    <th style={{ width: 32 }}>#</th>
                    <th>Barcode</th>
                    <th style={{ textAlign: "right" }}>Rate</th>
                    <th>Tax Type</th>
                    <th style={{ textAlign: "right" }}>Landed Cost</th>
                    <th style={{ textAlign: "right" }}>MRP</th>
                    <th style={{ textAlign: "right" }}>Sale Rate</th>
                    <th>Image Path</th>
                    <th style={{ width: 55, textAlign: "center" }}>Image</th>
                    <th>UOM</th>
                    {!ro && form.barcode_type === "Fixed" && <th style={{ width: 30 }} />}
                  </tr>
                </thead>
                <tbody>
                  {form.fixed_codes.map((fc, idx) => {
                    const fcDis = ro || form.barcode_type !== "Fixed";
                    return (
                      <tr key={idx}>
                        <td style={{ textAlign: "center" }}>{idx + 1}</td>
                        <td>
                          <input className="product-inline-input" maxLength={50} disabled={fcDis} value={fc.barcode || ""} onChange={(e) => setForm((p) => ({ ...p, fixed_codes: p.fixed_codes.map((r, i) => (i === idx ? { ...r, barcode: e.target.value } : r)) }))} />
                        </td>
                        <td>
                          <input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={fcDis} value={fc.rate || 0} onChange={(e) => setForm((p) => ({ ...p, fixed_codes: p.fixed_codes.map((r, i) => (i === idx ? { ...r, rate: Number(e.target.value || 0) } : r)) }))} />
                        </td>
                        <td>
                          <select className="product-inline-input" disabled={fcDis} value={fc.tax_type_code || 0} onChange={(e) => setForm((p) => ({ ...p, fixed_codes: p.fixed_codes.map((r, i) => (i === idx ? { ...r, tax_type_code: Number(e.target.value) } : r)) }))}>
                            <option value={0} />
                            {taxTypes.map((tx) => (
                              <option key={tx.id} value={tx.id}>{tx.name}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={fcDis} value={fc.land_cost || 0} onChange={(e) => setForm((p) => ({ ...p, fixed_codes: p.fixed_codes.map((r, i) => (i === idx ? { ...r, land_cost: Number(e.target.value || 0) } : r)) }))} />
                        </td>
                        <td>
                          <input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={fcDis} value={fc.mrp || 0} onChange={(e) => setForm((p) => ({ ...p, fixed_codes: p.fixed_codes.map((r, i) => (i === idx ? { ...r, mrp: Number(e.target.value || 0) } : r)) }))} />
                        </td>
                        <td>
                          <input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={fcDis} value={fc.sal_rate || 0} onChange={(e) => setForm((p) => ({ ...p, fixed_codes: p.fixed_codes.map((r, i) => (i === idx ? { ...r, sal_rate: Number(e.target.value || 0) } : r)) }))} />
                        </td>
                        <td>
                          <input readOnly className="product-inline-input" value={fc.image_path || ""} placeholder="Browse image..." />
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <label className="setup-btn" style={{ padding: "1px 6px", cursor: fcDis ? "default" : "pointer" }}>
                            🖼️
                            <input type="file" accept="image/*" disabled={fcDis} style={{ display: "none" }} onChange={(e) => handleFixedCodeImagePicked(idx, e)} />
                          </label>
                        </td>
                        <td>
                          <select className="product-inline-input" disabled={fcDis} value={fc.uom_code || 0} onChange={(e) => setForm((p) => ({ ...p, fixed_codes: p.fixed_codes.map((r, i) => (i === idx ? { ...r, uom_code: Number(e.target.value) } : r)) }))}>
                            <option value={0} />
                            {uoms.map((u) => (
                              <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                          </select>
                        </td>
                        {!ro && form.barcode_type === "Fixed" && (
                          <td style={{ textAlign: "center" }}>
                            {form.fixed_codes.length > 1 && (
                              <button type="button" className="setup-btn setup-btn-red" style={{ padding: "0 5px" }} onClick={() => setForm((p) => ({ ...p, fixed_codes: p.fixed_codes.filter((_, i) => i !== idx) }))}>×</button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </fieldset>

          {/* MARGIN SETUP */}
          <fieldset className="product-fieldset">
            <legend className="product-legend">MARGIN SETUP</legend>
            <div style={{ marginBottom: 6 }}>
              <label className="product-checkbox-label">
                <input
                  type="checkbox"
                  disabled={ro}
                  checked={Boolean(form.margin_setup_reqd)}
                  onChange={(e) => {
                    const chk = e.target.checked;
                    setForm((p) => ({ ...p, margin_setup_reqd: chk }));
                    setExpanded((ex) => ({ ...ex, margin: chk }));
                  }}
                />
                Margin Setup Required
              </label>
            </div>
            <div className="product-collapsible-hdr" onClick={() => setExpanded((ex) => ({ ...ex, margin: !ex.margin }))}>
              <span>{expanded.margin ? "△" : "▽"} MARGIN SETUP DETAILS</span>
              {expanded.margin && form.margin_setup_reqd && !ro && (
                <button
                  type="button"
                  className="setup-btn"
                  style={{ padding: "1px 8px", fontSize: 11 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setForm((p) => ({ ...p, margins: [...p.margins, EMPTY_MARGIN_ROW()] }));
                  }}
                >
                  + Add Row
                </button>
              )}
            </div>
            {expanded.margin && (
              <div className="product-table-wrapper">
                <table className="product-grid-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32 }}>#</th>
                      <th style={{ textAlign: "right" }}>Range From</th>
                      <th style={{ textAlign: "right" }}>Range To</th>
                      <th style={{ textAlign: "right" }}>Margin</th>
                      <th>Mark Down / Up</th>
                      {!ro && <th style={{ width: 30 }} />}
                    </tr>
                  </thead>
                  <tbody>
                    {form.margins.map((mg, idx) => (
                      <tr key={idx}>
                        <td style={{ textAlign: "center" }}>{idx + 1}</td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro || !form.margin_setup_reqd} value={mg.range_from} onChange={(e) => setForm((p) => ({ ...p, margins: p.margins.map((r, i) => (i === idx ? { ...r, range_from: Number(e.target.value || 0) } : r)) }))} /></td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro || !form.margin_setup_reqd} value={mg.range_to} onChange={(e) => setForm((p) => ({ ...p, margins: p.margins.map((r, i) => (i === idx ? { ...r, range_to: Number(e.target.value || 0) } : r)) }))} /></td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro || !form.margin_setup_reqd} value={mg.margin} onChange={(e) => setForm((p) => ({ ...p, margins: p.margins.map((r, i) => (i === idx ? { ...r, margin: Number(e.target.value || 0) } : r)) }))} /></td>
                        <td>
                          <div className="product-radio-group">
                            <label className="product-checkbox-label">
                              <input type="radio" name={`mk-${idx}`} disabled={ro || !form.margin_setup_reqd} checked={!mg.markup} onChange={() => setForm((p) => ({ ...p, margins: p.margins.map((r, i) => (i === idx ? { ...r, markup: false } : r)) }))} />
                              Mark Down
                            </label>
                            <label className="product-checkbox-label">
                              <input type="radio" name={`mk-${idx}`} disabled={ro || !form.margin_setup_reqd} checked={Boolean(mg.markup)} onChange={() => setForm((p) => ({ ...p, margins: p.margins.map((r, i) => (i === idx ? { ...r, markup: true } : r)) }))} />
                              Mark Up
                            </label>
                          </div>
                        </td>
                        {!ro && (
                          <td style={{ textAlign: "center" }}>
                            {form.margins.length > 1 && (
                              <button type="button" className="setup-btn setup-btn-red" style={{ padding: "0 5px" }} onClick={() => setForm((p) => ({ ...p, margins: p.margins.filter((_, i) => i !== idx) }))}>×</button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </fieldset>

          {/* COMPANY DEPEND DETAILS */}
          <fieldset className="product-fieldset">
            <div className="product-collapsible-hdr" onClick={() => setExpanded((ex) => ({ ...ex, company: !ex.company }))}>
              <span>{expanded.company ? "△" : "▽"} COMPANY DEPEND DETAILS</span>
              {expanded.company && !ro && (
                <button
                  type="button"
                  className="setup-btn"
                  style={{ padding: "1px 8px", fontSize: 11 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setForm((p) => ({ ...p, companies: [...p.companies, EMPTY_COMPANY_ROW()] }));
                  }}
                >
                  + Add Row
                </button>
              )}
            </div>
            {expanded.company && (
              <div className="product-table-wrapper">
                <table className="product-grid-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32 }}>#</th>
                      <th>Company</th>
                      <th>Rack Ref. No</th>
                      {!ro && <th style={{ width: 30 }} />}
                    </tr>
                  </thead>
                  <tbody>
                    {form.companies.map((cp, idx) => (
                      <tr key={idx}>
                        <td style={{ textAlign: "center" }}>{idx + 1}</td>
                        <td>
                          <select className="product-inline-input" disabled={ro} value={cp.company_code || 0} onChange={(e) => setForm((p) => ({ ...p, companies: p.companies.map((r, i) => (i === idx ? { ...r, company_code: Number(e.target.value) } : r)) }))}>
                            <option value={0}>[SELECT]</option>
                            {companiesList.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input className="product-inline-input" maxLength={50} disabled={ro} value={cp.rack_ref_no || ""} onChange={(e) => setForm((p) => ({ ...p, companies: p.companies.map((r, i) => (i === idx ? { ...r, rack_ref_no: e.target.value } : r)) }))} />
                        </td>
                        {!ro && (
                          <td style={{ textAlign: "center" }}>
                            {form.companies.length > 1 && (
                              <button type="button" className="setup-btn setup-btn-red" style={{ padding: "0 5px" }} onClick={() => setForm((p) => ({ ...p, companies: p.companies.filter((_, i) => i !== idx) }))}>×</button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </fieldset>

          {/* SALESMAN INCENTIVE & INCENTIVE DETAILS */}
          <fieldset className="product-fieldset">
            <legend className="product-legend">SALESMAN INCENTIVE</legend>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 20, marginBottom: 6 }}>
              <label className="product-checkbox-label">
                <input
                  type="checkbox"
                  disabled={ro}
                  checked={Boolean(form.salesman_incentive)}
                  onChange={(e) => {
                    const chk = e.target.checked;
                    setForm((p) => ({ ...p, salesman_incentive: chk }));
                    setExpanded((ex) => ({ ...ex, incentive: chk || p.incentive_qty_based }));
                  }}
                />
                Sales Based
              </label>
              <label className="product-checkbox-label">
                <input
                  type="checkbox"
                  disabled={ro}
                  checked={Boolean(form.incentive_qty_based)}
                  onChange={(e) => {
                    const chk = e.target.checked;
                    setForm((p) => ({ ...p, incentive_qty_based: chk }));
                    setExpanded((ex) => ({ ...ex, incentive: chk || p.salesman_incentive }));
                  }}
                />
                Quantity Based
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span>Percentage</span>
                <input type="number" step="0.01" className="product-form-input" style={{ width: 120, textAlign: "right" }} disabled={ro || !incentiveEnabled} value={form.incentive_percentage} onChange={(e) => setForm((p) => ({ ...p, incentive_percentage: Number(e.target.value || 0) }))} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span>Amount</span>
                <input type="number" step="0.01" className="product-form-input" style={{ width: 120, textAlign: "right" }} disabled={ro || !incentiveEnabled} value={form.incentive_amount} onChange={(e) => setForm((p) => ({ ...p, incentive_amount: Number(e.target.value || 0) }))} />
              </div>
            </div>

            <div className="product-collapsible-hdr" onClick={() => setExpanded((ex) => ({ ...ex, incentive: !ex.incentive }))}>
              <span>{expanded.incentive ? "△" : "▽"} INCENTIVE DETAILS</span>
              {expanded.incentive && incentiveEnabled && !ro && (
                <button
                  type="button"
                  className="setup-btn"
                  style={{ padding: "1px 8px", fontSize: 11 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setForm((p) => ({ ...p, incentives: [...p.incentives, EMPTY_INCENTIVE_ROW()] }));
                  }}
                >
                  + Add Row
                </button>
              )}
            </div>
            {expanded.incentive && (
              <div className="product-table-wrapper">
                <table className="product-grid-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32 }}>#</th>
                      <th style={{ textAlign: "right" }}>Range From</th>
                      <th style={{ textAlign: "right" }}>Range To</th>
                      <th style={{ textAlign: "right" }}>Percentage</th>
                      <th style={{ textAlign: "right" }}>Amount</th>
                      {!ro && <th style={{ width: 30 }} />}
                    </tr>
                  </thead>
                  <tbody>
                    {form.incentives.map((inc, idx) => (
                      <tr key={idx}>
                        <td style={{ textAlign: "center" }}>{idx + 1}</td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro || !incentiveEnabled} value={inc.range_from} onChange={(e) => setForm((p) => ({ ...p, incentives: p.incentives.map((r, i) => (i === idx ? { ...r, range_from: Number(e.target.value || 0) } : r)) }))} /></td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro || !incentiveEnabled} value={inc.range_to} onChange={(e) => setForm((p) => ({ ...p, incentives: p.incentives.map((r, i) => (i === idx ? { ...r, range_to: Number(e.target.value || 0) } : r)) }))} /></td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro || !incentiveEnabled} value={inc.incentive_percentage} onChange={(e) => setForm((p) => ({ ...p, incentives: p.incentives.map((r, i) => (i === idx ? { ...r, incentive_percentage: Number(e.target.value || 0) } : r)) }))} /></td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro || !incentiveEnabled} value={inc.incentive_amount} onChange={(e) => setForm((p) => ({ ...p, incentives: p.incentives.map((r, i) => (i === idx ? { ...r, incentive_amount: Number(e.target.value || 0) } : r)) }))} /></td>
                        {!ro && (
                          <td style={{ textAlign: "center" }}>
                            {form.incentives.length > 1 && (
                              <button type="button" className="setup-btn setup-btn-red" style={{ padding: "0 5px" }} onClick={() => setForm((p) => ({ ...p, incentives: p.incentives.filter((_, i) => i !== idx) }))}>×</button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </fieldset>

          {/* UNIT & UOM CONVERSION DETAILS */}
          <fieldset className="product-fieldset">
            <legend className="product-legend">UNIT</legend>
            <div style={{ display: "grid", gridTemplateColumns: "130px 1fr 1fr 1fr", gap: 10, alignItems: "center", marginBottom: 6 }}>
              <label className="product-checkbox-label">
                <input
                  type="checkbox"
                  disabled={ro}
                  checked={Boolean(form.unit_conversion)}
                  onChange={(e) => {
                    const chk = e.target.checked;
                    setForm((p) => ({ ...p, unit_conversion: chk }));
                    setExpanded((ex) => ({ ...ex, uom: chk }));
                  }}
                />
                Unit Conversion
              </label>
              {[
                ["Base UOM", "base_uom_code"],
                ["Purchase UOM", "purchase_uom_code"],
                ["Sales UOM", "sales_uom_code"],
              ].map(([lbl, key]) => (
                <div key={key} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ whiteSpace: "nowrap" }}>{lbl}</span>
                  <select
                    className="product-form-select"
                    disabled={ro}
                    value={form[key] || 0}
                    onChange={(e) => setForm((p) => ({ ...p, [key]: Number(e.target.value) }))}
                  >
                    <option value={0}>[SELECT]</option>
                    {uoms.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="product-collapsible-hdr" onClick={() => setExpanded((ex) => ({ ...ex, uom: !ex.uom }))}>
              <span>{expanded.uom ? "△" : "▽"} UOM CONVERSION DETAILS</span>
              {expanded.uom && form.unit_conversion && !ro && (
                <button
                  type="button"
                  className="setup-btn"
                  style={{ padding: "1px 8px", fontSize: 11 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setForm((p) => ({ ...p, uom_conversions: [...p.uom_conversions, EMPTY_UOM_ROW()] }));
                  }}
                >
                  + Add Row
                </button>
              )}
            </div>
            {expanded.uom && (
              <div className="product-table-wrapper">
                <table className="product-grid-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32 }}>#</th>
                      <th>UOM Code</th>
                      <th>Conversion UOM Code</th>
                      <th>Conversion Symbol</th>
                      <th style={{ textAlign: "right" }}>Factor</th>
                      {!ro && <th style={{ width: 30 }} />}
                    </tr>
                  </thead>
                  <tbody>
                    {form.uom_conversions.map((u, idx) => (
                      <tr key={idx}>
                        <td style={{ textAlign: "center" }}>{idx + 1}</td>
                        <td>
                          <select className="product-inline-input" disabled={ro || !form.unit_conversion} value={u.uom_code || 0} onChange={(e) => setForm((p) => ({ ...p, uom_conversions: p.uom_conversions.map((r, i) => (i === idx ? { ...r, uom_code: Number(e.target.value) } : r)) }))}>
                            <option value={0}>[SELECT]</option>
                            {uoms.map((um) => (
                              <option key={um.id} value={um.id}>{um.name}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select className="product-inline-input" disabled={ro || !form.unit_conversion} value={u.conversion_uom_code || 0} onChange={(e) => setForm((p) => ({ ...p, uom_conversions: p.uom_conversions.map((r, i) => (i === idx ? { ...r, conversion_uom_code: Number(e.target.value) } : r)) }))}>
                            <option value={0}>[SELECT]</option>
                            {uoms.map((um) => (
                              <option key={um.id} value={um.id}>{um.name}</option>
                            ))}
                          </select>
                        </td>
                        <td><input maxLength={10} className="product-inline-input" disabled={ro || !form.unit_conversion} value={u.conversion_symbol || ""} onChange={(e) => setForm((p) => ({ ...p, uom_conversions: p.uom_conversions.map((r, i) => (i === idx ? { ...r, conversion_symbol: e.target.value } : r)) }))} /></td>
                        <td><input type="number" step="0.0001" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro || !form.unit_conversion} value={u.factor} onChange={(e) => setForm((p) => ({ ...p, uom_conversions: p.uom_conversions.map((r, i) => (i === idx ? { ...r, factor: Number(e.target.value || 0) } : r)) }))} /></td>
                        {!ro && (
                          <td style={{ textAlign: "center" }}>
                            {form.uom_conversions.length > 1 && (
                              <button type="button" className="setup-btn setup-btn-red" style={{ padding: "0 5px" }} onClick={() => setForm((p) => ({ ...p, uom_conversions: p.uom_conversions.filter((_, i) => i !== idx) }))}>×</button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </fieldset>

          {/* TAX DETAILS */}
          <fieldset className="product-fieldset">
            <div className="product-collapsible-hdr" onClick={() => setExpanded((ex) => ({ ...ex, tax: !ex.tax }))}>
              <span>{expanded.tax ? "△" : "▽"} TAX DETAILS</span>
              {expanded.tax && !ro && (
                <button
                  type="button"
                  className="setup-btn"
                  style={{ padding: "1px 8px", fontSize: 11 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setForm((p) => ({ ...p, taxes: [...p.taxes, EMPTY_TAX_ROW()] }));
                  }}
                >
                  + Add Row
                </button>
              )}
            </div>
            {expanded.tax && (
              <div className="product-table-wrapper">
                <table className="product-grid-table" style={{ minWidth: 1380 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 28 }}>#</th>
                      <th>Entry Type</th>
                      <th style={{ textAlign: "right" }}>Range From</th>
                      <th style={{ textAlign: "right" }}>Range To</th>
                      <th>Tax Type</th>
                      <th>Secondary Tax</th>
                      <th>Secondary Tax On</th>
                      <th style={{ textAlign: "right" }}>On Item Value %</th>
                      <th>3rd level Tax</th>
                      <th>3rd level Tax On</th>
                      <th>Print Tax Type</th>
                      <th>Print Secondary Tax</th>
                      <th>Print 3rd Level Tax</th>
                      <th>Commodity Code</th>
                      {!ro && <th style={{ width: 30 }} />}
                    </tr>
                  </thead>
                  <tbody>
                    {form.taxes.map((tx, idx) => (
                      <tr key={idx}>
                        <td style={{ textAlign: "center" }}>{idx + 1}</td>
                        <td>
                          <select className="product-inline-input" disabled={ro} value={tx.entry_type || ""} onChange={(e) => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, entry_type: e.target.value } : r)) }))}>
                            <option value="">[SELECT]</option>
                            <option value="PURCHASE TAX">PURCHASE TAX</option>
                            <option value="SALES TAX">SALES TAX</option>
                          </select>
                        </td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro} value={tx.range_from} onChange={(e) => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, range_from: Number(e.target.value || 0) } : r)) }))} /></td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro} value={tx.range_to} onChange={(e) => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, range_to: Number(e.target.value || 0) } : r)) }))} /></td>
                        {[
                          "tax_type_code",
                          "secondary_tax_code",
                        ].map((k) => (
                          <td key={k}>
                            <select className="product-inline-input" disabled={ro} value={tx[k] || 0} onChange={(e) => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, [k]: Number(e.target.value) } : r)) }))}>
                              <option value={0}>[SELECT]</option>
                              {taxTypes.map((t) => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                              ))}
                            </select>
                          </td>
                        ))}
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            {[[0, "Item Value"], [1, "Primary Tax"]].map(([val, lbl]) => (
                              <label key={val} className="product-checkbox-label">
                                <input type="radio" name={`stx-${idx}`} disabled={ro} checked={Number(tx.secondary_tax_on) === val} onChange={() => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, secondary_tax_on: val } : r)) }))} />
                                {lbl}
                              </label>
                            ))}
                          </div>
                        </td>
                        <td><input type="number" step="0.01" className="product-inline-input" style={{ textAlign: "right" }} disabled={ro} value={tx.on_item_value_percentage} onChange={(e) => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, on_item_value_percentage: Number(e.target.value || 0) } : r)) }))} /></td>
                        <td>
                          <select className="product-inline-input" disabled={ro} value={tx.third_level_tax_code || 0} onChange={(e) => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, third_level_tax_code: Number(e.target.value) } : r)) }))}>
                            <option value={0} />
                            {taxTypes.map((t) => (
                              <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            {[[0, "Item Value"], [1, "Primary Tax"], [2, "Secondary Tax"]].map(([val, lbl]) => (
                              <label key={val} className="product-checkbox-label">
                                <input type="radio" name={`ttx-${idx}`} disabled={ro} checked={Number(tx.third_level_tax_on) === val} onChange={() => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, third_level_tax_on: val } : r)) }))} />
                                {lbl}
                              </label>
                            ))}
                          </div>
                        </td>
                        {["print_tax_type_code", "secondary_print_tax_type_code", "third_level_print_tax_type_code"].map((pk) => (
                          <td key={pk}>
                            <select className="product-inline-input" disabled={ro} value={tx[pk] || 0} onChange={(e) => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, [pk]: Number(e.target.value) } : r)) }))}>
                              <option value={0} />
                              {taxTypes.map((t) => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                              ))}
                            </select>
                          </td>
                        ))}
                        <td>
                          <select className="product-inline-input" disabled={ro} value={tx.commodity_code || 0} onChange={(e) => setForm((p) => ({ ...p, taxes: p.taxes.map((r, i) => (i === idx ? { ...r, commodity_code: Number(e.target.value) } : r)) }))}>
                            <option value={0} />
                            {commodities.map((cm) => (
                              <option key={cm.id} value={cm.id}>{cm.name}</option>
                            ))}
                          </select>
                        </td>
                        {!ro && (
                          <td style={{ textAlign: "center" }}>
                            {form.taxes.length > 1 && (
                              <button type="button" className="setup-btn setup-btn-red" style={{ padding: "0 5px" }} onClick={() => setForm((p) => ({ ...p, taxes: p.taxes.filter((_, i) => i !== idx) }))}>×</button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </fieldset>

          {/* Footer Active + OK / Close */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 4 }}>
            <label className="product-checkbox-label" style={{ fontWeight: 600 }}>
              <input type="checkbox" disabled={ro} checked={Boolean(form.active)} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} />
              Active
            </label>
            <div className="setup-btn-bar">
              {!ro && (
                <button type="button" className="setup-btn setup-btn-green" onClick={handleSave} disabled={loading}>
                  {loading ? "Saving..." : "OK"}
                </button>
              )}
              <button type="button" className="setup-btn setup-btn-red" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>

          {statusMsg && <div className="setup-status-msg">{statusMsg}</div>}
        </div>

        {/* Category Values Modal (Image 4) */}
        {catModalCode !== null && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 2500,
            }}
          >
            <div style={{ width: 420, background: "#f4f0e6", border: "2px solid #8a7f74", borderRadius: 4, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.3)" }}>
              <div style={{ background: "linear-gradient(180deg, #9b887b, #6e5c50)", color: "#fff", padding: "5px 10px", fontSize: 12, fontWeight: 600, display: "flex", justifyContent: "space-between" }}>
                <span>Category Values ({CATEGORY_DEFS.find((c) => c.code === catModalCode)?.name})</span>
                <button type="button" onClick={() => setCatModalCode(null)} style={{ background: "#c94a4a", color: "#fff", border: "none", width: 18, height: 18, cursor: "pointer" }}>×</button>
              </div>
              <div style={{ padding: 12 }}>
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 6 }}>
                  {!ro && (
                    <button
                      type="button"
                      className="setup-btn"
                      style={{ padding: "1px 8px", fontSize: 11 }}
                      onClick={() => setCatModalSelections((p) => [...p, { value_code: 0, is_default: false }])}
                    >
                      + Add Value
                    </button>
                  )}
                </div>
                <div className="product-table-wrapper" style={{ maxHeight: 220, overflowY: "auto" }}>
                  <table className="product-grid-table">
                    <thead>
                      <tr>
                        <th style={{ width: 30 }}>#</th>
                        <th>Category Value</th>
                        <th style={{ width: 65, textAlign: "center" }}>Default</th>
                      </tr>
                    </thead>
                    <tbody>
                      {catModalSelections.map((sel, idx) => (
                        <tr key={idx}>
                          <td style={{ textAlign: "center" }}>{idx + 1}</td>
                          <td>
                            <select
                              className="product-inline-input"
                              disabled={ro}
                              value={sel.value_code}
                              onChange={(e) =>
                                setCatModalSelections((p) =>
                                  p.map((r, i) => (i === idx ? { ...r, value_code: Number(e.target.value) } : r))
                                )
                              }
                            >
                              <option value={0}>[SELECT]</option>
                              {(categoryOptions[catModalCode] || []).map((opt) => (
                                <option key={opt.id} value={opt.id}>{opt.name}</option>
                              ))}
                            </select>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <input
                              type="checkbox"
                              disabled={ro}
                              checked={Boolean(sel.is_default)}
                              onChange={(e) => {
                                const chk = e.target.checked;
                                setCatModalSelections((p) =>
                                  p.map((r, i) => ({ ...r, is_default: i === idx ? chk : false }))
                                );
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="setup-btn-bar" style={{ justifyContent: "flex-end", marginTop: 10 }}>
                  {!ro && (
                    <button type="button" className="setup-btn setup-btn-green" onClick={applyCategoryModal}>
                      OK
                    </button>
                  )}
                  <button type="button" className="setup-btn setup-btn-red" onClick={() => setCatModalCode(null)}>
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="erp-tools-container">
      <div className="erp-toolbar">
        <button className="erp-tb-btn" onClick={() => openForm("add")} title="Add (F2)">
          <span className="erp-tb-icon tb-add">⭐</span>
          <span className="erp-tb-label">Add</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openForm("edit")} disabled={!selectedId} title="Edit (F3)">
          <span className="erp-tb-icon tb-edit">💾</span>
          <span className="erp-tb-label">Edit</span>
        </button>

        <button className="erp-tb-btn" onClick={handleDelete} disabled={!selectedId} title="Delete (F6)">
          <span className="erp-tb-icon tb-del">❌</span>
          <span className="erp-tb-label">Delete</span>
        </button>

        <button className="erp-tb-btn" onClick={() => openForm("view")} disabled={!selectedId} title="View (F7)">
          <span className="erp-tb-icon tb-view">👁️</span>
          <span className="erp-tb-label">View</span>
        </button>

        <div className="erp-tb-dropdown-wrap" ref={reportDropdownRef}>
          <button
            type="button"
            className={`erp-tb-btn ${showReportMenu ? "active" : ""}`}
            onClick={() => setShowReportMenu((p) => !p)}
            disabled={!filteredRows.length}
            title="Report Options (F8)"
          >
            <span className="erp-tb-icon tb-report">📋</span>
            <span className="erp-tb-label">Report ▾</span>
          </button>
          {showReportMenu && (
            <div className="erp-report-dropdown">
              <div className="erp-report-header">Download / View Format</div>
              <button type="button" className="erp-report-item" onClick={() => { setShowReportMenu(false); exportRowsAsReport({ format: "html", title: "Product Master", columns: listingColumns, rows: filteredRows }); }}>
                <span className="erp-report-icon">🌐</span>
                <div className="erp-report-item-text"><strong>HTML View</strong><span>Formatted printable document (.html)</span></div>
              </button>
              <button type="button" className="erp-report-item" onClick={() => { setShowReportMenu(false); exportRowsAsReport({ format: "csv", title: "Product Master", columns: listingColumns, rows: filteredRows }); }}>
                <span className="erp-report-icon">🗂️</span>
                <div className="erp-report-item-text"><strong>Grid View</strong><span>Data grid records (.csv)</span></div>
              </button>
              <button type="button" className="erp-report-item" onClick={() => { setShowReportMenu(false); exportRowsAsReport({ format: "excel", title: "Product Master", columns: listingColumns, rows: filteredRows }); }}>
                <span className="erp-report-icon">📊</span>
                <div className="erp-report-item-text"><strong>Excel View</strong><span>Microsoft Excel spreadsheet (.xls)</span></div>
              </button>
            </div>
          )}
        </div>

        <button className="erp-tb-btn" onClick={fetchRows} title="Refresh (F5)">
          <span className="erp-tb-icon tb-refresh">🔄</span>
          <span className="erp-tb-label">Refresh</span>
        </button>

        <button className="erp-tb-btn" onClick={handleClose} title="Exit (Ctrl+F4)">
          <span className="erp-tb-icon tb-exit">🚪</span>
          <span className="erp-tb-label">Exit</span>
        </button>
      </div>

      {statusMsg && <div className="erp-status-msg">{statusMsg}</div>}

      <div className="erp-grid-header-row">
        <span className="erp-group-hint">Drag a column header here to group by that column</span>
        <div className="erp-search-box">
          <input type="text" placeholder="Search in records..." value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        </div>
      </div>

      <div className="erp-grid-wrapper">
        {loading ? (
          <div className="erp-grid-state">Loading records...</div>
        ) : filteredRows.length === 0 ? (
          <div className="erp-grid-state">No records found.</div>
        ) : (
          <table className="erp-grid">
            <thead>
              <tr>
                <th className="th-indicator"></th>
                <th className="th-num">#</th>
                {listingColumns.map((c) => (
                  <th key={c.name} className="th-data">{c.label.toUpperCase()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => {
                const isSelected = row.id === selectedId;
                return (
                  <tr
                    key={row.id}
                    className={`erp-row ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedId(row.id)}
                    onDoubleClick={() => { setSelectedId(row.id); openForm("edit"); }}
                  >
                    <td className="td-indicator">{isSelected ? "▶" : ""}</td>
                    <td className="td-num">{idx + 1}</td>
                    <td>{row.name}</td>
                    <td>{row.shortname}</td>
                    <td>{row.item_name}</td>
                    <td>{row.item_type_name}</td>
                    <td>{row.barcode_type}</td>
                    <td>{row.hsn_code}</td>
                    <td style={{ textAlign: "right" }}>{Number(row.product_sale_rate || 0).toFixed(2)}</td>
                    <td>{row.base_uom_name}</td>
                    <td className="td-center">
                      <input type="checkbox" readOnly checked={Boolean(row.active)} tabIndex={-1} className="erp-grid-checkbox" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <footer className="erp-footer-bar">
        <div className="erp-shortcuts">
          <span className="erp-info-icon">ℹ️</span>
          <span>Shortcut Keys =&gt; &#123;F2-&gt;Add&#125; &#123;F3-&gt;Edit&#125; &#123;F6-&gt;Delete&#125; &#123;F5-&gt;Refresh&#125; &#123;F7-&gt;View&#125; &#123;F8-&gt;Report&#125; &#123;Ctrl+F4 / Esc -&gt; Close&#125;</span>
        </div>
        <button className="erp-footer-close-btn" onClick={handleClose}>Close</button>
      </footer>
    </div>
  );
}
