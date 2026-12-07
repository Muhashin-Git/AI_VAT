"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { apiFetch, ApiError } from "@/lib/api";
import type { MenuResponse, NavMenuItem, SessionUser } from "@/types/api";
import "@/styles/app-shell.css";

interface AppShellContextValue {
  user: SessionUser | null;
  currentDate: string;
  taxPeriod: string;
  showToast: (msg: string) => void;
}

const AppShellContext = createContext<AppShellContextValue>({
  user: null,
  currentDate: "",
  taxPeriod: "",
  showToast: () => {},
});

export function useAppShell() {
  return useContext(AppShellContext);
}

const THEMES = [
  {
    value: "emerald-navy",
    label: "Emerald Navy",
    desc: "Default corporate VAT theme",
    swatchA: "#0c1a33",
    swatchB: "#10b981",
  },
  {
    value: "dark-executive",
    label: "Dark Executive",
    desc: "Low-glare dark workspace",
    swatchA: "#0b1120",
    swatchB: "#34d399",
  },
  {
    value: "royal-indigo",
    label: "Royal Indigo",
    desc: "Modern FinTech indigo palette",
    swatchA: "#312e81",
    swatchB: "#6366f1",
  },
  {
    value: "classic-light",
    label: "Classic Light",
    desc: "Bright minimal light sidebar",
    swatchA: "#ffffff",
    swatchB: "#059669",
  },
] as const;

function collectAllBranchIds(items: NavMenuItem[]): string[] {
  const ids: string[] = [];
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      ids.push(item.id, ...collectAllBranchIds(item.children));
    }
  }
  return ids;
}

function findAncestorIds(items: NavMenuItem[], targetId: string, path: string[] = []): string[] | null {
  for (const item of items) {
    if (item.id === targetId) {
      return path;
    }
    if (item.children && item.children.length > 0) {
      const found = findAncestorIds(item.children, targetId, [...path, item.id]);
      if (found) return found;
    }
  }
  return null;
}

function filterMenu(items: NavMenuItem[], query: string): { filtered: NavMenuItem[]; expandedIds: string[] } {
  if (!query) return { filtered: items, expandedIds: [] };
  const q = query.toLowerCase();
  const expandedIds: string[] = [];

  function walk(nodes: NavMenuItem[]): NavMenuItem[] {
    const result: NavMenuItem[] = [];
    for (const node of nodes) {
      const selfMatches = node.title.toLowerCase().includes(q);
      const matchedChildren = node.children ? walk(node.children) : [];
      if (selfMatches || matchedChildren.length > 0) {
        if (matchedChildren.length > 0) {
          expandedIds.push(node.id);
        }
        result.push({
          ...node,
          children: node.children ? (matchedChildren.length > 0 ? matchedChildren : node.children) : undefined,
        });
      }
    }
    return result;
  }

  return { filtered: walk(items), expandedIds };
}

function Level1Icon({ icon }: { icon?: string }) {
  if (icon === "shield") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    );
  }
  if (icon === "receipt") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z" />
        <path d="M8 7h8" />
        <path d="M8 11h8" />
        <path d="M8 15h5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}

function MenuTree({
  items,
  level,
  expandedSet,
  activeMenuId,
  onToggle,
  onSelectVirtualLeaf,
  ancestors,
}: {
  items: NavMenuItem[];
  level: number;
  expandedSet: Set<string>;
  activeMenuId: string;
  onToggle: (id: string) => void;
  onSelectVirtualLeaf: (item: NavMenuItem, breadcrumb: string) => void;
  ancestors: string[];
}) {
  return (
    <ul className={`tree-list level-${level}`}>
      {items.map((item) => {
        const hasChildren = Boolean(item.children && item.children.length > 0);
        const isExpanded = expandedSet.has(item.id);
        const isActive = activeMenuId === item.id;
        const currentPath = [...ancestors, item.title];

        if (hasChildren) {
          return (
            <li key={item.id} className={`tree-item level-${item.level} has-children`}>
              <button
                type="button"
                className={`tree-toggle level-${item.level}`}
                aria-expanded={isExpanded}
                title={item.title}
                onClick={() => onToggle(item.id)}
              >
                {item.level === 1 ? (
                  <span className="tree-icon" aria-hidden="true">
                    <Level1Icon icon={item.icon} />
                  </span>
                ) : item.level === 2 ? (
                  <span className="tree-folder-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                    </svg>
                  </span>
                ) : (
                  <span className="tree-sub-dot" aria-hidden="true" />
                )}
                <span className="tree-label" title={item.title}>
                  {item.title}
                </span>
                <svg className="tree-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>

              {item.children && (
                <div
                  className={`tree-children${isExpanded ? " is-open" : ""}`}
                  aria-hidden={!isExpanded}
                >
                  <div className="tree-children-inner">
                    <MenuTree
                      items={item.children}
                      level={item.level + 1}
                      expandedSet={expandedSet}
                      activeMenuId={activeMenuId}
                      onToggle={onToggle}
                      onSelectVirtualLeaf={onSelectVirtualLeaf}
                      ancestors={currentPath}
                    />
                  </div>
                </div>
              )}
            </li>
          );
        }

        const leafIcon =
          item.level === 2 ? (
            <span className="tree-folder-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </span>
          ) : (
            <span className="tree-leaf-dot" aria-hidden="true" />
          );

        if (item.href) {
          return (
            <li key={item.id} className={`tree-item level-${item.level}`}>
              <Link
                href={item.href}
                className={`tree-leaf level-${item.level}${isActive ? " active" : ""}`}
                title={item.title}
              >
                {leafIcon}
                <span className="tree-label">{item.title}</span>
              </Link>
            </li>
          );
        }

        return (
          <li key={item.id} className={`tree-item level-${item.level}`}>
            <button
              type="button"
              className={`tree-leaf level-${item.level}${isActive ? " active" : ""}`}
              title={item.title}
              onClick={() => onSelectVirtualLeaf(item, currentPath.join(" / "))}
            >
              {leafIcon}
              <span className="tree-label">{item.title}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

interface AppShellProps {
  children: React.ReactNode;
  headerTitle: string;
  headerBreadcrumb?: string;
  activeMenuId?: string;
}

export function AppShell({
  children,
  headerTitle,
  headerBreadcrumb,
  activeMenuId = "dashboard",
}: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<SessionUser | null>(null);
  const [menu, setMenu] = useState<NavMenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [selectedVirtualId, setSelectedVirtualId] = useState<string | null>(null);
  const [dynamicTitle, setDynamicTitle] = useState<string | null>(null);
  const [dynamicBreadcrumb, setDynamicBreadcrumb] = useState<string | null>(null);

  const [theme, setTheme] = useState<string>("emerald-navy");
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);

  const [toastMsg, setToastMsg] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [currentDate, setCurrentDate] = useState("");
  const [taxPeriod, setTaxPeriod] = useState("");

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastVisible(false), 2600);
  }, []);

  useEffect(() => {
    const now = new Date();
    const formattedDate = now.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const formattedPeriod = now.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

    const savedCollapsed = localStorage.getItem("ai_vat_sidebar_collapsed") === "1";
    const savedTheme = localStorage.getItem("ai_vat_ui_template") || "emerald-navy";
    if (savedTheme === "emerald-navy") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
    queueMicrotask(() => {
      setCurrentDate(formattedDate);
      setTaxPeriod(formattedPeriod);
      setCollapsed(savedCollapsed);
      setTheme(savedTheme);
    });
  }, []);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (templateRef.current && !templateRef.current.contains(e.target as Node)) {
        setTemplateMenuOpen(false);
      }
    }
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch<MenuResponse>("/auth/menu")
      .then((res) => {
        if (!cancelled) {
          setUser(res.user);
          setMenu(res.menu);
          const ancestors = findAncestorIds(res.menu, activeMenuId);
          if (ancestors) {
            setExpandedIds(new Set(ancestors));
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 401) {
            router.replace("/login");
          } else {
            setLoading(false);
          }
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeMenuId, router]);

  function handleToggleSidebar() {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("ai_vat_sidebar_collapsed", next ? "1" : "0");
      return next;
    });
  }

  function handleToggleNode(id: string) {
    if (collapsed) {
      setCollapsed(false);
      localStorage.setItem("ai_vat_sidebar_collapsed", "0");
      setExpandedIds((prev) => new Set(prev).add(id));
      return;
    }
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleApplyTheme(themeValue: string, label: string) {
    setTheme(themeValue);
    if (themeValue === "emerald-navy") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", themeValue);
    }
    localStorage.setItem("ai_vat_ui_template", themeValue);
    setTemplateMenuOpen(false);
    showToast(`Template switched to ${label}`);
  }

  async function handleLogout() {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => null);
    router.replace("/login?signed_out=1");
  }

  const { filtered: visibleMenu, expandedIds: searchExpandedIds } = useMemo(
    () => filterMenu(menu, searchQuery.trim()),
    [menu, searchQuery]
  );

  const effectiveExpandedSet = useMemo(() => {
    if (searchQuery.trim()) {
      return new Set(searchExpandedIds);
    }
    return expandedIds;
  }, [expandedIds, searchExpandedIds, searchQuery]);

  if (loading) {
    return (
      <div className="app-loading-screen" role="status" aria-live="polite">
        <div className="app-loading-card">
          <div className="app-loading-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L3 7v6c0 5.25 3.83 10.16 9 11 5.17-.84 9-5.75 9-11V7l-9-5z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
          <span className="app-loading-label">Loading AI VAT Suite</span>
          <div className="app-loading-bar" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
    );
  }

  const effectiveActiveId = selectedVirtualId || activeMenuId;
  const effectiveTitle = dynamicTitle || headerTitle;
  const effectiveBreadcrumb =
    dynamicBreadcrumb || headerBreadcrumb || `AI VAT Management System · ${currentDate}`;

  return (
    <AppShellContext.Provider value={{ user, currentDate, taxPeriod, showToast }}>
      <div
        className={`app-shell${collapsed ? " sidebar-collapsed" : ""}${
          mobileOpen ? " mobile-nav-open" : ""
        }`}
      >
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />

        {/* Left Collapsible Navigation Sidebar */}
        <aside className="sidebar" aria-label="Main Navigation">
          <div className="sidebar-header">
            <Link href="/" className="brand-link">
              <div className="brand-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2L3 7v6c0 5.25 3.83 10.16 9 11 5.17-.84 9-5.75 9-11V7l-9-5z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
              <div className="brand-text">
                <span className="brand-name">AI VAT Suite</span>
                <span className="brand-sub">Tax &amp; Mushak ERP</span>
              </div>
            </Link>

            <button
              type="button"
              className="sidebar-toggle-btn"
              onClick={handleToggleSidebar}
              aria-label="Collapse navigation menu"
              title="Collapse / Expand sidebar"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          </div>

          <div className="sidebar-search-wrap">
            <div className="sidebar-search-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                className="sidebar-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search menu or Mushak..."
                aria-label="Search navigation menu"
              />
            </div>
            <div className="sidebar-tree-controls">
              <span>Navigation Tree</span>
              <div className="tree-ctrl-btns">
                <button
                  type="button"
                  className="tree-ctrl-btn"
                  onClick={() => setExpandedIds(new Set(collectAllBranchIds(menu)))}
                  title="Expand all menu levels"
                >
                  Expand
                </button>
                <button
                  type="button"
                  className="tree-ctrl-btn"
                  onClick={() => setExpandedIds(new Set())}
                  title="Collapse all menu levels"
                >
                  Collapse
                </button>
              </div>
            </div>
          </div>

          <nav className="sidebar-nav">
            <div className="nav-home-wrap">
              <Link
                href="/"
                className={`nav-link${pathname === "/" && !selectedVirtualId ? " active" : ""}`}
                onClick={() => {
                  setSelectedVirtualId(null);
                  setDynamicTitle(null);
                  setDynamicBreadcrumb(null);
                  setMobileOpen(false);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="9" rx="1" />
                  <rect x="14" y="3" width="7" height="5" rx="1" />
                  <rect x="14" y="12" width="7" height="9" rx="1" />
                  <rect x="3" y="16" width="7" height="5" rx="1" />
                </svg>
                <span className="nav-label">Dashboard</span>
              </Link>
            </div>

            {visibleMenu.length > 0 ? (
              <MenuTree
                items={visibleMenu}
                level={1}
                expandedSet={effectiveExpandedSet}
                activeMenuId={effectiveActiveId}
                onToggle={handleToggleNode}
                onSelectVirtualLeaf={(item, breadcrumb) => {
                  setSelectedVirtualId(item.id);
                  setDynamicTitle(item.title);
                  setDynamicBreadcrumb(breadcrumb);
                  setMobileOpen(false);
                  showToast(`Opened: ${item.title}`);
                }}
                ancestors={[]}
              />
            ) : (
              <div className="tree-empty">No matching menu items found.</div>
            )}
          </nav>

          <div className="sidebar-footer">
            <div className="sidebar-status">
              <div className="status-dot" aria-hidden="true" />
              <span>PostgreSQL Connected &middot; Co #{user?.company_no ?? 1}</span>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="main-wrapper">
          <header className="topbar">
            <div className="topbar-left">
              <button
                type="button"
                className="mobile-menu-btn"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label="Open navigation"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>

              <div className="page-title-block">
                <h1>{effectiveTitle}</h1>
                <div className="page-breadcrumb">{effectiveBreadcrumb}</div>
              </div>
            </div>

            <div className="topbar-meta">
              <span className="meta-chip branch" title="Active Branch">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 21h18" />
                  <path d="M5 21V7l8-4v18" />
                  <path d="M19 21V11l-6-4" />
                </svg>
                {user?.branch_name}
              </span>
              <span className="meta-chip period" title="Active Tax Period">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                Tax Period: {taxPeriod}
              </span>
            </div>

            <div className="topbar-right">
              <div
                ref={templateRef}
                className={`template-switcher${templateMenuOpen ? " open" : ""}`}
              >
                <button
                  type="button"
                  className="template-btn"
                  aria-haspopup="true"
                  aria-expanded={templateMenuOpen}
                  title="Change Dashboard Template"
                  onClick={() => setTemplateMenuOpen((prev) => !prev)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                    <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                    <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                    <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
                  </svg>
                  <span>Template</span>
                </button>

                <div className="template-menu" role="menu">
                  <div className="template-menu-title">Choose UI Template</div>
                  {THEMES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      className={`template-option${theme === t.value ? " active" : ""}`}
                      role="menuitem"
                      onClick={() => handleApplyTheme(t.value, t.label)}
                    >
                      <span className="swatch-pair">
                        <i style={{ background: t.swatchA }} />
                        <i style={{ background: t.swatchB }} />
                      </span>
                      <span className="template-option-meta">
                        <span>{t.label}</span>
                        <small>{t.desc}</small>
                      </span>
                      <svg className="template-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="user-chip"
                title={`Employee #${user?.employee_no} (${user?.user_name})`}
              >
                <div className="user-avatar">
                  {(user?.full_name || user?.user_name || "U").slice(0, 2)}
                </div>
                <div className="user-info">
                  <span className="user-name">{user?.full_name}</span>
                  <span className="user-sub">
                    ID #{user?.employee_no} &middot; {user?.user_name}
                  </span>
                </div>
              </div>

              <button type="button" className="btn-logout" onClick={handleLogout}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Sign Out</span>
              </button>
            </div>
          </header>

          <main className="content">{children}</main>
        </div>
      </div>

      <div className={`toast${toastVisible ? " show" : ""}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </AppShellContext.Provider>
  );
}
