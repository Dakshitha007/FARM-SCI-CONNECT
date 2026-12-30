import React, { useEffect, useState } from 'react';
import { ArrowRight, FlaskConical, Plus, Users } from 'lucide-react';
import type { LanguageCode, ResearchChallenge, UserProfile } from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest } from '../lib/api';
import { StatusLabel } from './SharedUI';

interface ResearchChallengeModuleProps {
  user: UserProfile;
  lang: LanguageCode;
  onParticipate: (challengeId: string) => void;
}

export const ResearchChallengeModule: React.FC<ResearchChallengeModuleProps> = ({
  user,
  lang,
  onParticipate,
}) => {
  const t = TRANSLATIONS[lang];
  const [challenges, setChallenges] = useState<ResearchChallenge[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [targetCrops, setTargetCrops] = useState('Paddy Rice, Foxtail Millet');
  const [targetRegion, setTargetRegion] = useState(user.state);
  const [editingFindings, setEditingFindings] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');

  const loadChallenges = async () => {
    try {
      const res = await apiRequest<{ challenges: ResearchChallenge[] }>('/api/challenges');
      setChallenges(res.challenges);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadChallenges();
  }, []);

  const canManage = user.role === 'researcher' || user.role === 'admin';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/challenges', {
        method: 'POST',
        body: JSON.stringify({
          title,
          question,
          targetCrops: targetCrops
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          targetRegion,
        }),
      });
      setTitle('');
      setQuestion('');
      setShowCreate(false);
      setNotice('Research Challenge published to farmers.');
      await loadChallenges();
    } catch {
      // ignore
    }
  };

  const handleUpdateFindings = async (
    chalId: string,
    status: ResearchChallenge['status'],
    publishFindings: boolean
  ) => {
    const findingsSummary = editingFindings[chalId];
    await apiRequest(`/api/challenges/${chalId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, findingsSummary, publishFindings }),
    });
    setNotice(publishFindings ? 'Findings published to Knowledge Sharing feed.' : 'Challenge updated.');
    await loadChallenges();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1B4332]">
            Collaborative Research Challenges
          </h2>
          <p className="text-sm text-[#4B594F] mt-1">
            Researchers post field-level agricultural questions; farmers contribute real observations, photos, and local knowledge.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate ? 'Cancel' : 'Create Research Challenge'}</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="p-3.5 rounded-lg bg-[#2D6A4F]/10 border border-[#2D6A4F]/25 text-sm text-[#1B4332]">
          {notice}
        </div>
      )}

      {showCreate && canManage && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#1B4332]">Post New Research Question</h3>
          <div>
            <label className="block text-sm font-medium mb-1">Challenge Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Water Conservation in Dryland Pulses"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Field Research Question *</label>
            <textarea
              required
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What specific observation or comparison do you need from farmers?"
              className="w-full px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Target Crops (comma-separated)</label>
              <input
                type="text"
                value={targetCrops}
                onChange={(e) => setTargetCrops(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Target Region / Districts</label>
              <input
                type="text"
                value={targetRegion}
                onChange={(e) => setTargetRegion(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] cursor-pointer"
          >
            Publish Challenge
          </button>
        </form>
      )}

      <div className="space-y-5">
        {challenges.map((ch) => (
          <div key={ch.id} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B4F35]">
                  <span>{ch.creatorName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ch.creatorInstitution}</span>
                  {ch.isSample && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{t.sampleBadge}</span>
                    </>
                  )}
                </div>
                <h3 className="font-display text-xl font-bold text-[#1B4332] flex items-center gap-2">
                  <FlaskConical className="w-5 h-5 text-[#2D6A4F] shrink-0" />
                  <span>{ch.title}</span>
                </h3>
              </div>
              <StatusLabel status={ch.status} />
            </div>

            <p className="text-base font-medium text-[#1A241E] bg-[#F7F5EE] p-4 rounded-xl">
              “{ch.question}”
            </p>

            <div className="flex flex-wrap items-center gap-6 text-xs text-[#4B594F] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#2D6A4F]" />
                {ch.participantIds.length} participating farmers
              </span>
              <span>{ch.submissionCount} field submissions</span>
              <span>Target Crops: {ch.targetCrops.join(', ')}</span>
              <span>Region: {ch.targetRegion}</span>
            </div>

            <div className="p-4 rounded-xl bg-[#E9EFE6]/60 space-y-2">
              <div className="text-xs font-semibold text-[#1B4332]">Research Findings & Progress Update</div>
              <p className="text-sm text-[#1A241E] leading-relaxed">{ch.findingsSummary}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => onParticipate(ch.id)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] cursor-pointer"
              >
                <span>Submit Observation to Challenge</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {canManage && (
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto pt-2 sm:pt-0">
                  <input
                    type="text"
                    value={editingFindings[ch.id] ?? ch.findingsSummary}
                    onChange={(e) =>
                      setEditingFindings((prev) => ({ ...prev, [ch.id]: e.target.value }))
                    }
                    placeholder="Update research findings summary..."
                    className="flex-1 sm:w-72 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateFindings(ch.id, 'Findings Published', true)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#1B4332]/25 text-xs font-semibold text-[#1B4332] hover:bg-[#E9EFE6] cursor-pointer"
                  >
                    Publish Findings
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
