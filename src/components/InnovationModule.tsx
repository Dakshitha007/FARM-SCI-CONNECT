import React, { useEffect, useState } from 'react';
import { Lightbulb, MessageCircle, Plus } from 'lucide-react';
import type {
  FarmerInnovation,
  InnovationCategory,
  LanguageCode,
  UserProfile,
} from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest, uploadImageDataUrl } from '../lib/api';
import { PhotoUploadField, SafeFieldImage, StatusLabel } from './SharedUI';

const INNOVATION_CATEGORIES: InnovationCategory[] = [
  'Locally developed agricultural implements',
  'Low-cost technologies',
  'Traditional pest-management practices',
  'Water conservation techniques',
  'Seed preservation methods',
  'Innovative crop-management practices',
];

interface InnovationModuleProps {
  user: UserProfile;
  lang: LanguageCode;
  isOnline: boolean;
}

export const InnovationModule: React.FC<InnovationModuleProps> = ({ user, lang, isOnline }) => {
  const t = TRANSLATIONS[lang];
  const [innovations, setInnovations] = useState<FarmerInnovation[]>([]);
  const [filterCat, setFilterCat] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<InnovationCategory>('Water conservation techniques');
  const [problemAddressed, setProblemAddressed] = useState('');
  const [description, setDescription] = useState('');
  const [materialsRequired, setMaterialsRequired] = useState('');
  const [estimatedCostInr, setEstimatedCostInr] = useState('350');
  const [benefitsObserved, setBenefitsObserved] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadInnovations = async () => {
    try {
      const q = filterCat ? `?category=${encodeURIComponent(filterCat)}` : '';
      const res = await apiRequest<{ innovations: FarmerInnovation[] }>(`/api/innovations${q}`);
      setInnovations(res.innovations);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadInnovations();
  }, [filterCat]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    setError('');
    if (!isOnline) {
      setError('Internet connection is required to publish a Farmer Innovation.');
      return;
    }
    try {
      let photoUrl: string | undefined;
      if (photoDataUrl.startsWith('data:image/')) {
        photoUrl = await uploadImageDataUrl(photoDataUrl);
      }
      await apiRequest('/api/innovations', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          problemAddressed,
          description,
          materialsRequired,
          estimatedCostInr: Number(estimatedCostInr) || 0,
          benefitsObserved,
          photoUrl,
          village: user.village,
          district: user.district,
          state: user.state,
        }),
      });
      setTitle('');
      setProblemAddressed('');
      setDescription('');
      setMaterialsRequired('');
      setBenefitsObserved('');
      setPhotoDataUrl('');
      setShowForm(false);
      setNotice('Farmer innovation shared to repository for peer and Extension review.');
      await loadInnovations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save innovation.');
    }
  };

  const handleAddComment = async (id: string, markPromising?: boolean) => {
    const text = (commentInputs[id] || '').trim();
    if (!text && !markPromising) return;
    try {
      await apiRequest(`/api/innovations/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          text: text || 'Identified as a promising low-cost farmer innovation for wider field testing.',
          status: markPromising ? 'Promising Innovation' : undefined,
        }),
      });
      setCommentInputs((prev) => ({ ...prev, [id]: '' }));
      await loadInnovations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post review.');
    }
  };

  const canReview = ['extension', 'researcher', 'admin'].includes(user.role);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1B4332]">
            Farmer Innovation Repository
          </h2>
          <p className="text-sm text-[#4B594F] mt-1">
            Document grassroots farm implements, water-saving devices, seed storage, and traditional pest practices.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close Form' : 'Share Farmer Innovation'}</span>
        </button>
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

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#1B4332]">Document Your Innovation</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Innovation Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Bamboo Solar Trap for Stem Borer"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InnovationCategory)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              >
                {INNOVATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Materials Required *</label>
              <input
                type="text"
                required
                value={materialsRequired}
                onChange={(e) => setMaterialsRequired(e.target.value)}
                placeholder="e.g. Clay pot, bamboo, cotton wick"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Estimated Cost (INR) *</label>
              <input
                type="number"
                min="0"
                required
                value={estimatedCostInr}
                onChange={(e) => setEstimatedCostInr(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Problem Addressed *</label>
            <input
              type="text"
              required
              value={problemAddressed}
              onChange={(e) => setProblemAddressed(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">How It Works (Description) *</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Benefits Observed *</label>
            <textarea
              required
              rows={2}
              value={benefitsObserved}
              onChange={(e) => setBenefitsObserved(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>

          <PhotoUploadField value={photoDataUrl} onChange={setPhotoDataUrl} label="Innovation Photograph" />

          <button
            type="submit"
            className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] cursor-pointer"
          >
            Publish Innovation
          </button>
        </form>
      )}

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterCat('')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            filterCat === '' ? 'bg-[#1B4332] text-white' : 'bg-white border border-[#1B4332]/15 text-[#1B4332]'
          }`}
        >
          All Innovations
        </button>
        {INNOVATION_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilterCat(c)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              filterCat === c ? 'bg-[#1B4332] text-white' : 'bg-white border border-[#1B4332]/15 text-[#1B4332]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {innovations.map((inn) => (
          <div key={inn.id} className="bg-white rounded-2xl border border-[#1B4332]/15 overflow-hidden flex flex-col">
            {inn.photoUrl && (
              <SafeFieldImage src={inn.photoUrl} alt={inn.title} className="w-full h-52 object-cover" />
            )}
            <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusLabel status={inn.status} />
                  <span className="font-mono text-xs font-semibold text-[#6B4F35] tabular-nums">
                    Est. Cost: ₹{inn.estimatedCostInr}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-[#1B4332] flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-[#2D6A4F] shrink-0" />
                    <span>{inn.title}</span>
                  </h3>
                  <div className="text-xs text-[#4B594F] mt-1">
                    {inn.category} · {inn.authorName} ({inn.village}, {inn.district})
                    {inn.isSample && ` · ${t.sampleBadge}`}
                  </div>
                </div>
                <p className="text-sm text-[#1A241E]">
                  <strong className="text-[#1B4332]">Problem:</strong> {inn.problemAddressed}
                </p>
                <p className="text-sm text-[#4B594F] leading-relaxed">{inn.description}</p>
                <div className="text-xs text-[#1A241E] bg-[#F7F5EE] p-3 rounded-lg space-y-1">
                  <div>
                    <strong>Materials:</strong> {inn.materialsRequired}
                  </div>
                  <div>
                    <strong>Observed Benefits:</strong> {inn.benefitsObserved}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#1B4332]/10 space-y-2.5">
                {inn.comments.length > 0 && (
                  <div className="space-y-1.5">
                    {inn.comments.map((cm) => (
                      <div key={cm.id} className="text-xs bg-[#E9EFE6]/70 px-3 py-2 rounded-lg">
                        <span className="font-semibold text-[#1B4332]">
                          {cm.authorName} ({cm.authorRole}):
                        </span>{' '}
                        <span className="text-[#1A241E]">{cm.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={commentInputs[inn.id] || ''}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({ ...prev, [inn.id]: e.target.value }))
                    }
                    placeholder="Add review note or feedback..."
                    className="flex-1 min-w-[180px] min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComment(inn.id)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#E9EFE6] text-[#1B4332] text-xs font-semibold cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Comment
                  </button>
                  {canReview && inn.status !== 'Promising Innovation' && (
                    <button
                      type="button"
                      onClick={() => handleAddComment(inn.id, true)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
                    >
                      Mark Promising
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
