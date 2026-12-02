/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  INITIAL_WORK_PACKAGES,
  exportPortfolioToCsv,
  parsePortfolioCsv,
} from './data/initialPortfolio';
import { ComputedWorkPackage, RagStatus, WorkPackage } from './types';
import {
  computePortfolioMetrics,
  computeWorkPackageEvm,
  formatEur,
} from './utils/evmEngine';
import { ExecutiveCharts } from './components/ExecutiveCharts';
import { RecoverySimulator } from './components/RecoverySimulator';
import { SteeringCopilot } from './components/SteeringCopilot';
import { WorkPackageModal } from './components/WorkPackageModal';
import { LandingPage } from './components/LandingPage';
import {
  Upload,
  Download,
  RotateCcw,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';

export default function App() {
  const [activeView, setActiveView] = useState<'landing' | 'dashboard'>('landing');
  const [workPackages, setWorkPackages] = useState<WorkPackage[]>(INITIAL_WORK_PACKAGES);
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    INITIAL_WORK_PACKAGES[0].id
  );
  const [ragFilter, setRagFilter] = useState<'ALL' | RagStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [uploadAlert, setUploadAlert] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Compute deterministic EVM for every work-package
  const computedPackages: ComputedWorkPackage[] = useMemo(
    () => workPackages.map(computeWorkPackageEvm),
    [workPackages]
  );

  // Compute live portfolio totals & indices
  const portfolioMetrics = useMemo(
    () => computePortfolioMetrics(computedPackages),
    [computedPackages]
  );

  // Filtered rows for the table
  const filteredPackages = useMemo(() => {
    return computedPackages.filter((wp) => {
      const matchesRag = ragFilter === 'ALL' || wp.rag === ragFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        wp.name.toLowerCase().includes(q) ||
        wp.code.toLowerCase().includes(q) ||
        wp.sector.toLowerCase().includes(q) ||
        wp.primaryRiskFactor.toLowerCase().includes(q);
      return matchesRag && matchesQuery;
    });
  }, [computedPackages, ragFilter, searchQuery]);

  // Inline update handler for any field in a work-package row
  const handleInlineUpdate = (
    id: string,
    field: keyof WorkPackage,
    rawValue: string | number
  ) => {
    setWorkPackages((prev) =>
      prev.map((wp) => {
        if (wp.id !== id) return wp;
        if (field === 'name' || field === 'primaryRiskFactor' || field === 'sector') {
          return { ...wp, [field]: String(rawValue) };
        }
        const numericVal = Math.max(0, Number(rawValue) || 0);
        if (field === 'utilization') {
          return { ...wp, utilization: Math.min(100, numericVal) };
        }
        if (field === 'assignedConsultants') {
          return { ...wp, assignedConsultants: Math.max(1, Math.round(numericVal)) };
        }
        return { ...wp, [field]: numericVal };
      })
    );
  };

  const handleDeletePackage = (id: string) => {
    if (workPackages.length <= 1) return;
    setWorkPackages((prev) => prev.filter((w) => w.id !== id));
    if (selectedPackageId === id) {
      const remaining = workPackages.filter((w) => w.id !== id);
      if (remaining[0]) setSelectedPackageId(remaining[0].id);
    }
  };

  const handleAddWorkPackage = (newWp: WorkPackage) => {
    setWorkPackages((prev) => [...prev, newWp]);
    setSelectedPackageId(newWp.id);
    setUploadAlert({
      type: 'success',
      message: `Added "${newWp.code} — ${newWp.name}" to the active portfolio.`,
    });
  };

  const handleApplyRecoveryScenario = (
    packageId: string,
    updates: {
      assignedConsultants: number;
      billingRate: number;
      utilization: number;
      ev: number;
    }
  ) => {
    setWorkPackages((prev) =>
      prev.map((wp) => (wp.id === packageId ? { ...wp, ...updates } : wp))
    );
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = String(event.target?.result || '');
        const parsed = parsePortfolioCsv(text);
        setWorkPackages(parsed);
        setSelectedPackageId(parsed[0].id);
        setRagFilter('ALL');
        setUploadAlert({
          type: 'success',
          message: `Imported ${parsed.length} work-packages from "${file.name}". All EVM metrics recalculated.`,
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid CSV format.';
        setUploadAlert({ type: 'error', message: msg });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportCsv = () => {
    const csvContent = exportPortfolioToCsv(computedPackages);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'railpulse_pmo_evm_portfolio_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleResetPortfolio = () => {
    setWorkPackages(INITIAL_WORK_PACKAGES);
    setSelectedPackageId(INITIAL_WORK_PACKAGES[0].id);
    setRagFilter('ALL');
    setSearchQuery('');
    setUploadAlert({
      type: 'success',
      message: 'Restored pre-loaded European Railway, Energy & Digital PMO baseline (6 work-packages).',
    });
  };

  const handleEnterDashboard = (targetSection?: string, packageId?: string) => {
    if (packageId) {
      setSelectedPackageId(packageId);
    }
    setActiveView('dashboard');
    if (targetSection) {
      setTimeout(() => {
        document.getElementById(targetSection)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderRagLabel = (rag: RagStatus) => {
    if (rag === 'RED') {
      return (
        <span className="font-mono-tabular text-xs font-semibold text-red-700">
          RED · CRITICAL
        </span>
      );
    }
    if (rag === 'AMBER') {
      return (
        <span className="font-mono-tabular text-xs font-semibold text-amber-700">
          AMBER · WATCH
        </span>
      );
    }
    return (
      <span className="font-mono-tabular text-xs font-semibold text-emerald-700">
        GREEN · NOMINAL
      </span>
    );
  };

  if (activeView === 'landing') {
    return (
      <LandingPage
        metrics={portfolioMetrics}
        packages={computedPackages}
        onEnterDashboard={handleEnterDashboard}
      />
    );
  }

  return (
    <div id="top" className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header className="bg-[#0F172A] text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('landing');
            }}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-display"
          >
            RailPulse PMO
          </a>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-300">
            <button
              type="button"
              onClick={() => setActiveView('landing')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Overview
            </button>
            <a
              href="#portfolio-grid"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Portfolio Grid
            </a>
            <a
              href="#executive-charts"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Executive Visuals
            </a>
            <a
              href="#recovery-simulator"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Recovery Simulator
            </a>
            <a
              href="#steering-copilot"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Steering Copilot
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Work-Package
            </button>
          </div>
        </div>
      </header>

      {/* MAIN EXECUTIVE WORKSPACE */}
      <main className="max-w-[1440px] w-full mx-auto px-6 py-6 space-y-6 flex-1">
        {/* Executive Context Strip */}
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs text-slate-500">
              European Railway, Energy &amp; Digital Transformation PMO · Earned Value &amp; Commercial Control
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-0.5">
              Infrastructure &amp; Consulting Project Control Copilot
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span>Portfolio Posture:</span>
            {renderRagLabel(portfolioMetrics.portfolioRag)}
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {portfolioMetrics.redCount} Red / {portfolioMetrics.amberCount} Amber /{' '}
              {portfolioMetrics.greenCount} Green
            </span>
          </div>
        </div>

        {/* TOP KPI RIBBON (5 Live Portfolio Metrics) */}
        <section
          aria-label="Live Portfolio KPI Ribbon"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          {/* KPI 1: Total Contract Value / BAC (€) */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500">
              Total Contract Value (BAC)
            </p>
            <p className="mt-1.5 text-2xl font-bold font-mono-tabular text-slate-900">
              {formatEur(portfolioMetrics.totalBac)}
            </p>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-slate-500">Forecast EAC:</span>
              <span
                className={
                  portfolioMetrics.portfolioEac > portfolioMetrics.totalBac
                    ? 'text-red-700 font-semibold'
                    : 'text-emerald-700 font-semibold'
                }
              >
                {formatEur(portfolioMetrics.portfolioEac)}
              </span>
            </div>
          </div>

          {/* KPI 2: Portfolio CPI */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Portfolio CPI (EV / AC)
              </p>
              <span
                className={`font-mono-tabular text-xs font-semibold ${
                  portfolioMetrics.portfolioCpi < 0.9
                    ? 'text-red-700'
                    : portfolioMetrics.portfolioCpi < 0.97
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                {portfolioMetrics.portfolioCpi < 0.9
                  ? 'RED'
                  : portfolioMetrics.portfolioCpi < 0.97
                  ? 'AMBER'
                  : 'GREEN'}
              </span>
            </div>
            <p className="mt-1.5 text-2xl font-bold font-mono-tabular text-slate-900">
              {portfolioMetrics.portfolioCpi.toFixed(2)}
            </p>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-slate-500">Cost Variance (CV):</span>
              <span
                className={
                  portfolioMetrics.portfolioCv < 0
                    ? 'text-red-700 font-semibold'
                    : 'text-emerald-700 font-semibold'
                }
              >
                {portfolioMetrics.portfolioCv >= 0 ? '+' : ''}
                {formatEur(portfolioMetrics.portfolioCv)}
              </span>
            </div>
          </div>

          {/* KPI 3: Portfolio SPI */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Portfolio SPI (EV / PV)
              </p>
              <span
                className={`font-mono-tabular text-xs font-semibold ${
                  portfolioMetrics.portfolioSpi < 0.88
                    ? 'text-red-700'
                    : portfolioMetrics.portfolioSpi < 0.96
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                {portfolioMetrics.portfolioSpi < 0.88
                  ? 'RED'
                  : portfolioMetrics.portfolioSpi < 0.96
                  ? 'AMBER'
                  : 'GREEN'}
              </span>
            </div>
            <p className="mt-1.5 text-2xl font-bold font-mono-tabular text-slate-900">
              {portfolioMetrics.portfolioSpi.toFixed(2)}
            </p>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-slate-500">Schedule Var (SV):</span>
              <span
                className={
                  portfolioMetrics.portfolioSv < 0
                    ? 'text-amber-700 font-semibold'
                    : 'text-emerald-700 font-semibold'
                }
              >
                {portfolioMetrics.portfolioSv >= 0 ? '+' : ''}
                {formatEur(portfolioMetrics.portfolioSv)}
              </span>
            </div>
          </div>

          {/* KPI 4: Blended Gross Margin (%) */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500">
              Blended Gross Margin (%)
            </p>
            <p className="mt-1.5 text-2xl font-bold font-mono-tabular text-slate-900">
              {portfolioMetrics.blendedGrossMarginPct.toFixed(1)}%
            </p>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-slate-500">EV Earned to Date:</span>
              <span className="text-slate-800 font-semibold">
                {formatEur(portfolioMetrics.totalEv, true)}
              </span>
            </div>
          </div>

          {/* KPI 5: Consultant Utilization Rate (%) */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500">
              Consultant Utilization Rate
            </p>
            <p className="mt-1.5 text-2xl font-bold font-mono-tabular text-slate-900">
              {portfolioMetrics.weightedUtilizationPct.toFixed(1)}%
            </p>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-slate-500">Deployed Headcount:</span>
              <span className="text-indigo-700 font-semibold">
                {portfolioMetrics.totalConsultants} Consultants
              </span>
            </div>
          </div>
        </section>

        {/* PORTFOLIO WORK-PACKAGES LEDGER & INLINE EVM CONTROL TABLE */}
        <section
          id="portfolio-grid"
          className="bg-white border border-slate-200 rounded-lg overflow-hidden"
        >
          {/* Table Toolbar */}
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Live Deterministic Earned Value &amp; Margin Ledger (Edit any numeric cell inline)
              </p>
              <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                Active Infrastructure &amp; Consulting Work-Packages ({filteredPackages.length})
              </h2>
            </div>

            {/* Filter, Search, CSV Upload / Export Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter corridor, risk, code..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 w-48"
                />
              </div>

              {/* Interactive RAG Filter Segmented Controls */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
                {(['ALL', 'RED', 'AMBER', 'GREEN'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setRagFilter(status)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      ragFilter === status
                        ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status === 'ALL' ? `All (${computedPackages.length})` : status}
                  </button>
                ))}
              </div>

              {/* Hidden CSV File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload CSV
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>

              <button
                type="button"
                onClick={handleResetPortfolio}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Reset to 6 default European Railway & Energy work-packages"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Baseline
              </button>
            </div>
          </div>

          {/* Notification Banner for CSV Upload / New Row */}
          {uploadAlert && (
            <div
              className={`px-5 py-2.5 text-xs flex items-center justify-between border-b ${
                uploadAlert.type === 'error'
                  ? 'bg-red-50 text-red-800 border-red-200'
                  : 'bg-indigo-50/70 text-indigo-950 border-indigo-100'
              }`}
            >
              <span>{uploadAlert.message}</span>
              <button
                type="button"
                onClick={() => setUploadAlert(null)}
                className="text-xs font-semibold underline ml-4 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* High-Density EVM Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-[11px] font-semibold tracking-tight">
                  <th className="py-3 px-3 whitespace-nowrap">Work-Package &amp; Primary Risk</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">BAC (€)</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">PV (€)</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">EV (€)</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">AC (€)</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap bg-slate-800">CPI</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap bg-slate-800">SPI</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap bg-slate-800">EAC (€)</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">Bill (€/d)</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">Cost (€/d)</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap bg-slate-800">Margin %</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">FTEs</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">Util %</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">RAG Status</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredPackages.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="py-10 text-center text-slate-500">
                      No work-packages match the selected filter criteria.{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setRagFilter('ALL');
                          setSearchQuery('');
                        }}
                        className="text-indigo-600 font-semibold underline ml-1 cursor-pointer"
                      >
                        Clear filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredPackages.map((wp) => {
                    const isSelected = wp.id === selectedPackageId;
                    return (
                      <tr
                        key={wp.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-indigo-50/45' : 'hover:bg-slate-50'
                        }`}
                      >
                        {/* Work-Package Title, Sector & Editable Primary Risk Factor */}
                        <td className="py-2.5 px-3 min-w-[270px] max-w-[330px]">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono-tabular">
                            <span className="font-semibold text-slate-800">{wp.code}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">{wp.sector}</span>
                          </div>
                          <input
                            type="text"
                            value={wp.name}
                            onChange={(e) => handleInlineUpdate(wp.id, 'name', e.target.value)}
                            className="w-full font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-600 focus:bg-white focus:outline-none py-0.5 text-xs"
                            aria-label={`${wp.code} name`}
                          />
                          <input
                            type="text"
                            value={wp.primaryRiskFactor}
                            onChange={(e) =>
                              handleInlineUpdate(wp.id, 'primaryRiskFactor', e.target.value)
                            }
                            className="w-full text-[11px] text-slate-500 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-600 focus:bg-white focus:outline-none py-0.5 truncate"
                            title={wp.primaryRiskFactor}
                            aria-label={`${wp.code} primary risk factor`}
                          />
                        </td>

                        {/* Editable BAC (€) */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular">
                          <input
                            type="number"
                            step={25000}
                            min={10000}
                            value={wp.bac}
                            onChange={(e) => handleInlineUpdate(wp.id, 'bac', e.target.value)}
                            className="w-24 text-right px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white"
                          />
                        </td>

                        {/* Editable PV (€) */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular">
                          <input
                            type="number"
                            step={25000}
                            min={1000}
                            value={wp.pv}
                            onChange={(e) => handleInlineUpdate(wp.id, 'pv', e.target.value)}
                            className="w-24 text-right px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white"
                          />
                        </td>

                        {/* Editable EV (€) */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular">
                          <input
                            type="number"
                            step={25000}
                            min={1000}
                            value={wp.ev}
                            onChange={(e) => handleInlineUpdate(wp.id, 'ev', e.target.value)}
                            className="w-24 text-right px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white"
                          />
                        </td>

                        {/* Editable AC (€) */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular">
                          <input
                            type="number"
                            step={25000}
                            min={1000}
                            value={wp.ac}
                            onChange={(e) => handleInlineUpdate(wp.id, 'ac', e.target.value)}
                            className="w-24 text-right px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white"
                          />
                        </td>

                        {/* Computed CPI */}
                        <td
                          className={`py-2.5 px-2 text-right font-mono-tabular font-semibold bg-slate-50/70 ${
                            wp.cpi < 0.9
                              ? 'text-red-700'
                              : wp.cpi < 0.97
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {wp.cpi.toFixed(2)}
                        </td>

                        {/* Computed SPI */}
                        <td
                          className={`py-2.5 px-2 text-right font-mono-tabular font-semibold bg-slate-50/70 ${
                            wp.spi < 0.88
                              ? 'text-red-700'
                              : wp.spi < 0.96
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {wp.spi.toFixed(2)}
                        </td>

                        {/* Computed EAC (€) */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular font-medium bg-slate-50/70 whitespace-nowrap">
                          <span className={wp.eac > wp.bac ? 'text-red-700' : 'text-slate-900'}>
                            {formatEur(wp.eac)}
                          </span>
                          <span className="block text-[10px] text-slate-500">
                            CV: {formatEur(wp.cv, true)}
                          </span>
                        </td>

                        {/* Editable Client Billing Rate (€/day) */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular">
                          <input
                            type="number"
                            step={10}
                            min={200}
                            value={wp.billingRate}
                            onChange={(e) =>
                              handleInlineUpdate(wp.id, 'billingRate', e.target.value)
                            }
                            className="w-16 text-right px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white"
                          />
                        </td>

                        {/* Editable Loaded Consultant Cost (€/day) */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular">
                          <input
                            type="number"
                            step={10}
                            min={100}
                            value={wp.loadedCost}
                            onChange={(e) =>
                              handleInlineUpdate(wp.id, 'loadedCost', e.target.value)
                            }
                            className="w-16 text-right px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white"
                          />
                        </td>

                        {/* Computed Gross Margin % */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular font-semibold bg-slate-50/70 text-slate-900">
                          {wp.grossMarginPct.toFixed(1)}%
                        </td>

                        {/* Editable Assigned Consultants */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular">
                          <input
                            type="number"
                            step={1}
                            min={1}
                            max={200}
                            value={wp.assignedConsultants}
                            onChange={(e) =>
                              handleInlineUpdate(wp.id, 'assignedConsultants', e.target.value)
                            }
                            className="w-14 text-right px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white"
                          />
                        </td>

                        {/* Editable Utilization (%) */}
                        <td className="py-2.5 px-2 text-right font-mono-tabular">
                          <input
                            type="number"
                            step={1}
                            min={10}
                            max={100}
                            value={wp.utilization}
                            onChange={(e) =>
                              handleInlineUpdate(wp.id, 'utilization', e.target.value)
                            }
                            className="w-14 text-right px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white"
                          />
                        </td>

                        {/* Automatic RAG Status */}
                        <td className="py-2.5 px-3 text-center whitespace-nowrap font-mono-tabular">
                          <span
                            className={`text-xs font-bold ${
                              wp.rag === 'RED'
                                ? 'text-red-700'
                                : wp.rag === 'AMBER'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {wp.rag}
                          </span>
                        </td>

                        {/* Row Actions: Simulate Recovery / Delete */}
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPackageId(wp.id);
                                document
                                  .getElementById('recovery-simulator')
                                  ?.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-xs border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                isSelected
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                              title="Open in What-If Margin & Recovery Simulator"
                            >
                              <SlidersHorizontal className="w-3 h-3" />
                              Simulate
                            </button>
                            {workPackages.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeletePackage(wp.id)}
                                className="p-1 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                                title="Remove work-package"
                                aria-label={`Delete ${wp.code}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>

              {/* Portfolio Totals Summary Footer Row */}
              <tfoot>
                <tr className="bg-slate-100 border-t-2 border-slate-300 font-mono-tabular text-xs font-semibold text-slate-900">
                  <td className="py-3 px-3 font-sans">
                    PORTFOLIO AGGREGATE / WEIGHTED TOTAL ({computedPackages.length} Work-Packages)
                  </td>
                  <td className="py-3 px-2 text-right">{formatEur(portfolioMetrics.totalBac)}</td>
                  <td className="py-3 px-2 text-right">{formatEur(portfolioMetrics.totalPv)}</td>
                  <td className="py-3 px-2 text-right">{formatEur(portfolioMetrics.totalEv)}</td>
                  <td className="py-3 px-2 text-right">{formatEur(portfolioMetrics.totalAc)}</td>
                  <td
                    className={`py-3 px-2 text-right ${
                      portfolioMetrics.portfolioCpi < 0.9
                        ? 'text-red-700'
                        : portfolioMetrics.portfolioCpi < 0.97
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {portfolioMetrics.portfolioCpi.toFixed(2)}
                  </td>
                  <td
                    className={`py-3 px-2 text-right ${
                      portfolioMetrics.portfolioSpi < 0.88
                        ? 'text-red-700'
                        : portfolioMetrics.portfolioSpi < 0.96
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {portfolioMetrics.portfolioSpi.toFixed(2)}
                  </td>
                  <td className="py-3 px-2 text-right">
                    {formatEur(portfolioMetrics.portfolioEac)}
                  </td>
                  <td className="py-3 px-2 text-right text-slate-500">—</td>
                  <td className="py-3 px-2 text-right text-slate-500">—</td>
                  <td className="py-3 px-2 text-right">
                    {portfolioMetrics.blendedGrossMarginPct.toFixed(1)}%
                  </td>
                  <td className="py-3 px-2 text-right">{portfolioMetrics.totalConsultants}</td>
                  <td className="py-3 px-2 text-right">
                    {portfolioMetrics.weightedUtilizationPct.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={
                        portfolioMetrics.portfolioRag === 'RED'
                          ? 'text-red-700'
                          : portfolioMetrics.portfolioRag === 'AMBER'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }
                    >
                      {portfolioMetrics.portfolioRag}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-sans font-normal text-slate-500">
                    SV: {formatEur(portfolioMetrics.portfolioSv, true)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* EXECUTIVE VISUALS: Chart 1 (PV vs EV vs AC) & Chart 2 (CPI vs SPI Quadrant) */}
        <ExecutiveCharts
          packages={computedPackages}
          selectedPackageId={selectedPackageId}
          onSelectPackage={(id) => setSelectedPackageId(id)}
        />

        {/* INTERACTIVE WHAT-IF MARGIN & RECOVERY SIMULATOR */}
        <RecoverySimulator
          packages={computedPackages}
          selectedPackageId={selectedPackageId}
          onSelectPackage={(id) => setSelectedPackageId(id)}
          onApplyRecoveryScenario={handleApplyRecoveryScenario}
        />

        {/* STEERING-COMMITTEE COPILOT (BUILT-IN DEMO MODE + LIVE SERVER GEMINI AI) */}
        <SteeringCopilot
          metrics={portfolioMetrics}
          packages={computedPackages}
          onExportCsv={handleExportCsv}
        />
      </main>

      {/* QUIET EXECUTIVE FOOTER */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            RailPulse PMO · European Railway, Energy &amp; Digital Transformation Project Control Suite
          </span>
          <span className="font-mono-tabular">
            Formulas: CPI = EV/AC · SPI = EV/PV · EAC = BAC/CPI · RAG Thresholds: Red (&lt;0.90 CPI / &lt;0.88 SPI) · Amber (&lt;0.97 CPI / &lt;0.96 SPI)
          </span>
        </div>
      </footer>

      {/* ADD WORK-PACKAGE MODAL */}
      <WorkPackageModal
        isOpen={isAddModalOpen}
        nextIndex={workPackages.length + 1}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddWorkPackage}
      />
    </div>
  );
}
