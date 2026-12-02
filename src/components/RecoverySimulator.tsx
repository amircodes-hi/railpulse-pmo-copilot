import React, { useEffect, useState } from 'react';
import { ComputedWorkPackage, SimulatorAdjustments } from '../types';
import { formatEur, simulateWorkPackageRecovery } from '../utils/evmEngine';
import { RotateCcw, CheckCircle2, SlidersHorizontal, ArrowRight } from 'lucide-react';

interface RecoverySimulatorProps {
  packages: ComputedWorkPackage[];
  selectedPackageId: string;
  onSelectPackage: (id: string) => void;
  onApplyRecoveryScenario: (
    packageId: string,
    updates: {
      assignedConsultants: number;
      billingRate: number;
      utilization: number;
      ev: number;
    }
  ) => void;
}

export const RecoverySimulator: React.FC<RecoverySimulatorProps> = ({
  packages,
  selectedPackageId,
  onSelectPackage,
  onApplyRecoveryScenario,
}) => {
  const activePackage =
    packages.find((p) => p.id === selectedPackageId) ||
    packages.find((p) => p.rag === 'RED') ||
    packages[0];

  const [adjustments, setAdjustments] = useState<SimulatorAdjustments>({
    consultantDelta: 0,
    billingRateOverride: activePackage ? activePackage.billingRate : 1150,
    mitigateSlippagePct: 45,
    targetUtilizationPct: activePackage ? Math.min(95, activePackage.utilization + 7) : 88,
  });

  const [appliedBanner, setAppliedBanner] = useState(false);

  // Sync slider defaults when selected work-package changes
  useEffect(() => {
    if (activePackage) {
      setAdjustments({
        consultantDelta: activePackage.rag === 'RED' ? 2 : 0,
        billingRateOverride: activePackage.billingRate,
        mitigateSlippagePct: activePackage.rag === 'GREEN' ? 20 : 50,
        targetUtilizationPct: Math.min(96, Math.max(85, activePackage.utilization + 6)),
      });
      setAppliedBanner(false);
    }
  }, [activePackage?.id]);

  if (!activePackage) {
    return null;
  }

  const sim = simulateWorkPackageRecovery(activePackage, adjustments);

  const handleReset = () => {
    setAdjustments({
      consultantDelta: 0,
      billingRateOverride: activePackage.billingRate,
      mitigateSlippagePct: 0,
      targetUtilizationPct: activePackage.utilization,
    });
    setAppliedBanner(false);
  };

  const handleCommitToPortfolio = () => {
    const newConsultants = Math.max(1, activePackage.assignedConsultants + adjustments.consultantDelta);
    // Translate recovered CPI/SPI back to updated Earned Value for the live portfolio table
    const impliedEv = Math.round(activePackage.ac * sim.recoveryCpi);
    onApplyRecoveryScenario(activePackage.id, {
      assignedConsultants: newConsultants,
      billingRate: adjustments.billingRateOverride,
      utilization: adjustments.targetUtilizationPct,
      ev: impliedEv,
    });
    setAppliedBanner(true);
  };

  const ragBadgeStyle = (rag: string) => {
    if (rag === 'RED') return 'text-red-700 font-semibold';
    if (rag === 'AMBER') return 'text-amber-700 font-semibold';
    return 'text-emerald-700 font-semibold';
  };

  return (
    <section
      id="recovery-simulator"
      className="bg-white border border-slate-200 rounded-lg p-6"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            03. Interactive Parametric Margin &amp; Schedule Recovery Lab
          </p>
          <h2 className="text-lg font-semibold text-slate-900 mt-0.5 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
            &ldquo;What-If&rdquo; Margin &amp; EAC Recovery Simulator
          </h2>
        </div>

        {/* Work-Package Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="sim-wp-select" className="text-xs font-medium text-slate-600">
            Target Work-Package:
          </label>
          <select
            id="sim-wp-select"
            value={activePackage.id}
            onChange={(e) => onSelectPackage(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          >
            {packages.map((wp) => (
              <option key={wp.id} value={wp.id}>
                [{wp.rag}] {wp.code} — {wp.name} (CPI {wp.cpi.toFixed(2)} / SPI {wp.spi.toFixed(2)})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Sliders
          </button>
        </div>
      </div>

      {/* Main 12-Col Split: Sliders (5 cols) vs Side-by-Side Comparison (7 cols) */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: 4 Interactive Sliders */}
        <div className="lg:col-span-5 space-y-5 bg-slate-50/80 border border-slate-200/80 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-600 pb-2 border-b border-slate-200">
            <span className="font-semibold text-slate-900">Recovery Levers</span>
            <span>
              Baseline: {activePackage.assignedConsultants} FTEs · €{activePackage.billingRate}/day ·{' '}
              {activePackage.utilization}% Util
            </span>
          </div>

          {/* Slider 1: Reallocate Consultants (+/-) */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1.5">
              <label htmlFor="slider-consultants" className="text-slate-700">
                1. Reallocate Consultants (+/-)
              </label>
              <span className="font-mono-tabular font-semibold text-indigo-700">
                {adjustments.consultantDelta > 0
                  ? `+${adjustments.consultantDelta}`
                  : adjustments.consultantDelta}{' '}
                FTE ({Math.max(1, activePackage.assignedConsultants + adjustments.consultantDelta)}{' '}
                total)
              </span>
            </div>
            <input
              id="slider-consultants"
              type="range"
              min={-6}
              max={10}
              step={1}
              value={adjustments.consultantDelta}
              onChange={(e) =>
                setAdjustments((prev) => ({
                  ...prev,
                  consultantDelta: Number(e.target.value),
                }))
              }
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular mt-0.5">
              <span>-6 FTE (Lean Cell)</span>
              <span>0 (Baseline)</span>
              <span>+10 FTE (Task Force)</span>
            </div>
          </div>

          {/* Slider 2: Adjust Daily Billing Rate (€) */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1.5">
              <label htmlFor="slider-billing" className="text-slate-700">
                2. Adjust Daily Billing Rate (€/day)
              </label>
              <span className="font-mono-tabular font-semibold text-indigo-700">
                €{adjustments.billingRateOverride}/day (Loaded Cost: €{activePackage.loadedCost}/day)
              </span>
            </div>
            <input
              id="slider-billing"
              type="range"
              min={850}
              max={1650}
              step={10}
              value={adjustments.billingRateOverride}
              onChange={(e) =>
                setAdjustments((prev) => ({
                  ...prev,
                  billingRateOverride: Number(e.target.value),
                }))
              }
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular mt-0.5">
              <span>€850/day</span>
              <span>Baseline €{activePackage.billingRate}</span>
              <span>€1,650/day</span>
            </div>
          </div>

          {/* Slider 3: Mitigate Schedule Slippage (%) */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1.5">
              <label htmlFor="slider-slippage" className="text-slate-700">
                3. Mitigate Schedule Slippage (%)
              </label>
              <span className="font-mono-tabular font-semibold text-teal-700">
                {adjustments.mitigateSlippagePct}% slippage compression
              </span>
            </div>
            <input
              id="slider-slippage"
              type="range"
              min={0}
              max={100}
              step={5}
              value={adjustments.mitigateSlippagePct}
              onChange={(e) =>
                setAdjustments((prev) => ({
                  ...prev,
                  mitigateSlippagePct: Number(e.target.value),
                }))
              }
              className="w-full accent-teal-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular mt-0.5">
              <span>0% (No Intervention)</span>
              <span>50% (Fast-Track HIL)</span>
              <span>100% (Full Recovery)</span>
            </div>
          </div>

          {/* Slider 4: Target Utilization (%) */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1.5">
              <label htmlFor="slider-utilization" className="text-slate-700">
                4. Target Consultant Utilization (%)
              </label>
              <span className="font-mono-tabular font-semibold text-teal-700">
                {adjustments.targetUtilizationPct}% billable utilization
              </span>
            </div>
            <input
              id="slider-utilization"
              type="range"
              min={65}
              max={98}
              step={1}
              value={adjustments.targetUtilizationPct}
              onChange={(e) =>
                setAdjustments((prev) => ({
                  ...prev,
                  targetUtilizationPct: Number(e.target.value),
                }))
              }
              className="w-full accent-teal-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono-tabular mt-0.5">
              <span>65%</span>
              <span>Baseline {activePackage.utilization}%</span>
              <span>98% (Peak Cap)</span>
            </div>
          </div>
        </div>

        {/* RIGHT: Side-by-Side Current Forecast vs. Recovery Scenario */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-mono-tabular text-slate-300">
                  {activePackage.code} · {activePackage.sector}
                </span>
                <h3 className="text-sm font-semibold text-white">
                  Current Forecast vs. Recovery Scenario — {activePackage.name}
                </h3>
              </div>
              <div className="font-mono-tabular text-xs flex items-center gap-2">
                <span className="text-slate-300">Posture Shift:</span>
                <span className="font-semibold text-white">{sim.currentRag}</span>
                <ArrowRight className="w-3.5 h-3.5 text-teal-400" />
                <span className="font-semibold text-teal-300">{sim.recoveryRag}</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">Control Metric</th>
                    <th className="py-3 px-4 text-right">Current Forecast</th>
                    <th className="py-3 px-4 text-right">Recovery Scenario</th>
                    <th className="py-3 px-4 text-right">Net Impact / Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs font-mono-tabular">
                  {/* EAC Row */}
                  <tr className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-sans font-medium text-slate-900">
                      Estimate at Completion (EAC €)
                      <span className="block text-[11px] font-normal text-slate-500">
                        Contract BAC: {formatEur(activePackage.bac)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700">
                      {formatEur(sim.currentEac)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                      {formatEur(sim.recoveryEac)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-semibold ${
                        sim.eacSavings >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {sim.eacSavings >= 0
                        ? `${formatEur(sim.eacSavings)} saved`
                        : `+${formatEur(Math.abs(sim.eacSavings))} cost`}
                    </td>
                  </tr>

                  {/* Gross Margin (% and €) Row */}
                  <tr className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-sans font-medium text-slate-900">
                      Project Gross Margin (% &amp; €)
                      <span className="block text-[11px] font-normal text-slate-500">
                        Daily Spread &amp; Risk-Adjusted Contribution
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700">
                      {sim.currentMarginPct.toFixed(1)}% ({formatEur(sim.currentMarginEur, true)})
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                      {sim.recoveryMarginPct.toFixed(1)}% ({formatEur(sim.recoveryMarginEur, true)})
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-semibold ${
                        sim.recoveryMarginPct - sim.currentMarginPct >= 0
                          ? 'text-emerald-700'
                          : 'text-red-700'
                      }`}
                    >
                      {sim.recoveryMarginPct - sim.currentMarginPct >= 0 ? '+' : ''}
                      {(sim.recoveryMarginPct - sim.currentMarginPct).toFixed(1)} pts (
                      {sim.recoveryMarginEur - sim.currentMarginEur >= 0 ? '+' : ''}
                      {formatEur(sim.recoveryMarginEur - sim.currentMarginEur, true)})
                    </td>
                  </tr>

                  {/* Delivery Delay (weeks) Row */}
                  <tr className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-sans font-medium text-slate-900">
                      Projected Delivery Delay (Weeks)
                      <span className="block text-[11px] font-normal text-slate-500">
                        Baseline Duration: {activePackage.baselineDurationWeeks} weeks
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700">
                      +{sim.currentDelayWeeks.toFixed(1)} wks
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                      +{sim.recoveryDelayWeeks.toFixed(1)} wks
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-semibold ${
                        sim.currentDelayWeeks - sim.recoveryDelayWeeks >= 0
                          ? 'text-emerald-700'
                          : 'text-red-700'
                      }`}
                    >
                      {sim.currentDelayWeeks - sim.recoveryDelayWeeks >= 0
                        ? `-${(sim.currentDelayWeeks - sim.recoveryDelayWeeks).toFixed(1)} wks recovered`
                        : `+${Math.abs(sim.currentDelayWeeks - sim.recoveryDelayWeeks).toFixed(1)} wks slip`}
                    </td>
                  </tr>

                  {/* CPI & SPI Performance Indices Row */}
                  <tr className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-sans font-medium text-slate-900">
                      EVM Indices (CPI / SPI &amp; RAG)
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700">
                      {sim.currentCpi.toFixed(2)} / {sim.currentSpi.toFixed(2)} ·{' '}
                      <span className={ragBadgeStyle(sim.currentRag)}>{sim.currentRag}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                      {sim.recoveryCpi.toFixed(2)} / {sim.recoverySpi.toFixed(2)} ·{' '}
                      <span className={ragBadgeStyle(sim.recoveryRag)}>{sim.recoveryRag}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-indigo-700">
                      CPI {sim.recoveryCpi - sim.currentCpi >= 0 ? '+' : ''}
                      {(sim.recoveryCpi - sim.currentCpi).toFixed(2)} · SPI{' '}
                      {sim.recoverySpi - sim.currentSpi >= 0 ? '+' : ''}
                      {(sim.recoverySpi - sim.currentSpi).toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Action Footer */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-600">
              {appliedBanner ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  Recovery parameters committed to live portfolio table for {activePackage.code}.
                </span>
              ) : (
                <span>
                  Primary Risk Factor: <strong className="text-slate-800">{activePackage.primaryRiskFactor}</strong>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCommitToPortfolio}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Commit Recovery Scenario to Live Portfolio
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
