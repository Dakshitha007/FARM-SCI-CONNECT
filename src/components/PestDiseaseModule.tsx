import React, { useEffect, useState } from 'react';
import { AlertTriangle, Bug, Send, WifiOff } from 'lucide-react';
import type { LanguageCode, PestReport, UserProfile } from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest, uploadImageDataUrl } from '../lib/api';
import { saveOfflineDraft } from '../lib/offlineSync';
import { PhotoUploadField, SafeFieldImage, StatusLabel, VoiceGuideButton } from './SharedUI';

interface PestDiseaseModuleProps {
  user: UserProfile;
  lang: LanguageCode;
  isOnline: boolean;
  onDraftsChanged: () => void;
}

export const PestDiseaseModule: React.FC<PestDiseaseModuleProps> = ({
  user,
  lang,
  isOnline,
  onDraftsChanged,
}) => {
  const t = TRANSLATIONS[lang];
  const [reports, setReports] = useState<PestReport[]>([]);
  const [cropAffected, setCropAffected] = useState(user.cropsCultivated[0] || 'Paddy Rice');
  const [symptoms, setSymptoms] = useState('');
  const [observationDate, setObservationDate] = useState(new Date().toISOString().slice(0, 10));
  const [affectedAreaAcres, setAffectedAreaAcres] = useState('1.0');
  const [village, setVillage] = useState(user.village);
  const [mandal, setMandal] = useState(user.mandal);
  const [district, setDistrict] = useState(user.district);
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadReports = async () => {
    try {
      const res = await apiRequest<{ pestReports: PestReport[] }>('/api/pests');
      setReports(res.pestReports);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    setError('');

    if (!cropAffected.trim() || !symptoms.trim()) {
      setError('Please enter the affected crop and describe the observed symptoms.');
      return;
    }

    if (!isOnline) {
      saveOfflineDraft({
        localId: `pest-${Date.now()}`,
        kind: 'pest',
        title: `Pest Report: ${cropAffected}`,
        updatedAt: new Date().toISOString(),
        queuedForSync: true,
        payload: {
          cropAffected,
          symptoms,
          observationDate,
          affectedAreaAcres: Number(affectedAreaAcres) || 0.5,
          village,
          mandal,
          district,
          state: user.state,
          pendingPhotoDataUrl: photoDataUrl || undefined,
        },
      });
      onDraftsChanged();
      setSymptoms('');
      setPhotoDataUrl('');
      setNotice('Saved offline. Report will sync automatically when connectivity returns.');
      return;
    }

    setSubmitting(true);
    try {
      let photoUrl: string | undefined;
      if (photoDataUrl.startsWith('data:image/')) {
        photoUrl = await uploadImageDataUrl(photoDataUrl);
      }
      await apiRequest('/api/pests', {
        method: 'POST',
        body: JSON.stringify({
          cropAffected,
          symptoms,
          observationDate,
          affectedAreaAcres: Number(affectedAreaAcres) || 0.5,
          village,
          mandal,
          district,
          state: user.state,
          photoUrl,
        }),
      });
      setSymptoms('');
      setPhotoDataUrl('');
      setNotice('Pest & disease report logged as Pending Review. It will not be classified as an outbreak until validated by Extension scientists.');
      await loadReports();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit pest report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1B4332]">
            Pest & Disease Surveillance Reporting
          </h2>
          <p className="text-sm text-[#4B594F] mt-1">
            Submit symptom photographs and affected acreage. Unverified reports remain marked as pending review until validated.
          </p>
        </div>
        <VoiceGuideButton
          lang={lang}
          text="To report a pest or plant disease, select the affected crop, take a clear close-up photo of the leaf or stem symptoms, enter the approximate affected acres, and submit for extension scientist review."
        />
      </div>

      <div className="p-4 rounded-xl bg-[#FDF8EC] border border-[#8A5A19]/25 flex items-start gap-3 text-sm text-[#6B4F35]">
        <AlertTriangle className="w-5 h-5 text-[#8A5A19] shrink-0 mt-0.5" />
        <div>{t.unverifiedWarning}</div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-lg bg-[#2D6A4F]/10 border border-[#2D6A4F]/25 text-sm text-[#1B4332]">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-lg bg-[#9B2226]/10 border border-[#9B2226]/25 text-sm text-[#9B2226]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#1B4332] flex items-center gap-2">
            <Bug className="w-5 h-5 text-[#2D6A4F]" />
            <span>Submit Symptom Report</span>
          </h3>

          <div>
            <label className="block text-sm font-medium text-[#1A241E] mb-1">Affected Crop *</label>
            <input
              type="text"
              required
              value={cropAffected}
              onChange={(e) => setCropAffected(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Observation Date *</label>
              <input
                type="date"
                required
                value={observationDate}
                onChange={(e) => setObservationDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Affected Area (Acres) *</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={affectedAreaAcres}
                onChange={(e) => setAffectedAreaAcres(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Village *</label>
              <input
                type="text"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">District *</label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1A241E] mb-1">
              Visible Symptoms or Pest Description *
            </label>
            <textarea
              required
              rows={3}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Describe leaf spots, curling, insects visible, or affected plant parts..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>

          <PhotoUploadField
            value={photoDataUrl}
            onChange={setPhotoDataUrl}
            label="Symptom or Pest Close-up Photo"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] transition-colors cursor-pointer"
          >
            {isOnline ? <Send className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            <span>{submitting ? 'Submitting...' : isOnline ? 'Submit Pest Report' : 'Queue Offline'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#1B4332]">
            Submitted Reports & Verification Status
          </h3>
          {reports.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-[#1B4332]/15 overflow-hidden grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-4 min-h-[140px]">
                <SafeFieldImage
                  src={r.photoUrl}
                  alt={`${r.cropAffected} symptom report`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-8 p-4 sm:p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusLabel status={r.status} />
                  <span className="text-xs text-[#4B594F] tabular-nums">
                    {r.observationDate} · {r.affectedAreaAcres} acres
                  </span>
                </div>
                <h4 className="font-display text-base font-bold text-[#1B4332]">
                  {r.cropAffected} — {r.village}, {r.district}
                </h4>
                <div className="text-xs font-medium text-[#6B4F35]">
                  {r.confirmedClassification
                    ? `Validated Diagnosis: ${r.confirmedClassification}`
                    : 'Classification: Unverified Farmer Report (Awaiting Extension Validation)'}
                  {r.isSample && ` · ${t.sampleBadge}`}
                </div>
                <p className="text-sm text-[#1A241E] leading-relaxed">{r.symptoms}</p>
                {r.expertComment && (
                  <div className="p-2.5 rounded-lg bg-[#F7F5EE] text-xs text-[#4B594F]">
                    <span className="font-semibold text-[#1B4332]">
                      {r.reviewerName} ({r.reviewDate}):
                    </span>{' '}
                    {r.expertComment}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
