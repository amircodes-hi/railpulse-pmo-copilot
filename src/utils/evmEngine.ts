import {
  ComputedWorkPackage,
  PortfolioMetrics,
  RagStatus,
  SimulationComparison,
  SimulatorAdjustments,
  SteeringBrief,
  WorkPackage,
} from '../types';

/**
 * Automatic RAG Status rule:
 * Red if CPI < 0.90 or SPI < 0.88;
 * Amber if CPI < 0.97 or SPI < 0.96;
 * Green otherwise.
 */
export function evaluateRagStatus(cpi: number, spi: number): RagStatus {
  if (cpi < 0.9 || spi < 0.88) {
    return 'RED';
  }
  if (cpi < 0.97 || spi < 0.96) {
    return 'AMBER';
  }
  return 'GREEN';
}

export function computeWorkPackageEvm(wp: WorkPackage): ComputedWorkPackage {
  const safeAc = wp.ac > 0 ? wp.ac : 1;
  const safePv = wp.pv > 0 ? wp.pv : 1;
  const safeBilling = wp.billingRate > 0 ? wp.billingRate : 1;

  const cpi = wp.ev / safeAc;
  const spi = wp.ev / safePv;
  const cv = wp.ev - wp.ac;
  const sv = wp.ev - wp.pv;

  const safeCpi = cpi > 0.05 ? cpi : 0.05;
  const eac = wp.bac / safeCpi;
  const vac = wp.bac - eac;

  const grossMarginPct = ((wp.billingRate - wp.loadedCost) / safeBilling) * 100;
  const rag = evaluateRagStatus(cpi, spi);

  // Schedule delay in weeks derived from baseline duration and SPI
  const safeSpi = spi > 0.1 ? spi : 0.1;
  const projectedTotalWeeks = wp.baselineDurationWeeks / safeSpi;
  const estimatedDelayWeeks = Math.max(0, projectedTotalWeeks - wp.baselineDurationWeeks);

  return {
    ...wp,
    cpi,
    spi,
    cv,
    sv,
    eac,
    vac,
    grossMarginPct,
    rag,
    estimatedDelayWeeks,
  };
}

export function computePortfolioMetrics(packages: ComputedWorkPackage[]): PortfolioMetrics {
  if (packages.length === 0) {
    return {
      totalBac: 0,
      totalPv: 0,
      totalEv: 0,
      totalAc: 0,
      portfolioCpi: 1,
      portfolioSpi: 1,
      portfolioCv: 0,
      portfolioSv: 0,
      portfolioEac: 0,
      portfolioVac: 0,
      blendedGrossMarginPct: 0,
      weightedUtilizationPct: 0,
      totalConsultants: 0,
      portfolioRag: 'GREEN',
      redCount: 0,
      amberCount: 0,
      greenCount: 0,
    };
  }

  let totalBac = 0;
  let totalPv = 0;
  let totalEv = 0;
  let totalAc = 0;
  let totalConsultants = 0;
  let weightedUtilNumerator = 0;
  let weightedBillingNumerator = 0;
  let weightedCostNumerator = 0;

  let redCount = 0;
  let amberCount = 0;
  let greenCount = 0;

  for (const wp of packages) {
    totalBac += wp.bac;
    totalPv += wp.pv;
    totalEv += wp.ev;
    totalAc += wp.ac;
    totalConsultants += wp.assignedConsultants;

    const consultantWeight = Math.max(1, wp.assignedConsultants);
    weightedUtilNumerator += wp.utilization * consultantWeight;

    // Weight blended margin by BAC * Utilization * Consultants active capacity
    const capacityFactor = consultantWeight * (wp.utilization / 100);
    weightedBillingNumerator += wp.billingRate * capacityFactor;
    weightedCostNumerator += wp.loadedCost * capacityFactor;

    if (wp.rag === 'RED') redCount++;
    else if (wp.rag === 'AMBER') amberCount++;
    else greenCount++;
  }

  const portfolioCpi = totalAc > 0 ? totalEv / totalAc : 1;
  const portfolioSpi = totalPv > 0 ? totalEv / totalPv : 1;
  const portfolioCv = totalEv - totalAc;
  const portfolioSv = totalEv - totalPv;
  const portfolioEac = portfolioCpi > 0.05 ? totalBac / portfolioCpi : totalBac;
  const portfolioVac = totalBac - portfolioEac;

  const blendedGrossMarginPct =
    weightedBillingNumerator > 0
      ? ((weightedBillingNumerator - weightedCostNumerator) / weightedBillingNumerator) * 100
      : 0;

  const weightedUtilizationPct =
    totalConsultants > 0
      ? weightedUtilNumerator / totalConsultants
      : packages.reduce((acc, p) => acc + p.utilization, 0) / packages.length;

  const portfolioRag = evaluateRagStatus(portfolioCpi, portfolioSpi);

  return {
    totalBac,
    totalPv,
    totalEv,
    totalAc,
    portfolioCpi,
    portfolioSpi,
    portfolioCv,
    portfolioSv,
    portfolioEac,
    portfolioVac,
    blendedGrossMarginPct,
    weightedUtilizationPct,
    totalConsultants,
    portfolioRag,
    redCount,
    amberCount,
    greenCount,
  };
}

/**
 * Deterministic What-If Margin & Recovery Simulator math
 */
export function simulateWorkPackageRecovery(
  wp: ComputedWorkPackage,
  adj: SimulatorAdjustments
): SimulationComparison {
  const currentEac = wp.eac;
  const currentCpi = wp.cpi;
  const currentSpi = wp.spi;
  const currentMarginPct = wp.grossMarginPct;
  const currentMarginEur = wp.bac * (currentMarginPct / 100) - Math.max(0, currentEac - wp.bac) * 0.65;
  const currentDelayWeeks = wp.estimatedDelayWeeks;

  // 1. Billing rate impact on Gross Margin %
  const effectiveBillingRate = Math.max(100, adj.billingRateOverride);
  const utilEfficiencyGain = (adj.targetUtilizationPct - wp.utilization) / 100;

  // Higher utilization distributes fixed bench overhead and reduces effective loaded cost per billed day
  const adjustedLoadedCost = wp.loadedCost * (1 - utilEfficiencyGain * 0.22);
  const recoveryMarginPct =
    ((effectiveBillingRate - adjustedLoadedCost) / effectiveBillingRate) * 100;

  // 2. SPI recovery from schedule slippage mitigation (%) and consultant reallocation
  const baseConsultants = Math.max(1, wp.assignedConsultants);
  const staffRatioDelta = adj.consultantDelta / baseConsultants;
  const slippageReductionFactor = adj.mitigateSlippagePct / 100;

  // Recover schedule gap toward 1.00+
  const scheduleDeficit = Math.max(0, 1 - currentSpi);
  const spiGainFromMitigation = scheduleDeficit * slippageReductionFactor;
  const spiGainFromStaffing = staffRatioDelta * 0.045 * (adj.targetUtilizationPct / 85);
  const recoverySpi = Math.min(1.12, Math.max(0.5, currentSpi + spiGainFromMitigation + spiGainFromStaffing));

  // 3. CPI recovery from utilization efficiency, slippage compression (reduces standing army burn), and rate card
  const costDeficit = Math.max(0, 1 - currentCpi);
  const cpiGainFromMitigation = costDeficit * (slippageReductionFactor * 0.65);
  const cpiGainFromUtilization = Math.max(-0.08, utilEfficiencyGain * 0.28);
  // Adding extra staff adds slight coordination burn unless utilization & slippage improve
  const cpiStaffImpact = adj.consultantDelta > 0 ? -adj.consultantDelta * 0.006 : Math.abs(adj.consultantDelta) * 0.012;
  const billingRateLiftFactor = ((effectiveBillingRate - wp.billingRate) / Math.max(1, wp.billingRate)) * 0.35;

  const recoveryCpi = Math.min(
    1.15,
    Math.max(0.55, currentCpi + cpiGainFromMitigation + cpiGainFromUtilization + cpiStaffImpact + billingRateLiftFactor)
  );

  const recoveryEac = wp.bac / recoveryCpi;
  const eacSavings = currentEac - recoveryEac;

  const projectedRecoveryWeeks = wp.baselineDurationWeeks / recoverySpi;
  const recoveryDelayWeeks = Math.max(0, projectedRecoveryWeeks - wp.baselineDurationWeeks);

  const recoveryMarginEur =
    wp.bac * (recoveryMarginPct / 100) - Math.max(0, recoveryEac - wp.bac) * 0.5;

  const recoveryRag = evaluateRagStatus(recoveryCpi, recoverySpi);

  return {
    currentEac,
    recoveryEac,
    eacSavings,
    currentCpi,
    recoveryCpi,
    currentSpi,
    recoverySpi,
    currentMarginPct,
    recoveryMarginPct,
    currentMarginEur,
    recoveryMarginEur,
    currentDelayWeeks,
    recoveryDelayWeeks,
    currentRag: wp.rag,
    recoveryRag,
  };
}

export function formatEur(value: number, compact = false): string {
  if (compact && Math.abs(value) >= 1_000_000) {
    return `€${(value / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(value) >= 1_000) {
    return `€${(value / 1_000).toFixed(0)}k`;
  }
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Generates an instantaneous, mathematically accurate Steering-Committee Brief
 * using live portfolio calculations (Built-In Safe Public Demo Mode).
 */
export function generateDeterministicSteeringBrief(
  metrics: PortfolioMetrics,
  packages: ComputedWorkPackage[],
  language: 'en' | 'it'
): SteeringBrief {
  // Sort by severity (lowest combined CPI + SPI first)
  const sortedBySeverity = [...packages].sort(
    (a, b) => a.cpi + a.spi - (b.cpi + b.spi)
  );
  const topThree = sortedBySeverity.slice(0, 3);
  const eacOverrun = Math.max(0, metrics.portfolioEac - metrics.totalBac);

  if (language === 'it') {
    return {
      headline: `POSTURA PORTAFOGLIO [${metrics.portfolioRag}]: CPI ${metrics.portfolioCpi.toFixed(
        2
      )} · SPI ${metrics.portfolioSpi.toFixed(2)} su un BAC complessivo di ${formatEur(
        metrics.totalBac
      )}, con EAC proiettato a ${formatEur(metrics.portfolioEac)} (scostamento a finire ${
        eacOverrun > 0 ? `+${formatEur(eacOverrun)}` : formatEur(metrics.portfolioVac)
      }) e Margine Lordo Blended al ${metrics.blendedGrossMarginPct.toFixed(1)}%.`,
      healthSummary: `L'analisi Earned Value evidenzia ${metrics.redCount} Work-Package in stato CRITICO (Rosso) e ${
        metrics.amberCount
      } in ATTENZIONE (Ambra) su ${
        packages.length
      } commesse attive. La Varianza Costi aggregata (CV = ${formatEur(
        metrics.portfolioCv
      )}) e la Varianza Schedulazione (SV = ${formatEur(
        metrics.portfolioSv
      )}) riflettono rallentamenti nelle finestre di interruzione binari e colli di bottiglia nelle omologazioni di sicurezza ferroviaria/energetica, parzialmente compensati dalle attività Digital PMO. Il tasso di utilizzo medio ponderato dei ${
        metrics.totalConsultants
      } consulenti attestato al ${metrics.weightedUtilizationPct.toFixed(
        1
      )}% richiede un ribilanciamento immediato delle risorse senior.`,
      criticalPackages: topThree.map((wp) => ({
        name: `${wp.code} — ${wp.name}`,
        rag: wp.rag,
        metricsLine: `CPI: ${wp.cpi.toFixed(2)} | SPI: ${wp.spi.toFixed(2)} | EAC: ${formatEur(
          wp.eac
        )} (Delta vs BAC: ${formatEur(wp.eac - wp.bac)}) | Margine: ${wp.grossMarginPct.toFixed(
          1
        )}% | Ritardo stimato: +${wp.estimatedDelayWeeks.toFixed(1)} sett.`,
        rootCause: `Fattore di rischio primario: "${wp.primaryRiskFactor}". L'attuale burn-rate (${formatEur(
          wp.ac
        )} AC contro ${formatEur(
          wp.ev
        )} EV) con ${wp.assignedConsultants} consulenti al ${wp.utilization}% di utilizzo erode la marginalità giornaliera (${wp.billingRate} €/gg tariffa vs ${wp.loadedCost} €/gg costo pieno).`,
      })),
      mitigationPlan: topThree.map((wp, idx) => {
        const potentialRecovery = Math.max(25000, Math.round((wp.eac - wp.bac) * 0.55));
        const owners = [
          'PMO Corridor Director & Lead RAMS Partner',
          'Grid & Traction Practice Manager',
          'Commercial Account Director & QA Lead',
        ];
        const deadlines = ['Entro 10 gg (W+2)', 'Entro 15 gg (W+3)', 'Entro 21 gg (Fine Mese)'];
        return {
          action: `Rinegoziazione Variation Order su "${wp.name}", riallocazione task non-critici a risorse mid-level e incremento utilizzo target al ${Math.min(
            94,
            wp.utilization + 8
          )}% per riassorbire lo slippage schedulato.`,
          owner: owners[idx % owners.length],
          deadline: deadlines[idx % deadlines.length],
          financialImpactEur: `+${formatEur(potentialRecovery)} recupero EAC`,
        };
      }),
      escalationTalkingPoints: [
        `Attivazione formale di Change Request / Variation Order per i ritardi esogeni legati a "${
          topThree[0]?.primaryRiskFactor ?? 'accesso infrastruttura'
        }", proteggendo ${formatEur(Math.max(45000, eacOverrun * 0.45))} di extra-costi di presidio cantiere.`,
        `Proposta di rimodulazione del piano di rilascio (Fast-Track / Parallel Testing) sui pacchetti con SPI < 0.90 per recuperare circa ${(
          topThree.reduce((acc, w) => acc + w.estimatedDelayWeeks, 0) * 0.45
        ).toFixed(1)} settimane complessive prima della milestone regolatoria ANSFISA / Terna.`,
        `Revisione indicizzazione tariffe giornaliere (+4,5% / +6,0% su profili Principal Systems Engineer) a fronte dell'estensione dell'impegno specialistico oltre la baseline contrattuale.`,
      ],
    };
  }

  return {
    headline: `PORTFOLIO POSTURE [${metrics.portfolioRag}]: Portfolio CPI at ${metrics.portfolioCpi.toFixed(
      2
    )} and SPI at ${metrics.portfolioSpi.toFixed(2)} across ${formatEur(
      metrics.totalBac
    )} BAC, projecting an Estimate at Completion (EAC) of ${formatEur(
      metrics.portfolioEac
    )} (${eacOverrun > 0 ? `+${formatEur(eacOverrun)} cost overrun risk` : `${formatEur(metrics.portfolioVac)} favorable variance`}) at a ${metrics.blendedGrossMarginPct.toFixed(
      1
    )}% Blended Gross Margin.`,
    healthSummary: `Deterministic Earned Value analysis identifies ${metrics.redCount} RED and ${
      metrics.amberCount
    } AMBER work-packages out of ${
      packages.length
    } active infrastructure & transformation mandates. Cumulative Cost Variance (CV = ${formatEur(
      metrics.portfolioCv
    )}) and Schedule Variance (SV = ${formatEur(
      metrics.portfolioSv
    )}) are primarily driven by track-possession window compressions, Independent Safety Assessor (ISA) review cycles, and traction power harmonics remediation. Weighted consultant utilization across ${
      metrics.totalConsultants
    } deployed specialists stands at ${metrics.weightedUtilizationPct.toFixed(
      1
    )}%, signaling an immediate opportunity to rebalance senior engineering capacity.`,
    criticalPackages: topThree.map((wp) => ({
      name: `${wp.code} — ${wp.name}`,
      rag: wp.rag,
      metricsLine: `CPI: ${wp.cpi.toFixed(2)} | SPI: ${wp.spi.toFixed(2)} | EAC: ${formatEur(
        wp.eac
      )} (Variance: ${formatEur(wp.eac - wp.bac)}) | Gross Margin: ${wp.grossMarginPct.toFixed(
        1
      )}% | Projected Slippage: +${wp.estimatedDelayWeeks.toFixed(1)} wks`,
      rootCause: `Primary Risk Driver: "${wp.primaryRiskFactor}". Current burn rate (${formatEur(
        wp.ac
      )} AC vs. ${formatEur(wp.ev)} EV) across ${wp.assignedConsultants} consultants at ${
        wp.utilization
      }% utilization compresses daily spread (€${wp.billingRate}/day billed vs. €${
        wp.loadedCost
      }/day loaded cost).`,
    })),
    mitigationPlan: topThree.map((wp, idx) => {
      const potentialRecovery = Math.max(25000, Math.round((wp.eac - wp.bac) * 0.55));
      const owners = [
        'Corridor PMO Director & ERTMS Lead Partner',
        'Traction Power & Grid Practice Lead',
        'RAMS Assurance Principal & Commercial Manager',
      ];
      const deadlines = ['Within 10 Days (W+2)', 'Within 15 Days (W+3)', 'Within 21 Days (Month-End)'];
      return {
        action: `Execute scope freeze & Variation Order on "${wp.name}", shift routine verification packages to high-utilization delivery cells, and lift target utilization to ${Math.min(
          94,
          wp.utilization + 8
        )}% to compress standing-team burn.`,
        owner: owners[idx % owners.length],
        deadline: deadlines[idx % deadlines.length],
        financialImpactEur: `+${formatEur(potentialRecovery)} EAC Cost Avoidance`,
      };
    }),
    escalationTalkingPoints: [
      `Table formal Variation Order (VO) covering client-side prerequisites and "${
        topThree[0]?.primaryRiskFactor ?? 'corridor access delays'
      }" to ring-fence ${formatEur(Math.max(45000, eacOverrun * 0.45))} in extended engineering standby costs.`,
      `Propose parallelized HIL/lab validation and phased dossier submission for work-packages below 0.90 SPI, recovering ~${(
        topThree.reduce((acc, w) => acc + w.estimatedDelayWeeks, 0) * 0.45
      ).toFixed(1)} weeks ahead of the Q4 regulatory safety gate.`,
      `Apply contractual rate-card indexation (+5.0% daily billing adjustment on Principal RAMS & Signaling Architects) linked to accelerated milestone recovery.`,
    ],
  };
}
