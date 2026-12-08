"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AppShell, useAppShell } from "@/components/AppShell";
import { apiFetch, ApiError } from "@/lib/api";
import type { CurrencyInfo, CurrencyInfoPayload } from "@/types/api";
import "./currency-setup.css";

interface CurrencyFormState {
  currency_name: string;
  currency_code: string;
  country_code: string;
  default_rate: string;
  rate_date: string;
  symbol_text: string;
  symbol_image_base64: string | null;
  base_currency: boolean;
  active_status: boolean;
}

const INITIAL_FORM: CurrencyFormState = {
  currency_name: "",
  currency_code: "",
  country_code: "",
  default_rate: "",
  rate_date: "",
  symbol_text: "",
  symbol_image_base64: null,
  base_currency: false,
  active_status: true,
};

const MAX_IMAGE_BYTES = 512 * 1024;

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

function CurrencySetupContent() {
  const { user, showToast } = useAppShell();
  const [currencies, setCurrencies] = useState<CurrencyInfo[]>([]);
  const [editingNo, setEditingNo] = useState<number | null>(null);
  const [form, setForm] = useState<CurrencyFormState>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Data Grid state
  const [statusFilter, setStatusFilter] = useState<"all" | "1" | "0">("all");
  const [query, setQuery] = useState("");
  const [compact, setCompact] = useState(false);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    codeCountry: true,
    rateDate: true,
    status: true,
    created: false,
    updated: false,
  });
  const colPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (colPickerRef.current && !colPickerRef.current.contains(e.target as Node)) {
        setColMenuOpen(false);
      }
    }
    document.addEventListener("click", handleOutside);
    return () => document.removeEventListener("click", handleOutside);
  }, []);

  const loadCurrencies = useCallback(async () => {
    try {
      const data = await apiFetch<CurrencyInfo[]>("/vat/currencies");
      setCurrencies(data);
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to load currency records.",
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch<CurrencyInfo[]>("/vat/currencies")
      .then((data) => {
        if (!cancelled) setCurrencies(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setFlash({
            type: "error",
            text: err instanceof ApiError ? err.message : "Failed to load currency records.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function updateField<K extends keyof CurrencyFormState>(key: K, value: CurrencyFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetForm() {
    setEditingNo(null);
    setForm(INITIAL_FORM);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function startEdit(c: CurrencyInfo) {
    setEditingNo(c.currency_no);
    setForm({
      currency_name: c.currency_name ?? "",
      currency_code: c.currency_code ?? "",
      country_code: c.country_code ?? "",
      default_rate:
        c.default_rate !== null && c.default_rate !== undefined ? String(c.default_rate) : "",
      rate_date: c.rate_date ?? "",
      symbol_text: c.symbol_text ?? "",
      symbol_image_base64: c.symbol_image_base64 ?? null,
      base_currency: c.base_currency === 1,
      active_status: c.active_status !== 0,
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    setFlash(null);
  }

  function handleImageSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFlash({ type: "error", text: "Please select a valid image file (PNG, JPG, SVG, WebP)." });
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFlash({ type: "error", text: "Symbol image must be 512 KB or smaller." });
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
    setFlash(null);

    if (!form.currency_name.trim()) {
      setFlash({ type: "error", text: "Please enter a Currency Name." });
      return;
    }

    const parsedRate = form.default_rate.trim() ? Number(form.default_rate.trim()) : null;
    if (parsedRate !== null && (Number.isNaN(parsedRate) || parsedRate < 0)) {
      setFlash({ type: "error", text: "Default Rate must be a valid non-negative number." });
      return;
    }

    const payload: CurrencyInfoPayload = {
      currency_name: form.currency_name.trim(),
      currency_code: form.currency_code.trim().toUpperCase() || null,
      country_code: form.country_code.trim().toUpperCase() || null,
      default_rate: parsedRate,
      rate_date: form.rate_date || null,
      symbol_text: form.symbol_text.trim() || null,
      symbol_image_base64: form.symbol_image_base64,
      base_currency: form.base_currency,
      active_status: form.active_status,
    };

    setSaving(true);
    try {
      if (editingNo === null) {
        const created = await apiFetch<CurrencyInfo>("/vat/currencies", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFlash({
          type: "success",
          text: `Currency '${created.currency_name}' (No #${created.currency_no}) created successfully.`,
        });
        showToast("Currency created successfully");
      } else {
        const updated = await apiFetch<CurrencyInfo>(`/vat/currencies/${editingNo}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setFlash({
          type: "success",
          text: `Currency '${updated.currency_name}' (No #${updated.currency_no}) updated successfully.`,
        });
        showToast("Currency updated successfully");
      }
      resetForm();
      await loadCurrencies();
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to save currency.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: CurrencyInfo) {
    if (!window.confirm(`Delete currency '${c.currency_name ?? `#${c.currency_no}`}'?`)) {
      return;
    }
    setFlash(null);
    try {
      await apiFetch<void>(`/vat/currencies/${c.currency_no}`, { method: "DELETE" });
      setFlash({ type: "success", text: `Currency '${c.currency_name}' deleted successfully.` });
      if (editingNo === c.currency_no) resetForm();
      await loadCurrencies();
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to delete currency.",
      });
    }
  }

  const activeCount = useMemo(
    () => currencies.filter((c) => c.active_status === 1).length,
    [currencies]
  );
  const inactiveCount = currencies.length - activeCount;

  const filteredCurrencies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return currencies.filter((c) => {
      if (statusFilter === "1" && c.active_status !== 1) return false;
      if (statusFilter === "0" && c.active_status === 1) return false;
      if (!q) return true;
      const hay = `${c.currency_no} ${c.currency_name ?? ""} ${c.currency_code ?? ""} ${c.country_code ?? ""} ${c.symbol_text ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [currencies, query, statusFilter]);

  function handleExportCsv() {
    const headers = [
      "CURRENCY_NO",
      "CURRENCY_NAME",
      "CURRENCY_CODE",
      "COUNTRY_CODE",
      "DEFAULT_RATE",
      "RATE_DATE",
      "SYMBOL_TEXT",
      "BASE_CURRENCY",
      "ACTIVE_STATUS",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.join(",")];
    filteredCurrencies.forEach((c) => {
      lines.push(
        [
          c.currency_no,
          c.currency_name ?? "",
          c.currency_code ?? "",
          c.country_code ?? "",
          c.default_rate ?? "",
          c.rate_date ?? "",
          c.symbol_text ?? "",
          c.base_currency === 1 ? "Yes" : "No",
          c.active_status === 1 ? "Active" : "Inactive",
        ]
          .map(esc)
          .join(",")
      );
    });
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vms_currencyinfo.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredCurrencies.length} currency record(s) to CSV`);
  }

  return (
    <>
      {flash && (
        <div className="flash-stack">
          <div className={`flash-alert ${flash.type}`} role="status">
            <span>{flash.text}</span>
          </div>
        </div>
      )}

      <section className="currency-workspace">
        {/* Left: Currency Setup Form */}
        <div className="card form-card">
          <div className="card-top-stripe" aria-hidden="true">
            <span className="stripe-green" />
            <span className="stripe-crimson" />
          </div>

          <div className="card-head">
            <div>
              <h2 className="card-title">
                {editingNo !== null ? "Modify Currency" : "Create Currency"}
              </h2>
              <p className="card-subtitle">
                Table: <code>VMS_CURRENCYINFO</code>
              </p>
            </div>
            <span className="pk-badge" title="Primary Key: CURRENCY_NO">
              CURRENCY_NO:
              <strong>{editingNo !== null ? `#${editingNo}` : "Auto"}</strong>
            </span>
          </div>

          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            <div className="form-field">
              <label htmlFor="id_currency_name" className="field-label">
                <span>
                  Currency Name<span className="req">*</span>
                </span>
                <span className="field-hint">Max 100 chars</span>
              </label>
              <input
                id="id_currency_name"
                type="text"
                maxLength={100}
                className="input-control"
                value={form.currency_name}
                onChange={(e) => updateField("currency_name", e.target.value)}
                placeholder="e.g. Bangladeshi Taka"
                required
              />
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="id_currency_code" className="field-label">
                  <span>Currency Code</span>
                  <span className="field-hint">Max 5</span>
                </label>
                <input
                  id="id_currency_code"
                  type="text"
                  maxLength={5}
                  className="input-control"
                  value={form.currency_code}
                  onChange={(e) => updateField("currency_code", e.target.value)}
                  placeholder="e.g. BDT"
                />
              </div>

              <div className="form-field">
                <label htmlFor="id_country_code" className="field-label">
                  <span>Country Code</span>
                  <span className="field-hint">Max 16</span>
                </label>
                <input
                  id="id_country_code"
                  type="text"
                  maxLength={16}
                  className="input-control"
                  value={form.country_code}
                  onChange={(e) => updateField("country_code", e.target.value)}
                  placeholder="e.g. BD"
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="id_default_rate" className="field-label">
                  <span>Default Rate</span>
                  <span className="field-hint">Numeric</span>
                </label>
                <input
                  id="id_default_rate"
                  type="number"
                  step="0.0001"
                  min="0"
                  className="input-control"
                  value={form.default_rate}
                  onChange={(e) => updateField("default_rate", e.target.value)}
                  placeholder="e.g. 1.00"
                />
              </div>

              <div className="form-field">
                <label htmlFor="id_rate_date" className="field-label">
                  <span>Rate Date</span>
                  <span className="field-hint">Date</span>
                </label>
                <input
                  id="id_rate_date"
                  type="date"
                  className="input-control"
                  value={form.rate_date}
                  onChange={(e) => updateField("rate_date", e.target.value)}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="id_symbol_text" className="field-label">
                <span>Symbol Text</span>
                <span className="field-hint">Max 3 chars</span>
              </label>
              <input
                id="id_symbol_text"
                type="text"
                maxLength={3}
                className="input-control"
                value={form.symbol_text}
                onChange={(e) => updateField("symbol_text", e.target.value)}
                placeholder="e.g. ৳, $, €"
              />
            </div>

            <div className="form-field">
              <span className="field-label">
                <span>Symbol Image</span>
                <span className="field-hint">PNG/JPG/SVG (max 512 KB)</span>
              </span>
              <div className="symbol-upload-box">
                <div className="symbol-preview" aria-label="Symbol preview">
                  {form.symbol_image_base64 ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.symbol_image_base64} alt="Currency symbol" />
                  ) : (
                    <span>{form.symbol_text || "¤"}</span>
                  )}
                </div>
                <div className="symbol-upload-meta">
                  <div className="symbol-upload-actions">
                    <label className="file-btn">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageSelect}
                      />
                      Upload Image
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
                  <span className="field-hint">Stored in BYTEA column SYMBOL_IMAGE</span>
                </div>
              </div>
            </div>

            <div className="switch-row">
              <div className="switch-text">
                <strong>Base Currency</strong>
                <span>Mark as primary reporting currency</span>
              </div>
              <label className="switch-control" htmlFor="id_base_currency">
                <input
                  type="checkbox"
                  id="id_base_currency"
                  checked={form.base_currency}
                  onChange={(e) => updateField("base_currency", e.target.checked)}
                />
                <span className="switch-track" aria-hidden="true" />
                <span className="switch-state-label">
                  {form.base_currency ? "Yes" : "No"}
                </span>
              </label>
            </div>

            <div className="switch-row">
              <div className="switch-text">
                <strong>Active Status</strong>
                <span>Enable or disable this currency</span>
              </div>
              <label className="switch-control" htmlFor="id_active_status">
                <input
                  type="checkbox"
                  id="id_active_status"
                  checked={form.active_status}
                  onChange={(e) => updateField("active_status", e.target.checked)}
                />
                <span className="switch-track" aria-hidden="true" />
                <span className="switch-state-label">
                  {form.active_status ? "Active" : "Inactive"}
                </span>
              </label>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={saving}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                {saving
                  ? "Saving..."
                  : editingNo !== null
                  ? "Update Currency"
                  : "Save Currency"}
              </button>

              <button type="button" className="btn-secondary" onClick={resetForm}>
                {editingNo !== null ? "Cancel" : "Clear"}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Currency Data Grid */}
        <div className="card datagrid-card">
          <div className="dg-header">
            <div className="dg-title-row">
              <div>
                <h3 className="card-title">Currency List</h3>
                <p className="card-subtitle">
                  Company #{user?.company_no ?? 1} &middot; Interactive Data Grid
                </p>
              </div>

              <div className="dg-filter-tabs" role="tablist" aria-label="Filter by status">
                <button
                  type="button"
                  className={`dg-tab${statusFilter === "all" ? " active" : ""}`}
                  onClick={() => setStatusFilter("all")}
                >
                  All <span className="dg-tab-count">{currencies.length}</span>
                </button>
                <button
                  type="button"
                  className={`dg-tab${statusFilter === "1" ? " active" : ""}`}
                  onClick={() => setStatusFilter("1")}
                >
                  Active <span className="dg-tab-count">{activeCount}</span>
                </button>
                <button
                  type="button"
                  className={`dg-tab${statusFilter === "0" ? " active" : ""}`}
                  onClick={() => setStatusFilter("0")}
                >
                  Inactive <span className="dg-tab-count">{inactiveCount}</span>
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
                  placeholder="Search name, code, country, symbol..."
                  aria-label="Search currencies"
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
                        checked={visibleCols.codeCountry}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, codeCountry: e.target.checked }))
                        }
                      />
                      Code / Country
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.rateDate}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, rateDate: e.target.checked }))
                        }
                      />
                      Default Rate &amp; Date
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

          {filteredCurrencies.length > 0 ? (
            <div className="dg-table-wrap">
              <table className={`dg-table${compact ? " compact" : ""}`}>
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Currency</th>
                    {visibleCols.codeCountry && <th>Code / Country</th>}
                    {visibleCols.rateDate && <th>Default Rate &amp; Date</th>}
                    {visibleCols.status && <th>Status</th>}
                    {visibleCols.created && <th>Created</th>}
                    {visibleCols.updated && <th>Updated</th>}
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCurrencies.map((c) => (
                    <tr
                      key={c.currency_no}
                      className={editingNo === c.currency_no ? "is-editing" : undefined}
                    >
                      <td>
                        <span className="code-chip">#{c.currency_no}</span>
                      </td>
                      <td>
                        <div className="currency-cell">
                          <div className="currency-avatar">
                            {c.symbol_image_base64 ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={c.symbol_image_base64} alt={c.currency_code || "Symbol"} />
                            ) : (
                              <span>{c.symbol_text || "¤"}</span>
                            )}
                          </div>
                          <div className="name-stack">
                            <div>
                              <strong>{c.currency_name}</strong>
                              {c.base_currency === 1 && <span className="base-badge">Base</span>}
                            </div>
                            {editingNo === c.currency_no && (
                              <span className="editing-tag">Editing now</span>
                            )}
                          </div>
                        </div>
                      </td>
                      {visibleCols.codeCountry && (
                        <td>
                          <div className="name-stack">
                            <span>
                              {c.currency_code ? (
                                <span className="code-chip">{c.currency_code}</span>
                              ) : (
                                "—"
                              )}
                            </span>
                            <span className="name-sub">
                              {c.country_code ? `Country: ${c.country_code}` : "—"}
                            </span>
                          </div>
                        </td>
                      )}
                      {visibleCols.rateDate && (
                        <td>
                          <div className="name-stack">
                            <strong>
                              {c.default_rate !== null && c.default_rate !== undefined
                                ? String(c.default_rate)
                                : "—"}
                            </strong>
                            <span className="name-sub">{c.rate_date || "No rate date"}</span>
                          </div>
                        </td>
                      )}
                      {visibleCols.status && (
                        <td>
                          {c.active_status === 1 ? (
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
                        <td className="ts-cell">{formatTimestamp(c.entry_timestamp)}</td>
                      )}
                      {visibleCols.updated && (
                        <td className="ts-cell">{formatTimestamp(c.update_timestamp)}</td>
                      )}
                      <td style={{ textAlign: "right" }}>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn-icon-sm"
                            onClick={() => startEdit(c)}
                            title="Edit currency"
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
                            onClick={() => handleDelete(c)}
                            title="Delete currency"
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
          ) : (
            <div className="empty-state">
              {currencies.length === 0
                ? "No currencies configured yet. Add one using the form on the left."
                : "No currencies match your current search or status filter."}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default function CurrencySetupPage() {
  return (
    <AppShell
      headerTitle="Currency Setup"
      headerBreadcrumb="VAT Management / Form / Setup / Currency Setup"
      activeMenuId="vat-currency-setup"
    >
      <CurrencySetupContent />
    </AppShell>
  );
}
