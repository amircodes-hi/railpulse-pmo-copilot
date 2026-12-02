import React, { useState } from 'react';
import { ComputedWorkPackage } from '../types';
import { formatEur } from '../utils/evmEngine';

interface ExecutiveChartsProps {
  packages: ComputedWorkPackage[];
  selectedPackageId: string;
  onSelectPackage: (id: string) => void;
}

export const ExecutiveCharts: React.FC<ExecutiveChartsProps> = ({
  packages,
  selectedPackageId,
  onSelectPackage,
}) => {
  const [hoveredBarId, setHoveredBarId] = useState<string | null>(null);
  const [hoveredDotId, setHoveredDotId] = useState<string | null>(null);

  // Max value for Chart 1 (PV vs EV vs AC)
  const maxVal = Math.max(
    1000000,
    ...packages.flatMap((p) => [p.pv, p.ev, p.ac])
  );
  const yMax = Math.ceil(maxVal / 500000) * 500000;
  const yTicks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax];

  // Scatter plot domain for Chart 2 (SPI on X, CPI on Y)
  const minAxis = 0.78;
  const maxAxis = 1.12;
  const clampAxis = (v: number) => Math.min(maxAxis, Math.max(minAxis, v));
  const toPct = (v: number) => ((clampAxis(v) - minAxis) / (maxAxis - minAxis)) * 100;

  // Threshold percentages in scatter plot
  const spiRedPct = toPct(0.88);
  const spiAmberPct = toPct(0.96);
  const spiOnePct = toPct(1.0);

  const cpiRedPct = 100 - toPct(0.9);
  const cpiAmberPct = 100 - toPct(0.97);
  const cpiOnePct = 100 - toPct(1.0);

  const hoveredDotPkg = packages.find((p) => p.id === (hoveredDotId || selectedPackageId));

  return (
    <section id="executive-charts" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* CHART 1: Grouped Bar Chart (PV vs EV vs AC) */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-slate-500">
                01. Earned Value Cost &amp; Schedule Baseline Comparison
              </p>
              <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                Planned Value (PV) vs. Earned Value (EV) vs. Actual Cost (AC)
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-slate-400 inline-block rounded-xs" />
                PV (Planned)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-indigo-600 inline-block rounded-xs" />
                EV (Earned)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-teal-600 inline-block rounded-xs" />
                AC (Actual Cost)
              </span>
            </div>
          </div>

          {/* SVG Grouped Bar Chart */}
          <div className="mt-6 relative">
            <div className="h-72 flex">
              {/* Y-Axis Labels */}
              <div className="w-16 pr-2 flex flex-col justify-between text-right font-mono-tabular text-xs text-slate-500 pb-8">
                {[...yTicks].reverse().map((tick, idx) => (
                  <span key={idx}>{formatEur(tick, true)}</span>
                ))}
              </div>

              {/* Plot Area */}
              <div className="flex-1 relative border-l border-b border-slate-200 pb-8">
                {/* Horizontal grid hairlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => (
                  <div
                    key={idx}
                    style={{ top: `${ratio * (100 - 11)}%` }}
                    className="absolute inset-x-0 border-t border-slate-100 pointer-events-none"
                  />
                ))}

                {/* Grouped Bars */}
                <div className="absolute inset-0 bottom-8 flex items-end justify-around px-3">
                  {packages.map((wp) => {
                    const pvHeight = Math.max(4, (wp.pv / yMax) * 100);
                    const evHeight = Math.max(4, (wp.ev / yMax) * 100);
                    const acHeight = Math.max(4, (wp.ac / yMax) * 100);
                    const isSelected = wp.id === selectedPackageId;
                    const isHovered = wp.id === hoveredBarId;

                    return (
                      <div
                        key={wp.id}
                        onMouseEnter={() => setHoveredBarId(wp.id)}
                        onMouseLeave={() => setHoveredBarId(null)}
                        onClick={() => onSelectPackage(wp.id)}
                        className={`group relative h-full flex-1 max-w-24 flex flex-col justify-end items-center px-1.5 cursor-pointer transition-colors ${
                          isSelected ? 'bg-indigo-50/50' : 'hover:bg-slate-50'
                        }`}
                      >
                        {/* Hover Tooltip */}
                        {isHovered && (
                          <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 w-56 bg-slate-900 text-white text-xs rounded-md p-2.5 shadow-lg pointer-events-none">
                            <p className="font-semibold text-white truncate">
                              {wp.code} · {wp.name}
                            </p>
                            <div className="mt-1.5 space-y-0.5 font-mono-tabular text-[11px] text-slate-200">
                              <div className="flex justify-between">
                                <span>Planned (PV):</span>
                                <span>{formatEur(wp.pv)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Earned (EV):</span>
                                <span>{formatEur(wp.ev)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Actual (AC):</span>
                                <span>{formatEur(wp.ac)}</span>
                              </div>
                              <div className="flex justify-between pt-1 border-t border-slate-700 text-white font-medium">
                                <span>CV / SV:</span>
                                <span>
                                  {formatEur(wp.cv, true)} / {formatEur(wp.sv, true)}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="w-full h-full flex items-end justify-center gap-1 pt-4">
                          {/* PV Bar */}
                          <div
                            style={{ height: `${pvHeight}%` }}
                            className="w-3.5 bg-slate-400 rounded-t-xs transition-transform duration-150 group-hover:opacity-90"
                            title={`PV: ${formatEur(wp.pv)}`}
                          />
                          {/* EV Bar */}
                          <div
                            style={{ height: `${evHeight}%` }}
                            className="w-3.5 bg-indigo-600 rounded-t-xs transition-transform duration-150 group-hover:opacity-90"
                            title={`EV: ${formatEur(wp.ev)}`}
                          />
                          {/* AC Bar */}
                          <div
                            style={{ height: `${acHeight}%` }}
                            className={`w-3.5 rounded-t-xs transition-transform duration-150 ${
                              wp.ac > wp.ev ? 'bg-red-600' : 'bg-teal-600'
                            }`}
                            title={`AC: ${formatEur(wp.ac)}`}
                          />
                        </div>

                        {/* X-Axis Code Label */}
                        <div className="absolute -bottom-7 inset-x-0 text-center">
                          <span
                            className={`font-mono-tabular text-xs font-medium ${
                              isSelected ? 'text-indigo-700 underline' : 'text-slate-700'
                            }`}
                          >
                            {wp.code}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Note: Actual Cost (AC) bar renders in crimson when AC exceeds Earned Value (EV &lt; AC cost overrun).
          </span>
          <span className="font-mono-tabular text-slate-700">
            Click any bar cluster to load into Recovery Simulator
          </span>
        </div>
      </div>

      {/* CHART 2: CPI vs. SPI Scatter Quadrant Chart */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
        <div>
          <div className="pb-4 border-b border-slate-200">
            <p className="text-xs font-medium text-slate-500">
              02. Performance Index Quadrant Matrix
            </p>
            <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
              CPI vs. SPI Governance Zones
            </h2>
          </div>

          <div className="mt-6 flex">
            {/* Y-Axis Title & Ticks */}
            <div className="w-12 pr-2 flex flex-col justify-between items-end font-mono-tabular text-xs text-slate-500 pb-6">
              <span>1.10</span>
              <span>1.00</span>
              <span>0.95</span>
              <span>0.90</span>
              <span>0.80</span>
            </div>

            {/* Quadrant Canvas */}
            <div className="flex-1">
              <div className="relative h-64 border border-slate-300 rounded-xs overflow-hidden bg-amber-50/35">
                {/* Top-Right Green Zone: On Budget & On Schedule (SPI >= 0.96, CPI >= 0.97) */}
                <div
                  style={{
                    left: `${spiAmberPct}%`,
                    top: 0,
                    right: 0,
                    height: `${cpiAmberPct}%`,
                  }}
                  className="absolute bg-emerald-50/80 border-l border-b border-emerald-300/80"
                >
                  <span className="absolute top-2 right-2.5 text-[11px] font-semibold text-emerald-800">
                    ON BUDGET &amp; ON SCHEDULE
                  </span>
                </div>

                {/* Bottom-Left Red Alert Zone: Over Budget & Behind Schedule (SPI < 0.88 or CPI < 0.90) */}
                <div
                  style={{
                    left: 0,
                    top: `${cpiRedPct}%`,
                    right: 0,
                    bottom: 0,
                  }}
                  className="absolute bg-red-50/75 border-t border-red-200"
                />
                <div
                  style={{
                    left: 0,
                    top: 0,
                    width: `${spiRedPct}%`,
                    bottom: 0,
                  }}
                  className="absolute bg-red-50/75 border-r border-red-200"
                />

                <span className="absolute bottom-2 left-2.5 text-[11px] font-semibold text-red-800 z-10">
                  ALERT: OVER BUDGET &amp; BEHIND SCHEDULE
                </span>

                {/* Target 1.00 Baseline Hairlines */}
                <div
                  style={{ left: `${spiOnePct}%` }}
                  className="absolute inset-y-0 border-l border-dashed border-slate-400 pointer-events-none"
                />
                <div
                  style={{ top: `${cpiOnePct}%` }}
                  className="absolute inset-x-0 border-t border-dashed border-slate-400 pointer-events-none"
                />

                {/* Work-Package Nodes */}
                {packages.map((wp) => {
                  const xPct = toPct(wp.spi);
                  const yPct = 100 - toPct(wp.cpi);
                  const isSelected = wp.id === selectedPackageId;

                  const nodeColor =
                    wp.rag === 'RED'
                      ? 'bg-red-600 text-white border-red-800'
                      : wp.rag === 'AMBER'
                      ? 'bg-amber-500 text-slate-950 border-amber-700'
                      : 'bg-emerald-600 text-white border-emerald-800';

                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onSelectPackage(wp.id)}
                      onMouseEnter={() => setHoveredDotId(wp.id)}
                      onMouseLeave={() => setHoveredDotId(null)}
                      style={{ left: `${xPct}%`, top: `${yPct}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 px-1.5 py-0.5 rounded-xs border text-[11px] font-mono-tabular font-semibold shadow-xs transition-transform duration-150 cursor-pointer whitespace-nowrap ${nodeColor} ${
                        isSelected ? 'ring-2 ring-slate-900 scale-110' : 'hover:scale-105'
                      }`}
                      title={`${wp.code} — CPI: ${wp.cpi.toFixed(2)}, SPI: ${wp.spi.toFixed(2)}`}
                    >
                      {wp.code}
                    </button>
                  );
                })}
              </div>

              {/* X-Axis Labels */}
              <div className="mt-1.5 flex justify-between font-mono-tabular text-xs text-slate-500">
                <span>SPI 0.80</span>
                <span>0.88 (Red)</span>
                <span>0.96 (Amber)</span>
                <span>1.00</span>
                <span>1.10</span>
              </div>
            </div>
          </div>
        </div>

        {/* Active Inspection Bar */}
        {hoveredDotPkg && (
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-800 truncate max-w-xs">
              {hoveredDotPkg.code}: {hoveredDotPkg.name}
            </span>
            <span className="font-mono-tabular text-slate-600">
              CPI <strong className="text-slate-900">{hoveredDotPkg.cpi.toFixed(2)}</strong> · SPI{' '}
              <strong className="text-slate-900">{hoveredDotPkg.spi.toFixed(2)}</strong> · RAG{' '}
              <strong
                className={
                  hoveredDotPkg.rag === 'RED'
                    ? 'text-red-700'
                    : hoveredDotPkg.rag === 'AMBER'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }
              >
                {hoveredDotPkg.rag}
              </strong>
            </span>
          </div>
        )}
      </div>
    </section>
  );
};
