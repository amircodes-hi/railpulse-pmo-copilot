import React from 'react';
import { ComputedWorkPackage, PortfolioMetrics } from '../types';
import { formatEur } from '../utils/evmEngine';
import { ArrowRight, BarChart3, SlidersHorizontal, FileText, CheckCircle2 } from 'lucide-react';

interface LandingPageProps {
  metrics: PortfolioMetrics;
  packages: ComputedWorkPackage[];
  onEnterDashboard: (targetSection?: string, packageId?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  metrics,
  packages,
  onEnterDashboard,
}) => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* 3-ZONE TOP BAR CONTRACT */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Brand Title */}
          <a
            href="#landing-top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            RailPulse PMO
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a
              href="#capabilities"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#methodology"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              EVM Methodology
            </a>
            <a
              href="#corridors"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Active Mandates
            </a>
            <button
              type="button"
              onClick={() => onEnterDashboard('recovery-simulator')}
              className="hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Recovery Simulator
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onEnterDashboard()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Open PMO Dashboard
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <main id="landing-top" className="flex-1">
        <section className="max-w-[1280px] mx-auto px-6 pt-14 pb-16 border-b border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            {/* Left Column: Value Proposition */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-indigo-700">
                  European Railway · Energy Grid · Digital Transformation PMO
                </p>
                <h1
                  className="mt-3 text-4xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-[1.12] max-w-2xl"
                  style={{ textWrap: 'balance' }}
                >
                  Deterministic Earned Value &amp; Margin Control for Infrastructure Mandates.
                </h1>
                <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                  Built for European PMO Directors and Business Managers overseeing ERTMS signaling
                  corridors, traction power substations, and RAMS safety certifications. Track real-time
                  CPI and SPI variances, simulate staffing and rate-card recovery, and synthesize
                  bilingual Steering-Committee briefs in seconds.
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onEnterDashboard()}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Launch Interactive PMO Dashboard
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onEnterDashboard('steering-copilot')}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Preview Steering-Committee Brief
                </button>
              </div>
            </div>

            {/* Right Column: Live Portfolio Snapshot Card */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Live Pre-Loaded Portfolio Baseline</p>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">
                      {packages.length} European Infrastructure Work-Packages
                    </h2>
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      metrics.portfolioRag === 'RED'
                        ? 'text-red-700'
                        : metrics.portfolioRag === 'AMBER'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    RAG: {metrics.portfolioRag}
                  </span>
                </div>

                {/* Key Portfolio Figures */}
                <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Total Contract BAC</p>
                    <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatEur(metrics.totalBac)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Projected EAC Forecast</p>
                    <p className="text-xl font-bold text-red-700 tabular-nums mt-0.5">
                      {formatEur(metrics.portfolioEac)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Portfolio CPI / SPI</p>
                    <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                      {metrics.portfolioCpi.toFixed(2)} / {metrics.portfolioSpi.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Blended Gross Margin</p>
                    <p className="text-lg font-bold text-teal-700 tabular-nums mt-0.5">
                      {metrics.blendedGrossMarginPct.toFixed(1)}% ({metrics.totalConsultants} FTEs)
                    </p>
                  </div>
                </div>

                {/* Quick Mandate List */}
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Click any work-package to inspect in dashboard:
                  </p>
                  {packages.slice(0, 4).map((wp) => (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onEnterDashboard('portfolio-grid', wp.id)}
                      className="w-full text-left py-2 px-3 rounded-md hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-xs font-medium text-slate-800 truncate">
                        <strong className="text-slate-900 tabular-nums">{wp.code}</strong> · {wp.name}
                      </span>
                      <span
                        className={`text-xs font-semibold tabular-nums shrink-0 ${
                          wp.rag === 'RED'
                            ? 'text-red-700'
                            : wp.rag === 'AMBER'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        CPI {wp.cpi.toFixed(2)} · {wp.rag}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Supports custom CSV import &amp; inline editing</span>
                <button
                  type="button"
                  onClick={() => onEnterDashboard()}
                  className="font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  View all {packages.length} mandates →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* CAPABILITIES SECTION (Asymmetric 3-Part Architecture) */}
        <section id="capabilities" className="max-w-[1280px] mx-auto px-6 py-14 border-b border-slate-200">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-slate-500">Core Control Architecture</p>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Three Integrated Engines for Infrastructure Governance
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 01. EVM Ledger (5 cols) */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                  <span className="font-semibold text-slate-900">01. Earned Value &amp; Margin Engine</span>
                  <BarChart3 className="w-4 h-4 text-indigo-600" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Real-Time Deterministic EVM &amp; Consultant Economics
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Edit BAC, Planned Value (PV), Earned Value (EV), Actual Cost (AC), client billing rates,
                  and loaded consultant costs inline. Instantly recomputes CPI, SPI, Estimate at Completion
                  (EAC = BAC / CPI), and automatic Red/Amber/Green governance thresholds.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onEnterDashboard('portfolio-grid')}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  Open Live EVM Ledger →
                </button>
              </div>
            </div>

            {/* 02. What-If Recovery Simulator (7 cols) */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                  <span className="font-semibold text-slate-900">02. Parametric Recovery Lab</span>
                  <SlidersHorizontal className="w-4 h-4 text-teal-600" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Interactive &ldquo;What-If&rdquo; Margin &amp; Schedule Simulator
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Select any Red or Amber work-package and test recovery levers before the Steering
                  Committee: reallocate consultant headcount (+/- FTE), adjust daily billing rates (€/day),
                  compress schedule slippage (%), and raise billable utilization targets. Compare Current
                  Forecast vs. Recovery Scenario impact on EAC (€), Gross Margin, and delivery delay in weeks.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-slate-500">
                  One-click commit updates the live portfolio table directly
                </span>
                <button
                  type="button"
                  onClick={() => onEnterDashboard('recovery-simulator')}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                >
                  Launch What-If Simulator →
                </button>
              </div>
            </div>

            {/* 03. Bilingual Steering-Committee Copilot (12 cols full-width showcase) */}
            <div
              id="methodology"
              className="lg:col-span-12 bg-slate-900 text-white rounded-xl p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div className="max-w-3xl">
                <div className="flex items-center gap-2 text-xs text-indigo-300 font-medium">
                  <FileText className="w-4 h-4" />
                  <span>03. Executive Boardroom Synthesis (English &amp; Italiano)</span>
                </div>
                <h3 className="text-xl font-bold text-white mt-1.5">
                  Weekly Steering-Committee Brief Copilot (Pyramid Principle)
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Generates a structured boardroom brief from your live portfolio numbers—highlighting top-line
                  portfolio posture first, diagnosing the top 3 Red/Amber work-packages and technical root
                  causes, prescribing an owner-assigned mitigation plan with quantified € impact, and
                  preparing commercial variation-order talking points. Works immediately in Built-In Demo Mode
                  or via live Gemini AI analysis.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onEnterDashboard('steering-copilot')}
                className="px-5 py-3 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Generate Steering Brief →
              </button>
            </div>
          </div>
        </section>

        {/* ACTIVE EUROPEAN CORRIDOR MANDATES PREVIEW */}
        <section id="corridors" className="max-w-[1280px] mx-auto px-6 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold text-slate-500">Pre-Loaded Domain Dataset</p>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">
                6 Active Railway, Energy &amp; Digital PMO Work-Packages
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterDashboard()}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              Edit All in Full Workspace →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {packages.map((wp) => (
              <div
                key={wp.id}
                onClick={() => onEnterDashboard('portfolio-grid', wp.id)}
                className="bg-white border border-slate-200 hover:border-indigo-300 rounded-xl p-5 flex flex-col justify-between cursor-pointer transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      <strong className="text-slate-800">{wp.code}</strong> · {wp.sector}
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        wp.rag === 'RED'
                          ? 'text-red-700'
                          : wp.rag === 'AMBER'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {wp.rag}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900 leading-snug">
                    {wp.name}
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    Risk: {wp.primaryRiskFactor}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div>
                    <span className="text-slate-400 block">BAC</span>
                    <span className="font-semibold text-slate-900">{formatEur(wp.bac, true)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">CPI / SPI</span>
                    <span className="font-semibold text-slate-900">
                      {wp.cpi.toFixed(2)} / {wp.spi.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block">Margin</span>
                    <span className="font-semibold text-slate-900">
                      {wp.grossMarginPct.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-[1280px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>
              RailPulse PMO — Infrastructure &amp; Consulting Project Control Copilot
            </span>
          </div>
          <span>
            Deterministic EVM Math · Zero Hardcoded Keys · European Railway &amp; Energy PMO Standard
          </span>
        </div>
      </footer>
    </div>
  );
};
