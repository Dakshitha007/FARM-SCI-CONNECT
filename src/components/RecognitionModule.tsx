import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Printer } from 'lucide-react';
import type { LanguageCode, ResearchChallenge, UserProfile } from '../types';
import { apiRequest } from '../lib/api';

interface RecognitionPayload {
  profile: UserProfile;
  summary: {
    totalSubmissions: number;
    verifiedObservations: number;
    verifiedPestReports: number;
    documentedSeeds: number;
    recognizedInnovations: number;
    challengesParticipated: number;
    meaningfulContributionPoints: number;
    tierTitle: string;
    eligibleForCertificate: boolean;
  };
  challenges: ResearchChallenge[];
  verifiedRecords: {
    id: string;
    type: string;
    title: string;
    date: string;
    reviewer: string;
  }[];
}

export const RecognitionModule: React.FC<{ lang: LanguageCode }> = () => {
  const [data, setData] = useState<RecognitionPayload | null>(null);

  useEffect(() => {
    apiRequest<RecognitionPayload>('/api/recognition/me')
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-8 text-center text-sm text-[#4B594F]">
        Loading contributor recognition profile...
      </div>
    );
  }

  const { profile, summary, verifiedRecords } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1B4332]">
            Farmer Research Contributor Recognition
          </h2>
          <p className="text-sm text-[#4B594F] mt-1">
            Recognition is awarded strictly for reviewed, verified, and meaningful scientific contributions—not raw submission volume.
          </p>
        </div>
        {summary.eligibleForCertificate && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Participation Certificate</span>
          </button>
        )}
      </div>

      {/* Digital Participation Certificate */}
      <div className="bg-white rounded-2xl border-2 border-[#1B4332]/25 p-6 sm:p-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1B4332]/15 pb-5">
          <div>
            <div className="text-xs font-semibold text-[#6B4F35]">
              FARM-SCI Connect · Citizen Science Recognition
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332] mt-1">
              {profile.fullName}
            </h3>
            <div className="text-sm text-[#4B594F] mt-1">
              {profile.village}, {profile.mandal}, {profile.district}, {profile.state}
            </div>
          </div>
          <div className="text-left sm:text-right">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-[#2D6A4F]">
              <Award className="w-5 h-5" />
              <span>{summary.tierTitle}</span>
            </div>
            <div className="text-xs text-[#4B594F] mt-1 tabular-nums">
              Reviewed Impact Score: {summary.meaningfulContributionPoints} pts
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
          <div className="p-3.5 rounded-xl bg-[#F7F5EE]">
            <div className="text-xl font-bold text-[#1B4332]">{summary.verifiedObservations}</div>
            <div className="text-xs text-[#4B594F]">Verified Observations</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F5EE]">
            <div className="text-xl font-bold text-[#1B4332]">{summary.verifiedPestReports}</div>
            <div className="text-xs text-[#4B594F]">Validated Pest Reports</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F5EE]">
            <div className="text-xl font-bold text-[#6B4F35]">{summary.documentedSeeds}</div>
            <div className="text-xs text-[#4B594F]">Seed Varieties Preserved</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F5EE]">
            <div className="text-xl font-bold text-[#2D6A4F]">{summary.recognizedInnovations}</div>
            <div className="text-xs text-[#4B594F]">Recognized Innovations</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F5EE] col-span-2 sm:col-span-1">
            <div className="text-xl font-bold text-[#1B4332]">{summary.challengesParticipated}</div>
            <div className="text-xs text-[#4B594F]">Research Challenges</div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-display text-base font-bold text-[#1B4332]">
            Verified Contribution History
          </h4>
          {verifiedRecords.length === 0 ? (
            <p className="text-sm text-[#4B594F]">
              Submit field observations, traditional seeds, or innovations—once verified by Extension officers or Researchers, they will appear on your certificate here.
            </p>
          ) : (
            <div className="divide-y divide-[#1B4332]/10">
              {verifiedRecords.map((rec) => (
                <div key={rec.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                    <div>
                      <span className="font-semibold text-[#1B4332]">{rec.title}</span>
                      <span className="text-xs text-[#4B594F] ml-2">({rec.type})</span>
                    </div>
                  </div>
                  <div className="text-xs text-[#4B594F] tabular-nums">
                    Verified by {rec.reviewer} · {rec.date}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
