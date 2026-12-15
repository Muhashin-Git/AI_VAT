"use client";

import { useRouter } from "next/navigation";
import {
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { apiFetch, ApiError } from "@/lib/api";
import type { Branch, LoginResponse } from "@/types/api";
import "./login.css";

type ThemeMode = "bengal-emerald" | "light";

export default function LoginPage() {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeMode>("bengal-emerald");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [branchesFailed, setBranchesFailed] = useState(false);
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [branchCode, setBranchCode] = useState("");
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const branchPickerRef = useRef<HTMLDivElement>(null);

  const selectedBranch = branches.find((b) => b.code === branchCode) ?? null;

  const loadBranches = useCallback(() => {
    setBranchesLoading(true);
    setBranchesFailed(false);

    apiFetch<Branch[]>("/auth/branches")
      .then((list) => {
        setBranches(list);
        setError((prev) => (prev?.includes("backend API") ? null : prev));
      })
      .catch(() => {
        setBranchesFailed(true);
        setError(
          "Could not reach the backend API. If hosted on Render free tier, the server may still be waking up — please click Retry in a moment."
        );
      })
      .finally(() => {
        setBranchesLoading(false);
      });
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("signed_out") === "1") {
        queueMicrotask(() =>
          setInfoMsg("You have been signed out successfully.")
        );
      }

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
      queueMicrotask(() => setTheme(savedTheme));
    }

    apiFetch<Branch[]>("/auth/branches")
      .then((list) => {
        if (!cancelled) {
          setBranches(list);
          setBranchesFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBranchesFailed(true);
          setError(
            "Could not reach the backend API. If hosted on Render free tier, the server may still be waking up — please click Retry in a moment."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setBranchesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleToggleTheme() {
    const nextTheme: ThemeMode = theme === "light" ? "bengal-emerald" : "light";
    setTheme(nextTheme);
    if (nextTheme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    localStorage.setItem("ai_vat_ui_template", nextTheme);
  }

  useEffect(() => {
    if (!branchMenuOpen) return;

    function handleOutsideClick(e: MouseEvent) {
      if (
        branchPickerRef.current &&
        !branchPickerRef.current.contains(e.target as Node)
      ) {
        setBranchMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [branchMenuOpen]);

  function handlePasswordKeyEvent(e: KeyboardEvent<HTMLInputElement>) {
    setCapsLockOn(e.getModifierState("CapsLock"));
  }

  function toggleBranchMenu() {
    if (branchesLoading || branches.length === 0) return;
    setBranchMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        const currentIdx = branches.findIndex((b) => b.code === branchCode);
        setHighlightedIdx(currentIdx >= 0 ? currentIdx : 0);
      }
      return next;
    });
  }

  function handleSelectBranch(code: string) {
    setBranchCode(code);
    setBranchMenuOpen(false);
    setError((prev) =>
      prev === "Please select an operating branch." ? null : prev
    );
  }

  function handleBranchKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (branchesLoading || branches.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!branchMenuOpen) {
        setBranchMenuOpen(true);
        const currentIdx = branches.findIndex((b) => b.code === branchCode);
        setHighlightedIdx(currentIdx >= 0 ? currentIdx : 0);
      } else {
        setHighlightedIdx((prev) => (prev + 1) % branches.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!branchMenuOpen) {
        setBranchMenuOpen(true);
        setHighlightedIdx(branches.length - 1);
      } else {
        setHighlightedIdx(
          (prev) => (prev - 1 + branches.length) % branches.length
        );
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (branchMenuOpen && highlightedIdx >= 0 && branches[highlightedIdx]) {
        handleSelectBranch(branches[highlightedIdx].code);
      } else {
        toggleBranchMenu();
      }
    } else if (e.key === "Escape" && branchMenuOpen) {
      e.preventDefault();
      setBranchMenuOpen(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (!userName.trim()) {
      setError("Please enter your user name.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    if (!branchCode) {
      setError("Please select an operating branch.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          user_name: userName.trim(),
          security_word: password,
          branch_code: branchCode,
          remember_me: rememberMe,
        }),
      });
      router.replace("/");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Login failed. Please check your credentials and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      {/* Full-Bleed Bangladesh VAT Background Layers */}
      <div className="vat-bg-canvas" aria-hidden="true">
        <div className="vat-bg-artwork" />
        <div className="vat-bg-vignette" />
        <div className="vat-watermark-taka">৳</div>
        <div className="vat-bg-orb vat-bg-orb-emerald" />
        <div className="vat-bg-orb vat-bg-orb-crimson" />
      </div>

      {/* Main Centered Two-Column Enterprise Container */}
      <div className="auth-container">
        {/* Left Bangladesh VAT Institutional Showcase */}
        <aside className="brand-panel">
          <header className="brand-top">
            <div className="brand-lead">
              <div className="logo-row">
                <div className="logo-badge" aria-hidden="true">
                  <svg
                    viewBox="0 0 28 28"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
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
                  <span className="logo-bd-dot" />
                </div>
                <div>
                  <div className="logo-title">VAT Management System</div>
                  <div className="logo-subtitle">
                    Bangladesh Enterprise Mushak Cloud
                  </div>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={theme === "light"}
                aria-label={
                  theme === "light"
                    ? "Switch to Bengal Emerald mode"
                    : "Switch to Light mode"
                }
                title={
                  theme === "light"
                    ? "Switch to Bengal Emerald"
                    : "Switch to Light Mode"
                }
                className={`login-mode-switch${theme === "light" ? " is-light" : ""}`}
                onClick={handleToggleTheme}
              >
                <span className="login-switch-label">
                  {theme === "light" ? "Light Mode" : "Bengal Emerald"}
                </span>
                <span className="login-switch-track" aria-hidden="true">
                  <svg
                    className="login-switch-icon moon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                  <svg
                    className="login-switch-icon sun"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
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
                  <span className="login-switch-thumb" />
                </span>
              </button>
            </div>

            <div className="status-badge">
              <span className="status-pulse" aria-hidden="true" />
              NBR Act 2012 &middot; Operational
            </div>
          </header>

          <div className="brand-center">
            <div className="eyebrow-pill">
              <span className="bd-flag-badge" aria-hidden="true">
                <span className="bd-flag-dot" />
              </span>
              <span className="bn-text">মূসক</span>
              <span className="eyebrow-divider" aria-hidden="true" />
              <span>VAT &amp; SD Act, 2012 Compliant</span>
            </div>

            <h2 className="brand-headline">
              Modern <span>VAT &amp; Mushak</span>
              <br />
              Compliance for Bangladesh
            </h2>

            <p className="brand-description">
              Automate Mushak 6.1, 6.2 &amp; 6.3 tax invoices, VDS 6.6
              certificates, input-output <strong>৳</strong> rebate matching, and
              monthly Mushak 9.1 filings across every operating branch.
            </p>

            {/* Bangladesh NBR Compliance Snapshot Glass Panel */}
            <div className="showcase-card" aria-hidden="true">
              <div className="showcase-card-head">
                <span className="showcase-card-title">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <path d="M9 15l2 2 4-4" />
                  </svg>
                  NBR Monthly Return Engine &middot; Mushak 9.1
                </span>
                <span className="showcase-chip">15% Std. VAT</span>
              </div>

              <div className="showcase-metrics">
                <div className="metric-box">
                  <div className="metric-label">BDT Tax Ledger</div>
                  <div className="metric-value">৳ Auto Rebate</div>
                  <div className="metric-delta">Input &amp; Output VAT</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">Mushak Forms</div>
                  <div className="metric-value">4.3 &middot; 6.3 &middot; 9.1</div>
                  <div className="metric-delta">NBR e-Format</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">BIN Governance</div>
                  <div className="metric-value">13-Digit e-BIN</div>
                  <div className="metric-delta">Multi-Branch Ready</div>
                </div>
              </div>

              <div className="showcase-checklist">
                <span className="check-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Mushak 6.3 Challan
                </span>
                <span className="check-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  VDS 6.6 Certificate
                </span>
                <span className="check-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Treasury e-Challan
                </span>
              </div>
            </div>

            <div className="capability-pills">
              <span className="capability-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                Branch-Scoped RBAC
              </span>
              <span className="capability-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
                AI Invoice Validation
              </span>
              <span className="capability-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                Real-Time Audit Trail
              </span>
            </div>
          </div>

          <footer className="brand-footer">
            <span>&copy; 2026 AI VAT Management System &middot; Bangladesh</span>
            <span>NBR e-Mushak Standard &middot; v2.0</span>
          </footer>
        </aside>

        {/* Right Elevated Standard Sign-In Surface */}
        <main className="form-panel">
          <section className="login-card" aria-labelledby="login-heading">
            <div className="card-top-accent" aria-hidden="true">
              <span className="accent-green" />
              <span className="accent-crimson" />
            </div>

            <div className="card-body">
              <div className="card-header">
                <div className="card-kicker">
                  <span className="kicker-emblem" aria-hidden="true">
                    <span className="kicker-emblem-dot" />
                  </span>
                  <span>NBR Compliant VAT Portal</span>
                  <span className="kicker-bn bn-text">&middot; মূসক</span>
                </div>
                <h1 id="login-heading">Sign in to your account</h1>
                <p>
                  Enter your employee credentials and choose your operating
                  branch to continue.
                </p>
              </div>

              {error && (
                <div className="alert alert-error" role="alert">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <div className="alert-content">
                    <span>{error}</span>
                    {branchesFailed && (
                      <button
                        type="button"
                        className="alert-retry"
                        onClick={loadBranches}
                      >
                        Retry connection
                      </button>
                    )}
                  </div>
                </div>
              )}

              {infoMsg && (
                <div className="alert alert-info" role="status">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <span>{infoMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="form-group">
                  <label htmlFor="id_user_name" className="form-label">
                    <span>
                      User Name<span className="required-star">*</span>
                    </span>
                  </label>
                  <div className="input-wrap">
                    <svg
                      className="input-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <input
                      type="text"
                      id="id_user_name"
                      name="user_name"
                      maxLength={30}
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="e.g. vat.admin"
                      autoComplete="username"
                      autoFocus
                      className="form-control"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="id_security_word" className="form-label">
                    <span>
                      Password<span className="required-star">*</span>
                    </span>
                    {capsLockOn && (
                      <span className="caps-warning">Caps Lock is ON</span>
                    )}
                  </label>
                  <div className="input-wrap">
                    <svg
                      className="input-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <input
                      type={showPassword ? "text" : "password"}
                      id="id_security_word"
                      name="security_word"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={handlePasswordKeyEvent}
                      onKeyDown={handlePasswordKeyEvent}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="form-control"
                      required
                    />
                    <button
                      type="button"
                      className="toggle-password"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Custom Accessible Operating Branch Dropdown */}
                <div className="form-group" ref={branchPickerRef}>
                  <label htmlFor="id_branch_name" className="form-label">
                    <span>
                      Operating Branch<span className="required-star">*</span>
                    </span>
                    {!branchesLoading && branches.length > 0 && (
                      <span className="branch-count">
                        {branches.length} active
                      </span>
                    )}
                  </label>
                  <div className="input-wrap branch-picker">
                    <input
                      type="hidden"
                      name="branch_name"
                      value={branchCode}
                    />
                    <svg
                      className="input-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 21h18" />
                      <path d="M5 21V7l8-4v18" />
                      <path d="M19 21V11l-6-4" />
                      <path d="M9 9h.01" />
                      <path d="M9 13h.01" />
                      <path d="M9 17h.01" />
                    </svg>
                    <button
                      type="button"
                      id="id_branch_name"
                      role="combobox"
                      aria-haspopup="listbox"
                      aria-expanded={branchMenuOpen}
                      aria-controls="branch-listbox"
                      aria-required="true"
                      className={`form-control branch-trigger${
                        branchMenuOpen ? " is-open" : ""
                      }${selectedBranch ? " has-value" : ""}`}
                      onClick={toggleBranchMenu}
                      onKeyDown={handleBranchKeyDown}
                      disabled={branchesLoading}
                    >
                      <span className="branch-trigger-text">
                        {branchesLoading
                          ? "Loading branches..."
                          : selectedBranch
                            ? selectedBranch.label
                            : "Select your operating branch"}
                      </span>
                    </button>
                    <svg
                      className={`select-chevron${
                        branchMenuOpen ? " is-open" : ""
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>

                    {branchMenuOpen && branches.length > 0 && (
                      <ul
                        id="branch-listbox"
                        role="listbox"
                        aria-label="Operating Branches"
                        className="branch-menu"
                      >
                        {branches.map((branch, idx) => {
                          const isSelected = branch.code === branchCode;
                          const isHighlighted = idx === highlightedIdx;
                          return (
                            <li
                              key={branch.code}
                              role="option"
                              aria-selected={isSelected}
                              className={`branch-option${
                                isSelected ? " is-selected" : ""
                              }${isHighlighted ? " is-highlighted" : ""}`}
                              onMouseEnter={() => setHighlightedIdx(idx)}
                              onClick={() => handleSelectBranch(branch.code)}
                            >
                              <span className="branch-option-label">
                                {branch.label}
                              </span>
                              {isSelected && (
                                <svg
                                  className="branch-option-check"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="form-meta">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Keep me signed in (7 days)</span>
                  </label>
                  <span className="security-note">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    HttpOnly JWT
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn-submit"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <span className="btn-spinner" aria-hidden="true" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to VAT Portal</span>
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </>
                  )}
                </button>
              </form>

              <div className="trust-bar" aria-label="Security features">
                <span className="trust-item">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  Encrypted JWT
                </span>
                <span className="trust-item">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  </svg>
                  HR Directory
                </span>
                <span className="trust-item">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="9 11 12 14 22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                  Mushak Audit
                </span>
              </div>

              <div className="card-footer">
                Authorized personnel only &middot; Contact VAT / IT Admin for
                support
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
