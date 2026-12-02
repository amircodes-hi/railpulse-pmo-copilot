import React, { useState } from 'react';
import { SectorDomain, WorkPackage } from '../types';
import { X } from 'lucide-react';

interface WorkPackageModalProps {
  isOpen: boolean;
  nextIndex: number;
  onClose: () => void;
  onAdd: (wp: WorkPackage) => void;
}

export const WorkPackageModal: React.FC<WorkPackageModalProps> = ({
  isOpen,
  nextIndex,
  onClose,
  onAdd,
}) => {
  const [name, setName] = useState('ETCS Level 2 Trackside Balise Verification — Milan–Verona');
  const [sector, setSector] = useState<SectorDomain>('Railway Systems');
  const [bac, setBac] = useState(2150000);
  const [pv, setPv] = useState(1250000);
  const [ev, setEv] = useState(1110000);
  const [ac, setAc] = useState(1240000);
  const [billingRate, setBillingRate] = useState(1190);
  const [loadedCost, setLoadedCost] = useState(755);
  const [assignedConsultants, setAssignedConsultants] = useState(11);
  const [utilization, setUtilization] = useState(84);
  const [baselineDurationWeeks, setBaselineDurationWeeks] = useState(40);
  const [primaryRiskFactor, setPrimaryRiskFactor] = useState(
    'RBC handover test bench availability & night possession safety escort scheduling'
  );

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newWp: WorkPackage = {
      id: `wp-${Date.now()}`,
      code: `WP-${100 + nextIndex}`,
      name: name.trim() || `Infrastructure Mandate WP-${100 + nextIndex}`,
      sector,
      bac: Math.max(50000, Number(bac) || 1000000),
      pv: Math.max(10000, Number(pv) || 500000),
      ev: Math.max(10000, Number(ev) || 480000),
      ac: Math.max(10000, Number(ac) || 510000),
      billingRate: Math.max(200, Number(billingRate) || 1100),
      loadedCost: Math.max(100, Number(loadedCost) || 700),
      assignedConsultants: Math.max(1, Math.round(Number(assignedConsultants) || 8)),
      utilization: Math.min(100, Math.max(10, Math.round(Number(utilization) || 85))),
      primaryRiskFactor:
        primaryRiskFactor.trim() || 'Regulatory safety dossier assessment & site access window',
      baselineDurationWeeks: Math.max(4, Math.round(Number(baselineDurationWeeks) || 36)),
    };
    onAdd(newWp);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full overflow-hidden shadow-xl">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-300 font-mono-tabular">
              NEW PORTFOLIO MANDATE · WP-{100 + nextIndex}
            </p>
            <h3 className="text-base font-semibold text-white">
              Add Infrastructure or Consulting Work-Package
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Work-Package Title
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Practice / Sector
              </label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value as SectorDomain)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="Railway Systems">Railway Systems</option>
                <option value="Energy & Traction">Energy &amp; Traction</option>
                <option value="Digital PMO">Digital PMO</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                BAC — Budget (€)
              </label>
              <input
                type="number"
                min={10000}
                step={10000}
                value={bac}
                onChange={(e) => setBac(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono-tabular text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                PV — Planned (€)
              </label>
              <input
                type="number"
                min={1000}
                step={5000}
                value={pv}
                onChange={(e) => setPv(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono-tabular text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                EV — Earned (€)
              </label>
              <input
                type="number"
                min={1000}
                step={5000}
                value={ev}
                onChange={(e) => setEv(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono-tabular text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                AC — Actual Cost (€)
              </label>
              <input
                type="number"
                min={1000}
                step={5000}
                value={ac}
                onChange={(e) => setAc(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono-tabular text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Billing Rate (€/day)
              </label>
              <input
                type="number"
                min={200}
                step={10}
                value={billingRate}
                onChange={(e) => setBillingRate(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono-tabular text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Loaded Cost (€/day)
              </label>
              <input
                type="number"
                min={100}
                step={10}
                value={loadedCost}
                onChange={(e) => setLoadedCost(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono-tabular text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Consultants (FTE)
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={assignedConsultants}
                onChange={(e) => setAssignedConsultants(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono-tabular text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Utilization (%)
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={utilization}
                onChange={(e) => setUtilization(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono-tabular text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Duration (Weeks)
              </label>
              <input
                type="number"
                min={4}
                max={260}
                value={baselineDurationWeeks}
                onChange={(e) => setBaselineDurationWeeks(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono-tabular text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Primary Technical / Commercial Risk Factor
            </label>
            <input
              type="text"
              value={primaryRiskFactor}
              onChange={(e) => setPrimaryRiskFactor(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md cursor-pointer"
            >
              Add Work-Package to Portfolio
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
