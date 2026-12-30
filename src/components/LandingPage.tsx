import React, { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Sprout,
  ShieldCheck,
  Microscope,
  Share2,
  MapPin,
  BookOpen,
} from 'lucide-react';
import type { LanguageCode } from '../types';
import { LANGUAGE_LABELS, TRANSLATIONS } from '../i18n';
import { SafeFieldImage, VoiceGuideButton } from './SharedUI';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onExploreGuest: (section: 'map' | 'seeds' | 'community') => void;
  stats: {
    totalObservations: number;
    verifiedObservations: number;
    traditionalSeeds: number;
    farmerInnovations: number;
    activeChallenges: number;
  };
}

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  onChangeLang,
  onOpenAuth,
  onExploreGuest,
  stats,
}) => {
  const t = TRANSLATIONS[lang];
  const [activeStage, setActiveStage] = useState(0);

  const stageIcons = [Compass, Sprout, ShieldCheck, Microscope, Share2];

  return (
    <div className="min-h-screen bg-[#F7F5EE] text-[#1A241E]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F7F5EE]/95 backdrop-blur-sm border-b border-[#1B4332]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0"
          >
            FARM-SCI Connect
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B594F]">
            <a
              href="#process"
              className="hover:text-[#1B4332] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navProcess}
            </a>
            <button
              type="button"
              onClick={() => onExploreGuest('map')}
              className="hover:text-[#1B4332] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navMap}
            </button>
            <button
              type="button"
              onClick={() => onExploreGuest('seeds')}
              className="hover:text-[#1B4332] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navSeeds}
            </button>
            <button
              type="button"
              onClick={() => onExploreGuest('community')}
              className="hover:text-[#1B4332] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navCommunity}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signInJoin}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-12 lg:pt-12 lg:pb-16">
        {/* Language & Voice Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#1B4332]/10">
          <div className="flex items-center gap-2 text-xs text-[#4B594F]">
            <span>Farmer-led Agricultural Research & Monitoring</span>
            <span aria-hidden="true">·</span>
            <span>English / தமிழ் / తెలుగు / हिन्दी</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#E9EFE6] rounded-lg">
              {(['en', 'ta', 'te', 'hi'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === code
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#1B4332] hover:bg-white/70'
                  }`}
                >
                  {LANGUAGE_LABELS[code]}
                </button>
              ))}
            </div>
            <VoiceGuideButton
              lang={lang}
              text={`${t.appName}. ${t.tagline} ${t.stages.map((s) => `${s.title}: ${s.desc}`).join(' ')}`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div className="space-y-5">
              <h1
                className="font-display font-bold tracking-tight text-[#1B4332] leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
              >
                {t.tagline}
              </h1>
              <p className="text-base sm:text-lg text-[#4B594F] leading-relaxed max-w-xl">
                FARM-SCI Connect transforms smallholder farmers from passive recipients of advisories into active co-researchers—documenting crop performance, traditional seeds, climate shifts, and grassroots innovations alongside extension scientists.
              </p>
            </div>

            <div className="pt-8 space-y-6">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Register as Contributor</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onExploreGuest('map')}
                  className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-lg border border-[#1B4332]/25 bg-white text-[#1B4332] text-sm font-semibold hover:bg-[#E9EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  <span>{t.navMap}</span>
                </button>
                <PWAInstallButton variant="hero" />
              </div>

              <p className="text-xs text-[#6B4F35]">
                Demo dataset notice: Initial platform metrics and field entries include clearly labeled sample demonstration records.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[400px] rounded-xl overflow-hidden border border-[#1B4332]/15 bg-white relative">
              <SafeFieldImage
                src="/src/assets/images/hero_farmer_field_1794986556622.jpg"
                alt="Farmer inspecting paddy rice crop and recording field observations"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-5 text-white">
                <p className="text-sm font-medium">
                  Tirupati, Chittoor, Tamil Nadu & Telangana Network · Farmer-led Citizen Science
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Metrics Row Below Hero Split */}
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-8 border-t border-[#1B4332]/12">
          <div className="bg-white rounded-xl p-4 border border-[#1B4332]/12">
            <div className="text-2xl font-display font-bold text-[#1B4332] tabular-nums">
              {stats.totalObservations}
            </div>
            <div className="text-xs text-[#4B594F] mt-1">Field Observations Logged</div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-[#1B4332]/12">
            <div className="text-2xl font-display font-bold text-[#2D6A4F] tabular-nums">
              {stats.verifiedObservations}
            </div>
            <div className="text-xs text-[#4B594F] mt-1">Extension-Verified Records</div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-[#1B4332]/12">
            <div className="text-2xl font-display font-bold text-[#6B4F35] tabular-nums">
              {stats.traditionalSeeds}
            </div>
            <div className="text-xs text-[#4B594F] mt-1">Traditional Seed Varieties</div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-[#1B4332]/12">
            <div className="text-2xl font-display font-bold text-[#1B4332] tabular-nums">
              {stats.farmerInnovations}
            </div>
            <div className="text-xs text-[#4B594F] mt-1">Farmer Innovations</div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-[#1B4332]/12 col-span-2 sm:col-span-1">
            <div className="text-2xl font-display font-bold text-[#2D6A4F] tabular-nums">
              {stats.activeChallenges}
            </div>
            <div className="text-xs text-[#4B594F] mt-1">Active Research Challenges</div>
          </div>
        </div>
      </section>

      {/* Five-Stage Citizen Science Process Diagram */}
      <section id="process" className="bg-white border-y border-[#1B4332]/12 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
              {t.processTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#4B594F] mt-2">
              Every field submission moves through a transparent scientific loop—ensuring raw observations are reviewed before becoming community advisories.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {t.stages.map((stage, index) => {
              const Icon = stageIcons[index];
              const isSelected = activeStage === index;
              return (
                <button
                  key={stage.step}
                  type="button"
                  onClick={() => setActiveStage(index)}
                  className={`text-left rounded-xl p-5 border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1B4332] text-white border-[#1B4332]'
                      : 'bg-[#F7F5EE] text-[#1A241E] border-[#1B4332]/12 hover:border-[#2D6A4F]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isSelected ? 'text-[#95D5B2]' : 'text-[#6B4F35]'
                      }`}
                    >
                      Stage {stage.step}
                    </span>
                    <Icon className={`w-5 h-5 ${isSelected ? 'text-[#95D5B2]' : 'text-[#2D6A4F]'}`} />
                  </div>
                  <div className="font-display text-lg font-bold mb-2">{stage.title}</div>
                  <p
                    className={`text-xs leading-relaxed ${
                      isSelected ? 'text-white/90' : 'text-[#4B594F]'
                    }`}
                  >
                    {stage.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Core Modules Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl overflow-hidden border border-[#1B4332]/12 flex flex-col">
            <SafeFieldImage
              src="/src/assets/images/pest_rice_leaf_1794986556247.jpg"
              alt="Rice leaf spot symptom field report"
              className="w-full h-52 object-cover"
            />
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-xs text-[#6B4F35] font-medium">
                  Pest & Disease Validation · Photo Evidence
                </div>
                <h3 className="font-display text-lg font-bold text-[#1B4332] mt-1">
                  Early Symptom Reporting Without False Alarms
                </h3>
                <p className="text-sm text-[#4B594F] mt-2 leading-relaxed">
                  Farmers upload field symptom photos with affected acreage. Reports remain clearly marked unverified until reviewed by extension officers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onExploreGuest('map')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2D6A4F] hover:text-[#1B4332] cursor-pointer"
              >
                <span>View on Knowledge Map</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl overflow-hidden border border-[#1B4332]/12 flex flex-col">
            <SafeFieldImage
              src="/src/assets/images/traditional_seeds_collection_1794986557662.jpg"
              alt="Traditional red rice and millet seed varieties"
              className="w-full h-52 object-cover"
            />
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-xs text-[#6B4F35] font-medium">
                  Agrobiodiversity Archive · Village Seed Keepers
                </div>
                <h3 className="font-display text-lg font-bold text-[#1B4332] mt-1">
                  Traditional Seed Knowledge Library
                </h3>
                <p className="text-sm text-[#4B594F] mt-2 leading-relaxed">
                  Preserve drought-tolerant landraces, cultivation methods, and heirloom uses documented directly by village seed custodians.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onExploreGuest('seeds')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2D6A4F] hover:text-[#1B4332] cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Browse Seed Library</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl overflow-hidden border border-[#1B4332]/12 flex flex-col">
            <SafeFieldImage
              src="/src/assets/images/farmer_innovation_drip_1794986558191.jpg"
              alt="Low-cost clay pot and bamboo drip irrigation"
              className="w-full h-52 object-cover"
            />
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-xs text-[#6B4F35] font-medium">
                  Grassroots Engineering · Low-Cost Implements
                </div>
                <h3 className="font-display text-lg font-bold text-[#1B4332] mt-1">
                  Farmer Innovation Repository
                </h3>
                <p className="text-sm text-[#4B594F] mt-2 leading-relaxed">
                  Document practical farm implements, botanical pest sprays, and water-saving designs with materials, cost, and peer validation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2D6A4F] hover:text-[#1B4332] cursor-pointer"
              >
                <span>Sign In to Explore & Contribute</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#1B4332]/12 bg-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4B594F]">
          <div>
            <span className="font-display font-bold text-[#1B4332]">FARM-SCI Connect</span>
            <span className="mx-2">·</span>
            <span>Farmer-led Agricultural Research and Monitoring through Citizen Science Initiative</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-[#1B4332] underline cursor-pointer"
            >
              Role Login
            </button>
            <button
              type="button"
              onClick={() => onExploreGuest('community')}
              className="hover:text-[#1B4332] underline cursor-pointer"
            >
              Knowledge Sharing
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
