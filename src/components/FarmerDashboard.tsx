import React, { useEffect, useState } from 'react';
import {
  Award,
  Bug,
  Camera,
  CloudRain,
  FlaskConical,
  Lightbulb,
  MapPin,
  MessageSquare,
  Sprout,
  Wheat,
} from 'lucide-react';
import type {
  FieldObservation,
  LanguageCode,
  PestReport,
  ResearchChallenge,
  UserProfile,
} from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest } from '../lib/api';
import { VoiceGuideButton } from './SharedUI';

export type WorkspaceSection =
  | 'dashboard'
  | 'observe'
  | 'my_contributions'
  | 'expert_feedback'
  | 'pest'
  | 'weather'
  | 'seeds'
  | 'innovations'
  | 'challenges'
  | 'map'
  | 'community'
  | 'recognition'
  | 'extension'
  | 'researcher'
  | 'admin';

interface FarmerDashboardProps {
  user: UserProfile;
  lang: LanguageCode;
  onNavigate: (section: WorkspaceSection) => void;
}

export const FarmerDashboard: React.FC<FarmerDashboardProps> = ({ user, lang, onNavigate }) => {
  const t = TRANSLATIONS[lang];
  const [observations, setObservations] = useState<FieldObservation[]>([]);
  const [pests, setPests] = useState<PestReport[]>([]);
  const [challenges, setChallenges] = useState<ResearchChallenge[]>([]);

  useEffect(() => {
    Promise.all([
      apiRequest<{ observations: FieldObservation[] }>('/api/observations?mine=true'),
      apiRequest<{ pestReports: PestReport[] }>('/api/pests'),
      apiRequest<{ challenges: ResearchChallenge[] }>('/api/challenges'),
    ])
      .then(([obsRes, pestRes, chalRes]) => {
        setObservations(obsRes.observations);
        setPests(pestRes.pestReports.filter((p) => p.userId === user.id));
        setChallenges(chalRes.challenges);
      })
      .catch(() => {});
  }, [user.id]);

  const totalSubmissions = observations.length + pests.length;
  const verifiedCount =
    observations.filter((o) => o.status === 'Verified').length +
    pests.filter((p) => p.status === 'Verified').length;
  const pendingCount =
    observations.filter((o) => o.status === 'Pending Review' || o.status === 'More Information Required').length +
    pests.filter((p) => p.status === 'Pending Review' || p.status === 'More Information Required').length;
  const challengesJoined = challenges.filter((c) => c.participantIds.includes(user.id)).length;
  const feedbackReceived =
    observations.filter((o) => Boolean(o.expertComment || o.advisoryNote)).length +
    pests.filter((p) => Boolean(p.expertComment)).length;

  const actions: {
    id: WorkspaceSection;
    label: string;
    hint: string;
    icon: React.ComponentType<{ className?: string }>;
    primary?: boolean;
  }[] = [
    {
      id: 'observe',
      label: t.farmerQuickActions.observe,
      hint: 'Photos, crop stage & field notes',
      icon: Camera,
      primary: true,
    },
    {
      id: 'pest',
      label: t.farmerQuickActions.pest,
      hint: 'Leaf spots, insects & affected area',
      icon: Bug,
    },
    {
      id: 'weather',
      label: t.farmerQuickActions.weather,
      hint: 'Rainfall, temperature & storms',
      icon: CloudRain,
    },
    {
      id: 'seeds',
      label: t.farmerQuickActions.seeds,
      hint: 'Heirloom varieties & resilience',
      icon: Wheat,
    },
    {
      id: 'innovations',
      label: t.farmerQuickActions.innovations,
      hint: 'Tools, drip & natural methods',
      icon: Lightbulb,
    },
    {
      id: 'challenges',
      label: t.farmerQuickActions.challenges,
      hint: 'Answer researcher field questions',
      icon: FlaskConical,
    },
    {
      id: 'my_contributions',
      label: t.farmerQuickActions.contributions,
      hint: 'Track status & saved drafts',
      icon: Sprout,
    },
    {
      id: 'expert_feedback',
      label: t.farmerQuickActions.feedback,
      hint: 'Read extension scientist advice',
      icon: MessageSquare,
    },
    {
      id: 'map',
      label: t.farmerQuickActions.map,
      hint: 'See village patterns nearby',
      icon: MapPin,
    },
    {
      id: 'recognition',
      label: t.farmerQuickActions.recognition,
      hint: 'View contributor history & certificate',
      icon: Award,
    },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
            {t.dashboards.farmerTitle}
          </h1>
          <p className="text-sm text-[#4B594F] mt-1">
            Welcome, {user.fullName} · {user.village}, {user.district}, {user.state}
          </p>
        </div>
        <VoiceGuideButton
          lang={lang}
          text={`Welcome ${user.fullName}. Tap Submit Field Observation to record your crop notes, or choose Pest and Disease, Weather, Traditional Seeds, or Farmer Innovation.`}
        />
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-xl p-4 border border-[#1B4332]/15">
          <div className="text-2xl font-display font-bold text-[#1B4332] tabular-nums">
            {totalSubmissions}
          </div>
          <div className="text-xs text-[#4B594F] mt-1">{t.metrics.totalObs}</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#1B4332]/15">
          <div className="text-2xl font-display font-bold text-[#2D6A4F] tabular-nums">
            {verifiedCount}
          </div>
          <div className="text-xs text-[#4B594F] mt-1">{t.metrics.verified}</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#1B4332]/15">
          <div className="text-2xl font-display font-bold text-[#6B4F35] tabular-nums">
            {pendingCount}
          </div>
          <div className="text-xs text-[#4B594F] mt-1">{t.metrics.pending}</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#1B4332]/15">
          <div className="text-2xl font-display font-bold text-[#1B4332] tabular-nums">
            {challengesJoined}
          </div>
          <div className="text-xs text-[#4B594F] mt-1">{t.metrics.challengesJoined}</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-[#1B4332]/15 col-span-2 sm:col-span-1">
          <div className="text-2xl font-display font-bold text-[#2D6A4F] tabular-nums">
            {feedbackReceived}
          </div>
          <div className="text-xs text-[#4B594F] mt-1">{t.metrics.feedbackReceived}</div>
        </div>
      </div>

      {/* Large Touch-Friendly Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={() => onNavigate(act.id)}
              className={`min-h-[84px] p-5 rounded-2xl border text-left flex items-center gap-4 transition-colors cursor-pointer ${
                act.primary
                  ? 'bg-[#1B4332] text-white border-[#1B4332] hover:bg-[#2D6A4F]'
                  : 'bg-white text-[#1A241E] border-[#1B4332]/15 hover:bg-[#E9EFE6]/60 hover:border-[#2D6A4F]'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  act.primary ? 'bg-white/15 text-white' : 'bg-[#E9EFE6] text-[#1B4332]'
                }`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-base font-bold leading-snug">{act.label}</div>
                <div
                  className={`text-xs mt-0.5 ${
                    act.primary ? 'text-white/85' : 'text-[#4B594F]'
                  }`}
                >
                  {act.hint}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 5-Stage Citizen Science Flow Reminder */}
      <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-5">
        <div className="text-xs font-semibold text-[#6B4F35] mb-3">{t.processTitle}</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {t.stages.map((s) => (
            <div key={s.step} className="p-3 rounded-xl bg-[#F7F5EE] text-xs">
              <div className="font-mono text-[11px] text-[#6B4F35] tabular-nums">Stage {s.step}</div>
              <div className="font-semibold text-[#1B4332] mt-0.5">{s.title}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
