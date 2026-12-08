"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AppShell, useAppShell } from "@/components/AppShell";
import { apiFetch, ApiError } from "@/lib/api";
import type { CompanyInfo, CompanyInfoPayload } from "@/types/api";
import "./company-setup.css";

interface CompanyFormState {
  company_name: string;
  area_code: string;
  corporate_no: string;
  acount_code: string;
  circel: string;
  organigation_type: string;
  tax_type: string;
  ob_type: string;
  bussiness_address: string;
  bussiness_email: string;
  bussiness_phone: string;
  bussiness_fax: string;
  headoffice_address: string;
  headoffice_phone: string;
  headoffice_fax: string;
  headoffice_email: string;
  factory_address: string;
  factory_email: string;
  factory_phone: string;
  factory_fax: string;
  md_address: string;
  md_email: string;
  md_phone: string;
  md_fax: string;
  registration_type: string;
  bin_no: string;
  previous_enlistment_no: string;
  curr_ob_bal_vat: string;
  curr_ob_bal_sd: string;
  curr_ob_bal_dt: string;
  active_status: boolean;
}

const INITIAL_FORM: CompanyFormState = {
  company_name: "",
  area_code: "",
  corporate_no: "",
  acount_code: "",
  circel: "",
  organigation_type: "Corporate(Private)",
  tax_type: "V",
  ob_type: "MF",
  bussiness_address: "",
  bussiness_email: "",
  bussiness_phone: "",
  bussiness_fax: "",
  headoffice_address: "",
  headoffice_phone: "",
  headoffice_fax: "",
  headoffice_email: "",
  factory_address: "",
  factory_email: "",
  factory_phone: "",
  factory_fax: "",
  md_address: "",
  md_email: "",
  md_phone: "",
  md_fax: "",
  registration_type: "Unit",
  bin_no: "",
  previous_enlistment_no: "",
  curr_ob_bal_vat: "",
  curr_ob_bal_sd: "",
  curr_ob_bal_dt: "",
  active_status: true,
};

const ORGANIZATION_TYPE_OPTIONS = [
  { value: "Corporate(Private)", label: "Corporate (Private)" },
  { value: "Partnership", label: "Partnership" },
  { value: "Corporate(Public)", label: "Corporate (Public)" },
  { value: "Proprietorship", label: "Proprietorship" },
];

const TAX_TYPE_OPTIONS = [
  { value: "V", label: "VAT" },
  { value: "T", label: "Turnover" },
];

const OB_TYPE_OPTIONS = [
  { value: "MF", label: "Manufacturer" },
  { value: "TR", label: "Trading" },
];

const REGISTRATION_TYPE_OPTIONS = [
  { value: "Unit", label: "Unit" },
  { value: "Central(Franchise)", label: "Central (Franchise)" },
];

function labelTaxType(code: string | null): string {
  if (code === "V") return "VAT";
  if (code === "T") return "Turnover";
  return code || "—";
}

function labelObType(code: string | null): string {
  const c = (code || "").trim();
  if (c === "MF") return "Manufacturer";
  if (c === "TR") return "Trading";
  return c || "—";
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

function CompanySetupContent() {
  const { user, showToast } = useAppShell();
  const [companies, setCompanies] = useState<CompanyInfo[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CompanyFormState>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Data Grid state
  const [statusFilter, setStatusFilter] = useState<"all" | "1" | "0">("all");
  const [query, setQuery] = useState("");
  const [compact, setCompact] = useState(false);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    bin: true,
    orgTax: true,
    registration: true,
    openingBal: true,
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

  const loadCompanies = useCallback(async () => {
    try {
      const data = await apiFetch<CompanyInfo[]>("/vat/companies");
      setCompanies(data);
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to load company records.",
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch<CompanyInfo[]>("/vat/companies")
      .then((data) => {
        if (!cancelled) setCompanies(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setFlash({
            type: "error",
            text: err instanceof ApiError ? err.message : "Failed to load company records.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function updateField<K extends keyof CompanyFormState>(key: K, value: CompanyFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetForm() {
    setEditingId(null);
    setForm(INITIAL_FORM);
  }

  function startEdit(c: CompanyInfo) {
    setEditingId(c.company_id);
    setForm({
      company_name: c.company_name ?? "",
      area_code: c.area_code ?? "",
      corporate_no: c.corporate_no ?? "",
      acount_code: c.acount_code ?? "",
      circel: c.circel ?? "",
      organigation_type: c.organigation_type ?? "",
      tax_type: c.tax_type ?? "",
      ob_type: (c.ob_type ?? "").trim(),
      bussiness_address: c.bussiness_address ?? "",
      bussiness_email: c.bussiness_email ?? "",
      bussiness_phone: c.bussiness_phone ?? "",
      bussiness_fax: c.bussiness_fax ?? "",
      headoffice_address: c.headoffice_address ?? "",
      headoffice_phone: c.headoffice_phone ?? "",
      headoffice_fax: c.headoffice_fax ?? "",
      headoffice_email: c.headoffice_email ?? "",
      factory_address: c.factory_address ?? "",
      factory_email: c.factory_email ?? "",
      factory_phone: c.factory_phone ?? "",
      factory_fax: c.factory_fax ?? "",
      md_address: c.md_address ?? "",
      md_email: c.md_email ?? "",
      md_phone: c.md_phone ?? "",
      md_fax: c.md_fax ?? "",
      registration_type: c.registration_type ?? "",
      bin_no: c.bin_no ?? "",
      previous_enlistment_no: c.previous_enlistment_no ?? "",
      curr_ob_bal_vat: c.curr_ob_bal_vat !== null && c.curr_ob_bal_vat !== undefined ? String(c.curr_ob_bal_vat) : "",
      curr_ob_bal_sd: c.curr_ob_bal_sd !== null && c.curr_ob_bal_sd !== undefined ? String(c.curr_ob_bal_sd) : "",
      curr_ob_bal_dt: c.curr_ob_bal_dt ?? "",
      active_status: c.active_status !== 0,
    });
    setFlash(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFlash(null);

    if (!form.company_name.trim()) {
      setFlash({ type: "error", text: "Please enter Name of Organization / Individual." });
      return;
    }

    const parsedVat = form.curr_ob_bal_vat.trim() ? Number(form.curr_ob_bal_vat.trim()) : null;
    if (parsedVat !== null && Number.isNaN(parsedVat)) {
      setFlash({ type: "error", text: "Opening Balance VAT must be a valid number." });
      return;
    }

    const parsedSd = form.curr_ob_bal_sd.trim() ? Number(form.curr_ob_bal_sd.trim()) : null;
    if (parsedSd !== null && Number.isNaN(parsedSd)) {
      setFlash({ type: "error", text: "Opening Balance SD must be a valid number." });
      return;
    }

    const payload: CompanyInfoPayload = {
      company_name: form.company_name.trim(),
      area_code: form.area_code.trim() || null,
      corporate_no: form.corporate_no.trim() || null,
      acount_code: form.acount_code.trim() || null,
      circel: form.circel.trim() || null,
      organigation_type: form.organigation_type || null,
      tax_type: form.tax_type || null,
      ob_type: form.ob_type || null,
      bussiness_address: form.bussiness_address.trim() || null,
      bussiness_email: form.bussiness_email.trim() || null,
      bussiness_phone: form.bussiness_phone.trim() || null,
      bussiness_fax: form.bussiness_fax.trim() || null,
      headoffice_address: form.headoffice_address.trim() || null,
      headoffice_phone: form.headoffice_phone.trim() || null,
      headoffice_fax: form.headoffice_fax.trim() || null,
      headoffice_email: form.headoffice_email.trim() || null,
      factory_address: form.factory_address.trim() || null,
      factory_email: form.factory_email.trim() || null,
      factory_phone: form.factory_phone.trim() || null,
      factory_fax: form.factory_fax.trim() || null,
      md_address: form.md_address.trim() || null,
      md_email: form.md_email.trim() || null,
      md_phone: form.md_phone.trim() || null,
      md_fax: form.md_fax.trim() || null,
      registration_type: form.registration_type || null,
      bin_no: form.bin_no.trim() || null,
      previous_enlistment_no: form.previous_enlistment_no.trim() || null,
      curr_ob_bal_vat: parsedVat,
      curr_ob_bal_sd: parsedSd,
      curr_ob_bal_dt: form.curr_ob_bal_dt || null,
      active_status: form.active_status,
    };

    setSaving(true);
    try {
      if (editingId === null) {
        const created = await apiFetch<CompanyInfo>("/vat/companies", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFlash({
          type: "success",
          text: `Company '${created.company_name}' (ID #${created.company_id}) saved successfully.`,
        });
        showToast("Company saved successfully");
      } else {
        const updated = await apiFetch<CompanyInfo>(`/vat/companies/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setFlash({
          type: "success",
          text: `Company '${updated.company_name}' (ID #${updated.company_id}) updated successfully.`,
        });
        showToast("Company updated successfully");
      }
      resetForm();
      await loadCompanies();
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to save company record.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: CompanyInfo) {
    if (!window.confirm(`Delete company '${c.company_name ?? `#${c.company_id}`}'?`)) {
      return;
    }
    setFlash(null);
    try {
      await apiFetch<void>(`/vat/companies/${c.company_id}`, { method: "DELETE" });
      setFlash({ type: "success", text: `Company '${c.company_name}' deleted successfully.` });
      if (editingId === c.company_id) resetForm();
      await loadCompanies();
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to delete company.",
      });
    }
  }

  const activeCount = useMemo(
    () => companies.filter((c) => c.active_status === 1).length,
    [companies]
  );
  const inactiveCount = companies.length - activeCount;

  const filteredCompanies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((c) => {
      if (statusFilter === "1" && c.active_status !== 1) return false;
      if (statusFilter === "0" && c.active_status === 1) return false;
      if (!q) return true;
      const hay = `${c.company_id} ${c.company_name ?? ""} ${c.bin_no ?? ""} ${c.area_code ?? ""} ${c.corporate_no ?? ""} ${c.organigation_type ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [companies, query, statusFilter]);

  function handleExportCsv() {
    const headers = [
      "COMPANY_ID",
      "COMPANY_NAME",
      "AREA_CODE",
      "CORPORATE_NO",
      "ACOUNT_CODE",
      "CIRCEL",
      "ORGANIGATION_TYPE",
      "TAX_TYPE",
      "OB_TYPE",
      "REGISTRATION_TYPE",
      "BIN_NO",
      "PREVIOUS_ENLISTMENT_NO",
      "CURR_OB_BAL_VAT",
      "CURR_OB_BAL_SD",
      "CURR_OB_BAL_DT",
      "ACTIVE_STATUS",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.join(",")];
    filteredCompanies.forEach((c) => {
      lines.push(
        [
          c.company_id,
          c.company_name ?? "",
          c.area_code ?? "",
          c.corporate_no ?? "",
          c.acount_code ?? "",
          c.circel ?? "",
          c.organigation_type ?? "",
          labelTaxType(c.tax_type),
          labelObType(c.ob_type),
          c.registration_type ?? "",
          c.bin_no ?? "",
          c.previous_enlistment_no ?? "",
          c.curr_ob_bal_vat ?? "",
          c.curr_ob_bal_sd ?? "",
          c.curr_ob_bal_dt ?? "",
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
    a.download = "vms_companyinfo.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredCompanies.length} company record(s) to CSV`);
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

      <section className="company-workspace">
        {/* Company Setup Form Card */}
        <div className="card company-form-card">
          <div className="card-top-stripe" aria-hidden="true">
            <span className="stripe-green" />
            <span className="stripe-crimson" />
          </div>

          <div className="card-head">
            <div>
              <h2 className="card-title">
                {editingId !== null ? "Modify Company Information" : "Company Setup Form"}
              </h2>
              <p className="card-subtitle">
                Table: <code>VMS_COMPANYINFO</code> &middot; NBR VAT Registration &amp; Profile
              </p>
            </div>
            <span className="pk-badge" title="Primary Key: COMPANY_ID">
              COMPANY_ID:
              <strong>{editingId !== null ? `#${editingId}` : "Auto"}</strong>
            </span>
          </div>

          <form onSubmit={handleSubmit} className="company-form" noValidate>
            {/* Section 1: Organization Identity & Codes */}
            <div className="form-section">
              <div className="section-header">
                <h3 className="section-title">
                  <span className="section-num">1</span>
                  Name of Organization / Individual &amp; Identification Codes
                </h3>
                <span className="section-subtitle">Primary company &amp; tax circle identifiers</span>
              </div>

              <div className="fields-grid-4">
                <div className="form-field col-span-full">
                  <label htmlFor="id_company_name" className="field-label">
                    <span>
                      1. Name of Organization/Individual<span className="req">*</span>
                    </span>
                    <span className="field-hint">Max 100 chars</span>
                  </label>
                  <input
                    id="id_company_name"
                    type="text"
                    maxLength={100}
                    className="input-control"
                    value={form.company_name}
                    onChange={(e) => updateField("company_name", e.target.value)}
                    placeholder="Enter legal name of organization or individual"
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_area_code" className="field-label">
                    <span>Area Code</span>
                    <span className="field-hint">Max 50</span>
                  </label>
                  <input
                    id="id_area_code"
                    type="text"
                    maxLength={50}
                    className="input-control"
                    value={form.area_code}
                    onChange={(e) => updateField("area_code", e.target.value)}
                    placeholder="e.g. DHK-01"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_corporate_no" className="field-label">
                    <span>Corporate No</span>
                    <span className="field-hint">Max 20</span>
                  </label>
                  <input
                    id="id_corporate_no"
                    type="text"
                    maxLength={20}
                    className="input-control"
                    value={form.corporate_no}
                    onChange={(e) => updateField("corporate_no", e.target.value)}
                    placeholder="e.g. CORP-001"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_acount_code" className="field-label">
                    <span>Account Code</span>
                    <span className="field-hint">Max 100</span>
                  </label>
                  <input
                    id="id_acount_code"
                    type="text"
                    maxLength={100}
                    className="input-control"
                    value={form.acount_code}
                    onChange={(e) => updateField("acount_code", e.target.value)}
                    placeholder="Account code"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_circel" className="field-label">
                    <span>Circle</span>
                    <span className="field-hint">Max 12</span>
                  </label>
                  <input
                    id="id_circel"
                    type="text"
                    maxLength={12}
                    className="input-control"
                    value={form.circel}
                    onChange={(e) => updateField("circel", e.target.value)}
                    placeholder="e.g. CIR-01"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Type of Organization, Tax Type, Business Type & 2.(a) */}
            <div className="form-section">
              <div className="section-header">
                <h3 className="section-title">
                  <span className="section-num">2</span>
                  Type of Organization, Tax Type &amp; Business Classification
                </h3>
                <span className="section-subtitle">Select one option per radio group</span>
              </div>

              <div className="fields-grid-2">
                <div className="form-field col-span-full">
                  <span className="field-label">
                    <span>2. Type of Organization (Select Any Radio Button)</span>
                  </span>
                  <div className="radio-group" role="radiogroup" aria-label="Type of Organization">
                    {ORGANIZATION_TYPE_OPTIONS.map((opt) => {
                      const checked = form.organigation_type === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`radio-pill${checked ? " checked" : ""}`}
                        >
                          <input
                            type="radio"
                            name="organigation_type"
                            value={opt.value}
                            checked={checked}
                            onChange={() => updateField("organigation_type", opt.value)}
                          />
                          <span className="radio-dot" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="form-field">
                  <span className="field-label">
                    <span>Tax Type</span>
                  </span>
                  <div className="radio-group" role="radiogroup" aria-label="Tax Type">
                    {TAX_TYPE_OPTIONS.map((opt) => {
                      const checked = form.tax_type === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`radio-pill${checked ? " checked" : ""}`}
                        >
                          <input
                            type="radio"
                            name="tax_type"
                            value={opt.value}
                            checked={checked}
                            onChange={() => updateField("tax_type", opt.value)}
                          />
                          <span className="radio-dot" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="form-field">
                  <span className="field-label">
                    <span>Organization Business Type</span>
                  </span>
                  <div className="radio-group" role="radiogroup" aria-label="Organization Business Type">
                    {OB_TYPE_OPTIONS.map((opt) => {
                      const checked = form.ob_type === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`radio-pill${checked ? " checked" : ""}`}
                        >
                          <input
                            type="radio"
                            name="ob_type"
                            value={opt.value}
                            checked={checked}
                            onChange={() => updateField("ob_type", opt.value)}
                          />
                          <span className="radio-dot" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="reserved-box col-span-full">
                  <div className="reserved-head">
                    <span className="reserved-title">
                      <span className="section-num">2(a)</span>
                      Name of Corporate or Group (If applicable)
                    </span>
                    <span className="reserved-badge">Blank &middot; Multiple Rows Reserved</span>
                  </div>
                  <p className="reserved-desc">
                    Multi-row corporate/group entries will be generated here once the child detail table is configured.
                  </p>
                </div>
              </div>
            </div>

            {/* Sections 3, 4, 5, 6: Addresses */}
            <div className="addresses-grid">
              {/* 3. Business Address */}
              <div className="address-subcard">
                <div className="section-header">
                  <h3 className="section-title">
                    <span className="section-num">3</span>
                    Business Address
                  </h3>
                </div>
                <div className="form-field">
                  <label htmlFor="id_bussiness_address" className="field-label">
                    <span>Address</span>
                    <span className="field-hint">Max 500</span>
                  </label>
                  <textarea
                    id="id_bussiness_address"
                    maxLength={500}
                    className="textarea-control"
                    value={form.bussiness_address}
                    onChange={(e) => updateField("bussiness_address", e.target.value)}
                    placeholder="Enter business address"
                  />
                </div>
                <div className="fields-grid-3">
                  <div className="form-field">
                    <label htmlFor="id_bussiness_email" className="field-label">
                      <span>Email</span>
                    </label>
                    <input
                      id="id_bussiness_email"
                      type="email"
                      maxLength={50}
                      className="input-control"
                      value={form.bussiness_email}
                      onChange={(e) => updateField("bussiness_email", e.target.value)}
                      placeholder="business@company.com"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_bussiness_phone" className="field-label">
                      <span>Phone</span>
                    </label>
                    <input
                      id="id_bussiness_phone"
                      type="text"
                      maxLength={15}
                      className="input-control"
                      value={form.bussiness_phone}
                      onChange={(e) => updateField("bussiness_phone", e.target.value)}
                      placeholder="+880..."
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_bussiness_fax" className="field-label">
                      <span>Fax</span>
                    </label>
                    <input
                      id="id_bussiness_fax"
                      type="text"
                      maxLength={50}
                      className="input-control"
                      value={form.bussiness_fax}
                      onChange={(e) => updateField("bussiness_fax", e.target.value)}
                      placeholder="Fax number"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Factory Address */}
              <div className="address-subcard">
                <div className="section-header">
                  <h3 className="section-title">
                    <span className="section-num">4</span>
                    Factory Address
                  </h3>
                </div>
                <div className="form-field">
                  <label htmlFor="id_factory_address" className="field-label">
                    <span>Address</span>
                    <span className="field-hint">Max 500</span>
                  </label>
                  <textarea
                    id="id_factory_address"
                    maxLength={500}
                    className="textarea-control"
                    value={form.factory_address}
                    onChange={(e) => updateField("factory_address", e.target.value)}
                    placeholder="Enter factory address"
                  />
                </div>
                <div className="fields-grid-3">
                  <div className="form-field">
                    <label htmlFor="id_factory_email" className="field-label">
                      <span>Email</span>
                    </label>
                    <input
                      id="id_factory_email"
                      type="email"
                      maxLength={50}
                      className="input-control"
                      value={form.factory_email}
                      onChange={(e) => updateField("factory_email", e.target.value)}
                      placeholder="factory@company.com"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_factory_phone" className="field-label">
                      <span>Phone</span>
                    </label>
                    <input
                      id="id_factory_phone"
                      type="text"
                      maxLength={15}
                      className="input-control"
                      value={form.factory_phone}
                      onChange={(e) => updateField("factory_phone", e.target.value)}
                      placeholder="+880..."
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_factory_fax" className="field-label">
                      <span>Fax</span>
                    </label>
                    <input
                      id="id_factory_fax"
                      type="text"
                      maxLength={50}
                      className="input-control"
                      value={form.factory_fax}
                      onChange={(e) => updateField("factory_fax", e.target.value)}
                      placeholder="Fax number"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Head Office Address (If Any) */}
              <div className="address-subcard">
                <div className="section-header">
                  <h3 className="section-title">
                    <span className="section-num">5</span>
                    Head Office Address (If Any)
                  </h3>
                </div>
                <div className="form-field">
                  <label htmlFor="id_headoffice_address" className="field-label">
                    <span>Address</span>
                    <span className="field-hint">Max 500</span>
                  </label>
                  <textarea
                    id="id_headoffice_address"
                    maxLength={500}
                    className="textarea-control"
                    value={form.headoffice_address}
                    onChange={(e) => updateField("headoffice_address", e.target.value)}
                    placeholder="Enter head office address"
                  />
                </div>
                <div className="fields-grid-3">
                  <div className="form-field">
                    <label htmlFor="id_headoffice_email" className="field-label">
                      <span>Email</span>
                    </label>
                    <input
                      id="id_headoffice_email"
                      type="email"
                      maxLength={50}
                      className="input-control"
                      value={form.headoffice_email}
                      onChange={(e) => updateField("headoffice_email", e.target.value)}
                      placeholder="hq@company.com"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_headoffice_phone" className="field-label">
                      <span>Phone</span>
                    </label>
                    <input
                      id="id_headoffice_phone"
                      type="text"
                      maxLength={15}
                      className="input-control"
                      value={form.headoffice_phone}
                      onChange={(e) => updateField("headoffice_phone", e.target.value)}
                      placeholder="+880..."
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_headoffice_fax" className="field-label">
                      <span>Fax</span>
                    </label>
                    <input
                      id="id_headoffice_fax"
                      type="text"
                      maxLength={15}
                      className="input-control"
                      value={form.headoffice_fax}
                      onChange={(e) => updateField("headoffice_fax", e.target.value)}
                      placeholder="Fax number"
                    />
                  </div>
                </div>
              </div>

              {/* 6. Permanent Address of Chairman / MD / Proprietor */}
              <div className="address-subcard">
                <div className="section-header">
                  <h3 className="section-title">
                    <span className="section-num">6</span>
                    Permanent Address of the Chairman / Managing Director / Proprietor
                  </h3>
                </div>
                <div className="form-field">
                  <label htmlFor="id_md_address" className="field-label">
                    <span>Address</span>
                    <span className="field-hint">Max 500</span>
                  </label>
                  <textarea
                    id="id_md_address"
                    maxLength={500}
                    className="textarea-control"
                    value={form.md_address}
                    onChange={(e) => updateField("md_address", e.target.value)}
                    placeholder="Enter permanent address"
                  />
                </div>
                <div className="fields-grid-3">
                  <div className="form-field">
                    <label htmlFor="id_md_email" className="field-label">
                      <span>Email</span>
                    </label>
                    <input
                      id="id_md_email"
                      type="email"
                      maxLength={50}
                      className="input-control"
                      value={form.md_email}
                      onChange={(e) => updateField("md_email", e.target.value)}
                      placeholder="md@company.com"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_md_phone" className="field-label">
                      <span>Phone</span>
                    </label>
                    <input
                      id="id_md_phone"
                      type="text"
                      maxLength={115}
                      className="input-control"
                      value={form.md_phone}
                      onChange={(e) => updateField("md_phone", e.target.value)}
                      placeholder="+880..."
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="id_md_fax" className="field-label">
                      <span>Fax</span>
                    </label>
                    <input
                      id="id_md_fax"
                      type="text"
                      maxLength={50}
                      className="input-control"
                      value={form.md_fax}
                      onChange={(e) => updateField("md_fax", e.target.value)}
                      placeholder="Fax number"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Sections 7, 8, 9: Blank / Multi-Row Reserved Blocks */}
            <div className="reserved-grid">
              <div className="reserved-box">
                <div className="reserved-head">
                  <span className="reserved-title">
                    <span className="section-num">7</span>
                    Bank Account No. of Company / Proprietor
                  </span>
                  <span className="reserved-badge">Blank &middot; Multi-Row</span>
                </div>
                <p className="reserved-desc">
                  Reserved for multiple bank account rows.
                </p>
              </div>

              <div className="reserved-box">
                <div className="reserved-head">
                  <span className="reserved-title">
                    <span className="section-num">8</span>
                    Subsidiary Units (If Any)
                  </span>
                  <span className="reserved-badge">Blank &middot; Multi-Row</span>
                </div>
                <p className="reserved-desc">
                  Reserved for multiple subsidiary unit rows.
                </p>
              </div>

              <div className="reserved-box">
                <div className="reserved-head">
                  <span className="reserved-title">
                    <span className="section-num">9</span>
                    Taxpayer Classification
                  </span>
                  <span className="reserved-badge">Blank &middot; Multi-Row</span>
                </div>
                <p className="reserved-desc">
                  Reserved for multiple taxpayer classification rows.
                </p>
              </div>
            </div>

            {/* Sections 10, 11, 12 & Opening Balance / Active Status */}
            <div className="form-section">
              <div className="section-header">
                <h3 className="section-title">
                  <span className="section-num">10–12</span>
                  Registration Details, Opening Balances &amp; Status
                </h3>
                <span className="section-subtitle">BIN, previous enlistment &amp; opening VAT/SD balances</span>
              </div>

              <div className="fields-grid-3">
                <div className="form-field">
                  <span className="field-label">
                    <span>10. Type of Registration</span>
                  </span>
                  <div className="radio-group" role="radiogroup" aria-label="Type of Registration">
                    {REGISTRATION_TYPE_OPTIONS.map((opt) => {
                      const checked = form.registration_type === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`radio-pill${checked ? " checked" : ""}`}
                        >
                          <input
                            type="radio"
                            name="registration_type"
                            value={opt.value}
                            checked={checked}
                            onChange={() => updateField("registration_type", opt.value)}
                          />
                          <span className="radio-dot" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="id_bin_no" className="field-label">
                    <span>11. BIN</span>
                    <span className="field-hint">Max 50</span>
                  </label>
                  <input
                    id="id_bin_no"
                    type="text"
                    maxLength={50}
                    className="input-control"
                    value={form.bin_no}
                    onChange={(e) => updateField("bin_no", e.target.value)}
                    placeholder="13-digit Business Identification Number"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_previous_enlistment_no" className="field-label">
                    <span>12. Previous Registration / Enlistment No (If Any)</span>
                  </label>
                  <input
                    id="id_previous_enlistment_no"
                    type="text"
                    maxLength={50}
                    className="input-control"
                    value={form.previous_enlistment_no}
                    onChange={(e) => updateField("previous_enlistment_no", e.target.value)}
                    placeholder="Previous BIN / Enlistment number"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_curr_ob_bal_vat" className="field-label">
                    <span>Opening Balance VAT</span>
                    <span className="field-hint">Numeric (৳)</span>
                  </label>
                  <input
                    id="id_curr_ob_bal_vat"
                    type="number"
                    step="0.01"
                    className="input-control"
                    value={form.curr_ob_bal_vat}
                    onChange={(e) => updateField("curr_ob_bal_vat", e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_curr_ob_bal_sd" className="field-label">
                    <span>Opening Balance SD</span>
                    <span className="field-hint">Numeric (৳)</span>
                  </label>
                  <input
                    id="id_curr_ob_bal_sd"
                    type="number"
                    step="0.01"
                    className="input-control"
                    value={form.curr_ob_bal_sd}
                    onChange={(e) => updateField("curr_ob_bal_sd", e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="id_curr_ob_bal_dt" className="field-label">
                    <span>Opening Balance Date</span>
                    <span className="field-hint">YYYY-MM-DD</span>
                  </label>
                  <input
                    id="id_curr_ob_bal_dt"
                    type="date"
                    className="input-control"
                    value={form.curr_ob_bal_dt}
                    onChange={(e) => updateField("curr_ob_bal_dt", e.target.value)}
                  />
                </div>
              </div>

              <div className="switch-row">
                <div className="switch-text">
                  <strong>Active Status</strong>
                  <span>Enable or deactivate this company profile in VMS_COMPANYINFO</span>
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
            </div>

            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={resetForm}>
                {editingId !== null ? "Cancel Edit" : "Clear Form"}
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                {saving
                  ? "Saving..."
                  : editingId !== null
                  ? "Update Company"
                  : "Save Company"}
              </button>
            </div>
          </form>
        </div>

        {/* Saved Companies Data Grid */}
        <div className="card datagrid-card">
          <div className="dg-header">
            <div className="dg-title-row">
              <div>
                <h3 className="card-title">Registered Companies</h3>
                <p className="card-subtitle">
                  Company #{user?.company_no ?? 1} &middot; Table: <code>VMS_COMPANYINFO</code>
                </p>
              </div>

              <div className="dg-filter-tabs" role="tablist" aria-label="Filter by status">
                <button
                  type="button"
                  className={`dg-tab${statusFilter === "all" ? " active" : ""}`}
                  onClick={() => setStatusFilter("all")}
                >
                  All <span className="dg-tab-count">{companies.length}</span>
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
                  placeholder="Search company name, BIN, area code, corporate no..."
                  aria-label="Search companies"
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
                        checked={visibleCols.bin}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, bin: e.target.checked }))
                        }
                      />
                      BIN
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.orgTax}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, orgTax: e.target.checked }))
                        }
                      />
                      Org / Tax / Business
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.registration}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, registration: e.target.checked }))
                        }
                      />
                      Registration
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.openingBal}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, openingBal: e.target.checked }))
                        }
                      />
                      Opening Balance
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

          {filteredCompanies.length > 0 ? (
            <div className="dg-table-wrap">
              <table className={`dg-table${compact ? " compact" : ""}`}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Organization / Individual</th>
                    {visibleCols.bin && <th>BIN</th>}
                    {visibleCols.orgTax && <th>Org / Tax / Business</th>}
                    {visibleCols.registration && <th>Registration</th>}
                    {visibleCols.openingBal && <th>Opening Bal (VAT / SD)</th>}
                    {visibleCols.status && <th>Status</th>}
                    {visibleCols.created && <th>Created</th>}
                    {visibleCols.updated && <th>Updated</th>}
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCompanies.map((c) => (
                    <tr
                      key={c.company_id}
                      className={editingId === c.company_id ? "is-editing" : undefined}
                    >
                      <td>
                        <span className="code-chip">#{c.company_id}</span>
                      </td>
                      <td>
                        <div className="name-cell">
                          <strong>{c.company_name}</strong>
                          <span className="name-sub">
                            {c.area_code ? `Area: ${c.area_code}` : ""}
                            {c.area_code && c.circel ? " · " : ""}
                            {c.circel ? `Circle: ${c.circel}` : ""}
                            {!c.area_code && !c.circel ? "—" : ""}
                          </span>
                          {editingId === c.company_id && (
                            <span className="editing-tag">Editing now</span>
                          )}
                        </div>
                      </td>
                      {visibleCols.bin && (
                        <td>
                          {c.bin_no ? (
                            <span className="code-chip">{c.bin_no}</span>
                          ) : (
                            <span>—</span>
                          )}
                        </td>
                      )}
                      {visibleCols.orgTax && (
                        <td>
                          <div className="name-cell">
                            <span>{c.organigation_type || "—"}</span>
                            <span className="name-sub">
                              {labelTaxType(c.tax_type)} &middot; {labelObType(c.ob_type)}
                            </span>
                          </div>
                        </td>
                      )}
                      {visibleCols.registration && <td>{c.registration_type || "—"}</td>}
                      {visibleCols.openingBal && (
                        <td>
                          <div className="name-cell">
                            <span>
                              VAT: {c.curr_ob_bal_vat ?? "0"} &middot; SD: {c.curr_ob_bal_sd ?? "0"}
                            </span>
                            <span className="name-sub">{c.curr_ob_bal_dt || "No date"}</span>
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
                            title="Edit company"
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
                            title="Delete company"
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
              {companies.length === 0
                ? "No company records yet. Fill out the Company Setup form above and click Save Company."
                : "No companies match your current search or status filter."}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default function CompanySetupPage() {
  return (
    <AppShell
      headerTitle="Company Setup"
      headerBreadcrumb="VAT Management / Form / Setup / Company Setup"
      activeMenuId="vat-company-setup"
    >
      <CompanySetupContent />
    </AppShell>
  );
}
