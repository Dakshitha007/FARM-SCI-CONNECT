import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Search, Sprout } from 'lucide-react';
import type { LanguageCode, TraditionalSeed, UserProfile } from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest, uploadImageDataUrl } from '../lib/api';
import { PhotoUploadField, SafeFieldImage, StatusLabel } from './SharedUI';

interface SeedLibraryModuleProps {
  user?: UserProfile | null;
  lang: LanguageCode;
  isOnline: boolean;
}

export const SeedLibraryModule: React.FC<SeedLibraryModuleProps> = ({ user, lang, isOnline }) => {
  const t = TRANSLATIONS[lang];
  const [seeds, setSeeds] = useState<TraditionalSeed[]>([]);
  const [query, setQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Submission state
  const [localVarietyName, setLocalVarietyName] = useState('');
  const [cropSpecies, setCropSpecies] = useState('');
  const [village, setVillage] = useState(user?.village || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [seedSource, setSeedSource] = useState('');
  const [specialCharacteristics, setSpecialCharacteristics] = useState('');
  const [droughtFloodTolerance, setDroughtFloodTolerance] = useState('');
  const [traditionalUses, setTraditionalUses] = useState('');
  const [cultivationPractices, setCultivationPractices] = useState('');
  const [farmerExperiences, setFarmerExperiences] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadSeeds = async () => {
    try {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (districtFilter) params.set('district', districtFilter);
      const res = await apiRequest<{ seeds: TraditionalSeed[] }>(`/api/seeds?${params.toString()}`);
      setSeeds(res.seeds);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadSeeds();
  }, [query, districtFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (!isOnline) {
      setError('Internet connection is required to publish directly to the Seed Knowledge Library.');
      return;
    }
    try {
      let photoUrl: string | undefined;
      if (photoDataUrl.startsWith('data:image/')) {
        photoUrl = await uploadImageDataUrl(photoDataUrl);
      }
      await apiRequest('/api/seeds', {
        method: 'POST',
        body: JSON.stringify({
          localVarietyName,
          cropSpecies,
          village,
          district,
          state: user?.state || 'Telangana',
          seedSource,
          specialCharacteristics,
          droughtFloodTolerance,
          traditionalUses,
          cultivationPractices,
          farmerExperiences,
          photoUrl,
        }),
      });
      setLocalVarietyName('');
      setCropSpecies('');
      setSeedSource('');
      setSpecialCharacteristics('');
      setDroughtFloodTolerance('');
      setTraditionalUses('');
      setCultivationPractices('');
      setFarmerExperiences('');
      setPhotoDataUrl('');
      setShowForm(false);
      setMessage('Traditional seed variety documented and queued for verification.');
      await loadSeeds();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save seed variety.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1B4332]">
            Traditional Seed & Agrobiodiversity Knowledge Library
          </h2>
          <p className="text-sm text-[#4B594F] mt-1">
            Preserve farmer knowledge of heirloom varieties, drought/flood tolerance, and indigenous cultivation practices.
          </p>
        </div>
        {user && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm ? 'Close Form' : 'Document Seed Variety'}</span>
          </button>
        )}
      </div>

      {message && (
        <div className="p-3.5 rounded-lg bg-[#2D6A4F]/10 border border-[#2D6A4F]/25 text-sm text-[#1B4332]">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-lg bg-[#9B2226]/10 border border-[#9B2226]/25 text-sm text-[#9B2226]">
          {error}
        </div>
      )}

      {showForm && user && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#1B4332]">
            Document Traditional Crop Variety
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Local Variety Name *</label>
              <input
                type="text"
                required
                value={localVarietyName}
                onChange={(e) => setLocalVarietyName(e.target.value)}
                placeholder="e.g. Erra Sannalu"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Crop Species *</label>
              <input
                type="text"
                required
                value={cropSpecies}
                onChange={(e) => setCropSpecies(e.target.value)}
                placeholder="e.g. Paddy Rice / Foxtail Millet"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Source of Seed *</label>
              <input
                type="text"
                required
                value={seedSource}
                onChange={(e) => setSeedSource(e.target.value)}
                placeholder="Family heirloom / village seed bank"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Village *</label>
              <input
                type="text"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">District *</label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Observed Drought or Flood Tolerance *</label>
              <input
                type="text"
                required
                value={droughtFloodTolerance}
                onChange={(e) => setDroughtFloodTolerance(e.target.value)}
                placeholder="e.g. Survives 12-day dry spell"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Special Characteristics *</label>
              <textarea
                required
                rows={2}
                value={specialCharacteristics}
                onChange={(e) => setSpecialCharacteristics(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Traditional Uses *</label>
              <textarea
                required
                rows={2}
                value={traditionalUses}
                onChange={(e) => setTraditionalUses(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Cultivation Practices</label>
              <textarea
                rows={2}
                value={cultivationPractices}
                onChange={(e) => setCultivationPractices(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Farmer Experiences</label>
              <textarea
                rows={2}
                value={farmerExperiences}
                onChange={(e) => setFarmerExperiences(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
          </div>

          <PhotoUploadField value={photoDataUrl} onChange={setPhotoDataUrl} label="Seed or Panicle Photograph" />

          <button
            type="submit"
            className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] cursor-pointer"
          >
            Save to Seed Library
          </button>
        </form>
      )}

      {/* Search & Filter */}
      <div className="bg-white rounded-xl border border-[#1B4332]/15 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#4B594F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search variety name, species, drought tolerance..."
            className="w-full min-h-[42px] pl-10 pr-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
          />
        </div>
        <input
          type="text"
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          placeholder="Filter by district..."
          className="sm:w-56 min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        />
      </div>

      {seeds.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-10 text-center">
          <BookOpen className="w-8 h-8 text-[#2D6A4F] mx-auto mb-2" />
          <p className="text-sm text-[#4B594F]">No seed varieties match your search criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {seeds.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-[#1B4332]/15 overflow-hidden flex flex-col">
              <SafeFieldImage
                src={s.photoUrl}
                alt={s.localVarietyName}
                className="w-full h-48 object-cover"
              />
              <div className="p-5 space-y-3 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusLabel status={s.status} />
                  <span className="text-xs text-[#4B594F]">
                    {s.village}, {s.district}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-[#1B4332]">{s.localVarietyName}</h3>
                  <div className="text-xs text-[#6B4F35] mt-0.5 flex items-center gap-1.5">
                    <Sprout className="w-3.5 h-3.5" />
                    <span>
                      {s.cropSpecies} · Custodian: {s.authorName}
                      {s.isSample && ` · ${t.sampleBadge}`}
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5 text-sm text-[#1A241E]">
                  <p>
                    <strong className="text-[#1B4332]">Tolerance:</strong> {s.droughtFloodTolerance}
                  </p>
                  <p>
                    <strong className="text-[#1B4332]">Traits:</strong> {s.specialCharacteristics}
                  </p>
                  <p>
                    <strong className="text-[#1B4332]">Traditional Uses:</strong> {s.traditionalUses}
                  </p>
                  {s.cultivationPractices && (
                    <p>
                      <strong className="text-[#1B4332]">Cultivation:</strong> {s.cultivationPractices}
                    </p>
                  )}
                  {s.farmerExperiences && (
                    <p className="text-xs text-[#4B594F] pt-1">
                      Farmer note: {s.farmerExperiences}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
