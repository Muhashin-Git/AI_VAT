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

type ThemeMode = "bengal-emerald" | "light";

function getUserInitials(fullName?: string, userName?: string): string {
  const source = (fullName || userName || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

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

  const [theme, setTheme] = useState<ThemeMode>("bengal-emerald");
  const [signingOut, setSigningOut] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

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
    const rawSavedTheme = localStorage.getItem("ai_vat_ui_template");
    const savedTheme: ThemeMode =
      rawSavedTheme === "light" || rawSavedTheme === "classic-light"
        ? "light"
        : "bengal-emerald";
    if (savedTheme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    localStorage.setItem("ai_vat_ui_template", savedTheme);
    queueMicrotask(() => {
      setCurrentDate(formattedDate);
      setTaxPeriod(formattedPeriod);
      setCollapsed(savedCollapsed);
      setTheme(savedTheme);
    });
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

  useEffect(() => {
    if (!profileMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileMenuOpen]);

  function handleSetTheme(nextTheme: ThemeMode) {
    if (nextTheme === theme) return;
    setTheme(nextTheme);
    if (nextTheme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    localStorage.setItem("ai_vat_ui_template", nextTheme);
    showToast(
      nextTheme === "light"
        ? "Switched to Light Mode"
        : "Switched to Bengal Emerald"
    );
  }

  function handleToggleTheme() {
    handleSetTheme(theme === "light" ? "bengal-emerald" : "light");
  }

  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    try {
      await apiFetch("/auth/logout", {
        method: "POST",
        signal: controller.signal,
      });
    } catch {
      // Always redirect to login even if the logout request times out or fails
    } finally {
      clearTimeout(timeoutId);
      window.location.replace("/login?signed_out=1");
    }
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
        <div className="app-vat-canvas" aria-hidden="true">
          <div className="app-vat-artwork" />
          <div className="app-vat-vignette" />
          <div className="app-vat-watermark-taka">৳</div>
          <div className="app-vat-orb app-vat-orb-emerald" />
          <div className="app-vat-orb app-vat-orb-crimson" />
        </div>
        <div className="app-loading-card">
          <div className="app-loading-emblem" aria-hidden="true">
            <svg viewBox="0 0 28 28" fill="none">
              <path
                d="M14 2.5L4.5 7.2V13.8C4.5 19.6 8.55 24.85 14 26C19.45 24.85 23.5 19.6 23.5 13.8V7.2L14 2.5Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M10.2 14.3L12.8 16.9L18.2 11.4"
                stroke="#A7F3D0"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="brand-bd-dot" />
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
    dynamicBreadcrumb || headerBreadcrumb || `AI VAT Suite · ${currentDate}`;

  return (
    <AppShellContext.Provider value={{ user, currentDate, taxPeriod, showToast }}>
      <div
        className={`app-shell${collapsed ? " sidebar-collapsed" : ""}${
          mobileOpen ? " mobile-nav-open" : ""
        }`}
      >
        <div className="app-vat-canvas" aria-hidden="true">
          <div className="app-vat-artwork" />
          <div className="app-vat-vignette" />
          <div className="app-vat-watermark-taka">৳</div>
          <div className="app-vat-orb app-vat-orb-emerald" />
          <div className="app-vat-orb app-vat-orb-crimson" />
        </div>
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
                <svg viewBox="0 0 28 28" fill="none">
                  <path
                    d="M14 2.5L4.5 7.2V13.8C4.5 19.6 8.55 24.85 14 26C19.45 24.85 23.5 19.6 23.5 13.8V7.2L14 2.5Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M10.2 14.3L12.8 16.9L18.2 11.4"
                    stroke="#A7F3D0"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="brand-bd-dot" />
              </div>
              <div className="brand-text">
                <span className="brand-name">AI VAT Suite</span>
                <span className="brand-sub">Bangladesh Mushak ERP</span>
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
            <button
              type="button"
              className={`sidebar-signout-btn${signingOut ? " is-loading" : ""}`}
              onClick={handleLogout}
              disabled={signingOut}
              title={signingOut ? "Signing out..." : "Sign Out"}
              aria-label={signingOut ? "Signing out" : "Sign Out"}
            >
              <span className="signout-top-accent" aria-hidden="true" />

              <span className="signout-icon-wrap" aria-hidden="true">
                {signingOut ? (
                  <span className="signout-spinner" />
                ) : (
                  <svg
                    className="signout-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline className="signout-arrow" points="16 17 21 12 16 7" />
                    <line className="signout-arrow" x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                )}
              </span>

              <span className="signout-text">
                <span className="signout-label">
                  {signingOut ? "Signing Out..." : "Sign Out"}
                </span>
              </span>

              <span className="signout-arrow-pill" aria-hidden="true">
                <svg
                  className="signout-chevron"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="13 6 19 12 13 18" />
                </svg>
              </span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="main-wrapper">
          <header className="topbar">
            <div className="topbar-accent" aria-hidden="true">
              <span className="topbar-accent-green" />
              <span className="topbar-accent-crimson" />
            </div>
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

            <div className="topbar-utility-bar">
              <div
                className="branch-pill"
                title={user?.branch_name || "Active Branch"}
              >
                <span className="branch-icon-tile" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 21h18" />
                    <path d="M5 21V7l8-4v18" />
                    <path d="M19 21V11l-6-4" />
                  </svg>
                  <span className="branch-live-dot" />
                </span>
                <span className="branch-copy">
                  <span className="branch-kicker">Active Branch</span>
                  <span className="branch-name">{user?.branch_name}</span>
                </span>
              </div>

              <span className="topbar-sep branch-sep" aria-hidden="true" />

              <div
                className="theme-segmented"
                role="group"
                aria-label="Appearance theme"
              >
                <span
                  className={`theme-seg-thumb${theme === "light" ? " is-light" : ""}`}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  className={`theme-seg-btn${theme === "bengal-emerald" ? " is-active" : ""}`}
                  aria-pressed={theme === "bengal-emerald"}
                  aria-label="Bengal Emerald Mode"
                  onClick={() => handleSetTheme("bengal-emerald")}
                  title="Bengal Emerald Mode"
                >
                  <svg
                    className="theme-seg-icon moon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className={`theme-seg-btn${theme === "light" ? " is-active" : ""}`}
                  aria-pressed={theme === "light"}
                  aria-label="Light Mode"
                  onClick={() => handleSetTheme("light")}
                  title="Light Mode"
                >
                  <svg
                    className="theme-seg-icon sun"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <line x1="12" y1="2" x2="12" y2="4.5" />
                    <line x1="12" y1="19.5" x2="12" y2="22" />
                    <line x1="4.93" y1="4.93" x2="6.7" y2="6.7" />
                    <line x1="17.3" y1="17.3" x2="19.07" y2="19.07" />
                    <line x1="2" y1="12" x2="4.5" y2="12" />
                    <line x1="19.5" y1="12" x2="22" y2="12" />
                    <line x1="4.93" y1="19.07" x2="6.7" y2="17.3" />
                    <line x1="17.3" y1="6.7" x2="19.07" y2="4.93" />
                  </svg>
                </button>
              </div>

              <span className="topbar-sep" aria-hidden="true" />

              <div className="user-menu-wrap" ref={profileMenuRef}>
                <button
                  type="button"
                  className={`user-profile-trigger${profileMenuOpen ? " is-open" : ""}`}
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  title={`${user?.full_name || "User"} (ID #${user?.employee_no} · ${user?.user_name})`}
                >
                  <span className="user-avatar-box" aria-hidden="true">
                    {getUserInitials(user?.full_name, user?.user_name)}
                    <span className="user-presence-dot" />
                  </span>
                  <span className="user-info">
                    <span className="user-name">{user?.full_name}</span>
                    <span className="user-sub-row">
                      <span className="user-id-tag">#{user?.employee_no}</span>
                      <span className="user-handle">{user?.user_name}</span>
                    </span>
                  </span>
                  <svg
                    className="user-chevron"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {profileMenuOpen && (
                  <div className="user-popover" role="menu" aria-label="Account menu">
                    <div className="user-popover-stripe" aria-hidden="true">
                      <span className="stripe-green" />
                      <span className="stripe-crimson" />
                    </div>

                    <div className="user-popover-head">
                      <div className="user-popover-avatar" aria-hidden="true">
                        {getUserInitials(user?.full_name, user?.user_name)}
                      </div>
                      <div className="user-popover-identity">
                        <div className="user-popover-name">{user?.full_name}</div>
                        <div className="user-popover-handle">@{user?.user_name}</div>
                      </div>
                      <span className="user-popover-status">Active</span>
                    </div>

                    <div className="user-popover-grid">
                      <div className="user-popover-stat">
                        <span>Employee ID</span>
                        <strong>#{user?.employee_no}</strong>
                      </div>
                      <div className="user-popover-stat">
                        <span>Company</span>
                        <strong>Co #{user?.company_no ?? 1}</strong>
                      </div>
                      <div className="user-popover-stat full">
                        <span>Active Branch</span>
                        <strong>{user?.branch_name}</strong>
                      </div>
                    </div>

                    <div className="user-popover-actions">
                      <button
                        type="button"
                        role="menuitem"
                        className="user-popover-action"
                        onClick={() => {
                          handleToggleTheme();
                          setProfileMenuOpen(false);
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="4" />
                          <path d="M12 2v2" />
                          <path d="M12 20v2" />
                          <path d="m4.93 4.93 1.41 1.41" />
                          <path d="m17.66 17.66 1.41 1.41" />
                          <path d="M2 12h2" />
                          <path d="M20 12h2" />
                          <path d="m6.34 17.66-1.41 1.41" />
                          <path d="m19.07 4.93-1.41 1.41" />
                        </svg>
                        <span>
                          Switch to {theme === "light" ? "Bengal Emerald" : "Light Mode"}
                        </span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className="user-popover-action danger"
                        disabled={signingOut}
                        onClick={() => {
                          setProfileMenuOpen(false);
                          handleLogout();
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                          <polyline points="16 17 21 12 16 7" />
                          <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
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
