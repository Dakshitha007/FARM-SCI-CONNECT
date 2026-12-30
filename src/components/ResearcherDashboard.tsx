import React, { useEffect, useState } from 'react';
import { BarChart3, Download, FlaskConical, ShieldCheck } from 'lucide-react';
import type { ExportAuditLog, FieldObservation, LanguageCode, UserProfile } from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest, getStoredToken } from '../lib/api';
import { StatusLabel } from './SharedUI';

interface ResearcherDashboardProps {
  user: UserProfile;
  lang: LanguageCode;
  onGoChallenges: () => void;
}

export const ResearcherDashboard: React.FC<ResearcherDashboardProps> = ({
  user,
  lang,
  onGoChallenges,
}) => {
  const t = TRANSLATIONS[lang];
  const [observations, setObservations] = useState<FieldObservation[]>([]);
  const [byCrop, setByCrop] = useState<Record<string, number>>({});
  const [byCategory, setByCategory] = useState<Record<string, number>>({});
  const [byDistrict, setByDistrict] = useState<Record<string, number>>({});
  const [exportLogs, setExportLogs] = useState<ExportAuditLog[]>([]);

  const [cropFilter, setCropFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [datasetChoice, setDatasetChoice] = useState<'observations' | 'seeds'>('observations');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAnalytics = async () => {
    try {
      const [obsRes, sumRes] = await Promise.all([
        apiRequest<{ observations: FieldObservation[] }>('/api/observations'),
        apiRequest<{
          byCrop: Record<string, number>;
          byCategory: Record<string, number>;
          byDistrict: Record<string, number>;
          exportLogs: ExportAuditLog[];
        }>('/api/analytics/summary'),
      ]);
      setObservations(obsRes.observations);
      setByCrop(sumRes.byCrop);
      setByCategory(sumRes.byCategory);
      setByDistrict(sumRes.byDistrict);
      setExportLogs(sumRes.exportLogs || []);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleDownloadCsv = async () => {
    if (!consentChecked) {
      setError('Please confirm the Research Data Privacy & Attribution Consent before downloading.');
      return;
    }
    setError('');
    try {
      const token = getStoredToken();
      const res = await fetch(
        `/api/analytics/export-csv?dataset=${datasetChoice}&consentConfirmed=true`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || 'CSV export failed.');
      }
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `farmsci_${datasetChoice}_anonymized.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setShowConsentModal(false);
      setConsentChecked(false);
      setNotice(`Authorized anonymized ${datasetChoice} CSV dataset downloaded and logged.`);
      await loadAnalytics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export CSV.');
    }
  };

  const renderBarChart = (title: string, record: Record<string, number>) => {
    const entries = Object.entries(record).sort((a, b) => b[1] - a[1]);
    const maxVal = Math.max(1, ...entries.map((e) => e[1]));
    return (
      <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-3">
        <h3 className="font-display text-base font-bold text-[#1B4332]">{title}</h3>
        <div className="space-y-2.5">
          {entries.map(([label, count]) => (
            <div key={label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-[#1A241E] font-medium truncate pr-2">{label}</span>
                <span className="font-mono font-semibold text-[#1B4332] tabular-nums">{count}</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#F7F5EE] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2D6A4F]"
                  style={{ width: `${(count / maxVal) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const filtered = observations.filter((o) => {
    if (cropFilter && !o.cropName.toLowerCase().includes(cropFilter.toLowerCase())) return false;
    if (districtFilter && !o.district.toLowerCase().includes(districtFilter.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
            {t.dashboards.researcherTitle}
          </h1>
          <p className="text-sm text-[#4B594F] mt-1">
            {user.institution || 'Agricultural Research Partner'} · Analyze collective field datasets and lead Research Challenges.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGoChallenges}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[#1B4332]/25 bg-white text-sm font-semibold text-[#1B4332] hover:bg-[#E9EFE6] cursor-pointer"
          >
            <FlaskConical className="w-4 h-4" />
            <span>Manage Challenges</span>
          </button>
          <button
            type="button"
            onClick={() => setShowConsentModal(true)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV Dataset</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-lg bg-[#2D6A4F]/10 border border-[#2D6A4F]/25 text-sm text-[#1B4332]">
          {notice}
        </div>
      )}

      {/* Privacy Consent Modal */}
      {showConsentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-[#1B4332]/20">
            <h3 className="font-display text-xl font-bold text-[#1B4332] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#2D6A4F]" />
              <span>Privacy & Consent Check Before CSV Export</span>
            </h3>
            <p className="text-sm text-[#4B594F] leading-relaxed">
              Downloaded datasets automatically exclude farmer mobile numbers, email addresses, and exact GPS farm coordinates to protect contributor privacy.
            </p>
            {error && (
              <div className="p-3 rounded-lg bg-[#9B2226]/10 text-xs text-[#9B2226]">{error}</div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1">Select Dataset</label>
              <select
                value={datasetChoice}
                onChange={(e) => setDatasetChoice(e.target.value as 'observations' | 'seeds')}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 text-sm"
              >
                <option value="observations">Field Observations (Anonymized)</option>
                <option value="seeds">Traditional Seed Knowledge Library</option>
              </select>
            </div>
            <label className="flex items-start gap-2.5 text-xs text-[#1A241E] bg-[#F7F5EE] p-3.5 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 accent-[#1B4332]"
              />
              <span>
                I confirm this dataset will be used strictly for agricultural research and farmer-benefit analysis, and I will credit the FARM-SCI Connect Citizen Science community without attempting to re-identify individual farmers.
              </span>
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowConsentModal(false);
                  setError('');
                }}
                className="min-h-[42px] px-4 py-2 rounded-lg border border-[#1B4332]/20 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer"
              >
                Confirm & Download CSV
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {renderBarChart('Observations by Crop', byCrop)}
        {renderBarChart('Observations by Category', byCategory)}
        {renderBarChart('Observations by District', byDistrict)}
      </div>

      {/* Filter & Data Table */}
      <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#1B4332] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#2D6A4F]" />
            <span>Contribution Explorer ({filtered.length})</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              placeholder="Filter crop..."
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs"
            />
            <input
              type="text"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              placeholder="Filter district..."
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1B4332]/15 text-[#4B594F]">
              <tr>
                <th className="py-2.5 pr-3">Date</th>
                <th className="py-2.5 pr-3">Crop & Variety</th>
                <th className="py-2.5 pr-3">Category</th>
                <th className="py-2.5 pr-3">Location</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B4332]/10">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#F7F5EE]/50">
                  <td className="py-3 pr-3 font-mono tabular-nums whitespace-nowrap">{o.observationDate}</td>
                  <td className="py-3 pr-3 font-semibold text-[#1B4332]">
                    {o.cropName} <span className="font-normal text-[#4B594F]">({o.cropVariety})</span>
                  </td>
                  <td className="py-3 pr-3">{o.category}</td>
                  <td className="py-3 pr-3 whitespace-nowrap">
                    {o.village}, {o.district}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusLabel status={o.status} />
                  </td>
                  <td className="py-3 text-[#4B594F] max-w-xs truncate">{o.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {exportLogs.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-2">
          <h3 className="font-display text-base font-bold text-[#1B4332]">Recent Dataset Export Audit Log</h3>
          <div className="divide-y divide-[#1B4332]/10 text-xs">
            {exportLogs.map((log) => (
              <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2 text-[#4B594F]">
                <span>
                  {log.userName} exported <strong className="text-[#1B4332]">{log.datasetType}</strong> ({log.recordCount} rows)
                </span>
                <span className="font-mono tabular-nums">{new Date(log.exportedAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
