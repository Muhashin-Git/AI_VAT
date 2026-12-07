"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AppShell, useAppShell } from "@/components/AppShell";
import { apiFetch, ApiError } from "@/lib/api";
import type { UserGroup } from "@/types/api";
import "./user-groups.css";

type SortKey = "group_no" | "group_slno" | "group_name" | "active_status" | "entry_timestamp";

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

function UserGroupsContent() {
  const { user, showToast } = useAppShell();
  const [groups, setGroups] = useState<UserGroup[]>([]);
  const [editingGroupNo, setEditingGroupNo] = useState<number | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupSlno, setGroupSlno] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [activeStatus, setActiveStatus] = useState(true);
  const [flash, setFlash] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Data Grid state
  const [statusFilter, setStatusFilter] = useState<"all" | "1" | "0">("all");
  const [query, setQuery] = useState("");
  const [compact, setCompact] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    slno: true,
    desc: true,
    created: true,
    updated: false,
  });
  const colPickerRef = useRef<HTMLDivElement>(null);

  const loadGroups = useCallback(async () => {
    try {
      const data = await apiFetch<UserGroup[]>("/users/groups");
      setGroups(data);
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to load user groups.",
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch<UserGroup[]>("/users/groups")
      .then((data) => {
        if (!cancelled) setGroups(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setFlash({
            type: "error",
            text: err instanceof ApiError ? err.message : "Failed to load user groups.",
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

  function resetForm() {
    setEditingGroupNo(null);
    setGroupName("");
    setGroupSlno("");
    setGroupDescription("");
    setActiveStatus(true);
  }

  function startEdit(group: UserGroup) {
    setEditingGroupNo(group.group_no);
    setGroupName(group.group_name ?? "");
    setGroupSlno(group.group_slno !== null ? String(group.group_slno) : "");
    setGroupDescription(group.group_description ?? "");
    setActiveStatus(group.active_status === 1);
    setFlash(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFlash(null);

    if (!groupName.trim()) {
      setFlash({ type: "error", text: "Please enter a group name." });
      return;
    }

    const parsedSlno = groupSlno.trim() ? Number(groupSlno.trim()) : null;
    if (parsedSlno !== null && (!Number.isInteger(parsedSlno) || parsedSlno < -32768 || parsedSlno > 32767)) {
      setFlash({ type: "error", text: "Group SL No must be a whole number between -32768 and 32767." });
      return;
    }

    setSaving(true);
    const payload = {
      group_name: groupName.trim(),
      group_slno: parsedSlno,
      group_description: groupDescription.trim() || null,
      active_status: activeStatus,
    };

    try {
      if (editingGroupNo === null) {
        const created = await apiFetch<UserGroup>("/users/groups", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFlash({
          type: "success",
          text: `Group '${created.group_name}' (Group No #${created.group_no}) created successfully.`,
        });
      } else {
        const updated = await apiFetch<UserGroup>(`/users/groups/${editingGroupNo}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setFlash({
          type: "success",
          text: `Group '${updated.group_name}' (Group No #${updated.group_no}) updated successfully.`,
        });
      }
      resetForm();
      await loadGroups();
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to save group.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(group: UserGroup) {
    if (!window.confirm(`Delete group ${group.group_name ?? `#${group.group_no}`}?`)) {
      return;
    }
    setFlash(null);
    try {
      await apiFetch<void>(`/users/groups/${group.group_no}`, { method: "DELETE" });
      setFlash({ type: "success", text: `Group '${group.group_name}' deleted successfully.` });
      if (editingGroupNo === group.group_no) resetForm();
      await loadGroups();
    } catch (err) {
      setFlash({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to delete group.",
      });
    }
  }

  const activeCount = useMemo(
    () => groups.filter((g) => g.active_status === 1).length,
    [groups]
  );
  const inactiveCount = groups.length - activeCount;

  const filteredSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = groups.filter((g) => {
      if (statusFilter === "1" && g.active_status !== 1) return false;
      if (statusFilter === "0" && g.active_status === 1) return false;
      if (!q) return true;
      const hay = `${g.group_no} ${g.group_slno ?? ""} ${g.group_name ?? ""} ${g.group_description ?? ""}`.toLowerCase();
      return hay.includes(q);
    });

    if (sortKey) {
      const dir = sortDir === "asc" ? 1 : -1;
      list = [...list].sort((a, b) => {
        if (sortKey === "group_no" || sortKey === "group_slno" || sortKey === "active_status") {
          const va = (a[sortKey] ?? 999999) as number;
          const vb = (b[sortKey] ?? 999999) as number;
          return (va - vb) * dir;
        }
        const sa = String(a[sortKey] ?? "");
        const sb = String(b[sortKey] ?? "");
        return sa.localeCompare(sb, undefined, { numeric: true, sensitivity: "base" }) * dir;
      });
    }
    return list;
  }, [groups, query, sortDir, sortKey, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, filteredSorted.length);
  const pageRows = filteredSorted.slice(startIdx, endIdx);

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
      "GROUP_NO",
      "GROUP_SLNO",
      "GROUP_NAME",
      "GROUP_DESCRIPTION",
      "ACTIVE_STATUS",
      "ENTRY_TIMESTAMP",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.join(",")];
    filteredSorted.forEach((g) => {
      lines.push(
        [
          g.group_no,
          g.group_slno ?? "",
          g.group_name ?? "",
          g.group_description ?? "",
          g.active_status === 1 ? "Active" : "Inactive",
          g.entry_timestamp ?? "",
        ]
          .map(esc)
          .join(",")
      );
    });
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sc_usergroupmst_groups.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredSorted.length} group(s) to CSV`);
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

      <section className="group-workspace">
        {/* Left: Create / Modify Group Form */}
        <div className="card form-card">
          <div className="card-top-stripe" aria-hidden="true">
            <span className="stripe-green" />
            <span className="stripe-crimson" />
          </div>
          <div className="card-head">
            <div>
              <h2 className="card-title">
                {editingGroupNo !== null ? "Modify User Group" : "Create New Group"}
              </h2>
              <p className="card-subtitle">
                Table: <code>SC_USERGROUPMST</code>
              </p>
            </div>
            <span className="pk-badge" title="Primary Key: GROUP_NO">
              GROUP_NO:
              <strong>{editingGroupNo !== null ? `#${editingGroupNo}` : "Auto"}</strong>
            </span>
          </div>

          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            <div className="form-field">
              <label htmlFor="id_group_name" className="field-label">
                <span>
                  Group Name<span className="req">*</span>
                </span>
                <span className="field-hint">Max 100 chars</span>
              </label>
              <input
                type="text"
                id="id_group_name"
                maxLength={100}
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. VAT Administrators"
                className="input-control"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="id_group_slno" className="field-label">
                <span>Group SL No</span>
                <span className="field-hint">Numeric sequence</span>
              </label>
              <input
                type="text"
                id="id_group_slno"
                inputMode="numeric"
                value={groupSlno}
                onChange={(e) => setGroupSlno(e.target.value)}
                placeholder="e.g. 1"
                className="input-control"
              />
            </div>

            <div className="form-field">
              <label htmlFor="id_group_description" className="field-label">
                <span>Group Description</span>
                <span className="field-hint">Max 500 chars</span>
              </label>
              <textarea
                id="id_group_description"
                maxLength={500}
                rows={4}
                value={groupDescription}
                onChange={(e) => setGroupDescription(e.target.value)}
                placeholder="Describe group access scope and responsibilities..."
                className="textarea-control"
              />
            </div>

            <div className="switch-row">
              <div className="switch-text">
                <strong>Active Status</strong>
                <span>Enable or disable this user group</span>
              </div>
              <label className="switch-control" htmlFor="id_active_status">
                <input
                  type="checkbox"
                  id="id_active_status"
                  checked={activeStatus}
                  onChange={(e) => setActiveStatus(e.target.checked)}
                />
                <span className="switch-track" aria-hidden="true" />
                <span className="switch-state-label">
                  {activeStatus ? "Active" : "Inactive"}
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
                  : editingGroupNo !== null
                  ? "Update Group"
                  : "Save Group"}
              </button>

              {editingGroupNo !== null ? (
                <button type="button" className="btn-secondary" onClick={resetForm}>
                  Cancel
                </button>
              ) : (
                <button type="button" className="btn-secondary" onClick={resetForm}>
                  Clear
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Advanced Modern Data Grid */}
        <div className="card datagrid-card">
          <div className="dg-header">
            <div className="dg-title-row">
              <div>
                <h3 className="card-title">User Groups List</h3>
                <p className="card-subtitle">
                  Company #{user?.company_no ?? 1} &middot; Interactive Data Grid
                </p>
              </div>

              <div className="dg-filter-tabs" role="tablist" aria-label="Filter by status">
                <button
                  type="button"
                  className={`dg-tab${statusFilter === "all" ? " active" : ""}`}
                  onClick={() => {
                    setStatusFilter("all");
                    setPage(1);
                  }}
                >
                  All <span className="dg-tab-count">{groups.length}</span>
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
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search group no, name, SL no, description..."
                  aria-label="Search user groups"
                />
                {query && (
                  <button
                    type="button"
                    className="dg-search-clear"
                    onClick={() => {
                      setQuery("");
                      setPage(1);
                    }}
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
                  title="Toggle compact density"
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
                        checked={visibleCols.slno}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, slno: e.target.checked }))
                        }
                      />
                      SL No
                    </label>
                    <label className="dg-col-option">
                      <input
                        type="checkbox"
                        checked={visibleCols.desc}
                        onChange={(e) =>
                          setVisibleCols((c) => ({ ...c, desc: e.target.checked }))
                        }
                      />
                      Description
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

          {groups.length > 0 ? (
            <>
              <div className="dg-table-wrap">
                <table className={`dg-table${compact ? " compact" : ""}`}>
                  <thead>
                    <tr>
                      <th
                        className={`sortable${sortKey === "group_no" ? ` sort-${sortDir}` : ""}`}
                        onClick={() => handleSort("group_no")}
                      >
                        <span className="th-inner">
                          Group No
                          <svg className="sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="18 15 12 9 6 15" />
                          </svg>
                        </span>
                      </th>
                      {visibleCols.slno && (
                        <th
                          className={`sortable${sortKey === "group_slno" ? ` sort-${sortDir}` : ""}`}
                          onClick={() => handleSort("group_slno")}
                        >
                          <span className="th-inner">
                            SL No
                            <svg className="sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="18 15 12 9 6 15" />
                            </svg>
                          </span>
                        </th>
                      )}
                      <th
                        className={`sortable${sortKey === "group_name" ? ` sort-${sortDir}` : ""}`}
                        onClick={() => handleSort("group_name")}
                      >
                        <span className="th-inner">
                          Group Name
                          <svg className="sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="18 15 12 9 6 15" />
                          </svg>
                        </span>
                      </th>
                      {visibleCols.desc && <th>Description</th>}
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
                    {pageRows.map((grp) => (
                      <tr
                        key={grp.group_no}
                        className={editingGroupNo === grp.group_no ? "is-editing" : undefined}
                      >
                        <td>
                          <span className="code-chip">#{grp.group_no}</span>
                        </td>
                        {visibleCols.slno && (
                          <td>
                            {grp.group_slno !== null ? (
                              <span className="code-chip">{grp.group_slno}</span>
                            ) : (
                              <span style={{ color: "var(--text-muted)" }}>&mdash;</span>
                            )}
                          </td>
                        )}
                        <td>
                          <div className="group-name-cell">
                            <strong>{grp.group_name}</strong>
                            {editingGroupNo === grp.group_no && (
                              <span className="editing-tag">Editing now</span>
                            )}
                          </div>
                        </td>
                        {visibleCols.desc && (
                          <td className="desc-cell" title={grp.group_description ?? ""}>
                            {grp.group_description
                              ? grp.group_description.length > 65
                                ? `${grp.group_description.slice(0, 65)}…`
                                : grp.group_description
                              : "—"}
                          </td>
                        )}
                        <td>
                          {grp.active_status === 1 ? (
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
                        {visibleCols.created && (
                          <td className="ts-cell">{formatTimestamp(grp.entry_timestamp)}</td>
                        )}
                        {visibleCols.updated && (
                          <td className="ts-cell">{formatTimestamp(grp.update_timestamp)}</td>
                        )}
                        <td style={{ textAlign: "right" }}>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn-icon-sm"
                              onClick={() => startEdit(grp)}
                              title="Edit group"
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
                              onClick={() => handleDelete(grp)}
                              title="Delete group"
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

              {filteredSorted.length === 0 && (
                <div className="dg-no-match">
                  <p style={{ marginBottom: "0.75rem" }}>
                    No user groups match your current search or status filter.
                  </p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setQuery("");
                      setStatusFilter("all");
                      setPage(1);
                    }}
                  >
                    Reset Filters
                  </button>
                </div>
              )}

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
                  {filteredSorted.length === 0
                    ? "Showing 0 of 0 groups"
                    : `Showing ${startIdx + 1}–${endIdx} of ${filteredSorted.length} group${
                        filteredSorted.length === 1 ? "" : "s"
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
            <div className="dg-empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <div>No user groups created yet. Use the form on the left to add your first group.</div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default function UserGroupsPage() {
  return (
    <AppShell
      headerTitle="Create / Modify Group"
      headerBreadcrumb="Security and Access control / Form / Setup / Create/Modify Group"
      activeMenuId="sec-create-group"
    >
      <UserGroupsContent />
    </AppShell>
  );
}
