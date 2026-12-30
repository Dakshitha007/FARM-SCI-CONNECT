import type { OfflineDraft } from '../types';
import { apiRequest, uploadImageDataUrl } from './api';

const DRAFTS_KEY = 'farmsci_offline_drafts_v1';

export function getOfflineDrafts(): OfflineDraft[] {
  try {
    const raw = localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOfflineDraft(draft: OfflineDraft): OfflineDraft[] {
  const existing = getOfflineDrafts();
  const idx = existing.findIndex((d) => d.localId === draft.localId);
  const next = idx >= 0 ? existing.map((d, i) => (i === idx ? draft : d)) : [draft, ...existing];
  localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
  return next;
}

export function removeOfflineDraft(localId: string): OfflineDraft[] {
  const next = getOfflineDrafts().filter((d) => d.localId !== localId);
  localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
  return next;
}

export async function syncQueuedDrafts(): Promise<{ synced: number; failed: number }> {
  const queued = getOfflineDrafts().filter((d) => d.queuedForSync);
  let synced = 0;
  let failed = 0;

  for (const item of queued) {
    try {
      const payload = { ...item.payload };
      if (typeof payload.pendingPhotoDataUrl === 'string' && payload.pendingPhotoDataUrl.startsWith('data:image/')) {
        payload.photoUrl = await uploadImageDataUrl(payload.pendingPhotoDataUrl);
        delete payload.pendingPhotoDataUrl;
      }

      const endpointMap: Record<OfflineDraft['kind'], string> = {
        observation: '/api/observations',
        pest: '/api/pests',
        seed: '/api/seeds',
        innovation: '/api/innovations',
        weather: '/api/weather',
      };

      await apiRequest(endpointMap[item.kind], {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      removeOfflineDraft(item.localId);
      synced += 1;
    } catch {
      failed += 1;
    }
  }

  return { synced, failed };
}
