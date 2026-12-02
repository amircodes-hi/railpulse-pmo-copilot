export type RagStatus = 'RED' | 'AMBER' | 'GREEN';

export type SectorDomain = 'Railway Systems' | 'Energy & Traction' | 'Digital PMO';

export interface WorkPackage {
  id: string;
  code: string;
  name: string;
  sector: SectorDomain;
  bac: number; // Budget at Completion (€)
  pv: number; // Planned Value (€)
  ev: number; // Earned Value (€)
  ac: number; // Actual Cost (€)
  billingRate: number; // Client Billing Rate (€/day)
  loadedCost: number; // Loaded Consultant Cost (€/day)
  assignedConsultants: number;
  utilization: number; // Utilization (%)
  primaryRiskFactor: string;
  baselineDurationWeeks: number;
}

export interface ComputedWorkPackage extends WorkPackage {
  cpi: number; // EV / AC
  spi: number; // EV / PV
  cv: number; // EV - AC
  sv: number; // EV - PV
  eac: number; // BAC / CPI
  vac: number; // BAC - EAC
  grossMarginPct: number; // ((Billing Rate - Loaded Consultant Cost) / Billing Rate) * 100
  rag: RagStatus;
  estimatedDelayWeeks: number;
}

export interface PortfolioMetrics {
  totalBac: number;
  totalPv: number;
  totalEv: number;
  totalAc: number;
  portfolioCpi: number;
  portfolioSpi: number;
  portfolioCv: number;
  portfolioSv: number;
  portfolioEac: number;
  portfolioVac: number;
  blendedGrossMarginPct: number;
  weightedUtilizationPct: number;
  totalConsultants: number;
  portfolioRag: RagStatus;
  redCount: number;
  amberCount: number;
  greenCount: number;
}

export interface SimulatorAdjustments {
  consultantDelta: number; // Reallocate Consultants (+/-)
  billingRateOverride: number; // Adjust Daily Billing Rate (€)
  mitigateSlippagePct: number; // Mitigate Schedule Slippage (%)
  targetUtilizationPct: number; // Target Utilization (%)
}

export interface SimulationComparison {
  currentEac: number;
  recoveryEac: number;
  eacSavings: number;
  currentCpi: number;
  recoveryCpi: number;
  currentSpi: number;
  recoverySpi: number;
  currentMarginPct: number;
  recoveryMarginPct: number;
  currentMarginEur: number;
  recoveryMarginEur: number;
  currentDelayWeeks: number;
  recoveryDelayWeeks: number;
  currentRag: RagStatus;
  recoveryRag: RagStatus;
}

export interface SteeringBrief {
  headline: string;
  healthSummary: string;
  criticalPackages: {
    name: string;
    rag: string;
    metricsLine: string;
    rootCause: string;
  }[];
  mitigationPlan: {
    action: string;
    owner: string;
    deadline: string;
    financialImpactEur: string;
  }[];
  escalationTalkingPoints: string[];
}
