import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, Printer } from 'lucide-react';
import type {
  FieldObservation,
  LanguageCode,
  PestReport,
  UserProfile,
  VerificationStatus,
} from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest } from '../lib/api';
import { SafeFieldImage, StatusLabel } from './SharedUI';

interface RecurringCluster {
  village: string;
  district: string;
  issue: string;
  count: number;
}

export const ExtensionDashboard: React.FC<{ user: UserProfile; lang: LanguageCode }> = ({
  user,
  lang,
}) => {
  const t = TRANSLATIONS[lang];
  const [observations, setObservations] = useState<FieldObservation[]>([]);
  const [pests, setPests] = useState<PestReport[]>([]);
  const [recurring, setRecurring] = useState<RecurringCluster[]>([]);

  const [cropFilter, setCropFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [commentMap, setCommentMap] = useState<Record<string, string>>({});
  const [advisoryMap, setAdvisoryMap] = useState<Record<string, string>>({});
  const [diagMap, setDiagMap] = useState<Record<string, string>>({});
  const [publishMap, setPublishMap] = useState<Record<string, boolean>>({});
  const [reportVillage, setReportVillage] = useState('');
  const [notice, setNotice] = useState('');

  const loadAll = async () => {
    try {
      const [obsRes, pestRes, sumRes] = await Promise.all([
        apiRequest<{ observations: FieldObservation[] }>('/api/observations'),
        apiRequest<{ pestReports: PestReport[] }>('/api/pests'),
        apiRequest<{ recurringIssues: RecurringCluster[] }>('/api/analytics/summary'),
      ]);
      setObservations(obsRes.observations);
      setPests(pestRes.pestReports);
      setRecurring(sumRes.recurringIssues);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const reviewObservation = async (id: string, status: VerificationStatus) => {
    await apiRequest(`/api/observations/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        expertComment: commentMap[id] || `Reviewed by ${user.fullName}`,
        advisoryNote: advisoryMap[id] || undefined,
        publishToCommunity: Boolean(publishMap[id]),
      }),
    });
    setNotice(`Observation ${id} marked as "${status}" by ${user.fullName}.`);
    await loadAll();
  };

  const reviewPest = async (id: string, status: VerificationStatus) => {
    await apiRequest(`/api/pests/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        expertComment: commentMap[id] || `Evaluated by ${user.fullName}`,
        confirmedClassification: diagMap[id] || undefined,
      }),
    });
    setNotice(`Pest report ${id} marked as "${status}" by ${user.fullName}.`);
    await loadAll();
  };

  const filteredObs = observations.filter((o) => {
    if (cropFilter && !o.cropName.toLowerCase().includes(cropFilter.toLowerCase())) return false;
    if (villageFilter && !o.village.toLowerCase().includes(villageFilter.toLowerCase())) return false;
    if (districtFilter && !o.district.toLowerCase().includes(districtFilter.toLowerCase())) return false;
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    return true;
  });

  const filteredPests = pests.filter((p) => {
    if (cropFilter && !p.cropAffected.toLowerCase().includes(cropFilter.toLowerCase())) return false;
    if (villageFilter && !p.village.toLowerCase().includes(villageFilter.toLowerCase())) return false;
    if (districtFilter && !p.district.toLowerCase().includes(districtFilter.toLowerCase())) return false;
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    return true;
  });

  const villages = Array.from(new Set([...observations.map((o) => o.village), ...pests.map((p) => p.village)]));
  const selectedVillage = reportVillage || villages[0] || '';
  const villageObs = observations.filter((o) => o.village === selectedVillage);
  const villagePests = pests.filter((p) => p.village === selectedVillage);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
            {t.dashboards.extensionTitle}
          </h1>
          <p className="text-sm text-[#4B594F] mt-1">
            Validate farmer observations and pest reports, request details, issue advisories, and generate village reports.
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-lg bg-[#2D6A4F]/10 border border-[#2D6A4F]/25 text-sm text-[#1B4332]">
          {notice}
        </div>
      )}

      {/* Recurring Agricultural Problems Alert Panel */}
      <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-3">
        <h2 className="font-display text-lg font-bold text-[#1B4332] flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-[#8A5A19]" />
          <span>Recurring Village & Crop Patterns</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {recurring.slice(0, 6).map((rc, i) => (
            <div key={i} className="p-3.5 rounded-xl bg-[#F7F5EE] border border-[#1B4332]/10">
              <div className="text-xs text-[#6B4F35] font-medium">
                {rc.village}, {rc.district}
              </div>
              <div className="text-sm font-semibold text-[#1B4332] mt-0.5">{rc.issue}</div>
              <div className="text-xs text-[#4B594F] mt-1 tabular-nums">{rc.count} submissions logged</div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#1B4332]/15 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          type="text"
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          placeholder="Filter by crop..."
          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        />
        <input
          type="text"
          value={villageFilter}
          onChange={(e) => setVillageFilter(e.target.value)}
          placeholder="Filter by village..."
          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        />
        <input
          type="text"
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          placeholder="Filter by district..."
          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="Pending Review">Pending Review</option>
          <option value="More Information Required">More Information Required</option>
          <option value="Verified">Verified</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Pest & Disease Review Queue */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#1B4332]">
          Pest & Disease Validation Queue ({filteredPests.length})
        </h2>
        {filteredPests.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-3">
              <SafeFieldImage
                src={p.photoUrl}
                alt={`${p.cropAffected} report`}
                className="w-full h-44 rounded-xl object-cover"
              />
            </div>
            <div className="lg:col-span-9 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusLabel status={p.status} />
                <span className="text-xs text-[#4B594F] tabular-nums">
                  {p.observationDate} · {p.affectedAreaAcres} acres · {p.village}, {p.district}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#1B4332]">
                {p.cropAffected} — Reported by {p.authorName}
              </h3>
              <p className="text-sm text-[#1A241E]">{p.symptoms}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <input
                  type="text"
                  value={diagMap[p.id] ?? p.confirmedClassification ?? ''}
                  onChange={(e) => setDiagMap((prev) => ({ ...prev, [p.id]: e.target.value }))}
                  placeholder="Confirmed classification (only on Verify)..."
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs"
                />
                <input
                  type="text"
                  value={commentMap[p.id] ?? p.expertComment ?? ''}
                  onChange={(e) => setCommentMap((prev) => ({ ...prev, [p.id]: e.target.value }))}
                  placeholder="Extension feedback & management recommendation..."
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => reviewPest(p.id, 'Verified')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
                >
                  Verify & Classify
                </button>
                <button
                  type="button"
                  onClick={() => reviewPest(p.id, 'More Information Required')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#FDF8EC] border border-[#8A5A19]/30 text-[#8A5A19] text-xs font-semibold cursor-pointer"
                >
                  Request More Info
                </button>
                <button
                  type="button"
                  onClick={() => reviewPest(p.id, 'Rejected')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#9B2226]/30 text-[#9B2226] text-xs font-semibold cursor-pointer"
                >
                  Reject
                </button>
                {p.reviewerName && (
                  <span className="text-xs text-[#4B594F] ml-auto">
                    Last decision: {p.reviewerName} on {p.reviewDate}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Field Observations Review Queue */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#1B4332]">
          Field Observations Review ({filteredObs.length})
        </h2>
        {filteredObs.map((obs) => (
          <div key={obs.id} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-3">
              <SafeFieldImage
                src={obs.photoUrl}
                alt={`${obs.cropName} observation`}
                className="w-full h-44 rounded-xl object-cover"
              />
            </div>
            <div className="lg:col-span-9 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusLabel status={obs.status} />
                <span className="text-xs text-[#4B594F] tabular-nums">
                  {obs.observationDate} · {obs.village}, {obs.mandal}, {obs.district}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#1B4332]">
                {obs.cropName} ({obs.cropVariety}) — {obs.category}
              </h3>
              <div className="text-xs text-[#6B4F35]">
                Farmer: {obs.authorName} · Growth Stage: {obs.growthStage}
              </div>
              <p className="text-sm text-[#1A241E]">{obs.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={commentMap[obs.id] ?? obs.expertComment ?? ''}
                  onChange={(e) => setCommentMap((prev) => ({ ...prev, [obs.id]: e.target.value }))}
                  placeholder="Expert review comment..."
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs"
                />
                <input
                  type="text"
                  value={advisoryMap[obs.id] ?? obs.advisoryNote ?? ''}
                  onChange={(e) => setAdvisoryMap((prev) => ({ ...prev, [obs.id]: e.target.value }))}
                  placeholder="Agricultural advisory note for farmer..."
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#1A241E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(publishMap[obs.id])}
                    onChange={(e) =>
                      setPublishMap((prev) => ({ ...prev, [obs.id]: e.target.checked }))
                    }
                    className="accent-[#1B4332]"
                  />
                  <span>Also share to Community Knowledge Feed on Verify</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => reviewObservation(obs.id, 'Verified')}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verify
                </button>
                <button
                  type="button"
                  onClick={() => reviewObservation(obs.id, 'More Information Required')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#FDF8EC] border border-[#8A5A19]/30 text-[#8A5A19] text-xs font-semibold cursor-pointer"
                >
                  Request More Info
                </button>
                <button
                  type="button"
                  onClick={() => reviewObservation(obs.id, 'Rejected')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#9B2226]/30 text-[#9B2226] text-xs font-semibold cursor-pointer"
                >
                  Reject
                </button>
                {obs.reviewerName && (
                  <span className="text-xs text-[#4B594F] ml-auto">
                    Reviewed by {obs.reviewerName} on {obs.reviewDate}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Village-Level Observation Report Generator */}
      <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1B4332] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#2D6A4F]" />
              <span>Village-Level Observation Report</span>
            </h2>
            <p className="text-xs text-[#4B594F] mt-0.5">
              Aggregate verified observations and pest surveillance summaries by village.
            </p>
          </div>
          <div className="flex items-center gap-2 no-print">
            <select
              value={selectedVillage}
              onChange={(e) => setReportVillage(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-sm"
            >
              {villages.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center bg-[#F7F5EE] p-4 rounded-xl tabular-nums">
          <div>
            <div className="text-xl font-bold text-[#1B4332]">{villageObs.length}</div>
            <div className="text-xs text-[#4B594F]">Field Observations</div>
          </div>
          <div>
            <div className="text-xl font-bold text-[#2D6A4F]">
              {villageObs.filter((o) => o.status === 'Verified').length}
            </div>
            <div className="text-xs text-[#4B594F]">Verified Entries</div>
          </div>
          <div>
            <div className="text-xl font-bold text-[#8A5A19]">{villagePests.length}</div>
            <div className="text-xs text-[#4B594F]">Pest Reports</div>
          </div>
        </div>
      </div>
    </div>
  );
};
