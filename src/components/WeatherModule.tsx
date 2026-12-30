import React, { useEffect, useState } from 'react';
import { CloudRain, Thermometer, Send, WifiOff } from 'lucide-react';
import type { LanguageCode, UserProfile, WeatherLog } from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest } from '../lib/api';
import { saveOfflineDraft } from '../lib/offlineSync';

interface WeatherModuleProps {
  user: UserProfile;
  lang: LanguageCode;
  isOnline: boolean;
  onDraftsChanged: () => void;
}

export const WeatherModule: React.FC<WeatherModuleProps> = ({
  user,
  lang,
  isOnline,
  onDraftsChanged,
}) => {
  const t = TRANSLATIONS[lang];
  const [logs, setLogs] = useState<WeatherLog[]>([]);
  const [observationDate, setObservationDate] = useState(new Date().toISOString().slice(0, 10));
  const [rainfallMm, setRainfallMm] = useState('12');
  const [temperatureC, setTemperatureC] = useState('31');
  const [condition, setCondition] = useState<WeatherLog['condition']>('Normal');
  const [cropDamageNotes, setCropDamageNotes] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadWeather = async () => {
    try {
      const res = await apiRequest<{ weatherLogs: WeatherLog[] }>('/api/weather');
      setLogs(res.weatherLogs);
    } catch {
      // keep existing when offline
    }
  };

  useEffect(() => {
    loadWeather();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    setError('');
    const payload = {
      village: user.village,
      district: user.district,
      state: user.state,
      observationDate,
      rainfallMm: Number(rainfallMm) || 0,
      temperatureC: Number(temperatureC) || 30,
      condition,
      cropDamageNotes,
    };

    if (!isOnline) {
      saveOfflineDraft({
        localId: `weather-${Date.now()}`,
        kind: 'weather',
        title: `Weather Log: ${rainfallMm}mm (${observationDate})`,
        updatedAt: new Date().toISOString(),
        queuedForSync: true,
        payload,
      });
      onDraftsChanged();
      setCropDamageNotes('');
      setNotice('Weather observation queued offline for automatic synchronization.');
      return;
    }

    try {
      await apiRequest('/api/weather', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setCropDamageNotes('');
      setNotice('Farmer weather observation recorded.');
      await loadWeather();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save weather observation.');
    }
  };

  const farmerLogs = logs.filter((l) => l.sourceType === 'farmer_reported');
  const officialLogs = logs.filter((l) => l.sourceType === 'official_station');

  // Group by date for visual side-by-side rainfall chart
  const dates = Array.from(new Set(logs.map((l) => l.observationDate))).sort();
  const maxRain = Math.max(25, ...logs.map((l) => l.rainfallMm));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#1B4332]">
          Weather & Micro-Climate Observation
        </h2>
        <p className="text-sm text-[#4B594F] mt-1">
          Log local rainfall, heat stress, drought, or sudden storms. Farmer-reported readings are displayed separately from official station measurements.
        </p>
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

      {/* Visual Comparison Chart */}
      <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#1B4332]">
              Rainfall Comparison: Farmer Rain-Gauge vs Official Weather Stations
            </h3>
            <p className="text-xs text-[#4B594F] mt-0.5">
              Demonstrates village-level micro-climate rainfall differences missed by distant district gauges.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <span className="inline-flex items-center gap-2 text-[#1B4332]">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#2D6A4F] inline-block" />
              Farmer-Reported (mm)
            </span>
            <span className="inline-flex items-center gap-2 text-[#4B594F]">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#8C6B4F] border border-dashed border-[#6B4F35] inline-block" />
              Official Station Baseline (mm)
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <div className="min-w-[420px] grid grid-flow-col auto-cols-fr gap-4 items-end h-52 border-b border-[#1B4332]/15 pb-2 px-2">
            {dates.map((date) => {
              const fLogs = farmerLogs.filter((l) => l.observationDate === date);
              const oLogs = officialLogs.filter((l) => l.observationDate === date);
              const fAvg = fLogs.length
                ? Math.round(fLogs.reduce((acc, x) => acc + x.rainfallMm, 0) / fLogs.length)
                : 0;
              const oAvg = oLogs.length
                ? Math.round(oLogs.reduce((acc, x) => acc + x.rainfallMm, 0) / oLogs.length)
                : 0;
              return (
                <div key={date} className="flex flex-col items-center gap-2 h-full justify-end">
                  <div className="flex items-end gap-2 h-36">
                    <div className="flex flex-col items-center justify-end h-full">
                      <span className="text-[11px] font-mono text-[#1B4332] tabular-nums mb-1">
                        {fAvg}
                      </span>
                      <div
                        className="w-7 rounded-t-md bg-[#2D6A4F] transition-all"
                        style={{ height: `${Math.max(4, (fAvg / maxRain) * 100)}%` }}
                        title={`Farmer Reported: ${fAvg} mm`}
                      />
                    </div>
                    <div className="flex flex-col items-center justify-end h-full">
                      <span className="text-[11px] font-mono text-[#6B4F35] tabular-nums mb-1">
                        {oAvg}
                      </span>
                      <div
                        className="w-7 rounded-t-md bg-[#D4A373]/70 border border-dashed border-[#6B4F35] transition-all"
                        style={{ height: `${Math.max(4, (oAvg / maxRain) * 100)}%` }}
                        title={`Official Station: ${oAvg} mm`}
                      />
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-[#4B594F] tabular-nums">{date}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#1B4332]">Record Village Weather Event</h3>
          <div>
            <label className="block text-sm font-medium mb-1">Date *</label>
            <input
              type="date"
              required
              value={observationDate}
              onChange={(e) => setObservationDate(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Daily Rainfall (mm) *</label>
              <input
                type="number"
                min="0"
                step="0.5"
                required
                value={rainfallMm}
                onChange={(e) => setRainfallMm(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Temperature (°C) *</label>
              <input
                type="number"
                step="0.5"
                required
                value={temperatureC}
                onChange={(e) => setTemperatureC(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Condition Observed *</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as WeatherLog['condition'])}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            >
              <option value="Normal">Normal</option>
              <option value="Drought stress">Drought stress</option>
              <option value="Flooding / Waterlogging">Flooding / Waterlogging</option>
              <option value="Unusual weather event">Unusual weather event (Hail / Unseasonal storm)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Weather-Related Crop Impact</label>
            <textarea
              rows={3}
              value={cropDamageNotes}
              onChange={(e) => setCropDamageNotes(e.target.value)}
              placeholder="Note lodging, flower drop, soil moisture benefit, or waterlogging..."
              className="w-full px-3 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] cursor-pointer"
          >
            {isOnline ? <Send className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            <span>{isOnline ? 'Save Weather Log' : 'Queue Offline'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#1B4332]/15 p-5 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#1B4332]">
            Recent Farmer & Official Station Readings
          </h3>
          <div className="divide-y divide-[#1B4332]/10">
            {[...logs].reverse().map((w) => (
              <div key={w.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        w.sourceType === 'farmer_reported' ? 'text-[#2D6A4F]' : 'text-[#6B4F35]'
                      }`}
                    >
                      {w.sourceType === 'farmer_reported'
                        ? 'Farmer-Reported Observation'
                        : 'Official Weather Station'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#4B594F] tabular-nums">{w.observationDate}</span>
                    {w.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#6B4F35]">{t.sampleBadge}</span>
                      </>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-[#1B4332]">
                    {w.village}, {w.district} — {w.condition}
                  </div>
                  {w.cropDamageNotes && (
                    <div className="text-xs text-[#4B594F]">{w.cropDamageNotes}</div>
                  )}
                </div>
                <div className="flex items-center gap-4 shrink-0 font-mono text-sm tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#1B4332]">
                    <CloudRain className="w-4 h-4 text-[#2D6A4F]" />
                    {w.rainfallMm} mm
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#6B4F35]">
                    <Thermometer className="w-4 h-4" />
                    {w.temperatureC}°C
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
