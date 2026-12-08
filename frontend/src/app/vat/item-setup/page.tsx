"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AppShell, useAppShell } from "@/components/AppShell";
import { apiFetch, ApiError } from "@/lib/api";
import type { ItemInfo, ItemInfoPayload, ItemLovsResponse } from "@/types/api";
import "./item-setup.css";

interface ItemFormState {
  item_code: string;
  item_name_local: string;
  item_name_foreign: string;
  hs_code: string;
  item_type: string;
  rm_type: string;
  uom_no: string;
  unit_price_local: string;
  unit_price_foreign: string;
  unit_price_tender: string;
  rough_price: string;
  prod_type_no: string;
  pack_mat_type: string;
  ref_item_no: string;
  vat_type: "P" | "F";
  sales_local_vat_pct: string;
  sales_export_vat_pct: string;
  purchase_local_vat_pct: string;
  purchase_import_vat_pct: string;
  sales_local_vat_amt: string;
  sales_export_vat_amt: string;
  purchase_local_vat_amt: string;
  purchase_import_vat_amt: string;
  sd_flag: boolean;
  sd_pct: string;
  sd_amt: string;
  vat_flag: boolean;
  rebatable: boolean;
  pack_size_local: string;
  pack_size_foreign: string;
  pack_size_sample: string;
  low_uom_no: string;
  conv_qty: string;
  item_code_ho: string;
  blister_no: string;
  nature_id: string;
  branch_flag: string;
  prod_grade: string;
  prod_size: string;
  exempt_flg: boolean;
  othrebt_flag: boolean;
  item_flag: boolean;
  stop_flag: boolean;
  symbol_image_base64: string | null;
  sl_no: string;
  active_status: boolean;
}

const INITIAL_FORM: ItemFormState = {
  item_code: "",
  item_name_local: "",
  item_name_foreign: "",
  hs_code: "",
  item_type: "P",
  rm_type: "",
  uom_no: "PCS",
  unit_price_local: "",
  unit_price_foreign: "",
  unit_price_tender: "",
  rough_price: "",
  prod_type_no: "",
  pack_mat_type: "",
  ref_item_no: "",
  vat_type: "P",
  sales_local_vat_pct: "",
  sales_export_vat_pct: "",
  purchase_local_vat_pct: "",
  purchase_import_vat_pct: "",
  sales_local_vat_amt: "",
  sales_export_vat_amt: "",
  purchase_local_vat_amt: "",
  purchase_import_vat_amt: "",
  sd_flag: false,
  sd_pct: "",
  sd_amt: "",
  vat_flag: true,
  rebatable: false,
  pack_size_local: "",
  pack_size_foreign: "",
  pack_size_sample: "",
  low_uom_no: "",
  conv_qty: "",
  item_code_ho: "",
  blister_no: "",
  nature_id: "G",
  branch_flag: "P",
  prod_grade: "",
  prod_size: "",
  exempt_flg: false,
  othrebt_flag: false,
  item_flag: false,
  stop_flag: false,
  symbol_image_base64: null,
  sl_no: "",
  active_status: true,
};

const EMPTY_LOVS: ItemLovsResponse = {
  hs_codes: [],
  prod_types: [],
  pack_mat_types: [],
  uoms: [],
  low_uoms: [],
  blisters: [],
};

const ITEM_TYPE_OPTIONS = [
  { value: "P", label: "Product (P)" },
  { value: "K", label: "Packing Material (K)" },
  { value: "R", label: "Raw Material (R)" },
  { value: "O", label: "Others (O)" },
];

const RM_TYPE_OPTIONS = [
  { value: "A", label: "Active Ingredients (A)" },
  { value: "E", label: "Excipient (E)" },
];

const NATURE_OPTIONS = [
  { value: "G", label: "Goods (G)" },
  { value: "S", label: "Service (S)" },
];

const BRANCH_FLAG_OPTIONS = [
  { value: "P", label: "Private (P)" },
  { value: "S", label: "Shared (S)" },
];

const MAX_IMAGE_BYTES = 512 * 1024;

type SortKey =
  | "item_no"
  | "item_name_local"
  | "item_type"
  | "unit_price_local"
  | "active_status"
  | "entry_timestamp";

function labelItemType(code: string | null): string {
  switch (code) {
    case "P":
      return "Product";
    case "K":
      return "Packing Material";
    case "R":
      return "Raw Material";
    case "O":
      return "Others";
    default:
      return code || "—";
  }
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isNaN(num) ? Number.NaN : num;
}

function isTruthyFlag(val: string | number | null | undefined): boolean {
  if (typeof val === "number") return val === 1;
  if (typeof val === "string") {
    const s = val.trim().toUpperCase();
    return s === "1" || s === "Y" || s === "YES" || s === "TRUE";
  }
  return false;
}

function ItemSetupContent() {
  const { user, showToast } = useAppShell();
  const [items, setItems] = useState<ItemInfo[]>([]);
  const [lovs, setLovs] = useState<ItemLovsResponse>(EMPTY_LOVS);
  const [editingNo, setEditingNo] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ItemFormState>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Data Grid state
  const [statusFilter, setStatusFilter] = useState<"all" | "1" | "0">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [compact, setCompact] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    type: true,
    uom: true,
    price: true,
    vatMode: true,
    status: true,
    created: false,
    updated: false,
  });
  const colPickerRef = useRef<HTMLDivElement>(null);

  const loadData = useCallback(async () => {
    try {
      const [itemsData, lovsData] = await Promise.all([
        apiFetch<ItemInfo[]>("/vat/items"),
        apiFetch<ItemLovsResponse>("/vat/items/lovs"),
      ]);
      setItems(itemsData);
      setLovs(lovsData);
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to load items.",
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch<ItemInfo[]>("/vat/items"),
      apiFetch<ItemLovsResponse>("/vat/items/lovs"),
    ])
      .then(([itemsData, lovsData]) => {
        if (!cancelled) {
          setItems(itemsData);
          setLovs(lovsData);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFlash({
            type: "error",
            text: err instanceof ApiError ? err.message : "Failed to load items.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (colPickerRef.current && !colPickerRef.current.contains(e.target as Node)) {
        setColMenuOpen(false);
      }
    }
    document.addEventListener("click", handleOutside);
    return () => document.removeEventListener("click", handleOutside);
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setModalOpen(false);
        setModalError(null);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  function updateField<K extends keyof ItemFormState>(key: K, value: ItemFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetForm() {
    setEditingNo(null);
    setForm(INITIAL_FORM);
    setModalError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openAddModal() {
    resetForm();
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setModalError(null);
  }

  function startEdit(it: ItemInfo) {
    const str = (v: string | number | null | undefined) =>
      v !== null && v !== undefined ? String(v) : "";

    setEditingNo(it.item_no);
    setForm({
      item_code: it.item_code ?? "",
      item_name_local: it.item_name_local ?? "",
      item_name_foreign: it.item_name_foreign ?? "",
      hs_code: it.hs_code ?? "",
      item_type: it.item_type || "P",
      rm_type: it.rm_type ?? "",
      uom_no: it.uom_no || "PCS",
      unit_price_local: str(it.unit_price_local),
      unit_price_foreign: str(it.unit_price_foreign),
      unit_price_tender: str(it.unit_price_tender),
      rough_price: str(it.rough_price),
      prod_type_no: it.prod_type_no ?? "",
      pack_mat_type: it.pack_mat_type ?? "",
      ref_item_no: it.ref_item_no ?? "",
      vat_type: (it.vat_type || "P").toUpperCase() === "F" ? "F" : "P",
      sales_local_vat_pct: str(it.sales_local_vat_pct),
      sales_export_vat_pct: str(it.sales_export_vat_pct),
      purchase_local_vat_pct: str(it.purchase_local_vat_pct),
      purchase_import_vat_pct: str(it.purchase_import_vat_pct),
      sales_local_vat_amt: str(it.sales_local_vat_amt),
      sales_export_vat_amt: str(it.sales_export_vat_amt),
      purchase_local_vat_amt: str(it.purchase_local_vat_amt),
      purchase_import_vat_amt: str(it.purchase_import_vat_amt),
      sd_flag: isTruthyFlag(it.sd_flag),
      sd_pct: str(it.sd_pct),
      sd_amt: str(it.sd_amt),
      vat_flag: it.vat_flag === 1,
      rebatable: it.rebatable === 1,
      pack_size_local: it.pack_size_local ?? "",
      pack_size_foreign: it.pack_size_foreign ?? "",
      pack_size_sample: it.pack_size_sample ?? "",
      low_uom_no: it.low_uom_no ?? "",
      conv_qty: str(it.conv_qty),
      item_code_ho: it.item_code_ho ?? "",
      blister_no: it.blister_no ?? "",
      nature_id: it.nature_id ?? "",
      branch_flag: it.branch_flag ?? "",
      prod_grade: it.prod_grade ?? "",
      prod_size: it.prod_size ?? "",
      exempt_flg: it.exempt_flg === 1,
      othrebt_flag: it.othrebt_flag === 1,
      item_flag: it.item_flag === 1,
      stop_flag: it.stop_flag === 1,
      symbol_image_base64: it.symbol_image_base64 ?? null,
      sl_no: str(it.sl_no),
      active_status: it.active_status !== 0,
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    setModalError(null);
    setModalOpen(true);
  }

  function handleImageSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setModalError("Please select a valid image file (PNG, JPG, SVG, WebP).");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setModalError("Item image must be 512 KB or smaller.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateField("symbol_image_base64", reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setModalError(null);
    setFlash(null);

    if (!form.item_name_local.trim()) {
      setModalError("Please enter Item Name (Local).");
      return;
    }
    if (!form.item_type) {
      setModalError("Please select an Item Type.");
      return;
    }
    if (!form.uom_no.trim()) {
      setModalError("Please select a UOM.");
      return;
    }

    const numericFields: Record<string, number | null> = {
      unit_price_local: parseOptionalNumber(form.unit_price_local),
      unit_price_foreign: parseOptionalNumber(form.unit_price_foreign),
      unit_price_tender: parseOptionalNumber(form.unit_price_tender),
      rough_price: parseOptionalNumber(form.rough_price),
      sales_local_vat_pct: parseOptionalNumber(form.sales_local_vat_pct),
      sales_export_vat_pct: parseOptionalNumber(form.sales_export_vat_pct),
      purchase_local_vat_pct: parseOptionalNumber(form.purchase_local_vat_pct),
      purchase_import_vat_pct: parseOptionalNumber(form.purchase_import_vat_pct),
      sales_local_vat_amt: parseOptionalNumber(form.sales_local_vat_amt),
      sales_export_vat_amt: parseOptionalNumber(form.sales_export_vat_amt),
      purchase_local_vat_amt: parseOptionalNumber(form.purchase_local_vat_amt),
      purchase_import_vat_amt: parseOptionalNumber(form.purchase_import_vat_amt),
      sd_pct: parseOptionalNumber(form.sd_pct),
      sd_amt: parseOptionalNumber(form.sd_amt),
      conv_qty: parseOptionalNumber(form.conv_qty),
    };

    for (const [k, v] of Object.entries(numericFields)) {
      if (v !== null && Number.isNaN(v)) {
        setModalError(`Invalid numeric value for ${k}.`);
        return;
      }
    }

    const parsedSlNo = form.sl_no.trim() ? Number(form.sl_no.trim()) : null;
    if (parsedSlNo !== null && !Number.isInteger(parsedSlNo)) {
      setModalError("SL No must be a whole integer.");
      return;
    }

    const isFixed = form.vat_type === "F";

    const payload: ItemInfoPayload = {
      item_code: form.item_code.trim() || null,
      item_name_local: form.item_name_local.trim(),
      item_name_foreign: form.item_name_foreign.trim() || null,
      hs_code: form.hs_code.trim() || null,
      item_type: form.item_type,
      rm_type: form.rm_type || null,
      uom_no: form.uom_no.trim(),
      unit_price_local: numericFields.unit_price_local,
      unit_price_foreign: numericFields.unit_price_foreign,
      unit_price_tender: numericFields.unit_price_tender,
      rough_price: numericFields.rough_price,
      prod_type_no: form.prod_type_no || null,
      pack_mat_type: form.pack_mat_type || null,
      ref_item_no: form.ref_item_no.trim() || null,
      vat_type: form.vat_type,
      sales_local_vat_pct: isFixed ? null : numericFields.sales_local_vat_pct,
      sales_export_vat_pct: isFixed ? null : numericFields.sales_export_vat_pct,
      purchase_local_vat_pct: isFixed ? null : numericFields.purchase_local_vat_pct,
      purchase_import_vat_pct: isFixed ? null : numericFields.purchase_import_vat_pct,
      sales_local_vat_amt: isFixed ? numericFields.sales_local_vat_amt : null,
      sales_export_vat_amt: isFixed ? numericFields.sales_export_vat_amt : null,
      purchase_local_vat_amt: isFixed ? numericFields.purchase_local_vat_amt : null,
      purchase_import_vat_amt: isFixed ? numericFields.purchase_import_vat_amt : null,
      sd_flag: form.sd_flag,
      sd_pct: isFixed ? null : numericFields.sd_pct,
      sd_amt: isFixed ? numericFields.sd_amt : null,
      vat_flag: form.vat_flag,
      rebatable: form.rebatable,
      pack_size_local: form.pack_size_local.trim() || null,
      pack_size_foreign: form.pack_size_foreign.trim() || null,
      pack_size_sample: form.pack_size_sample.trim() || null,
      low_uom_no: form.low_uom_no || null,
      conv_qty: numericFields.conv_qty,
      item_code_ho: form.item_code_ho.trim() || null,
      blister_no: form.blister_no || null,
      nature_id: form.nature_id || null,
      branch_flag: form.branch_flag || null,
      prod_grade: form.prod_grade.trim() || null,
      prod_size: form.prod_size.trim() || null,
      exempt_flg: form.exempt_flg,
      othrebt_flag: form.othrebt_flag,
      item_flag: form.item_flag,
      stop_flag: form.stop_flag,
      symbol_image_base64: form.symbol_image_base64,
      sl_no: parsedSlNo,
      active_status: form.active_status,
    };

    setSaving(true);
    try {
      if (editingNo === null) {
        const created = await apiFetch<ItemInfo>("/vat/items", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFlash({
          type: "success",
          text: `Item '${created.item_name_local}' (Item No #${created.item_no}) saved successfully.`,
        });
        showToast("Item saved successfully");
      } else {
        const updated = await apiFetch<ItemInfo>(`/vat/items/${editingNo}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setFlash({
          type: "success",
          text: `Item '${updated.item_name_local}' (Item No #${updated.item_no}) updated successfully.`,
        });
        showToast("Item updated successfully");
      }
      resetForm();
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : "Failed to save item.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(it: ItemInfo) {
    if (!window.confirm(`Delete item '${it.item_name_local}' (#${it.item_no})?`)) {
      return;
    }
    setFlash(null);
    try {
      await apiFetch<void>(`/vat/items/${it.item_no}`, { method: "DELETE" });
      setFlash({ type: "success", text: `Item '${it.item_name_local}' deleted successfully.` });
      if (editingNo === it.item_no) resetForm();
      await loadData();
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to delete item.",
      });
    }
  }

  const activeCount = useMemo(
    () => items.filter((i) => i.active_status === 1).length,
    [items]
  );
  const inactiveCount = items.length - activeCount;

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items.filter((i) => {
      if (statusFilter === "1" && i.active_status !== 1) return false;
      if (statusFilter === "0" && i.active_status === 1) return false;
      if (typeFilter !== "all" && i.item_type !== typeFilter) return false;
      if (!q) return true;
      const hay = `${i.item_no} ${i.item_code ?? ""} ${i.item_name_local} ${i.item_name_foreign ?? ""} ${i.hs_code ?? ""} ${i.uom_no}`.toLowerCase();
      return hay.includes(q);
    });

    if (sortKey) {
      const dir = sortDir === "asc" ? 1 : -1;
      list = [...list].sort((a, b) => {
        if (sortKey === "item_no" || sortKey === "active_status" || sortKey === "unit_price_local") {
          const va = Number(a[sortKey] ?? 0);
          const vb = Number(b[sortKey] ?? 0);
          return (va - vb) * dir;
        }
        const sa = String(a[sortKey] ?? "");
        const sb = String(b[sortKey] ?? "");
        return sa.localeCompare(sb, undefined, { numeric: true, sensitivity: "base" }) * dir;
      });
    }
    return list;
  }, [items, query, sortDir, sortKey, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, filteredItems.length);
  const pageRows = filteredItems.slice(startIdx, endIdx);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  }

  function handleExportCsv() {
    const headers = [
      "ITEM_NO",
      "ITEM_CODE",
      "ITEM_NAME_LOCAL",
      "ITEM_NAME_FOREIGN",
      "HS_CODE",
      "ITEM_TYPE",
      "RM_TYPE",
      "UOM_NO",
      "UNIT_PRICE_LOCAL",
      "VAT_TYPE",
      "SALES_LOCAL_VAT_PCT",
      "SALES_LOCAL_VAT_AMT",
      "SD_PCT",
      "SD_AMT",
      "ACTIVE_STATUS",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.join(",")];
    filteredItems.forEach((i) => {
      lines.push(
        [
          i.item_no,
          i.item_code ?? "",
          i.item_name_local,
          i.item_name_foreign ?? "",
          i.hs_code ?? "",
          labelItemType(i.item_type),
          i.rm_type ?? "",
          i.uom_no,
          i.unit_price_local ?? "",
          i.vat_type === "F" ? "Fixed" : "Percent",
          i.sales_local_vat_pct ?? "",
          i.sales_local_vat_amt ?? "",
          i.sd_pct ?? "",
          i.sd_amt ?? "",
          i.active_status === 1 ? "Active" : "Inactive",
        ]
          .map(esc)
          .join(",")
      );
    });
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vms_iteminfo.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredItems.length} item(s) to CSV`);
  }

  const isPercentMode = form.vat_type === "P";

  const itemSetupModal = modalOpen ? (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-setup-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="modal-dialog">
        <div className="card-top-stripe" aria-hidden="true">
          <span className="stripe-green" />
          <span className="stripe-crimson" />
        </div>

        <div className="modal-header">
          <div>
            <h2 id="item-setup-modal-title" className="card-title">
              {editingNo !== null ? "Modify Item Information" : "Item Setup"}
            </h2>
            <p className="card-subtitle">
              Table: <code>VMS_ITEMINFO</code> &middot; Raw Materials / Product / Packing Material
            </p>
          </div>
          <div className="modal-header-right">
            <span className="pk-badge" title="Auto-generated Primary Key: ITEM_NO">
              ITEM_NO:
              <strong>{editingNo !== null ? `#${editingNo}` : "Auto"}</strong>
            </span>
            <button
              type="button"
              className="modal-close-btn"
              onClick={closeModal}
              aria-label="Close Item Setup modal"
              title="Close (Esc)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        <form id="item-setup-form" onSubmit={handleSubmit} className="modal-body" noValidate>
          <div className="item-form">
            {modalError && (
              <div className="flash-alert error" role="alert">
                <span>{modalError}</span>
              </div>
            )}
            {/* Section 1: Item Identity & Classification */}
            <div className="form-section">
              <div className="section-header">
                <h3 className="section-title">
                  <span className="section-num">1</span>
                  Item Identity &amp; Classification
                </h3>
                <span className="section-subtitle">Item codes, names, HS code &amp; category</span>
              </div>

              <div className="fields-grid-4">
                <div className="form-field">
                  <label htmlFor="id_item_code" className="field-label">
                    <span>Item Code</span>
                    <span className="field-hint">Max 15</span>
                  </label>
                  <input
                    id="id_item_code"
                    type="text"
                    maxLength={15}
                    className="input-control"
                    value={form.item_code}
                    onChange={(e) => updateField("item_code", e.target.value)}
                    placeholder="e.g. ITM-001"
                  />
                </div>

                <div className="form-field col-span-2">
                  <label htmlFor="id_item_name_local" className="field-label">
                    <span>
                      Item Name (Local)<span className="req">*</span>
                    </span>
                    <span className="field-hint">Max 500</span>
                  </label>
                  <input
                    id="id_item_name_local"
                    type="text"
                    maxLength={500}
                    className="input-control"
                    value={form.item_name_local}
                    onChange={(e) => updateField("item_name_local", e.target.value)}
                    placeholder="Enter local item name"
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_item_code_ho" className="field-label">
                    <span>Item Code (HO)</span>
                    <span className="field-hint">Max 8</span>
                  </label>
                  <input
                    id="id_item_code_ho"
                    type="text"
                    maxLength={8}
                    className="input-control"
                    value={form.item_code_ho}
                    onChange={(e) => updateField("item_code_ho", e.target.value)}
                    placeholder="HO code"
                  />
                </div>

                <div className="form-field col-span-2">
                  <label htmlFor="id_item_name_foreign" className="field-label">
                    <span>Item Name (Foreign)</span>
                    <span className="field-hint">Max 200</span>
                  </label>
                  <input
                    id="id_item_name_foreign"
                    type="text"
                    maxLength={200}
                    className="input-control"
                    value={form.item_name_foreign}
                    onChange={(e) => updateField("item_name_foreign", e.target.value)}
                    placeholder="Enter foreign / export item name"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_hs_code" className="field-label">
                    <span>HS Code (LOV)</span>
                    <span className="field-hint">Max 50</span>
                  </label>
                  <input
                    id="id_hs_code"
                    type="text"
                    list="lov-hs-codes"
                    maxLength={50}
                    className="input-control"
                    value={form.hs_code}
                    onChange={(e) => updateField("hs_code", e.target.value)}
                    placeholder="Select or type HS Code"
                  />
                  <datalist id="lov-hs-codes">
                    {lovs.hs_codes.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </datalist>
                </div>

                <div className="form-field">
                  <label htmlFor="id_sl_no" className="field-label">
                    <span>SL No</span>
                    <span className="field-hint">Integer</span>
                  </label>
                  <input
                    id="id_sl_no"
                    type="number"
                    step="1"
                    className="input-control"
                    value={form.sl_no}
                    onChange={(e) => updateField("sl_no", e.target.value)}
                    placeholder="e.g. 1"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_item_type" className="field-label">
                    <span>
                      Item Type<span className="req">*</span>
                    </span>
                  </label>
                  <select
                    id="id_item_type"
                    className="select-control"
                    value={form.item_type}
                    onChange={(e) => updateField("item_type", e.target.value)}
                    required
                  >
                    {ITEM_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="id_rm_type" className="field-label">
                    <span>RM Type</span>
                  </label>
                  <select
                    id="id_rm_type"
                    className="select-control"
                    value={form.rm_type}
                    onChange={(e) => updateField("rm_type", e.target.value)}
                  >
                    <option value="">-- Select RM Type --</option>
                    {RM_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="id_prod_type_no" className="field-label">
                    <span>Product Type (LOV)</span>
                  </label>
                  <select
                    id="id_prod_type_no"
                    className="select-control"
                    value={form.prod_type_no}
                    onChange={(e) => updateField("prod_type_no", e.target.value)}
                  >
                    <option value="">-- Select Product Type --</option>
                    {lovs.prod_types.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="id_pack_mat_type" className="field-label">
                    <span>Pack Mat Type (LOV)</span>
                  </label>
                  <select
                    id="id_pack_mat_type"
                    className="select-control"
                    value={form.pack_mat_type}
                    onChange={(e) => updateField("pack_mat_type", e.target.value)}
                  >
                    <option value="">-- Select Pack Mat Type --</option>
                    {lovs.pack_mat_types.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="id_nature_id" className="field-label">
                    <span>Nature</span>
                  </label>
                  <select
                    id="id_nature_id"
                    className="select-control"
                    value={form.nature_id}
                    onChange={(e) => updateField("nature_id", e.target.value)}
                  >
                    <option value="">-- Select Nature --</option>
                    {NATURE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="id_branch_flag" className="field-label">
                    <span>Branch Flag</span>
                  </label>
                  <select
                    id="id_branch_flag"
                    className="select-control"
                    value={form.branch_flag}
                    onChange={(e) => updateField("branch_flag", e.target.value)}
                  >
                    <option value="">-- Select Branch Flag --</option>
                    {BRANCH_FLAG_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="id_prod_grade" className="field-label">
                    <span>Product Grade</span>
                    <span className="field-hint">Max 2</span>
                  </label>
                  <input
                    id="id_prod_grade"
                    type="text"
                    maxLength={2}
                    className="input-control"
                    value={form.prod_grade}
                    onChange={(e) => updateField("prod_grade", e.target.value)}
                    placeholder="e.g. A"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_prod_size" className="field-label">
                    <span>Product Size</span>
                    <span className="field-hint">Max 20</span>
                  </label>
                  <input
                    id="id_prod_size"
                    type="text"
                    maxLength={20}
                    className="input-control"
                    value={form.prod_size}
                    onChange={(e) => updateField("prod_size", e.target.value)}
                    placeholder="e.g. 500mg"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Pricing & Packaging / UOM */}
            <div className="form-section">
              <div className="section-header">
                <h3 className="section-title">
                  <span className="section-num">2</span>
                  Unit Pricing, Packaging &amp; UOM
                </h3>
                <span className="section-subtitle">Local/foreign prices, pack sizes &amp; conversion</span>
              </div>

              <div className="fields-grid-4">
                <div className="form-field">
                  <label htmlFor="id_unit_price_local" className="field-label">
                    <span>Unit Price (Local)</span>
                  </label>
                  <input
                    id="id_unit_price_local"
                    type="number"
                    step="0.0001"
                    className="input-control"
                    value={form.unit_price_local}
                    onChange={(e) => updateField("unit_price_local", e.target.value)}
                    placeholder="0.0000"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_unit_price_foreign" className="field-label">
                    <span>Unit Price (Foreign)</span>
                  </label>
                  <input
                    id="id_unit_price_foreign"
                    type="number"
                    step="0.0001"
                    className="input-control"
                    value={form.unit_price_foreign}
                    onChange={(e) => updateField("unit_price_foreign", e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_unit_price_tender" className="field-label">
                    <span>Unit Price (Tender)</span>
                  </label>
                  <input
                    id="id_unit_price_tender"
                    type="number"
                    step="0.000001"
                    className="input-control"
                    value={form.unit_price_tender}
                    onChange={(e) => updateField("unit_price_tender", e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_rough_price" className="field-label">
                    <span>Rough Price</span>
                  </label>
                  <input
                    id="id_rough_price"
                    type="number"
                    step="0.001"
                    className="input-control"
                    value={form.rough_price}
                    onChange={(e) => updateField("rough_price", e.target.value)}
                    placeholder="0.000"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_uom_no" className="field-label">
                    <span>
                      UOM (LOV)<span className="req">*</span>
                    </span>
                  </label>
                  <select
                    id="id_uom_no"
                    className="select-control"
                    value={form.uom_no}
                    onChange={(e) => updateField("uom_no", e.target.value)}
                    required
                  >
                    <option value="">-- Select UOM --</option>
                    {lovs.uoms.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="id_low_uom_no" className="field-label">
                    <span>Low UOM (LOV)</span>
                  </label>
                  <select
                    id="id_low_uom_no"
                    className="select-control"
                    value={form.low_uom_no}
                    onChange={(e) => updateField("low_uom_no", e.target.value)}
                  >
                    <option value="">-- Select Low UOM --</option>
                    {lovs.low_uoms.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="id_conv_qty" className="field-label">
                    <span>Conversion Qty</span>
                  </label>
                  <input
                    id="id_conv_qty"
                    type="number"
                    step="0.001"
                    className="input-control"
                    value={form.conv_qty}
                    onChange={(e) => updateField("conv_qty", e.target.value)}
                    placeholder="e.g. 10"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_blister_no" className="field-label">
                    <span>Blister (LOV)</span>
                  </label>
                  <select
                    id="id_blister_no"
                    className="select-control"
                    value={form.blister_no}
                    onChange={(e) => updateField("blister_no", e.target.value)}
                  >
                    <option value="">-- Select Blister --</option>
                    {lovs.blisters.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="id_pack_size_local" className="field-label">
                    <span>Pack Size (Local)</span>
                    <span className="field-hint">Max 30</span>
                  </label>
                  <input
                    id="id_pack_size_local"
                    type="text"
                    maxLength={30}
                    className="input-control"
                    value={form.pack_size_local}
                    onChange={(e) => updateField("pack_size_local", e.target.value)}
                    placeholder="e.g. 10x10 Tabs"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_pack_size_foreign" className="field-label">
                    <span>Pack Size (Foreign)</span>
                    <span className="field-hint">Max 30</span>
                  </label>
                  <input
                    id="id_pack_size_foreign"
                    type="text"
                    maxLength={30}
                    className="input-control"
                    value={form.pack_size_foreign}
                    onChange={(e) => updateField("pack_size_foreign", e.target.value)}
                    placeholder="Export pack size"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_pack_size_sample" className="field-label">
                    <span>Pack Size (Sample)</span>
                    <span className="field-hint">Max 30</span>
                  </label>
                  <input
                    id="id_pack_size_sample"
                    type="text"
                    maxLength={30}
                    className="input-control"
                    value={form.pack_size_sample}
                    onChange={(e) => updateField("pack_size_sample", e.target.value)}
                    placeholder="Sample pack size"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: VAT & SD Configuration (Dynamic VAT_TYPE Logic) */}
            <div className="form-section">
              <div className="section-header">
                <h3 className="section-title">
                  <span className="section-num">3</span>
                  VAT &amp; Supplementary Duty (SD) Configuration
                </h3>
                <span className="vat-mode-banner">
                  {isPercentMode ? "Mode: Percentage (%)" : "Mode: Fixed Amount (৳)"}
                </span>
              </div>

              <div className="form-field">
                <span className="field-label">
                  <span>VAT Type</span>
                </span>
                <div className="radio-group" role="radiogroup" aria-label="VAT Type">
                  <label className={`radio-pill${form.vat_type === "P" ? " checked" : ""}`}>
                    <input
                      type="radio"
                      name="vat_type"
                      value="P"
                      checked={form.vat_type === "P"}
                      onChange={() => updateField("vat_type", "P")}
                    />
                    <span className="radio-dot" aria-hidden="true" />
                    <span>Percent (P)</span>
                  </label>
                  <label className={`radio-pill${form.vat_type === "F" ? " checked" : ""}`}>
                    <input
                      type="radio"
                      name="vat_type"
                      value="F"
                      checked={form.vat_type === "F"}
                      onChange={() => updateField("vat_type", "F")}
                    />
                    <span className="radio-dot" aria-hidden="true" />
                    <span>Fixed (F)</span>
                  </label>
                </div>
              </div>

              {isPercentMode ? (
                <div className="fields-grid-5">
                  <div className="form-field">
                    <label htmlFor="id_sales_local_vat_pct" className="field-label">
                      <span>Sales Local VAT (%)</span>
                    </label>
                    <input
                      id="id_sales_local_vat_pct"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.sales_local_vat_pct}
                      onChange={(e) => updateField("sales_local_vat_pct", e.target.value)}
                      placeholder="e.g. 15"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_sales_export_vat_pct" className="field-label">
                      <span>Sales Export VAT (%)</span>
                    </label>
                    <input
                      id="id_sales_export_vat_pct"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.sales_export_vat_pct}
                      onChange={(e) => updateField("sales_export_vat_pct", e.target.value)}
                      placeholder="e.g. 0"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_purchase_local_vat_pct" className="field-label">
                      <span>Purchase Local VAT (%)</span>
                    </label>
                    <input
                      id="id_purchase_local_vat_pct"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.purchase_local_vat_pct}
                      onChange={(e) => updateField("purchase_local_vat_pct", e.target.value)}
                      placeholder="e.g. 15"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_purchase_import_vat_pct" className="field-label">
                      <span>Purchase Import VAT (%)</span>
                    </label>
                    <input
                      id="id_purchase_import_vat_pct"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.purchase_import_vat_pct}
                      onChange={(e) => updateField("purchase_import_vat_pct", e.target.value)}
                      placeholder="e.g. 15"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_sd_pct" className="field-label">
                      <span>SD (%)</span>
                    </label>
                    <input
                      id="id_sd_pct"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.sd_pct}
                      onChange={(e) => updateField("sd_pct", e.target.value)}
                      placeholder="e.g. 0"
                    />
                  </div>
                </div>
              ) : (
                <div className="fields-grid-5">
                  <div className="form-field">
                    <label htmlFor="id_sales_local_vat_amt" className="field-label">
                      <span>Sales Local VAT Amt</span>
                    </label>
                    <input
                      id="id_sales_local_vat_amt"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.sales_local_vat_amt}
                      onChange={(e) => updateField("sales_local_vat_amt", e.target.value)}
                      placeholder="0.000"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_sales_export_vat_amt" className="field-label">
                      <span>Sales Export VAT Amt</span>
                    </label>
                    <input
                      id="id_sales_export_vat_amt"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.sales_export_vat_amt}
                      onChange={(e) => updateField("sales_export_vat_amt", e.target.value)}
                      placeholder="0.000"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_purchase_local_vat_amt" className="field-label">
                      <span>Purchase Local VAT Amt</span>
                    </label>
                    <input
                      id="id_purchase_local_vat_amt"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.purchase_local_vat_amt}
                      onChange={(e) => updateField("purchase_local_vat_amt", e.target.value)}
                      placeholder="0.000"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_purchase_import_vat_amt" className="field-label">
                      <span>Purchase Import VAT Amt</span>
                    </label>
                    <input
                      id="id_purchase_import_vat_amt"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.purchase_import_vat_amt}
                      onChange={(e) => updateField("purchase_import_vat_amt", e.target.value)}
                      placeholder="0.000"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_sd_amt" className="field-label">
                      <span>SD Amount</span>
                    </label>
                    <input
                      id="id_sd_amt"
                      type="number"
                      step="0.001"
                      className="input-control"
                      value={form.sd_amt}
                      onChange={(e) => updateField("sd_amt", e.target.value)}
                      placeholder="0.000"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Section 4: Flags, Switches & Image */}
            <div className="form-section">
              <div className="section-header">
                <h3 className="section-title">
                  <span className="section-num">4</span>
                  Tax Flags, Status Switches &amp; Item Image
                </h3>
                <span className="section-subtitle">Toggle applicable flags and upload optional image</span>
              </div>

              <div className="switches-grid">
                {(
                  [
                    ["sd_flag", "SD Flag", "Supplementary duty applicable"],
                    ["vat_flag", "VAT Flag", "Subject to VAT"],
                    ["rebatable", "Rebatable", "Eligible for input VAT rebate"],
                    ["exempt_flg", "Exempt Flag", "VAT exempted item"],
                    ["othrebt_flag", "Other Rebate Flag", "Other rebate eligible"],
                    ["item_flag", "Item Flag", "Special item flag"],
                    ["stop_flag", "Stop Flag", "Temporarily stopped"],
                    ["active_status", "Active Status", "Master record status"],
                  ] as const
                ).map(([key, label, sub]) => (
                  <div key={key} className="switch-row">
                    <div className="switch-text">
                      <strong>{label}</strong>
                      <span>{sub}</span>
                    </div>
                    <label className="switch-control" htmlFor={`id_${key}`}>
                      <input
                        type="checkbox"
                        id={`id_${key}`}
                        checked={form[key]}
                        onChange={(e) => updateField(key, e.target.checked)}
                      />
                      <span className="switch-track" aria-hidden="true" />
                      <span className="switch-state-label">
                        {form[key] ? "On" : "Off"}
                      </span>
                    </label>
                  </div>
                ))}
              </div>

              <div className="form-field">
                <span className="field-label">
                  <span>Item Symbol / Image</span>
                  <span className="field-hint">PNG/JPG/SVG (max 512 KB, stored in SYMBOL_IMAGE)</span>
                </span>
                <div className="symbol-upload-box">
                  <div className="symbol-preview" aria-label="Item image preview">
                    {form.symbol_image_base64 ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.symbol_image_base64} alt="Item preview" />
                    ) : (
                      <span>IMG</span>
                    )}
                  </div>
                  <div className="symbol-upload-actions">
                    <label className="file-btn">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageSelect}
                      />
                      Select Image
                    </label>
                    {form.symbol_image_base64 && (
                      <button
                        type="button"
                        className="file-clear-btn"
                        onClick={() => {
                          updateField("symbol_image_base64", null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={closeModal}>
            Cancel
          </button>
          <button
            type="submit"
            form="item-setup-form"
            className="btn-primary"
            disabled={saving}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            {saving
              ? "Saving..."
              : editingNo !== null
              ? "Update Item"
              : "Save Item"}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {flash && (
        <div className="flash-stack">
          <div className={`flash-alert ${flash.type}`} role="status">
            <span>{flash.text}</span>
          </div>
        </div>
      )}

      <section className="item-workspace">
        {/* Primary View: Advanced Modern Data Grid */}
        <div className="card datagrid-card">
          <div className="card-top-stripe" aria-hidden="true">
            <span className="stripe-green" />
            <span className="stripe-crimson" />
          </div>
          <div className="dg-header">
            <div className="dg-title-row">
              <div>
                <h2 className="card-title">Items List</h2>
                <p className="card-subtitle">
                  Company #{user?.company_no ?? 1} &middot; Table: <code>VMS_ITEMINFO</code> &middot; Interactive Data Grid
                </p>
              </div>

              <div className="dg-header-actions">
                <div className="dg-filter-tabs" role="tablist" aria-label="Filter by status">
                  <button
                    type="button"
                    className={`dg-tab${statusFilter === "all" ? " active" : ""}`}
                    onClick={() => {
                      setStatusFilter("all");
                      setPage(1);
                    }}
                  >
                    All <span className="dg-tab-count">{items.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`dg-tab${statusFilter === "1" ? " active" : ""}`}
                    onClick={() => {
                      setStatusFilter("1");
                      setPage(1);
                    }}
                  >
                    Active <span className="dg-tab-count">{activeCount}</span>
                  </button>
                  <button
                    type="button"
                    className={`dg-tab${statusFilter === "0" ? " active" : ""}`}
                    onClick={() => {
                      setStatusFilter("0");
                      setPage(1);
                    }}
                  >
                    Inactive <span className="dg-tab-count">{inactiveCount}</span>
                  </button>
                </div>

                <button
                  type="button"
                  className="btn-primary btn-add-item"
                  onClick={openAddModal}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>Add Item</span>
                </button>
              </div>
            </div>

            <div className="dg-toolbar">
              <div className="dg-search-wrap">
                <svg className="dg-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  className="dg-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search item code, name, HS code, UOM..."
                  aria-label="Search items"
                />
                {query && (
                  <button
                    type="button"
                    className="dg-search-clear"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="dg-tools">
                <select
                  className="dg-tool-btn"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  aria-label="Filter by Item Type"
                >
                  <option value="all">All Types</option>
                  {ITEM_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className={`dg-tool-btn${compact ? " active" : ""}`}
                  onClick={() => setCompact((prev) => !prev)}
                  title="Toggle compact / comfortable density"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </svg>
                  <span>{compact ? "Comfortable" : "Compact"}</span>
                </button>

                <div className={`dg-col-picker${colMenuOpen ? " open" : ""}`} ref={colPickerRef}>
                  <button
                    type="button"
                    className={`dg-tool-btn${colMenuOpen ? " active" : ""}`}
                    aria-expanded={colMenuOpen}
                    onClick={() => setColMenuOpen((prev) => !prev)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <line x1="9" y1="3" x2="9" y2="21" />
                      <line x1="15" y1="3" x2="15" y2="21" />
                    </svg>
                    <span>Columns</span>
                  </button>
                  <div className="dg-col-menu" aria-hidden={!colMenuOpen}>
                    <div className="dg-col-menu-title">Toggle Columns</div>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.type}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, type: e.target.checked }))
                        }
                      />
                      Item Type / HS
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.uom}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, uom: e.target.checked }))
                        }
                      />
                      UOM &amp; Pack
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.price}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, price: e.target.checked }))
                        }
                      />
                      Unit Price
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.vatMode}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, vatMode: e.target.checked }))
                        }
                      />
                      VAT / SD
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.status}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, status: e.target.checked }))
                        }
                      />
                      Status
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.created}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, created: e.target.checked }))
                        }
                      />
                      Created
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.updated}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, updated: e.target.checked }))
                        }
                      />
                      Last Updated
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  className="dg-tool-btn"
                  onClick={handleExportCsv}
                  title="Export filtered rows as CSV"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>Export CSV</span>
                </button>
              </div>
            </div>
          </div>

          {filteredItems.length > 0 ? (
            <>
              <div className="dg-table-wrap">
                <table className={`dg-table${compact ? " compact" : ""}`}>
                  <thead>
                    <tr>
                      <th
                        className={`sortable${sortKey === "item_no" ? ` sort-${sortDir}` : ""}`}
                        onClick={() => handleSort("item_no")}
                      >
                        <span className="th-inner">
                          No / Code
                          <svg className="sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="18 15 12 9 6 15" />
                          </svg>
                        </span>
                      </th>
                      <th
                        className={`sortable${sortKey === "item_name_local" ? ` sort-${sortDir}` : ""}`}
                        onClick={() => handleSort("item_name_local")}
                      >
                        <span className="th-inner">
                          Item Name
                          <svg className="sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="18 15 12 9 6 15" />
                          </svg>
                        </span>
                      </th>
                      {visibleCols.type && (
                        <th
                          className={`sortable${sortKey === "item_type" ? ` sort-${sortDir}` : ""}`}
                          onClick={() => handleSort("item_type")}
                        >
                          <span className="th-inner">
                            Type / HS Code
                            <svg className="sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="18 15 12 9 6 15" />
                            </svg>
                          </span>
                        </th>
                      )}
                      {visibleCols.uom && <th>UOM / Pack</th>}
                      {visibleCols.price && (
                        <th
                          className={`sortable${sortKey === "unit_price_local" ? ` sort-${sortDir}` : ""}`}
                          onClick={() => handleSort("unit_price_local")}
                        >
                          <span className="th-inner">
                            Local Price
                            <svg className="sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="18 15 12 9 6 15" />
                            </svg>
                          </span>
                        </th>
                      )}
                      {visibleCols.vatMode && <th>VAT / SD</th>}
                      {visibleCols.status && (
                        <th
                          className={`sortable${sortKey === "active_status" ? ` sort-${sortDir}` : ""}`}
                          onClick={() => handleSort("active_status")}
                        >
                          <span className="th-inner">
                            Status
                            <svg className="sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="18 15 12 9 6 15" />
                            </svg>
                          </span>
                        </th>
                      )}
                      {visibleCols.created && (
                        <th
                          className={`sortable${sortKey === "entry_timestamp" ? ` sort-${sortDir}` : ""}`}
                          onClick={() => handleSort("entry_timestamp")}
                        >
                          <span className="th-inner">
                            Created
                            <svg className="sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="18 15 12 9 6 15" />
                            </svg>
                          </span>
                        </th>
                      )}
                      {visibleCols.updated && <th>Updated</th>}
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((it) => (
                    <tr
                      key={it.item_no}
                      className={editingNo === it.item_no ? "is-editing" : undefined}
                    >
                      <td>
                        <div className="name-cell">
                          <span className="code-chip">#{it.item_no}</span>
                          {it.item_code && <span className="name-sub">{it.item_code}</span>}
                        </div>
                      </td>
                      <td>
                        <div className="item-cell">
                          <div className="item-thumb">
                            {it.symbol_image_base64 ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={it.symbol_image_base64} alt={it.item_name_local} />
                            ) : (
                              <span>{it.item_type}</span>
                            )}
                          </div>
                          <div className="name-cell">
                            <strong>{it.item_name_local}</strong>
                            {it.item_name_foreign && (
                              <span className="name-sub">{it.item_name_foreign}</span>
                            )}
                            {editingNo === it.item_no && (
                              <span className="editing-tag">Editing now</span>
                            )}
                          </div>
                        </div>
                      </td>
                      {visibleCols.type && (
                        <td>
                          <div className="name-cell">
                            <span>{labelItemType(it.item_type)}</span>
                            <span className="name-sub">{it.hs_code || "No HS Code"}</span>
                          </div>
                        </td>
                      )}
                      {visibleCols.uom && (
                        <td>
                          <div className="name-cell">
                            <span className="code-chip">{it.uom_no}</span>
                            <span className="name-sub">{it.pack_size_local || "—"}</span>
                          </div>
                        </td>
                      )}
                      {visibleCols.price && (
                        <td>
                          {it.unit_price_local !== null && it.unit_price_local !== undefined
                            ? String(it.unit_price_local)
                            : "—"}
                        </td>
                      )}
                      {visibleCols.vatMode && (
                        <td>
                          <div className="name-cell">
                            <span>
                              {it.vat_type === "F"
                                ? `Fixed: ${it.sales_local_vat_amt ?? "0"}`
                                : `Pct: ${it.sales_local_vat_pct ?? "0"}%`}
                            </span>
                            <span className="name-sub">
                              SD:{" "}
                              {it.vat_type === "F"
                                ? `${it.sd_amt ?? "0"}`
                                : `${it.sd_pct ?? "0"}%`}
                            </span>
                          </div>
                        </td>
                      )}
                      {visibleCols.status && (
                        <td>
                          {it.active_status === 1 ? (
                            <span className="status-pill active">
                              <i />
                              Active
                            </span>
                          ) : (
                            <span className="status-pill inactive">
                              <i />
                              Inactive
                            </span>
                          )}
                        </td>
                      )}
                      {visibleCols.created && (
                        <td className="ts-cell">{formatTimestamp(it.entry_timestamp)}</td>
                      )}
                      {visibleCols.updated && (
                        <td className="ts-cell">{formatTimestamp(it.update_timestamp)}</td>
                      )}
                      <td style={{ textAlign: "right" }}>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn-icon-sm"
                            onClick={() => startEdit(it)}
                            title="Edit item"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-icon-sm danger"
                            onClick={() => handleDelete(it)}
                            title="Delete item"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                              <path d="M10 11v6" />
                              <path d="M14 11v6" />
                            </svg>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>

              <div className="dg-footer">
                <div className="dg-page-size">
                  <span>Rows per page:</span>
                  <select
                    className="dg-select"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    aria-label="Rows per page"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>

                <div>
                  {`Showing ${startIdx + 1}–${endIdx} of ${filteredItems.length} item${
                    filteredItems.length === 1 ? "" : "s"
                  }`}
                </div>

                <div className="dg-pagination" aria-label="Pagination">
                  <button
                    type="button"
                    className="dg-page-btn"
                    disabled={safePage <= 1}
                    onClick={() => setPage(safePage - 1)}
                  >
                    Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`dg-page-btn${p === safePage ? " active" : ""}`}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="dg-page-btn"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage(safePage + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <p style={{ marginBottom: "0.9rem" }}>
                {items.length === 0
                  ? "No items configured yet. Click Add Item to create your first item."
                  : "No items match your current search or filters."}
              </p>
              {items.length === 0 && (
                <button type="button" className="btn-primary btn-add-item" onClick={openAddModal}>
                  + Add Item
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {itemSetupModal}
    </>
  );
}

export default function ItemSetupPage() {
  return (
    <AppShell
      headerTitle="Items Setup"
      headerBreadcrumb="VAT Management / Form / Setup / Items Setup"
      activeMenuId="vat-items-setup"
    >
      <ItemSetupContent />
    </AppShell>
  );
}
