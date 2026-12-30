import React, { useEffect, useState } from 'react';
import { MessageSquare, Plus, ShieldAlert, Check } from 'lucide-react';
import type { CommunityPost, LanguageCode, UserProfile } from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest } from '../lib/api';
import { StatusLabel } from './SharedUI';

const POST_TYPES: CommunityPost['type'][] = [
  'Verified Observation',
  'Farmer Innovation',
  'Traditional Practice',
  'Research Finding',
  'Expert Recommendation',
  'Success Story',
];

interface CommunityModuleProps {
  user?: UserProfile | null;
  lang: LanguageCode;
}

export const CommunityModule: React.FC<CommunityModuleProps> = ({ user, lang }) => {
  const t = TRANSLATIONS[lang];
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [postType, setPostType] = useState<CommunityPost['type']>('Traditional Practice');
  const [summary, setSummary] = useState('');
  const [commentText, setCommentText] = useState<Record<string, string>>({});

  const loadPosts = async () => {
    try {
      const res = await apiRequest<{ posts: CommunityPost[] }>('/api/community');
      setPosts(res.posts);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/community', {
      method: 'POST',
      body: JSON.stringify({ title, type: postType, summary }),
    });
    setTitle('');
    setSummary('');
    setShowCreate(false);
    await loadPosts();
  };

  const handleComment = async (postId: string) => {
    const text = (commentText[postId] || '').trim();
    if (!text) return;
    await apiRequest(`/api/community/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    setCommentText((prev) => ({ ...prev, [postId]: '' }));
    await loadPosts();
  };

  const handleModerate = async (postId: string, status: CommunityPost['moderatedStatus']) => {
    await apiRequest(`/api/community/${postId}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ moderatedStatus: status }),
    });
    await loadPosts();
  };

  const canModerate = user && ['extension', 'admin'].includes(user.role);
  const visible = typeFilter === 'all' ? posts : posts.filter((p) => p.type === typeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1B4332]">
            Knowledge Sharing & Farmer Community
          </h2>
          <p className="text-sm text-[#4B594F] mt-1">
            Verified field observations, traditional practices, research findings, and moderated extension advisories.
          </p>
        </div>
        {user && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate ? 'Close' : 'Share Knowledge Post'}</span>
          </button>
        )}
      </div>

      {showCreate && user && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Topic Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category *</label>
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as CommunityPost['type'])}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
              >
                {POST_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Practical Details *</label>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer"
          >
            Publish to Community
          </button>
        </form>
      )}

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTypeFilter('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            typeFilter === 'all' ? 'bg-[#1B4332] text-white' : 'bg-white border border-[#1B4332]/15 text-[#1B4332]'
          }`}
        >
          All Stories
        </button>
        {POST_TYPES.map((pt) => (
          <button
            key={pt}
            type="button"
            onClick={() => setTypeFilter(pt)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              typeFilter === pt ? 'bg-[#1B4332] text-white' : 'bg-white border border-[#1B4332]/15 text-[#1B4332]'
            }`}
          >
            {pt}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {visible.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#6B4F35] font-medium">
                {p.type} · {p.authorName} ({p.authorRole}) · {p.village}, {p.district}
                {p.isSample && ` · ${t.sampleBadge}`}
              </div>
              <StatusLabel status={p.moderatedStatus} />
            </div>

            <h3 className="font-display text-xl font-bold text-[#1B4332]">{p.title}</h3>
            <p className="text-sm text-[#1A241E] leading-relaxed">{p.summary}</p>

            {canModerate && (
              <div className="flex items-center gap-2 pt-1">
                {p.moderatedStatus !== 'Approved' && (
                  <button
                    type="button"
                    onClick={() => handleModerate(p.id, 'Approved')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F] hover:underline cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve Post
                  </button>
                )}
                {p.moderatedStatus !== 'Flagged' && (
                  <button
                    type="button"
                    onClick={() => handleModerate(p.id, 'Flagged')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#8A5A19] hover:underline cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Flag / Hide Misleading Info
                  </button>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-[#1B4332]/10 space-y-2.5">
              {p.comments.map((cm) => (
                <div key={cm.id} className="text-xs bg-[#F7F5EE] px-3.5 py-2.5 rounded-lg">
                  <span className="font-semibold text-[#1B4332]">
                    {cm.authorName} ({cm.authorRole}):
                  </span>{' '}
                  <span className="text-[#1A241E]">{cm.text}</span>
                </div>
              ))}

              {user && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={commentText[p.id] || ''}
                    onChange={(e) =>
                      setCommentText((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    placeholder="Share your field experience or question..."
                    className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleComment(p.id)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-lg bg-[#E9EFE6] text-[#1B4332] text-xs font-semibold cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Reply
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
