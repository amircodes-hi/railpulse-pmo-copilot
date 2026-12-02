import React, { useState } from 'react';
import { ComputedWorkPackage, PortfolioMetrics, SteeringBrief } from '../types';
import { generateDeterministicSteeringBrief } from '../utils/evmEngine';
import {
  FileText,
  Copy,
  Check,
  Download,
  RefreshCw,
  AlertTriangle,
  ShieldAlert,
  Briefcase,
} from 'lucide-react';

interface SteeringCopilotProps {
  metrics: PortfolioMetrics;
  packages: ComputedWorkPackage[];
  onExportCsv: () => void;
}

export const SteeringCopilot: React.FC<SteeringCopilotProps> = ({
  metrics,
  packages,
  onExportCsv,
}) => {
  const [language, setLanguage] = useState<'en' | 'it'>('en');
  const [engineMode, setEngineMode] = useState<'demo' | 'gemini'>('demo');
  const [brief, setBrief] = useState<SteeringBrief>(() =>
    generateDeterministicSteeringBrief(metrics, packages, 'en')
  );
  const [sourceTag, setSourceTag] = useState<'deterministic' | 'gemini-live'>('deterministic');
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);

  const handleLanguageSwitch = (newLang: 'en' | 'it') => {
    setLanguage(newLang);
    setBrief(generateDeterministicSteeringBrief(metrics, packages, newLang));
    setSourceTag('deterministic');
    setStatusNote(null);
  };

  const handleGenerateBrief = async () => {
    setIsGenerating(true);
    setStatusNote(null);

    if (engineMode === 'demo') {
      const generated = generateDeterministicSteeringBrief(metrics, packages, language);
      setBrief(generated);
      setSourceTag('deterministic');
      setIsGenerating(false);
      return;
    }

    // Attempt live server-side Gemini API synthesis, with instant deterministic fallback if secret not configured
    try {
      const response = await fetch('/api/steering-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          portfolioSummary: metrics,
          workPackages: packages.map((p) => ({
            code: p.code,
            name: p.name,
            sector: p.sector,
            bac: p.bac,
            pv: p.pv,
            ev: p.ev,
            ac: p.ac,
            cpi: Number(p.cpi.toFixed(2)),
            spi: Number(p.spi.toFixed(2)),
            eac: Math.round(p.eac),
            grossMarginPct: Number(p.grossMarginPct.toFixed(1)),
            assignedConsultants: p.assignedConsultants,
            utilization: p.utilization,
            rag: p.rag,
            estimatedDelayWeeks: Number(p.estimatedDelayWeeks.toFixed(1)),
            primaryRiskFactor: p.primaryRiskFactor,
          })),
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const fallback = generateDeterministicSteeringBrief(metrics, packages, language);
        setBrief(fallback);
        setSourceTag('deterministic');
        setStatusNote(
          errData.error ||
            'Server Gemini API secret not active; synthesized brief using Built-In Deterministic Portfolio Engine.'
        );
      } else {
        const data = await response.json();
        if (data?.brief) {
          setBrief(data.brief);
          setSourceTag('gemini-live');
        }
      }
    } catch {
      const fallback = generateDeterministicSteeringBrief(metrics, packages, language);
      setBrief(fallback);
      setSourceTag('deterministic');
      setStatusNote(
        'Synthesized brief via Built-In Deterministic Portfolio Engine (offline/demo safe mode).'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const buildMarkdownBrief = (): string => {
    const title =
      language === 'it'
        ? '# RAILPULSE PMO — BRIEF ESECUTIVO COMITATO DIRETTIVO (STEERING COMMITTEE)'
        : '# RAILPULSE PMO — WEEKLY STEERING-COMMITTEE EXECUTIVE BRIEF';

    const sec1 =
      language === 'it'
        ? '## 1. Sintesi Esecutiva Portafoglio (Pyramid Principle)'
        : '## 1. Executive Portfolio Health Summary (Pyramid Principle)';
    const sec2 =
      language === 'it'
        ? '## 2. Top 3 Work-Package Critici (Rosso/Ambra) & Cause Radice'
        : '## 2. Top 3 Red/Amber Work-Packages & Root Causes';
    const sec3 =
      language === 'it'
        ? '## 3. Piano di Mitigazione Azionabile (Owner, Scadenza, Impatto €)'
        : '## 3. Actionable Mitigation Plan (Owner, Deadline, Financial Impact €)';
    const sec4 =
      language === 'it'
        ? '## 4. Punti di Escalation Commerciale per il Business Manager'
        : '## 4. Client Escalation Talking Points for the Business Manager';

    const pkgLines = brief.criticalPackages
      .map(
        (cp, idx) =>
          `### ${idx + 1}. [${cp.rag}] ${cp.name}\n- **Metrics:** ${cp.metricsLine}\n- **Root Cause:** ${cp.rootCause}`
      )
      .join('\n\n');

    const mitLines = brief.mitigationPlan
      .map(
        (m, idx) =>
          `${idx + 1}. **${m.action}**\n   - Owner: ${m.owner} | Deadline: ${m.deadline} | Impact: ${m.financialImpactEur}`
      )
      .join('\n');

    const escLines = brief.escalationTalkingPoints.map((pt) => `- ${pt}`).join('\n');

    return `${title}\n\n${sec1}\n**${brief.headline}**\n\n${brief.healthSummary}\n\n${sec2}\n${pkgLines}\n\n${sec3}\n${mitLines}\n\n${sec4}\n${escLines}\n`;
  };

  const handleCopyMarkdown = async () => {
    const md = buildMarkdownBrief();
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2500);
    } catch {
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2500);
    }
  };

  return (
    <section
      id="steering-copilot"
      className="bg-white border border-slate-200 rounded-lg p-6"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            04. Executive Governance &amp; Boardroom Synthesis
          </p>
          <h2 className="text-lg font-semibold text-slate-900 mt-0.5 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            Steering-Committee Executive Brief Copilot
          </h2>
        </div>

        {/* Controls: Engine Mode, Language Toggle (EN/IT), Primary Generate CTA */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Synthesis Mode Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setEngineMode('demo')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                engineMode === 'demo'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Built-In Demo Mode
            </button>
            <button
              type="button"
              onClick={() => setEngineMode('gemini')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                engineMode === 'gemini'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gemini AI Server Mode
            </button>
          </div>

          {/* Language Toggle: English / Italian */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => handleLanguageSwitch('en')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'en'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English (EN)
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch('it')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'it'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Italiano (IT)
            </button>
          </div>

          {/* Generate Button */}
          <button
            type="button"
            onClick={handleGenerateBrief}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            {isGenerating
              ? language === 'it'
                ? 'Elaborazione Brief...'
                : 'Synthesizing Brief...'
              : 'Generate Weekly Steering-Committee Executive Brief'}
          </button>
        </div>
      </div>

      {statusNote && (
        <div className="mt-4 px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-md text-xs text-slate-700 flex items-center justify-between">
          <span>{statusNote}</span>
          <span className="font-mono-tabular text-slate-500">
            Engine: {sourceTag === 'gemini-live' ? 'Gemini AI Server' : 'Deterministic Math Engine'}
          </span>
        </div>
      )}

      {/* Brief Document Canvas */}
      <div className="mt-6 space-y-6">
        {/* 1. Pyramid Principle Executive Headline & Health Summary */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
            <span className="font-semibold text-slate-800">
              {language === 'it'
                ? '01. Sintesi Esecutiva Portafoglio (Pyramid Principle: Headline First)'
                : '01. Executive Portfolio Health Summary (Pyramid Principle: Headline First)'}
            </span>
            <span className="font-mono-tabular">
              {sourceTag === 'gemini-live'
                ? 'Source: Gemini 4 Server Analysis'
                : 'Source: Live Deterministic EVM Telemetry'}
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-900 leading-relaxed">
            {brief.headline}
          </p>
          <p className="mt-2.5 text-xs text-slate-700 leading-relaxed">
            {brief.healthSummary}
          </p>
        </div>

        {/* 2. Top 3 Red/Amber Work-Packages & Root Causes */}
        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            {language === 'it'
              ? '02. Top 3 Work-Package Rosso/Ambra & Analisi Cause Radice'
              : '02. Top 3 Red/Amber Work-Packages & Root Causes'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {brief.criticalPackages.map((item, idx) => (
              <div
                key={idx}
                className="border border-slate-200 rounded-lg p-4 bg-white flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-mono-tabular font-semibold text-slate-500">
                      PRIORITY #{idx + 1}
                    </span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        item.rag === 'RED'
                          ? 'text-red-700'
                          : item.rag === 'AMBER'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      RAG: {item.rag}
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-slate-900 leading-snug">
                    {item.name}
                  </h4>
                  <p className="mt-2 font-mono-tabular text-[11px] text-indigo-900 bg-indigo-50/70 p-2 rounded-xs border border-indigo-100">
                    {item.metricsLine}
                  </p>
                </div>
                <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                  {item.rootCause}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Actionable Mitigation Plan & 4. Client Escalation Talking Points */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Mitigation Plan Table (7 cols) */}
          <div className="lg:col-span-7 border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-indigo-600" />
                {language === 'it'
                  ? '03. Piano di Mitigazione Azionabile (Owner, Scadenza, Impatto €)'
                  : '03. Actionable Mitigation Plan (Owner, Deadline, Financial Impact €)'}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Intervention &amp; Scope</th>
                    <th className="py-2.5 px-3">Owner</th>
                    <th className="py-2.5 px-3">Deadline</th>
                    <th className="py-2.5 px-4 text-right">Financial Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {brief.mitigationPlan.map((plan, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-3 px-4 text-slate-800 leading-relaxed">
                        {plan.action}
                      </td>
                      <td className="py-3 px-3 text-slate-600 font-medium whitespace-nowrap">
                        {plan.owner}
                      </td>
                      <td className="py-3 px-3 font-mono-tabular text-slate-600 whitespace-nowrap">
                        {plan.deadline}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular font-semibold text-emerald-700 text-right whitespace-nowrap">
                        {plan.financialImpactEur}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Client Escalation Talking Points (5 cols) */}
          <div className="lg:col-span-5 border border-slate-200 rounded-lg p-4 bg-slate-50/50 flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 pb-2.5 border-b border-slate-200 flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-teal-700" />
                {language === 'it'
                  ? '04. Punti di Escalation Cliente per il Business Manager'
                  : '04. Client Escalation Talking Points for the Business Manager'}
              </h3>
              <ol className="mt-3 space-y-3 text-xs text-slate-700 list-decimal list-inside">
                {brief.escalationTalkingPoints.map((pt, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {pt}
                  </li>
                ))}
              </ol>
            </div>

            {/* Bottom Export Action Bar */}
            <div className="mt-5 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedMd ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copied Brief (Markdown)
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Brief (Markdown)
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Export Portfolio Report (CSV)
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
