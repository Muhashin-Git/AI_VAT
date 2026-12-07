"use client";

import { useRouter } from "next/navigation";
import { FormEvent, KeyboardEvent, useEffect, useState } from "react";

import { apiFetch, ApiError } from "@/lib/api";
import type { Branch, LoginResponse } from "@/types/api";
import "./login.css";

export default function LoginPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [branchCode, setBranchCode] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("signed_out") === "1") {
        queueMicrotask(() => setInfoMsg("You have been signed out successfully."));
      }
    }

    apiFetch<Branch[]>("/auth/branches")
      .then((list) => {
        setBranches(list);
      })
      .catch(() => {
        setError("Could not reach the FastAPI backend. Make sure it is running on port 8000.");
      })
      .finally(() => {
        setBranchesLoading(false);
      });
  }, []);

  function handlePasswordKeyEvent(e: KeyboardEvent<HTMLInputElement>) {
    setCapsLockOn(e.getModifierState("CapsLock"));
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
      setError("Please select a branch.");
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
      setError(err instanceof ApiError ? err.message : "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-layout">
        {/* Left Enterprise Showcase Panel */}
        <aside className="brand-panel">
          <div className="brand-top">
            <div className="logo-row">
              <div className="logo-badge" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2L3 7v6c0 5.25 3.83 10.16 9 11 5.17-.84 9-5.75 9-11V7l-9-5z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
              <div>
                <div className="logo-title">AI VAT Suite</div>
                <div className="logo-subtitle">Enterprise Tax &amp; Mushak Cloud</div>
              </div>
            </div>

            <div className="status-badge">
              <span className="status-pulse" aria-hidden="true" />
              All Systems Operational
            </div>
          </div>

          <div className="brand-center">
            <div className="eyebrow-pill">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              NBR Compliant &middot; AI-Powered Reconciliation
            </div>

            <h2 className="brand-headline">
              Precision <span>VAT Operations</span> Built for Modern Enterprises
            </h2>

            <p className="brand-description">
              Automate Mushak 6.1, 6.2, 6.3 &amp; 9.1 filings, reconcile input-output rebates in real time, and govern multi-branch tax compliance from one secure command center.
            </p>

            {/* Live Compliance Telemetry Preview */}
            <div className="showcase-card" aria-hidden="true">
              <div className="showcase-card-head">
                <span className="showcase-card-title">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                  Live Compliance Telemetry
                </span>
                <span className="showcase-chip">Mushak 9.1 Ready</span>
              </div>

              <div className="showcase-metrics">
                <div className="metric-box">
                  <div className="metric-label">Reconciliation</div>
                  <div className="metric-value">99.98%</div>
                  <div className="metric-delta">Zero-drift math</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">Active Units</div>
                  <div className="metric-value">7 Branches</div>
                  <div className="metric-delta">Unified ledger</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">Audit Trail</div>
                  <div className="metric-value">100%</div>
                  <div className="metric-delta">NBR Ready</div>
                </div>
              </div>
            </div>

            <div className="capability-pills">
              <span className="capability-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Mushak 4.3 / 6.3 / 9.1
              </span>
              <span className="capability-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Branch-Scoped RBAC
              </span>
              <span className="capability-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                AI Invoice Validation
              </span>
            </div>
          </div>

          <div className="brand-footer">
            <span>&copy; 2026 AI VAT Management System</span>
            <span>FastAPI + Next.js &middot; v2.0</span>
          </div>
        </aside>

        {/* Right Sign-In Surface */}
        <main className="form-panel">
          <section className="login-card" aria-labelledby="login-heading">
            <div className="card-header">
              <div className="card-kicker">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                Enterprise Portal Access
              </div>
              <h1 id="login-heading">Sign in to your account</h1>
              <p>Use your HR directory credentials and select your operating branch.</p>
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {infoMsg && (
              <div className="alert alert-info" role="status">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                  <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                  {capsLockOn && <span className="caps-warning">Caps Lock is ON</span>}
                </label>
                <div className="input-wrap">
                  <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title="Show or hide password"
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="id_branch_name" className="form-label">
                  <span>
                    Operating Branch<span className="required-star">*</span>
                  </span>
                </label>
                <div className="input-wrap">
                  <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 21h18" />
                    <path d="M5 21V7l8-4v18" />
                    <path d="M19 21V11l-6-4" />
                    <path d="M9 9h.01" />
                    <path d="M9 13h.01" />
                    <path d="M9 17h.01" />
                  </svg>
                  <select
                    id="id_branch_name"
                    name="branch_name"
                    value={branchCode}
                    onChange={(e) => setBranchCode(e.target.value)}
                    className="form-control"
                    disabled={branchesLoading}
                    required
                  >
                    <option value="">
                      {branchesLoading ? "Loading branches..." : "Select your branch"}
                    </option>
                    {branches.map((branch) => (
                      <option key={branch.code} value={branch.code}>
                        {branch.label}
                      </option>
                    ))}
                  </select>
                  <svg className="select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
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
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  HttpOnly JWT
                </span>
              </div>

              <button type="submit" className="btn-submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="btn-spinner" aria-hidden="true" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to VAT Portal</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </>
                )}
              </button>
            </form>

            <div className="trust-bar" aria-label="Security features">
              <span className="trust-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                Encrypted Session
              </span>
              <span className="trust-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                </svg>
                HR Directory Auth
              </span>
              <span className="trust-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 11 12 14 22 4" />
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
                Audit Logged
              </span>
            </div>

            <div className="card-footer">
              Authorized personnel only &middot; Contact IT / VAT Admin for account access
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
