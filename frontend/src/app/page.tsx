"use client";

import { AppShell, useAppShell } from "@/components/AppShell";
import "./dashboard.css";

const CHART_MONTHS = [
  { month: "Jul", outputPct: 62, inputPct: 44, outLabel: "৳12.4L", inLabel: "৳8.8L" },
  { month: "Aug", outputPct: 74, inputPct: 51, outLabel: "৳14.8L", inLabel: "৳10.2L" },
  { month: "Sep", outputPct: 68, inputPct: 49, outLabel: "৳13.6L", inLabel: "৳9.8L" },
  { month: "Oct", outputPct: 82, inputPct: 58, outLabel: "৳16.4L", inLabel: "৳11.6L" },
  { month: "Nov", outputPct: 79, inputPct: 55, outLabel: "৳15.8L", inLabel: "৳11.0L" },
  { month: "Dec", outputPct: 92, inputPct: 61, outLabel: "৳18.4L", inLabel: "৳11.9L" },
];

function DashboardContent() {
  const { user, currentDate, taxPeriod, showToast } = useAppShell();

  return (
    <>
      <section className="welcome-banner">
        <div className="card-top-stripe" aria-hidden="true">
          <span className="stripe-green" />
          <span className="stripe-crimson" />
        </div>
        <div className="banner-text">
          <div className="banner-kicker">
            <span className="banner-flag" aria-hidden="true">
              <span className="banner-flag-dot" />
            </span>
            <span className="bn-text">মূসক</span>
            <span className="banner-kicker-sep" aria-hidden="true" />
            <span>NBR VAT &amp; SD Act, 2012 &middot; Live Compliance</span>
          </div>
          <h2>Welcome back, {user?.full_name}</h2>
          <p>
            Here is the live VAT compliance summary for <strong>{user?.branch_name}</strong>.
          </p>
          <div className="banner-meta-row">
            <span className="banner-meta-item">
              Employee No: <strong>{user?.employee_no}</strong>
            </span>
            <span className="banner-meta-item">
              User Name: <strong>{user?.user_name}</strong>
            </span>
            <span className="banner-meta-item">
              Company No: <strong>{user?.company_no}</strong>
            </span>
            <span className="banner-meta-item">
              Return Period: <strong>{taxPeriod}</strong>
            </span>
          </div>
        </div>
        <div className="banner-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => showToast("Opening New Mushak 6.3 Sales Invoice...")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Mushak 6.3
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => showToast("Preparing Mushak 9.1 Monthly Return...")}
          >
            Generate 9.1 Return
          </button>
        </div>
      </section>

      <section className="kpi-grid" aria-label="Key VAT Metrics">
        <article className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Output VAT</span>
            <div className="kpi-icon emerald">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                <polyline points="17 6 23 6 23 12" />
              </svg>
            </div>
          </div>
          <div className="kpi-value">৳ 18,45,200</div>
          <div className="kpi-trend up">+12.4% vs last period</div>
        </article>

        <article className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Input VAT Rebate</span>
            <div className="kpi-icon sky">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
          </div>
          <div className="kpi-value">৳ 11,92,650</div>
          <div className="kpi-trend neutral">64.6% rebate ratio</div>
        </article>

        <article className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Net VAT Payable</span>
            <div className="kpi-icon amber">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
            </div>
          </div>
          <div className="kpi-value">৳ 6,52,550</div>
          <div className="kpi-trend warn">Due by 15th of next month</div>
        </article>

        <article className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Pending Mushak Docs</span>
            <div className="kpi-icon rose">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
          </div>
          <div className="kpi-value">4</div>
          <div className="kpi-trend neutral">2 invoices &middot; 2 challans</div>
        </article>
      </section>

      <section className="dashboard-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Output vs Input VAT Trend</h3>
              <p className="card-subtitle">
                6-month tax reconciliation overview for {user?.branch_name}
              </p>
            </div>
            <div className="chart-legend">
              <span>
                <i className="legend-dot output" />
                Output VAT
              </span>
              <span>
                <i className="legend-dot input" />
                Input VAT
              </span>
            </div>
          </div>

          <div className="bar-chart" role="img" aria-label="6-month Output vs Input VAT bar chart">
            {CHART_MONTHS.map((m) => (
              <div className="bar-group" key={m.month}>
                <div className="bars">
                  <div
                    className="bar output"
                    style={{ height: `${m.outputPct}%` }}
                    title={`${m.month} Output VAT: ${m.outLabel}`}
                  />
                  <div
                    className="bar input"
                    style={{ height: `${m.inputPct}%` }}
                    title={`${m.month} Input VAT: ${m.inLabel}`}
                  />
                </div>
                <span className="bar-month">{m.month}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Mushak Compliance Checklist</h3>
              <p className="card-subtitle">Status for {taxPeriod}</p>
            </div>
          </div>

          <div className="checklist">
            <div className="check-row">
              <div className="check-info">
                <strong>Mushak 6.1 &mdash; Purchase Book</strong>
                <span>128 entries reconciled</span>
              </div>
              <span className="pill ready">Verified</span>
            </div>
            <div className="check-row">
              <div className="check-info">
                <strong>Mushak 6.2 &mdash; Sales Register</strong>
                <span>214 invoices synced</span>
              </div>
              <span className="pill ready">Verified</span>
            </div>
            <div className="check-row">
              <div className="check-info">
                <strong>Mushak 6.3 &mdash; Tax Invoices</strong>
                <span>2 draft invoices awaiting approval</span>
              </div>
              <span className="pill review">In Review</span>
            </div>
            <div className="check-row">
              <div className="check-info">
                <strong>Mushak 9.1 &mdash; Monthly VAT Return</strong>
                <span>Submission deadline: 15th</span>
              </div>
              <span className="pill pending">Pending</span>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h3 className="card-title">Recent VAT &amp; Mushak Activity</h3>
            <p className="card-subtitle">
              Latest branch transactions logged under {user?.branch_name}
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="app-table">
            <thead>
              <tr>
                <th>Document No</th>
                <th>Mushak Type</th>
                <th>Party / Counterparty</th>
                <th>Date</th>
                <th>Taxable Value</th>
                <th>VAT (15%)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="doc-code">M63-2026-01482</td>
                <td>Mushak 6.3 (Sales)</td>
                <td>Apex Industrial Traders Ltd.</td>
                <td>{currentDate}</td>
                <td className="amount">৳ 4,20,000</td>
                <td className="amount">৳ 63,000</td>
                <td><span className="pill ready">Posted</span></td>
              </tr>
              <tr>
                <td className="doc-code">M61-2026-00914</td>
                <td>Mushak 6.1 (Purchase)</td>
                <td>Bengal Raw Materials Corp.</td>
                <td>{currentDate}</td>
                <td className="amount">৳ 2,85,000</td>
                <td className="amount">৳ 42,750</td>
                <td><span className="pill ready">Rebate Claimed</span></td>
              </tr>
              <tr>
                <td className="doc-code">TR6-2026-00219</td>
                <td>Treasury Challan</td>
                <td>Sonali Bank &mdash; NBR VAT Deposit</td>
                <td>{currentDate}</td>
                <td className="amount">&mdash;</td>
                <td className="amount">৳ 1,50,000</td>
                <td><span className="pill review">Verifying</span></td>
              </tr>
              <tr>
                <td className="doc-code">M67-2026-00043</td>
                <td>Mushak 6.7 (Credit Note)</td>
                <td>Delta Retail Distribution</td>
                <td>{currentDate}</td>
                <td className="amount">৳ 45,000</td>
                <td className="amount">৳ 6,750</td>
                <td><span className="pill pending">Approval Needed</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export default function DashboardPage() {
  return (
    <AppShell headerTitle="VAT Dashboard" activeMenuId="dashboard">
      <DashboardContent />
    </AppShell>
  );
}
