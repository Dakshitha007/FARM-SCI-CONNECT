import React, { useEffect, useState } from 'react';
import {
  Camera,
  MapPin,
  Save,
  Send,
  WifiOff,
  Trash2,
  Edit3,
  MessageSquare,
} from 'lucide-react';
import type {
  FieldObservation,
  LanguageCode,
  ObservationCategory,
  OfflineDraft,
  ResearchChallenge,
  UserProfile,
} from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest, uploadImageDataUrl } from '../lib/api';
import {
  getOfflineDrafts,
  removeOfflineDraft,
  saveOfflineDraft,
} from '../lib/offlineSync';
import { PhotoUploadField, SafeFieldImage, StatusLabel, VoiceGuideButton } from './SharedUI';

const CATEGORIES: ObservationCategory[] = [
  'Crop growth and performance',
  'Pest incidence',
  'Disease symptoms',
  'Soil conditions',
  'Water availability',
  'Weather changes',
  'Unusual agricultural phenomena',
  'Local agricultural practices',
];

interface ObservationModuleProps {
  user: UserProfile;
  lang: LanguageCode;
  isOnline: boolean;
  preselectedChallengeId?: string;
  initialView?: 'submit' | 'mine' | 'feedback';
  onDraftsChanged: () => void;
}

export const ObservationModule: React.FC<ObservationModuleProps> = ({
  user,
  lang,
  isOnline,
  preselectedChallengeId,
  initialView = 'submit',
  onDraftsChanged,
}) => {
  const t = TRANSLATIONS[lang];
  const [tab, setTab] = useState<'submit' | 'mine' | 'feedback'>(initialView);
  const [observations, setObservations] = useState<FieldObservation[]>([]);
  const [challenges, setChallenges] = useState<ResearchChallenge[]>([]);
  const [drafts, setDrafts] = useState<OfflineDraft[]>(getOfflineDrafts().filter((d) => d.kind === 'observation'));

  // Form state
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [cropName, setCropName] = useState(user.cropsCultivated[0] || 'Paddy Rice');
  const [cropVariety, setCropVariety] = useState('');
  const [village, setVillage] = useState(user.village);
  const [mandal, setMandal] = useState(user.mandal);
  const [district, setDistrict] = useState(user.district);
  const [stateName, setStateName] = useState(user.state);
  const [observationDate, setObservationDate] = useState(new Date().toISOString().slice(0, 10));
  const [growthStage, setGrowthStage] = useState('Vegetative Growth');
  const [category, setCategory] = useState<ObservationCategory>('Crop growth and performance');
  const [description, setDescription] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [exactLat, setExactLat] = useState<number | undefined>();
  const [exactLng, setExactLng] = useState<number | undefined>();
  const [shareExactLocation, setShareExactLocation] = useState(false);
  const [challengeId, setChallengeId] = useState(preselectedChallengeId || '');

  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [followUpText, setFollowUpText] = useState<Record<string, string>>({});

  const loadData = async () => {
    try {
      const [obsRes, chalRes] = await Promise.all([
        apiRequest<{ observations: FieldObservation[] }>('/api/observations?mine=true'),
        apiRequest<{ challenges: ResearchChallenge[] }>('/api/challenges'),
      ]);
      setObservations(obsRes.observations);
      setChallenges(chalRes.challenges);
    } catch {
      // keep existing state when offline
    }
  };

  useEffect(() => {
    setTab(initialView);
  }, [initialView]);

  useEffect(() => {
    if (preselectedChallengeId) {
      setChallengeId(preselectedChallengeId);
      setTab('submit');
    }
  }, [preselectedChallengeId]);

  useEffect(() => {
    loadData();
  }, [user.id]);

  const captureGps = () => {
    if (!navigator.geolocation) {
      setErrorMsg('GPS is unavailable on this browser. Your village name will be used.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setExactLat(Number(pos.coords.latitude.toFixed(5)));
        setExactLng(Number(pos.coords.longitude.toFixed(5)));
        setFeedbackMsg('GPS coordinates captured. Exact location remains private unless you opt in.');
      },
      () => {
        setErrorMsg('Unable to read GPS permission. Village-level coordinates will be used instead.');
      },
      { timeout: 6000 }
    );
  };

  const resetForm = () => {
    setEditingDraftId(null);
    setCropVariety('');
    setDescription('');
    setPhotoDataUrl('');
    setExactLat(undefined);
    setExactLng(undefined);
    setChallengeId('');
  };

  const handleSaveDraft = (queuedForSync = false) => {
    const localId = editingDraftId || `draft-${Date.now()}`;
    const draft: OfflineDraft = {
      localId,
      kind: 'observation',
      title: `${cropName || 'Untitled Crop'} · ${category}`,
      updatedAt: new Date().toISOString(),
      queuedForSync,
      payload: {
        cropName,
        cropVariety,
        village,
        mandal,
        district,
        state: stateName,
        observationDate,
        growthStage,
        category,
        description,
        pendingPhotoDataUrl: photoDataUrl || undefined,
        exactLat,
        exactLng,
        shareExactLocation,
        challengeId: challengeId || undefined,
      },
    };
    const all = saveOfflineDraft(draft);
    setDrafts(all.filter((d) => d.kind === 'observation'));
    onDraftsChanged();
    if (queuedForSync) {
      resetForm();
      setFeedbackMsg('Saved to offline outbox. It will sync automatically once internet returns.');
    } else {
      setEditingDraftId(localId);
      setFeedbackMsg('Incomplete observation draft saved on this device. You can finish it later.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');

    if (!cropName.trim() || !description.trim()) {
      setErrorMsg('Please enter the crop name and describe what you observed.');
      return;
    }

    if (!isOnline) {
      handleSaveDraft(true);
      return;
    }

    setSubmitting(true);
    try {
      let photoUrl: string | undefined;
      if (photoDataUrl.startsWith('data:image/')) {
        photoUrl = await uploadImageDataUrl(photoDataUrl);
      }
      await apiRequest('/api/observations', {
        method: 'POST',
        body: JSON.stringify({
          cropName,
          cropVariety,
          village,
          mandal,
          district,
          state: stateName,
          observationDate,
          growthStage,
          category,
          description,
          photoUrl,
          exactLat,
          exactLng,
          shareExactLocation,
          challengeId: challengeId || undefined,
        }),
      });
      if (editingDraftId) {
        const next = removeOfflineDraft(editingDraftId);
        setDrafts(next.filter((d) => d.kind === 'observation'));
        onDraftsChanged();
      }
      resetForm();
      setFeedbackMsg('Field observation submitted for Extension review.');
      await loadData();
      setTab('mine');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const loadDraftIntoForm = (d: OfflineDraft) => {
    const p = d.payload;
    setEditingDraftId(d.localId);
    setCropName(String(p.cropName || ''));
    setCropVariety(String(p.cropVariety || ''));
    setVillage(String(p.village || user.village));
    setMandal(String(p.mandal || user.mandal));
    setDistrict(String(p.district || user.district));
    setStateName(String(p.state || user.state));
    setObservationDate(String(p.observationDate || new Date().toISOString().slice(0, 10)));
    setGrowthStage(String(p.growthStage || 'Vegetative Growth'));
    setCategory((p.category as ObservationCategory) || 'Crop growth and performance');
    setDescription(String(p.description || ''));
    setPhotoDataUrl(String(p.pendingPhotoDataUrl || ''));
    setChallengeId(String(p.challengeId || ''));
    setTab('submit');
  };

  const handleSupplement = async (obsId: string) => {
    const note = (followUpText[obsId] || '').trim();
    if (!note) return;
    try {
      await apiRequest(`/api/observations/${obsId}/supplement`, {
        method: 'PATCH',
        body: JSON.stringify({ additionalNotes: note }),
      });
      setFollowUpText((prev) => ({ ...prev, [obsId]: '' }));
      setFeedbackMsg('Follow-up notes submitted for review.');
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update observation.');
    }
  };

  const feedbackItems = observations.filter((o) => o.expertComment || o.advisoryNote);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1B4332]">Field Observation Module</h2>
          <p className="text-sm text-[#4B594F] mt-1">
            Record crop growth, soil moisture, water availability, or unusual phenomena—save incomplete drafts anytime.
          </p>
        </div>
        <VoiceGuideButton
          lang={lang}
          text="Record what you see in your field. Select your crop, choose a category, describe your observation, attach a photo if available, and save as a draft or submit for review."
        />
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E9EFE6] rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setTab('submit')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer ${
            tab === 'submit' ? 'bg-[#1B4332] text-white' : 'text-[#1B4332]'
          }`}
        >
          New Observation
        </button>
        <button
          type="button"
          onClick={() => setTab('mine')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
            tab === 'mine' ? 'bg-[#1B4332] text-white' : 'text-[#1B4332]'
          }`}
        >
          My Submissions & Drafts ({observations.length + drafts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('feedback')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
            tab === 'feedback' ? 'bg-[#1B4332] text-white' : 'text-[#1B4332]'
          }`}
        >
          Expert Feedback ({feedbackItems.length})
        </button>
      </div>

      {feedbackMsg && (
        <div className="p-3.5 rounded-lg bg-[#2D6A4F]/10 border border-[#2D6A4F]/25 text-sm text-[#1B4332]">
          {feedbackMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-[#9B2226]/10 border border-[#9B2226]/25 text-sm text-[#9B2226]">
          {errorMsg}
        </div>
      )}

      {tab === 'submit' && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 sm:p-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Crop Name *</label>
              <input
                type="text"
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="e.g. Paddy Rice, Red Gram"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Crop Variety</label>
              <input
                type="text"
                value={cropVariety}
                onChange={(e) => setCropVariety(e.target.value)}
                placeholder="e.g. RNR 15048 or local variety"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Observation Date *</label>
              <input
                type="date"
                required
                value={observationDate}
                onChange={(e) => setObservationDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Crop Growth Stage *</label>
              <select
                value={growthStage}
                onChange={(e) => setGrowthStage(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              >
                <option value="Germination / Seedling">Germination / Seedling</option>
                <option value="Vegetative Growth">Vegetative Growth</option>
                <option value="Tillering / Branching">Tillering / Branching</option>
                <option value="Flowering">Flowering</option>
                <option value="Panicle Initiation / Pod Fill">Panicle Initiation / Pod Fill</option>
                <option value="Maturity / Harvest">Maturity / Harvest</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Observation Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ObservationCategory)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Link to Research Challenge (Optional)</label>
              <select
                value={challengeId}
                onChange={(e) => setChallengeId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              >
                <option value="">General Field Observation</option>
                {challenges.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Village *</label>
              <input
                type="text"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">Mandal *</label>
              <input
                type="text"
                required
                value={mandal}
                onChange={(e) => setMandal(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1A241E] mb-1">District *</label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1A241E] mb-1">
              Observation Description *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you observed in clear, practical detail (plant height, soil moisture, irrigation intervals, or changes compared to neighbouring plots)..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <PhotoUploadField value={photoDataUrl} onChange={setPhotoDataUrl} />

            <div className="space-y-3">
              <label className="block text-sm font-medium text-[#1A241E]">
                Optional GPS & Privacy Control
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={captureGps}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE] hover:bg-[#E9EFE6] text-sm font-medium text-[#1B4332] cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  <span>{exactLat ? `GPS: ${exactLat}, ${exactLng}` : 'Capture GPS Location'}</span>
                </button>
              </div>
              <label className="flex items-start gap-2.5 text-xs text-[#4B594F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareExactLocation}
                  onChange={(e) => setShareExactLocation(e.target.checked)}
                  className="mt-0.5 accent-[#1B4332]"
                />
                <span>
                  Allow researchers to view exact coordinates (otherwise only approximate village-level location is displayed publicly).
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#1B4332]/12">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] transition-colors cursor-pointer"
            >
              {isOnline ? <Send className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
              <span>{submitting ? 'Submitting...' : isOnline ? 'Submit Observation' : 'Queue Offline for Sync'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSaveDraft(false)}
              className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-lg border border-[#1B4332]/25 bg-white text-[#1B4332] text-sm font-semibold hover:bg-[#E9EFE6] transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Incomplete Draft</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'mine' && (
        <div className="space-y-6">
          {drafts.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-3">
              <h3 className="font-display text-lg font-bold text-[#1B4332]">
                Saved Local Drafts & Offline Queue
              </h3>
              <div className="divide-y divide-[#1B4332]/10">
                {drafts.map((d) => (
                  <div key={d.localId} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#1A241E]">{d.title}</div>
                      <div className="text-xs text-[#4B594F]">
                        {d.queuedForSync ? 'Queued for automatic sync' : 'Incomplete draft'} · Saved{' '}
                        {new Date(d.updatedAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => loadDraftIntoForm(d)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#E9EFE6] text-xs font-semibold text-[#1B4332] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = removeOfflineDraft(d.localId);
                          setDrafts(next.filter((x) => x.kind === 'observation'));
                          onDraftsChanged();
                        }}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#9B2226]/20 text-xs font-semibold text-[#9B2226] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {observations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-8 text-center">
              <Camera className="w-8 h-8 text-[#2D6A4F] mx-auto mb-2" />
              <p className="text-sm text-[#4B594F]">You have not submitted any field observations yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {observations.map((obs) => (
                <div key={obs.id} className="bg-white rounded-2xl border border-[#1B4332]/15 overflow-hidden flex flex-col">
                  {obs.photoUrl && (
                    <SafeFieldImage
                      src={obs.photoUrl}
                      alt={`${obs.cropName} observation`}
                      className="w-full h-44 object-cover"
                    />
                  )}
                  <div className="p-5 space-y-3 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusLabel status={obs.status} />
                      <span className="text-xs text-[#4B594F] tabular-nums">{obs.observationDate}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#1B4332]">
                      {obs.cropName} ({obs.cropVariety})
                    </h3>
                    <div className="text-xs text-[#6B4F35]">
                      {obs.category} · {obs.growthStage} · {obs.village}, {obs.district}
                      {obs.isSample && ` · ${t.sampleBadge}`}
                    </div>
                    <p className="text-sm text-[#1A241E] leading-relaxed whitespace-pre-line">
                      {obs.description}
                    </p>
                    {obs.expertComment && (
                      <div className="p-3 rounded-lg bg-[#F7F5EE] border border-[#1B4332]/12 text-xs space-y-1">
                        <div className="font-semibold text-[#1B4332]">
                          Reviewer ({obs.reviewerName} · {obs.reviewDate}):
                        </div>
                        <div className="text-[#4B594F]">{obs.expertComment}</div>
                      </div>
                    )}
                    {obs.status === 'More Information Required' && (
                      <div className="pt-2 space-y-2">
                        <input
                          type="text"
                          value={followUpText[obs.id] || ''}
                          onChange={(e) =>
                            setFollowUpText((prev) => ({ ...prev, [obs.id]: e.target.value }))
                          }
                          placeholder="Add requested field details..."
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1B4332]/25 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSupplement(obs.id)}
                          className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
                        >
                          Send Follow-up Details
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'feedback' && (
        <div className="space-y-4">
          {feedbackItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-8 text-center">
              <MessageSquare className="w-8 h-8 text-[#2D6A4F] mx-auto mb-2" />
              <p className="text-sm text-[#4B594F]">
                Expert feedback and advisories on your observations will appear here once reviewed.
              </p>
            </div>
          ) : (
            feedbackItems.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[#1B4332]">
                    {item.cropName} — {item.category}
                  </h3>
                  <StatusLabel status={item.status} />
                </div>
                <div className="text-xs text-[#4B594F]">
                  Reviewed by {item.reviewerName || 'Extension Officer'} on {item.reviewDate}
                </div>
                {item.expertComment && (
                  <p className="text-sm text-[#1A241E] bg-[#F7F5EE] p-3.5 rounded-lg">
                    {item.expertComment}
                  </p>
                )}
                {item.advisoryNote && (
                  <p className="text-sm text-[#1B4332] bg-[#E9EFE6] p-3.5 rounded-lg font-medium">
                    Recommended Action: {item.advisoryNote}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
