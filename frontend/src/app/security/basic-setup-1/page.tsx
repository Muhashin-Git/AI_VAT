"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AppShell, useAppShell } from "@/components/AppShell";
import { apiFetch, ApiError } from "@/lib/api";
import type { LookupChd, LookupMst } from "@/types/api";
import "./basic-setup-1.css";

type ChildSortKey = "sl_no" | "lookupchd_no" | "chd_name" | "chd_code" | "active_status";

const FLAG_PRESETS = [
  { code: "U", label: "U · User" },
  { code: "S", label: "S · System" },
  { code: "G", label: "G · General" },
];

const VALUE_TYPE_PRESETS = [
  { code: "C", label: "C - Character / Text" },
  { code: "N", label: "N - Numeric" },
  { code: "P", label: "P - Percentage" },
  { code: "D", label: "D - Date" },
];

function formatNum(val: string | number | null): string {
  if (val === null || val === undefined || val === "") return "—";
  const n = Number(val);
  if (Number.isNaN(n)) return String(val);
  return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
}

function BasicSetupOneContent() {
  const { user, showToast } = useAppShell();

  // Master state (SC_LOOKUPMST)
  const [masters, setMasters] = useState<LookupMst[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(true);
  const [selectedLookupNo, setSelectedLookupNo] = useState<number | null>(null);
  const [masterFormOpen, setMasterFormOpen] = useState(false);
  const [editingMasterNo, setEditingMasterNo] = useState<number | null>(null);
  const [mstName, setMstName] = useState("");
  const [mstFlag, setMstFlag] = useState("U");
  const [mstDesc, setMstDesc] = useState("");
  const [mstActive, setMstActive] = useState(true);
  const [savingMaster, setSavingMaster] = useState(false);

  // Master filter/search
  const [mstQuery, setMstQuery] = useState("");
  const [mstStatusFilter, setMstStatusFilter] = useState<"all" | "1" | "0">("all");

  // Child state (SC_LOOKUPCHD)
  const [children, setChildren] = useState<LookupChd[]>([]);
  const [loadingChildren, setLoadingChildren] = useState(false);
  const [editingChildNo, setEditingChildNo] = useState<number | null>(null);
  const [chdName, setChdName] = useState("");
  const [chdCode, setChdCode] = useState("");
  const [chdSlNo, setChdSlNo] = useState("");
  const [chdMinVal, setChdMinVal] = useState("");
  const [chdMaxVal, setChdMaxVal] = useState("");
  const [chdFlg, setChdFlg] = useState("");
  const [chdValueType, setChdValueType] = useState("");
  const [chdDesc, setChdDesc] = useState("");
  const [chdActive, setChdActive] = useState(true);
  const [savingChild, setSavingChild] = useState(false);

  // Child grid filter/sort/pagination
  const [chdQuery, setChdQuery] = useState("");
  const [chdStatusFilter, setChdStatusFilter] = useState<"all" | "1" | "0">("all");
  const [chdSortKey, setChdSortKey] = useState<ChildSortKey>("sl_no");
  const [chdSortDir, setChdSortDir] = useState<"asc" | "desc">("asc");
  const [chdPage, setChdPage] = useState(1);
  const [chdPageSize] = useState(10);

  // Feedback
  const [flash, setFlash] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const childNameInputRef = useRef<HTMLInputElement>(null);
  const masterNameInputRef = useRef<HTMLInputElement>(null);

  const selectedMaster = useMemo(
    () => masters.find((m) => m.lookup_no === selectedLookupNo) ?? null,
    [masters, selectedLookupNo]
  );

  const nextSuggestedSlNo = useMemo(() => {
    const numericSls = children
      .map((c) => c.sl_no)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    return numericSls.length > 0 ? Math.max(...numericSls) + 1 : 1;
  }, [children]);

  const loadMasters = useCallback(async (preserveSelection = true) => {
    setLoadingMasters(true);
    try {
      const data = await apiFetch<LookupMst[]>("/lookups");
      setMasters(data);
      if (data.length === 0) {
        setMasterFormOpen(true);
        setSelectedLookupNo(null);
      } else if (!preserveSelection) {
        setSelectedLookupNo(data[0].lookup_no);
      } else {
        setSelectedLookupNo((prev) => {
          if (prev !== null && data.some((m) => m.lookup_no === prev)) return prev;
          return data[0].lookup_no;
        });
      }
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to load master lookups.",
      });
    } finally {
      setLoadingMasters(false);
    }
  }, []);

  const loadChildren = useCallback(async (lookupNo: number) => {
    setLoadingChildren(true);
    try {
      const data = await apiFetch<LookupChd[]>(`/lookups/${lookupNo}/children`);
      setChildren(data);
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to load child records.",
      });
      setChildren([]);
    } finally {
      setLoadingChildren(false);
    }
  }, []);

  useEffect(() => {
    loadMasters(false);
  }, [loadMasters]);

  useEffect(() => {
    if (selectedLookupNo !== null) {
      loadChildren(selectedLookupNo);
      setEditingChildNo(null);
      setChdPage(1);
    } else {
      setChildren([]);
    }
  }, [selectedLookupNo, loadChildren]);

  function resetMasterForm() {
    setEditingMasterNo(null);
    setMstName("");
    setMstFlag("U");
    setMstDesc("");
    setMstActive(true);
  }

  function openNewMasterForm() {
    resetMasterForm();
    setMasterFormOpen(true);
    setFlash(null);
    setTimeout(() => masterNameInputRef.current?.focus(), 40);
  }

  function startEditMaster(master: LookupMst) {
    setEditingMasterNo(master.lookup_no);
    setMstName(master.lookup_name);
    setMstFlag((master.lookup_flag || "U").trim());
    setMstDesc(master.description ?? "");
    setMstActive(master.active_status === 1);
    setMasterFormOpen(true);
    setFlash(null);
    setTimeout(() => masterNameInputRef.current?.focus(), 40);
  }

  function resetChildForm(suggestedSl?: number) {
    setEditingChildNo(null);
    setChdName("");
    setChdCode("");
    setChdSlNo(suggestedSl !== undefined ? String(suggestedSl) : "");
    setChdMinVal("");
    setChdMaxVal("");
    setChdFlg("");
    setChdValueType("");
    setChdDesc("");
    setChdActive(true);
  }

  function startEditChild(child: LookupChd) {
    setEditingChildNo(child.lookupchd_no);
    setChdName(child.chd_name);
    setChdCode(child.chd_code ?? "");
    setChdSlNo(child.sl_no !== null ? String(child.sl_no) : "");
    setChdMinVal(child.minval !== null && child.minval !== undefined ? String(child.minval) : "");
    setChdMaxVal(child.maxval !== null && child.maxval !== undefined ? String(child.maxval) : "");
    setChdFlg(child.chd_flg ?? "");
    setChdValueType(child.value_type ?? "");
    setChdDesc(child.description ?? "");
    setChdActive(child.active_status === 1);
    setFlash(null);
    childNameInputRef.current?.focus();
  }

  async function handleMasterSubmit(e: FormEvent) {
    e.preventDefault();
    setFlash(null);

    const trimmedName = mstName.trim();
    const trimmedFlag = mstFlag.trim().toUpperCase();

    if (!trimmedName) {
      setFlash({ type: "error", text: "Master Lookup Name is required." });
      return;
    }
    if (!trimmedFlag || trimmedFlag.length > 2) {
      setFlash({ type: "error", text: "Lookup Flag must be 1 or 2 characters (e.g. U, S, G)." });
      return;
    }

    setSavingMaster(true);
    const payload = {
      lookup_name: trimmedName,
      lookup_flag: trimmedFlag,
      description: mstDesc.trim() || null,
      active_status: mstActive,
    };

    try {
      if (editingMasterNo === null) {
        const created = await apiFetch<LookupMst>("/lookups", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        await loadMasters(true);
        setSelectedLookupNo(created.lookup_no);
        resetMasterForm();
        setMasterFormOpen(false);
        resetChildForm(1);
        setFlash({
          type: "success",
          text: `Master '${created.lookup_name}' (#${created.lookup_no}) saved! Step 2: Now add child records in SC_LOOKUPCHD.`,
        });
        showToast(`Master #${created.lookup_no} created`);
        setTimeout(() => childNameInputRef.current?.focus(), 120);
      } else {
        const updated = await apiFetch<LookupMst>(`/lookups/${editingMasterNo}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        await loadMasters(true);
        setSelectedLookupNo(updated.lookup_no);
        resetMasterForm();
        setMasterFormOpen(false);
        setFlash({
          type: "success",
          text: `Master '${updated.lookup_name}' (#${updated.lookup_no}) updated successfully.`,
        });
        showToast(`Master #${updated.lookup_no} updated`);
      }
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to save master lookup.",
      });
    } finally {
      setSavingMaster(false);
    }
  }

  async function handleDeleteMaster(master: LookupMst) {
    const childWarn =
      master.child_count > 0
        ? ` This will also delete ${master.child_count} linked child record(s).`
        : "";
    if (!window.confirm(`Delete Master '${master.lookup_name}' (#${master.lookup_no})?${childWarn}`)) {
      return;
    }
    setFlash(null);
    try {
      await apiFetch<void>(`/lookups/${master.lookup_no}`, { method: "DELETE" });
      if (editingMasterNo === master.lookup_no) {
        resetMasterForm();
        setMasterFormOpen(false);
      }
      if (selectedLookupNo === master.lookup_no) {
        setSelectedLookupNo(null);
      }
      await loadMasters(true);
      setFlash({
        type: "success",
        text: `Master '${master.lookup_name}' (#${master.lookup_no}) deleted.`,
      });
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to delete master lookup.",
      });
    }
  }

  async function handleChildSubmit(e: FormEvent) {
    e.preventDefault();
    if (selectedLookupNo === null) {
      setFlash({ type: "error", text: "Please create or select a Master Lookup first." });
      return;
    }
    setFlash(null);

    const trimmedName = chdName.trim();
    if (!trimmedName) {
      setFlash({ type: "error", text: "Child Name is required." });
      return;
    }

    const parsedSl = chdSlNo.trim() !== "" ? Number(chdSlNo.trim()) : null;
    if (parsedSl !== null && (!Number.isInteger(parsedSl) || parsedSl < 0)) {
      setFlash({ type: "error", text: "SL No must be a non-negative whole number." });
      return;
    }

    const parsedMin = chdMinVal.trim() !== "" ? Number(chdMinVal.trim()) : null;
    if (parsedMin !== null && Number.isNaN(parsedMin)) {
      setFlash({ type: "error", text: "Min Value must be a valid number." });
      return;
    }

    const parsedMax = chdMaxVal.trim() !== "" ? Number(chdMaxVal.trim()) : null;
    if (parsedMax !== null && Number.isNaN(parsedMax)) {
      setFlash({ type: "error", text: "Max Value must be a valid number." });
      return;
    }

    if (parsedMin !== null && parsedMax !== null && parsedMin > parsedMax) {
      setFlash({ type: "error", text: "Min Value cannot be greater than Max Value." });
      return;
    }

    setSavingChild(true);
    const payload = {
      chd_name: trimmedName,
      chd_code: chdCode.trim() || null,
      sl_no: parsedSl,
      minval: parsedMin,
      maxval: parsedMax,
      chd_flg: chdFlg.trim().toUpperCase() || null,
      value_type: chdValueType.trim().toUpperCase() || null,
      description: chdDesc.trim() || null,
      active_status: chdActive,
    };

    try {
      if (editingChildNo === null) {
        const created = await apiFetch<LookupChd>(`/lookups/${selectedLookupNo}/children`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        await Promise.all([loadChildren(selectedLookupNo), loadMasters(true)]);
        const nextSl = (created.sl_no ?? nextSuggestedSlNo) + 1;
        resetChildForm(nextSl);
        setFlash({
          type: "success",
          text: `Child '${created.chd_name}' (#${created.lookupchd_no}) added to ${selectedMaster?.lookup_name ?? `Master #${selectedLookupNo}`}.`,
        });
        showToast("Child record added");
        childNameInputRef.current?.focus();
      } else {
        const updated = await apiFetch<LookupChd>(
          `/lookups/${selectedLookupNo}/children/${editingChildNo}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
        await Promise.all([loadChildren(selectedLookupNo), loadMasters(true)]);
        resetChildForm();
        setFlash({
          type: "success",
          text: `Child '${updated.chd_name}' (#${updated.lookupchd_no}) updated successfully.`,
        });
        showToast("Child record updated");
      }
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to save child record.",
      });
    } finally {
      setSavingChild(false);
    }
  }

  async function handleDeleteChild(child: LookupChd) {
    if (selectedLookupNo === null) return;
    if (!window.confirm(`Delete child '${child.chd_name}' (#${child.lookupchd_no})?`)) {
      return;
    }
    setFlash(null);
    try {
      await apiFetch<void>(`/lookups/${selectedLookupNo}/children/${child.lookupchd_no}`, {
        method: "DELETE",
      });
      if (editingChildNo === child.lookupchd_no) resetChildForm();
      await Promise.all([loadChildren(selectedLookupNo), loadMasters(true)]);
      setFlash({
        type: "success",
        text: `Child '${child.chd_name}' deleted.`,
      });
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to delete child record.",
      });
    }
  }

  // Computed Master Stats & Filtered List
  const activeMasterCount = useMemo(
    () => masters.filter((m) => m.active_status === 1).length,
    [masters]
  );

  const totalAllChildren = useMemo(
    () => masters.reduce((sum, m) => sum + (m.child_count || 0), 0),
    [masters]
  );

  const filteredMasters = useMemo(() => {
    const q = mstQuery.trim().toLowerCase();
    return masters.filter((m) => {
      if (mstStatusFilter === "1" && m.active_status !== 1) return false;
      if (mstStatusFilter === "0" && m.active_status === 1) return false;
      if (!q) return true;
      const hay = `${m.lookup_no} ${m.lookup_name} ${m.lookup_flag} ${m.description ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [masters, mstQuery, mstStatusFilter]);

  // Computed Child Stats, Filter, Sort, Pagination
  const activeChildCount = useMemo(
    () => children.filter((c) => c.active_status === 1).length,
    [children]
  );

  const filteredChildren = useMemo(() => {
    const q = chdQuery.trim().toLowerCase();
    let list = children.filter((c) => {
      if (chdStatusFilter === "1" && c.active_status !== 1) return false;
      if (chdStatusFilter === "0" && c.active_status === 1) return false;
      if (!q) return true;
      const hay = `${c.lookupchd_no} ${c.sl_no ?? ""} ${c.chd_name} ${c.chd_code ?? ""} ${c.chd_flg ?? ""} ${c.value_type ?? ""} ${c.description ?? ""}`.toLowerCase();
      return hay.includes(q);
    });

    const dir = chdSortDir === "asc" ? 1 : -1;
    list = [...list].sort((a, b) => {
      if (chdSortKey === "sl_no" || chdSortKey === "lookupchd_no" || chdSortKey === "active_status") {
        const va = (a[chdSortKey] ?? 999999) as number;
        const vb = (b[chdSortKey] ?? 999999) as number;
        return (va - vb) * dir;
      }
      const sa = String(a[chdSortKey] ?? "");
      const sb = String(b[chdSortKey] ?? "");
      return sa.localeCompare(sb, undefined, { numeric: true, sensitivity: "base" }) * dir;
    });
    return list;
  }, [children, chdQuery, chdSortDir, chdSortKey, chdStatusFilter]);

  const totalChdPages = Math.max(1, Math.ceil(filteredChildren.length / chdPageSize));
  const safeChdPage = Math.min(chdPage, totalChdPages);
  const pagedChildren = filteredChildren.slice(
    (safeChdPage - 1) * chdPageSize,
    safeChdPage * chdPageSize
  );

  function handleChildSort(key: ChildSortKey) {
    if (chdSortKey === key) {
      setChdSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setChdSortKey(key);
      setChdSortDir("asc");
    }
    setChdPage(1);
  }

  function handleExportChildrenCsv() {
    if (!selectedMaster) return;
    const headers = [
      "LOOKUP_NO",
      "LOOKUP_NAME",
      "LOOKUPCHD_NO",
      "SL_NO",
      "CHD_CODE",
      "CHD_NAME",
      "MINVAL",
      "MAXVAL",
      "CHD_FLG",
      "VALUE_TYPE",
      "DESCRIPTION",
      "ACTIVE_STATUS",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.join(",")];
    filteredChildren.forEach((c) => {
      lines.push(
        [
          selectedMaster.lookup_no,
          selectedMaster.lookup_name,
          c.lookupchd_no,
          c.sl_no ?? "",
          c.chd_code ?? "",
          c.chd_name,
          c.minval ?? "",
          c.maxval ?? "",
          c.chd_flg ?? "",
          c.value_type ?? "",
          c.description ?? "",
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
    a.download = `sc_lookupchd_master_${selectedMaster.lookup_no}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredChildren.length} child row(s) to CSV`);
  }

  return (
    <div className="lookup-page">
      {/* 2-Step Guided Workflow & Summary Strip */}
      <div className="workflow-strip">
        <div className="workflow-steps">
          <div className={`wf-step${selectedMaster === null || masterFormOpen ? " active" : " done"}`}>
            <span className="wf-badge">{selectedMaster !== null && !masterFormOpen ? "✓" : "1"}</span>
            <span>Master Setup</span>
            <code>SC_LOOKUPMST</code>
          </div>
          <span className="wf-arrow" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </span>
          <div className={`wf-step${selectedMaster !== null && !masterFormOpen ? " active" : ""}`}>
            <span className="wf-badge">2</span>
            <span>
              Child Details{selectedMaster ? `: ${selectedMaster.lookup_name}` : ""}
            </span>
            <code>SC_LOOKUPCHD</code>
          </div>
        </div>

        <div className="workflow-metrics">
          <span className="wf-metric-pill">
            Masters: <strong>{masters.length}</strong> ({activeMasterCount} active)
          </span>
          <span className="wf-metric-pill">
            Total Child Items: <strong>{totalAllChildren}</strong>
          </span>
          <span className="wf-metric-pill">
            Company <strong>#{user?.company_no ?? 1}</strong>
          </span>
        </div>
      </div>

      {/* Flash Message */}
      {flash && (
        <div className={`lookup-flash ${flash.type}`} role="status">
          <span>{flash.text}</span>
          <button
            type="button"
            className="flash-close"
            aria-label="Dismiss message"
            onClick={() => setFlash(null)}
          >
            &times;
          </button>
        </div>
      )}

      {/* Main 2-Pane Master-Detail Workspace */}
      <section className="md-workspace">
        {/* LEFT PANE: MASTER TABLE (SC_LOOKUPMST) */}
        <div className="md-card">
          <div className="md-top-stripe" aria-hidden="true">
            <span className="stripe-green" />
            <span className="stripe-crimson" />
          </div>
          <div className="md-card-body">
            <div className="md-card-head">
              <div>
                <h2 className="md-title">1. Master Lookups</h2>
                <p className="md-subtitle">
                  Table: <code>SC_LOOKUPMST</code>
                </p>
              </div>
              <button
                type="button"
                className="md-btn-primary md-btn-sm"
                onClick={openNewMasterForm}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                New Master
              </button>
            </div>

            {/* Collapsible Master Create / Edit Form */}
            {masterFormOpen && (
              <form className="master-form-box" onSubmit={handleMasterSubmit} noValidate>
                <div className="master-form-head">
                  <span className="master-form-title">
                    {editingMasterNo !== null
                      ? `Edit Master #${editingMasterNo}`
                      : "Create New Master"}
                  </span>
                  <span className="pk-pill">
                    LOOKUP_NO: <strong>{editingMasterNo !== null ? `#${editingMasterNo}` : "Auto"}</strong>
                  </span>
                </div>

                <div className="field-group">
                  <label htmlFor="id_lookup_name" className="field-label">
                    <span>
                      Lookup Name<span className="req">*</span>
                    </span>
                    <span className="field-hint">Max 100 chars</span>
                  </label>
                  <input
                    ref={masterNameInputRef}
                    id="id_lookup_name"
                    type="text"
                    maxLength={100}
                    value={mstName}
                    onChange={(e) => setMstName(e.target.value)}
                    placeholder="e.g. Unit of Measure, VAT Category"
                    className="md-input"
                    required
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="id_lookup_flag" className="field-label">
                    <span>
                      Lookup Flag<span className="req">*</span>
                    </span>
                    <span className="field-hint">CHAR(2)</span>
                  </label>
                  <div className="flag-row">
                    <input
                      id="id_lookup_flag"
                      type="text"
                      maxLength={2}
                      value={mstFlag}
                      onChange={(e) => setMstFlag(e.target.value.toUpperCase())}
                      placeholder="U"
                      className="md-input flag-input"
                      required
                    />
                    <div className="flag-chips">
                      {FLAG_PRESETS.map((preset) => (
                        <button
                          key={preset.code}
                          type="button"
                          className={`flag-chip${mstFlag.trim().toUpperCase() === preset.code ? " active" : ""}`}
                          onClick={() => setMstFlag(preset.code)}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="id_mst_desc" className="field-label">
                    <span>Description</span>
                    <span className="field-hint">Max 500 chars</span>
                  </label>
                  <textarea
                    id="id_mst_desc"
                    maxLength={500}
                    rows={2}
                    value={mstDesc}
                    onChange={(e) => setMstDesc(e.target.value)}
                    placeholder="Purpose or module scope of this lookup group..."
                    className="md-textarea"
                  />
                </div>

                <div className="switch-row">
                  <div className="switch-text">
                    <strong>Active Status</strong>
                    <span>Available for forms &amp; dropdowns</span>
                  </div>
                  <label className="switch-control" htmlFor="id_mst_active">
                    <input
                      id="id_mst_active"
                      type="checkbox"
                      checked={mstActive}
                      onChange={(e) => setMstActive(e.target.checked)}
                    />
                    <span className="switch-track" aria-hidden="true" />
                    <span className="switch-state-label">
                      {mstActive ? "Active" : "Inactive"}
                    </span>
                  </label>
                </div>

                <div className="btn-row">
                  <button type="submit" className="md-btn-primary" disabled={savingMaster}>
                    {savingMaster
                      ? "Saving..."
                      : editingMasterNo !== null
                      ? "Update Master"
                      : "Save Master & Add Children"}
                  </button>
                  <button
                    type="button"
                    className="md-btn-secondary"
                    onClick={() => {
                      resetMasterForm();
                      if (masters.length > 0) setMasterFormOpen(false);
                    }}
                  >
                    {masters.length > 0 ? "Cancel" : "Clear"}
                  </button>
                </div>
              </form>
            )}

            {/* Master Search & Status Tabs */}
            <div className="filter-bar">
              <div className="search-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  value={mstQuery}
                  onChange={(e) => setMstQuery(e.target.value)}
                  placeholder="Search master by name, flag, or ID..."
                  className="search-input"
                />
              </div>

              <div className="tab-group" role="tablist" aria-label="Filter masters">
                <button
                  type="button"
                  className={`tab-btn${mstStatusFilter === "all" ? " active" : ""}`}
                  onClick={() => setMstStatusFilter("all")}
                >
                  All <span className="tab-count">{masters.length}</span>
                </button>
                <button
                  type="button"
                  className={`tab-btn${mstStatusFilter === "1" ? " active" : ""}`}
                  onClick={() => setMstStatusFilter("1")}
                >
                  Active <span className="tab-count">{activeMasterCount}</span>
                </button>
                <button
                  type="button"
                  className={`tab-btn${mstStatusFilter === "0" ? " active" : ""}`}
                  onClick={() => setMstStatusFilter("0")}
                >
                  Inactive <span className="tab-count">{masters.length - activeMasterCount}</span>
                </button>
              </div>
            </div>

            {/* Selectable Master List */}
            {loadingMasters ? (
              <div className="empty-panel">
                <p>Loading master lookups...</p>
              </div>
            ) : filteredMasters.length > 0 ? (
              <div className="master-list">
                {filteredMasters.map((m) => {
                  const isSelected = m.lookup_no === selectedLookupNo;
                  return (
                    <div
                      key={m.lookup_no}
                      role="button"
                      tabIndex={0}
                      className={`master-item${isSelected ? " selected" : ""}`}
                      onClick={() => setSelectedLookupNo(m.lookup_no)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedLookupNo(m.lookup_no);
                        }
                      }}
                    >
                      <div className="master-item-top">
                        <span className="master-item-name" title={m.lookup_name}>
                          {m.lookup_name}
                        </span>
                        <div
                          className="row-icon-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit Master"
                            onClick={() => startEditMaster(m)}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Delete Master"
                            onClick={() => handleDeleteMaster(m)}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                              <path d="M10 11v6" />
                              <path d="M14 11v6" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {m.description && (
                        <div className="master-item-desc">{m.description}</div>
                      )}

                      <div className="master-item-meta">
                        <div className="meta-badges">
                          <span className="mini-badge">#{m.lookup_no}</span>
                          <span className="mini-badge flag">Flag: {m.lookup_flag}</span>
                          <span className="mini-badge count">
                            {m.child_count} {m.child_count === 1 ? "child" : "children"}
                          </span>
                        </div>
                        <span className={`status-pill ${m.active_status === 1 ? "active" : "inactive"}`}>
                          <span className="status-dot" />
                          {m.active_status === 1 ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-panel">
                <p>
                  {masters.length === 0
                    ? "No master lookups yet. Create your first master above to get started."
                    : "No master lookups match your search filter."}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: CHILD DETAILS WORKSPACE (SC_LOOKUPCHD) */}
        <div className="detail-stack">
          {selectedMaster ? (
            <>
              {/* Selected Master Context Header */}
              <div className="selected-master-banner">
                <div className="selected-master-info">
                  <div className="selected-master-eyebrow">
                    <span>Selected Master #{selectedMaster.lookup_no}</span>
                    <span>&middot;</span>
                    <span>Flag: {selectedMaster.lookup_flag}</span>
                    <span
                      className={`status-pill ${
                        selectedMaster.active_status === 1 ? "active" : "inactive"
                      }`}
                    >
                      <span className="status-dot" />
                      {selectedMaster.active_status === 1 ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <h2 className="selected-master-title">{selectedMaster.lookup_name}</h2>
                  {selectedMaster.description && (
                    <p className="selected-master-desc">{selectedMaster.description}</p>
                  )}
                </div>

                <div className="btn-row">
                  <button
                    type="button"
                    className="md-btn-secondary md-btn-sm"
                    onClick={() => startEditMaster(selectedMaster)}
                  >
                    Edit Master
                  </button>
                  <button
                    type="button"
                    className="md-btn-primary md-btn-sm"
                    onClick={() => {
                      resetChildForm(nextSuggestedSlNo);
                      childNameInputRef.current?.focus();
                    }}
                  >
                    + Add Child
                  </button>
                </div>
              </div>

              {/* Step 2: Child Entry / Modify Form */}
              <div className="md-card">
                <div className="md-card-body">
                  <div className="md-card-head">
                    <div>
                      <h3 className="md-title">
                        {editingChildNo !== null
                          ? `2. Modify Child Record #${editingChildNo}`
                          : "2. Add Child Record"}
                      </h3>
                      <p className="md-subtitle">
                        Table: <code>SC_LOOKUPCHD</code> &middot; Linked to{" "}
                        <code>LOOKUP_NO = {selectedMaster.lookup_no}</code>
                      </p>
                    </div>
                    <span className="pk-pill">
                      LOOKUPCHD_NO:{" "}
                      <strong>{editingChildNo !== null ? `#${editingChildNo}` : "Auto"}</strong>
                    </span>
                  </div>

                  <form className="child-form-grid" onSubmit={handleChildSubmit} noValidate>
                    <div className="field-group col-span-6">
                      <label htmlFor="id_chd_name" className="field-label">
                        <span>
                          Child Name<span className="req">*</span>
                        </span>
                        <span className="field-hint">Max 300 chars</span>
                      </label>
                      <input
                        ref={childNameInputRef}
                        id="id_chd_name"
                        type="text"
                        maxLength={300}
                        value={chdName}
                        onChange={(e) => setChdName(e.target.value)}
                        placeholder="e.g. Kilogram, Standard 15% VAT"
                        className="md-input"
                        required
                      />
                    </div>

                    <div className="field-group col-span-3">
                      <label htmlFor="id_chd_code" className="field-label">
                        <span>Child Code</span>
                        <span className="field-hint">Max 50</span>
                      </label>
                      <input
                        id="id_chd_code"
                        type="text"
                        maxLength={50}
                        value={chdCode}
                        onChange={(e) => setChdCode(e.target.value)}
                        placeholder="e.g. KG, VAT15"
                        className="md-input"
                      />
                    </div>

                    <div className="field-group col-span-3">
                      <label htmlFor="id_sl_no" className="field-label">
                        <span>SL No</span>
                        <span className="field-hint">Next: {nextSuggestedSlNo}</span>
                      </label>
                      <input
                        id="id_sl_no"
                        type="number"
                        min={0}
                        step={1}
                        value={chdSlNo}
                        onChange={(e) => setChdSlNo(e.target.value)}
                        placeholder={String(nextSuggestedSlNo)}
                        className="md-input"
                      />
                    </div>

                    <div className="field-group col-span-3">
                      <label htmlFor="id_minval" className="field-label">
                        <span>Min Value</span>
                        <span className="field-hint">Numeric</span>
                      </label>
                      <input
                        id="id_minval"
                        type="number"
                        step="any"
                        value={chdMinVal}
                        onChange={(e) => setChdMinVal(e.target.value)}
                        placeholder="0"
                        className="md-input"
                      />
                    </div>

                    <div className="field-group col-span-3">
                      <label htmlFor="id_maxval" className="field-label">
                        <span>Max Value</span>
                        <span className="field-hint">Numeric</span>
                      </label>
                      <input
                        id="id_maxval"
                        type="number"
                        step="any"
                        value={chdMaxVal}
                        onChange={(e) => setChdMaxVal(e.target.value)}
                        placeholder="100"
                        className="md-input"
                      />
                    </div>

                    <div className="field-group col-span-3">
                      <label htmlFor="id_chd_flg" className="field-label">
                        <span>Child Flag</span>
                        <span className="field-hint">Max 2 chars</span>
                      </label>
                      <input
                        id="id_chd_flg"
                        type="text"
                        maxLength={2}
                        value={chdFlg}
                        onChange={(e) => setChdFlg(e.target.value.toUpperCase())}
                        placeholder="e.g. Y"
                        className="md-input"
                      />
                    </div>

                    <div className="field-group col-span-3">
                      <label htmlFor="id_value_type" className="field-label">
                        <span>Value Type</span>
                        <span className="field-hint">Max 2 chars</span>
                      </label>
                      <input
                        id="id_value_type"
                        type="text"
                        list="lookup-value-types"
                        maxLength={2}
                        value={chdValueType}
                        onChange={(e) => setChdValueType(e.target.value.toUpperCase())}
                        placeholder="C / N / P / D"
                        className="md-input"
                      />
                      <datalist id="lookup-value-types">
                        {VALUE_TYPE_PRESETS.map((v) => (
                          <option key={v.code} value={v.code}>
                            {v.label}
                          </option>
                        ))}
                      </datalist>
                    </div>

                    <div className="field-group col-span-8">
                      <label htmlFor="id_chd_desc" className="field-label">
                        <span>Description</span>
                        <span className="field-hint">Max 300 chars</span>
                      </label>
                      <input
                        id="id_chd_desc"
                        type="text"
                        maxLength={300}
                        value={chdDesc}
                        onChange={(e) => setChdDesc(e.target.value)}
                        placeholder="Optional notes or remarks for this lookup value..."
                        className="md-input"
                      />
                    </div>

                    <div className="field-group col-span-4" style={{ justifyContent: "flex-end" }}>
                      <div className="switch-row">
                        <div className="switch-text">
                          <strong>Active</strong>
                          <span>Row status</span>
                        </div>
                        <label className="switch-control" htmlFor="id_chd_active">
                          <input
                            id="id_chd_active"
                            type="checkbox"
                            checked={chdActive}
                            onChange={(e) => setChdActive(e.target.checked)}
                          />
                          <span className="switch-track" aria-hidden="true" />
                          <span className="switch-state-label">
                            {chdActive ? "Active" : "Inactive"}
                          </span>
                        </label>
                      </div>
                    </div>

                    <div className="btn-row col-span-12">
                      <button type="submit" className="md-btn-primary" disabled={savingChild}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                          <polyline points="17 21 17 13 7 13 7 21" />
                          <polyline points="7 3 7 8 15 8" />
                        </svg>
                        {savingChild
                          ? "Saving..."
                          : editingChildNo !== null
                          ? "Update Child"
                          : "Save Child"}
                      </button>
                      <button
                        type="button"
                        className="md-btn-secondary"
                        onClick={() => resetChildForm()}
                      >
                        {editingChildNo !== null ? "Cancel Edit" : "Clear"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Child Records Interactive Data Grid */}
              <div className="md-card">
                <div className="md-card-body">
                  <div className="md-card-head">
                    <div>
                      <h3 className="md-title">Child Details Grid</h3>
                      <p className="md-subtitle">
                        {children.length} record(s) under <strong>{selectedMaster.lookup_name}</strong>
                      </p>
                    </div>

                    <div className="tab-group" role="tablist" aria-label="Filter child rows">
                      <button
                        type="button"
                        className={`tab-btn${chdStatusFilter === "all" ? " active" : ""}`}
                        onClick={() => {
                          setChdStatusFilter("all");
                          setChdPage(1);
                        }}
                      >
                        All <span className="tab-count">{children.length}</span>
                      </button>
                      <button
                        type="button"
                        className={`tab-btn${chdStatusFilter === "1" ? " active" : ""}`}
                        onClick={() => {
                          setChdStatusFilter("1");
                          setChdPage(1);
                        }}
                      >
                        Active <span className="tab-count">{activeChildCount}</span>
                      </button>
                      <button
                        type="button"
                        className={`tab-btn${chdStatusFilter === "0" ? " active" : ""}`}
                        onClick={() => {
                          setChdStatusFilter("0");
                          setChdPage(1);
                        }}
                      >
                        Inactive{" "}
                        <span className="tab-count">{children.length - activeChildCount}</span>
                      </button>
                    </div>
                  </div>

                  <div className="dg-toolbar">
                    <div className="dg-toolbar-left">
                      <div className="search-wrap" style={{ flex: 1 }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                          type="text"
                          value={chdQuery}
                          onChange={(e) => {
                            setChdQuery(e.target.value);
                            setChdPage(1);
                          }}
                          placeholder="Search child name, code, flag, description..."
                          className="search-input"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      className="md-btn-secondary md-btn-sm"
                      disabled={filteredChildren.length === 0}
                      onClick={handleExportChildrenCsv}
                    >
                      Export CSV
                    </button>
                  </div>

                  {loadingChildren ? (
                    <div className="empty-panel">
                      <p>Loading child records...</p>
                    </div>
                  ) : pagedChildren.length > 0 ? (
                    <>
                      <div className="dg-table-wrap">
                        <table className="dg-table">
                          <thead>
                            <tr>
                              <th className="sortable" onClick={() => handleChildSort("sl_no")}>
                                SL {chdSortKey === "sl_no" ? (chdSortDir === "asc" ? "↑" : "↓") : ""}
                              </th>
                              <th className="sortable" onClick={() => handleChildSort("chd_code")}>
                                Code{" "}
                                {chdSortKey === "chd_code" ? (chdSortDir === "asc" ? "↑" : "↓") : ""}
                              </th>
                              <th className="sortable" onClick={() => handleChildSort("chd_name")}>
                                Child Name{" "}
                                {chdSortKey === "chd_name" ? (chdSortDir === "asc" ? "↑" : "↓") : ""}
                              </th>
                              <th>Min / Max</th>
                              <th>Flag / Type</th>
                              <th
                                className="sortable"
                                onClick={() => handleChildSort("active_status")}
                              >
                                Status{" "}
                                {chdSortKey === "active_status"
                                  ? chdSortDir === "asc"
                                    ? "↑"
                                    : "↓"
                                  : ""}
                              </th>
                              <th style={{ textAlign: "right" }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pagedChildren.map((c) => (
                              <tr
                                key={c.lookupchd_no}
                                className={editingChildNo === c.lookupchd_no ? "editing-row" : ""}
                              >
                                <td>{c.sl_no ?? "—"}</td>
                                <td>
                                  {c.chd_code ? (
                                    <span className="code-chip">{c.chd_code}</span>
                                  ) : (
                                    "—"
                                  )}
                                </td>
                                <td>
                                  <div className="cell-primary">{c.chd_name}</div>
                                  {c.description && <div className="cell-sub">{c.description}</div>}
                                </td>
                                <td>
                                  {c.minval !== null || c.maxval !== null
                                    ? `${formatNum(c.minval)} – ${formatNum(c.maxval)}`
                                    : "—"}
                                </td>
                                <td>
                                  {c.chd_flg || c.value_type ? (
                                    <div className="meta-badges">
                                      {c.chd_flg && <span className="mini-badge">{c.chd_flg}</span>}
                                      {c.value_type && (
                                        <span className="mini-badge flag">{c.value_type}</span>
                                      )}
                                    </div>
                                  ) : (
                                    "—"
                                  )}
                                </td>
                                <td>
                                  <span
                                    className={`status-pill ${
                                      c.active_status === 1 ? "active" : "inactive"
                                    }`}
                                  >
                                    <span className="status-dot" />
                                    {c.active_status === 1 ? "Active" : "Inactive"}
                                  </span>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <div className="row-icon-actions">
                                    <button
                                      type="button"
                                      className="icon-btn"
                                      title="Edit Child"
                                      onClick={() => startEditChild(c)}
                                    >
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                      </svg>
                                    </button>
                                    <button
                                      type="button"
                                      className="icon-btn danger"
                                      title="Delete Child"
                                      onClick={() => handleDeleteChild(c)}
                                    >
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                        <path d="M10 11v6" />
                                        <path d="M14 11v6" />
                                      </svg>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="dg-footer">
                        <span>
                          Showing {(safeChdPage - 1) * chdPageSize + 1}–
                          {Math.min(safeChdPage * chdPageSize, filteredChildren.length)} of{" "}
                          {filteredChildren.length} child record(s)
                        </span>
                        <div className="dg-pages">
                          <button
                            type="button"
                            className="dg-page-btn"
                            disabled={safeChdPage <= 1}
                            onClick={() => setChdPage(safeChdPage - 1)}
                          >
                            Prev
                          </button>
                          {Array.from({ length: totalChdPages }, (_, i) => i + 1).map((p) => (
                            <button
                              key={p}
                              type="button"
                              className={`dg-page-btn${p === safeChdPage ? " active" : ""}`}
                              onClick={() => setChdPage(p)}
                            >
                              {p}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="dg-page-btn"
                            disabled={safeChdPage >= totalChdPages}
                            onClick={() => setChdPage(safeChdPage + 1)}
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="empty-panel">
                      <p>
                        {children.length === 0
                          ? `No child records added under "${selectedMaster.lookup_name}" yet. Use the form above to add your first child row.`
                          : "No child records match your search filter."}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="md-card">
              <div className="empty-panel">
                <div className="empty-icon-circle">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                    <path d="M6.5 10v4.5a3 3 0 0 0 3 3H14" />
                  </svg>
                </div>
                <h3>Step 1: Add or Select a Master Lookup</h3>
                <p>
                  Create a master record in <code>SC_LOOKUPMST</code> on the left first. Once
                  saved, it will automatically open here so you can add and manage all its child
                  details in <code>SC_LOOKUPCHD</code>.
                </p>
                <button
                  type="button"
                  className="md-btn-primary"
                  onClick={openNewMasterForm}
                >
                  + Create First Master Lookup
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function BasicSetupOnePage() {
  return (
    <AppShell
      headerTitle="Basic Setup (1) — Lookup Master & Details"
      headerBreadcrumb="Security and Access control / Form / Setup / Basic Setup (1)"
      activeMenuId="sec-basic-1"
    >
      <BasicSetupOneContent />
    </AppShell>
  );
}
