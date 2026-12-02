import { ComputedWorkPackage, SectorDomain, WorkPackage } from '../types';

export const INITIAL_WORK_PACKAGES: WorkPackage[] = [
  {
    id: 'wp-1',
    code: 'WP-101',
    name: 'ERTMS Signaling Upgrade — Naples–Bari Corridor',
    sector: 'Railway Systems',
    bac: 4250000,
    pv: 2680000,
    ev: 2290000,
    ac: 2630000,
    billingRate: 1180,
    loadedCost: 760,
    assignedConsultants: 18,
    utilization: 81,
    primaryRiskFactor: 'Night track-possession window cancellations & interlocking firmware rework',
    baselineDurationWeeks: 52,
  },
  {
    id: 'wp-2',
    code: 'WP-102',
    name: 'Traction Power Substation Audit — Lombardy',
    sector: 'Energy & Traction',
    bac: 1850000,
    pv: 1120000,
    ev: 1055000,
    ac: 1110000,
    billingRate: 1120,
    loadedCost: 710,
    assignedConsultants: 9,
    utilization: 87,
    primaryRiskFactor: '3kV DC harmonic filtering compliance & transformer oil DGA lab backlog',
    baselineDurationWeeks: 36,
  },
  {
    id: 'wp-3',
    code: 'WP-103',
    name: 'Rolling Stock RAMS Certification',
    sector: 'Railway Systems',
    bac: 2400000,
    pv: 1580000,
    ev: 1340000,
    ac: 1515000,
    billingRate: 1240,
    loadedCost: 830,
    assignedConsultants: 12,
    utilization: 78,
    primaryRiskFactor: 'EN 50126 / EN 50129 ISA safety case hazard log closure bottlenecks',
    baselineDurationWeeks: 44,
  },
  {
    id: 'wp-4',
    code: 'WP-104',
    name: 'High-Speed Track Telemetry Integration',
    sector: 'Digital PMO',
    bac: 1620000,
    pv: 980000,
    ev: 1015000,
    ac: 975000,
    billingRate: 1090,
    loadedCost: 650,
    assignedConsultants: 8,
    utilization: 93,
    primaryRiskFactor: 'Wayside fiber-optic acoustic sensor calibration across tunnel segments',
    baselineDurationWeeks: 32,
  },
  {
    id: 'wp-5',
    code: 'WP-105',
    name: 'Grid Renewable Interconnection PMO',
    sector: 'Energy & Traction',
    bac: 3100000,
    pv: 1940000,
    ev: 1810000,
    ac: 1925000,
    billingRate: 1150,
    loadedCost: 735,
    assignedConsultants: 14,
    utilization: 85,
    primaryRiskFactor: 'HV substation bay permitting & TSO grid-code dynamic stability studies',
    baselineDurationWeeks: 48,
  },
  {
    id: 'wp-6',
    code: 'WP-106',
    name: 'Digital Twin & Open-Data Reporting Rollout',
    sector: 'Digital PMO',
    bac: 1380000,
    pv: 840000,
    ev: 882000,
    ac: 825000,
    billingRate: 1060,
    loadedCost: 625,
    assignedConsultants: 7,
    utilization: 94,
    primaryRiskFactor: 'BIM IFC 4.3 schema federation with legacy SAP PM asset registry',
    baselineDurationWeeks: 28,
  },
];

export function parsePortfolioCsv(csvText: string): WorkPackage[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one work-package row.');
  }

  // Split CSV respecting quotes
  const splitCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if ((ch === ',' || ch === ';') && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const findCol = (keywords: string[], fallbackIdx: number): number => {
    const idx = headers.findIndex((h) => keywords.some((k) => h.includes(k)));
    return idx >= 0 ? idx : fallbackIdx;
  };

  const nameIdx = findCol(['name', 'package', 'title', 'work'], 0);
  const sectorIdx = findCol(['sector', 'domain', 'category'], 1);
  const bacIdx = findCol(['bac', 'budget', 'contract'], 2);
  const pvIdx = findCol(['pv', 'planned'], 3);
  const evIdx = findCol(['ev', 'earned'], 4);
  const acIdx = findCol(['ac', 'actual'], 5);
  const billIdx = findCol(['billing', 'rate', 'tariff'], 6);
  const costIdx = findCol(['loaded', 'cost'], 7);
  const staffIdx = findCol(['consultant', 'staff', 'fte', 'headcount'], 8);
  const utilIdx = findCol(['util'], 9);
  const riskIdx = findCol(['risk', 'factor', 'note'], 10);

  const normalizeSector = (raw: string): SectorDomain => {
    const lower = (raw || '').toLowerCase();
    if (lower.includes('energy') || lower.includes('grid') || lower.includes('traction')) {
      return 'Energy & Traction';
    }
    if (lower.includes('digital') || lower.includes('twin') || lower.includes('telemetry')) {
      return 'Digital PMO';
    }
    return 'Railway Systems';
  };

  const cleanNumber = (raw: string | undefined, fallback: number): number => {
    if (!raw) return fallback;
    const cleaned = raw.replace(/[€$£%\s]/g, '').replace(/,/g, '');
    const num = Number(cleaned);
    return Number.isFinite(num) && num >= 0 ? num : fallback;
  };

  const parsed: WorkPackage[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 4) continue;

    const name = cols[nameIdx] || `Imported Work-Package #${i}`;
    const bac = cleanNumber(cols[bacIdx], 1500000);
    const pv = cleanNumber(cols[pvIdx], Math.round(bac * 0.6));
    const ev = cleanNumber(cols[evIdx], Math.round(pv * 0.94));
    const ac = cleanNumber(cols[acIdx], Math.round(ev * 1.05));
    const billingRate = cleanNumber(cols[billIdx], 1120);
    const loadedCost = cleanNumber(cols[costIdx], 720);
    const assignedConsultants = Math.max(1, Math.round(cleanNumber(cols[staffIdx], 10)));
    const utilization = Math.min(100, Math.max(10, Math.round(cleanNumber(cols[utilIdx], 85))));
    const primaryRiskFactor =
      cols[riskIdx] || 'Schedule interface dependency & regulatory verification gate';

    parsed.push({
      id: `wp-csv-${Date.now()}-${i}`,
      code: `WP-${100 + i}`,
      name,
      sector: normalizeSector(cols[sectorIdx] || name),
      bac,
      pv,
      ev,
      ac,
      billingRate,
      loadedCost,
      assignedConsultants,
      utilization,
      primaryRiskFactor,
      baselineDurationWeeks: 40,
    });
  }

  if (parsed.length === 0) {
    throw new Error('No valid work-package rows could be parsed from the CSV file.');
  }

  return parsed;
}

export function exportPortfolioToCsv(packages: ComputedWorkPackage[]): string {
  const headers = [
    'Code',
    'Work-Package Name',
    'Sector',
    'BAC (EUR)',
    'PV (EUR)',
    'EV (EUR)',
    'AC (EUR)',
    'CPI',
    'SPI',
    'CV (EUR)',
    'SV (EUR)',
    'EAC (EUR)',
    'Billing Rate (EUR/day)',
    'Loaded Cost (EUR/day)',
    'Gross Margin (%)',
    'Consultants',
    'Utilization (%)',
    'RAG Status',
    'Primary Risk Factor',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = packages.map((wp) =>
    [
      wp.code,
      wp.name,
      wp.sector,
      wp.bac,
      wp.pv,
      wp.ev,
      wp.ac,
      wp.cpi.toFixed(3),
      wp.spi.toFixed(3),
      wp.cv,
      wp.sv,
      Math.round(wp.eac),
      wp.billingRate,
      wp.loadedCost,
      wp.grossMarginPct.toFixed(2),
      wp.assignedConsultants,
      wp.utilization,
      wp.rag,
      wp.primaryRiskFactor,
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
