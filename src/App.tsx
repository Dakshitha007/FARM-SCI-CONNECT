import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Bug,
  Camera,
  CloudRain,
  FlaskConical,
  Home,
  Lightbulb,
  LogOut,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sprout,
  UserCog,
  Users,
  Wheat,
  WifiOff,
  ArrowLeft,
} from 'lucide-react';
import type { LanguageCode, UserProfile } from './types';
import { LANGUAGE_LABELS, TRANSLATIONS } from './i18n';
import { apiRequest, getStoredToken, setStoredToken } from './lib/api';
import { getOfflineDrafts, syncQueuedDrafts } from './lib/offlineSync';
import { LandingPage } from './components/LandingPage';
import { AuthView } from './components/AuthView';
import { FarmerDashboard, type WorkspaceSection } from './components/FarmerDashboard';
import { ObservationModule } from './components/ObservationModule';
import { PestDiseaseModule } from './components/PestDiseaseModule';
import { SeedLibraryModule } from './components/SeedLibraryModule';
import { InnovationModule } from './components/InnovationModule';
import { WeatherModule } from './components/WeatherModule';
import { ResearchChallengeModule } from './components/ResearchChallengeModule';
import { ExtensionDashboard } from './components/ExtensionDashboard';
import { ResearcherDashboard } from './components/ResearcherDashboard';
import { AdminModule } from './components/AdminModule';
import { KnowledgeMapModule } from './components/KnowledgeMapModule';
import { CommunityModule } from './components/CommunityModule';
import { RecognitionModule } from './components/RecognitionModule';
import { PWAInstallButton } from './components/PWAInstallButton';

type ViewMode =
  | { kind: 'landing' }
  | { kind: 'auth'; mode: 'login' | 'register' }
  | { kind: 'guest'; section: 'map' | 'seeds' | 'community' }
  | { kind: 'app'; section: WorkspaceSection };

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [lang, setLang] = useState<LanguageCode>('en');
  const [view, setView] = useState<ViewMode>({ kind: 'landing' });
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queuedCount, setQueuedCount] = useState<number>(0);
  const [syncNotice, setSyncNotice] = useState('');
  const [preselectedChallengeId, setPreselectedChallengeId] = useState<string | undefined>();
  const [overviewStats, setOverviewStats] = useState({
    totalObservations: 0,
    verifiedObservations: 0,
    traditionalSeeds: 0,
    farmerInnovations: 0,
    activeChallenges: 0,
  });

  const refreshQueueCount = () => {
    setQueuedCount(getOfflineDrafts().filter((d) => d.queuedForSync).length);
  };

  const runSync = async () => {
    const queued = getOfflineDrafts().filter((d) => d.queuedForSync).length;
    if (!queued || !navigator.onLine) return;
    const result = await syncQueuedDrafts();
    refreshQueueCount();
    if (result.synced > 0) {
      setSyncNotice(`Synced ${result.synced} offline observation(s) to the server.`);
      setTimeout(() => setSyncNotice(''), 5000);
    }
  };

  useEffect(() => {
    refreshQueueCount();
    const handleOnline = () => {
      setIsOnline(true);
      runSync();
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    apiRequest<{ stats: typeof overviewStats }>('/api/overview')
      .then((res) => setOverviewStats(res.stats))
      .catch(() => {});

    const token = getStoredToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    apiRequest<{ user: UserProfile }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        setLang(res.user.preferredLanguage || 'en');
        const defaultSection: WorkspaceSection =
          res.user.role === 'extension'
            ? 'extension'
            : res.user.role === 'researcher'
            ? 'researcher'
            : res.user.role === 'admin'
            ? 'admin'
            : 'dashboard';
        setView({ kind: 'app', section: defaultSection });
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  const handleAuthSuccess = (loggedUser: UserProfile) => {
    setUser(loggedUser);
    setLang(loggedUser.preferredLanguage || 'en');
    const defaultSection: WorkspaceSection =
      loggedUser.role === 'extension'
        ? 'extension'
        : loggedUser.role === 'researcher'
        ? 'researcher'
        : loggedUser.role === 'admin'
        ? 'admin'
        : 'dashboard';
    setView({ kind: 'app', section: defaultSection });
  };

  const handleSignOut = () => {
    setStoredToken(null);
    setUser(null);
    setView({ kind: 'landing' });
  };

  const t = TRANSLATIONS[lang];

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F7F5EE] flex items-center justify-center text-sm text-[#1B4332] font-medium">
        Loading FARM-SCI Connect...
      </div>
    );
  }

  if (view.kind === 'landing') {
    return (
      <LandingPage
        lang={lang}
        onChangeLang={setLang}
        onOpenAuth={(mode = 'login') => setView({ kind: 'auth', mode })}
        onExploreGuest={(section) => setView({ kind: 'guest', section })}
        stats={overviewStats}
      />
    );
  }

  if (view.kind === 'auth') {
    return (
      <AuthView
        initialMode={view.mode}
        lang={lang}
        onSuccess={handleAuthSuccess}
        onBack={() => setView({ kind: 'landing' })}
      />
    );
  }

  if (view.kind === 'guest') {
    return (
      <div className="min-h-screen bg-[#F7F5EE] text-[#1A241E]">
        <header className="sticky top-0 z-30 bg-[#F7F5EE]/95 backdrop-blur-sm border-b border-[#1B4332]/12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setView({ kind: 'landing' })}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B4332] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>FARM-SCI Connect</span>
            </button>
            <div className="flex items-center gap-2">
              {(['map', 'seeds', 'community'] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setView({ kind: 'guest', section: sec })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    view.section === sec ? 'bg-[#1B4332] text-white' : 'text-[#1B4332]'
                  }`}
                >
                  {sec === 'map' ? t.navMap : sec === 'seeds' ? t.navSeeds : t.navCommunity}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setView({ kind: 'auth', mode: 'login' })}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
            >
              {t.signInJoin}
            </button>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          {view.section === 'map' && <KnowledgeMapModule lang={lang} />}
          {view.section === 'seeds' && <SeedLibraryModule lang={lang} isOnline={isOnline} />}
          {view.section === 'community' && <CommunityModule lang={lang} />}
        </main>
      </div>
    );
  }

  // Authenticated Role-Based Workspace
  if (!user) return null;

  const activeSection = view.section;
  const setSection = (sec: WorkspaceSection) => setView({ kind: 'app', section: sec });

  const navItems: {
    id: WorkspaceSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    roles?: UserProfile['role'][];
  }[] = [
    { id: 'dashboard', label: 'Farmer Hub', icon: Home, roles: ['farmer'] },
    { id: 'extension', label: 'Extension Validation', icon: ShieldCheck, roles: ['extension', 'admin'] },
    { id: 'researcher', label: 'Research Analytics', icon: BarChart3, roles: ['researcher', 'admin'] },
    { id: 'admin', label: 'Administration', icon: UserCog, roles: ['admin'] },
    { id: 'observe', label: 'Field Observation', icon: Camera },
    { id: 'pest', label: 'Pest & Disease', icon: Bug },
    { id: 'weather', label: 'Weather & Climate', icon: CloudRain },
    { id: 'seeds', label: 'Seed Library', icon: Wheat },
    { id: 'innovations', label: 'Farmer Innovations', icon: Lightbulb },
    { id: 'challenges', label: 'Research Challenges', icon: FlaskConical },
    { id: 'map', label: 'Knowledge Map', icon: MapPin },
    { id: 'community', label: 'Community Sharing', icon: Users },
    { id: 'my_contributions', label: 'My Contributions', icon: Sprout },
    { id: 'expert_feedback', label: 'Expert Feedback', icon: MessageSquare },
    { id: 'recognition', label: 'Recognition & Certificate', icon: Award },
  ];

  const allowedNav = navItems.filter((item) => !item.roles || item.roles.includes(user.role));

  // Keep mobile bottom bar compact (4 high-frequency items)
  const mobilePrimaryTabs: WorkspaceSection[] =
    user.role === 'extension'
      ? ['extension', 'map', 'community', 'innovations']
      : user.role === 'researcher'
      ? ['researcher', 'challenges', 'map', 'seeds']
      : user.role === 'admin'
      ? ['admin', 'extension', 'researcher', 'map']
      : ['dashboard', 'observe', 'pest', 'map'];

  return (
    <div className="min-h-screen bg-[#F7F5EE] text-[#1A241E] flex flex-col lg:flex-row pb-16 lg:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-[#1B4332]/12 min-h-screen sticky top-0 max-h-screen no-print">
        <div className="p-5 border-b border-[#1B4332]/12">
          <button
            type="button"
            onClick={() => setSection(allowedNav[0].id)}
            className="font-display text-lg font-bold text-[#1B4332] text-left cursor-pointer"
          >
            FARM-SCI Connect
          </button>
          <div className="text-xs text-[#4B594F] mt-1 truncate">{user.fullName}</div>
          <div className="text-[11px] font-medium text-[#6B4F35] capitalize">
            {user.role} · {user.village}, {user.district}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1B4332] text-white'
                    : 'text-[#1A241E] hover:bg-[#E9EFE6] hover:text-[#1B4332]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1B4332]/12 space-y-3">
          <div className="grid grid-cols-2 gap-1">
            {(['en', 'ta', 'te', 'hi'] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  lang === code ? 'bg-[#1B4332] text-white' : 'bg-[#F7F5EE] text-[#1B4332]'
                }`}
              >
                {LANGUAGE_LABELS[code]}
              </button>
            ))}
          </div>
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-3 py-2 rounded-lg border border-[#1B4332]/20 text-xs font-semibold text-[#1B4332] hover:bg-[#F7F5EE] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar + Desktop Utility Strip */}
        <header className="sticky top-0 z-20 bg-[#F7F5EE]/95 backdrop-blur-sm border-b border-[#1B4332]/12 px-4 sm:px-6 h-14 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display font-bold text-[#1B4332] text-base whitespace-nowrap">
              FARM-SCI Connect
            </span>
            <span className="hidden lg:inline text-xs font-medium text-[#4B594F] truncate">
              {user.village}, {user.mandal}, {user.district}, {user.state}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {queuedCount > 0 && isOnline && (
              <button
                type="button"
                onClick={runSync}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2D6A4F] text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {t.syncNow} ({queuedCount})
                </span>
              </button>
            )}
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
              aria-label="Language selector"
              className="lg:hidden min-h-[34px] px-2 py-1 rounded-lg border border-[#1B4332]/20 bg-white text-xs font-semibold text-[#1B4332]"
            >
              {(['en', 'ta', 'te', 'hi'] as LanguageCode[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="lg:hidden p-2 rounded-lg border border-[#1B4332]/20 bg-white text-[#1B4332]"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {!isOnline && (
          <div className="bg-[#8A5A19] text-white px-4 py-2 text-xs font-medium flex items-center gap-2 no-print">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        {syncNotice && (
          <div className="bg-[#2D6A4F] text-white px-4 py-2 text-xs font-medium no-print">
            {syncNotice}
          </div>
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {activeSection === 'dashboard' && (
            <FarmerDashboard user={user} lang={lang} onNavigate={setSection} />
          )}
          {activeSection === 'observe' && (
            <ObservationModule
              user={user}
              lang={lang}
              isOnline={isOnline}
              preselectedChallengeId={preselectedChallengeId}
              initialView="submit"
              onDraftsChanged={refreshQueueCount}
            />
          )}
          {activeSection === 'my_contributions' && (
            <ObservationModule
              user={user}
              lang={lang}
              isOnline={isOnline}
              initialView="mine"
              onDraftsChanged={refreshQueueCount}
            />
          )}
          {activeSection === 'expert_feedback' && (
            <ObservationModule
              user={user}
              lang={lang}
              isOnline={isOnline}
              initialView="feedback"
              onDraftsChanged={refreshQueueCount}
            />
          )}
          {activeSection === 'pest' && (
            <PestDiseaseModule
              user={user}
              lang={lang}
              isOnline={isOnline}
              onDraftsChanged={refreshQueueCount}
            />
          )}
          {activeSection === 'weather' && (
            <WeatherModule
              user={user}
              lang={lang}
              isOnline={isOnline}
              onDraftsChanged={refreshQueueCount}
            />
          )}
          {activeSection === 'seeds' && (
            <SeedLibraryModule user={user} lang={lang} isOnline={isOnline} />
          )}
          {activeSection === 'innovations' && (
            <InnovationModule user={user} lang={lang} isOnline={isOnline} />
          )}
          {activeSection === 'challenges' && (
            <ResearchChallengeModule
              user={user}
              lang={lang}
              onParticipate={(challengeId) => {
                setPreselectedChallengeId(challengeId);
                setSection('observe');
              }}
            />
          )}
          {activeSection === 'map' && <KnowledgeMapModule lang={lang} />}
          {activeSection === 'community' && <CommunityModule user={user} lang={lang} />}
          {activeSection === 'recognition' && <RecognitionModule lang={lang} />}
          {activeSection === 'extension' &&
            ['extension', 'admin'].includes(user.role) && (
              <ExtensionDashboard user={user} lang={lang} />
            )}
          {activeSection === 'researcher' &&
            ['researcher', 'admin'].includes(user.role) && (
              <ResearcherDashboard
                user={user}
                lang={lang}
                onGoChallenges={() => setSection('challenges')}
              />
            )}
          {activeSection === 'admin' && user.role === 'admin' && <AdminModule lang={lang} />}
        </main>
      </div>

      {/* Compact Mobile Bottom Tab Bar (<= 15% mobile viewport cap) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#1B4332]/15 grid grid-cols-4 h-14 no-print">
        {mobilePrimaryTabs.map((tabId) => {
          const item = allowedNav.find((n) => n.id === tabId) || allowedNav[0];
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-[#1B4332]' : 'text-[#4B594F]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[76px]">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
