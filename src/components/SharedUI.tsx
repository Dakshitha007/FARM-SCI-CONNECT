import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Volume2,
  Square,
  Sprout,
  Upload,
} from 'lucide-react';
import type { LanguageCode, VerificationStatus } from '../types';
import { speakInstruction, stopInstruction, TRANSLATIONS } from '../i18n';
import { compressImageFile } from '../lib/api';

export const StatusLabel: React.FC<{ status: string }> = ({ status }) => {
  if (status === 'Verified' || status === 'Findings Published' || status === 'Approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332]">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
        <span>{status}</span>
      </span>
    );
  }
  if (status === 'Promising Innovation' || status === 'Open') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D6A4F]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{status}</span>
      </span>
    );
  }
  if (status === 'More Information Required' || status === 'Analysis in Progress' || status === 'Flagged') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A5A19]">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{status}</span>
      </span>
    );
  }
  if (status === 'Rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9B2226]">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{status}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B4F35]">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{status as VerificationStatus}</span>
    </span>
  );
};

export const SafeFieldImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = 'w-full h-48 object-cover' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E9EFE6] to-[#EDE6D6] text-[#2D6A4F] p-4 text-center ${className}`}
      >
        <Sprout className="w-7 h-7 mb-1.5 opacity-70" />
        <span className="text-xs font-medium text-[#4B594F] line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const VoiceGuideButton: React.FC<{
  text: string;
  lang: LanguageCode;
}> = ({ text, lang }) => {
  const [speaking, setSpeaking] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const t = TRANSLATIONS[lang];

  const handleToggle = () => {
    if (speaking) {
      stopInstruction();
      setSpeaking(false);
      return;
    }
    const ok = speakInstruction(text, lang);
    if (!ok) {
      setUnavailable(true);
      return;
    }
    setUnavailable(false);
    setSpeaking(true);
    setTimeout(() => setSpeaking(false), Math.min(18000, Math.max(4000, text.length * 65)));
  };

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={handleToggle}
        className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg border border-[#1B4332]/20 bg-white text-xs font-semibold text-[#1B4332] hover:bg-[#E9EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {speaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        <span>{speaking ? t.voiceStop : t.voiceRead}</span>
      </button>
      {unavailable && <span className="text-[11px] text-[#8A5A19] mt-1">{t.voiceUnavailable}</span>}
    </div>
  );
};

export const PhotoUploadField: React.FC<{
  value?: string;
  onChange: (dataUrl: string) => void;
  label?: string;
}> = ({ value, onChange, label = 'Field Photograph (Auto-compressed for low bandwidth)' }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const compressed = await compressImageFile(file);
      onChange(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-[#1A241E]">{label}</label>
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE] hover:bg-[#E9EFE6] text-sm font-medium text-[#1B4332] cursor-pointer transition-colors">
          <Upload className="w-4 h-4" />
          <span>{busy ? 'Compressing photo...' : value ? 'Replace Photo' : 'Upload / Capture Photo'}</span>
          <input type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" />
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-xs font-medium text-[#9B2226] hover:underline cursor-pointer"
          >
            Remove Photo
          </button>
        )}
      </div>
      {error && <p className="text-xs text-[#9B2226]">{error}</p>}
      {value && (
        <div className="mt-2 w-48 rounded-lg overflow-hidden border border-[#1B4332]/15">
          <SafeFieldImage src={value} alt="Selected field preview" className="w-full h-32 object-cover" />
        </div>
      )}
    </div>
  );
};
