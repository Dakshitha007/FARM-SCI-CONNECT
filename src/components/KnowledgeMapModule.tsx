import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Bug,
  CloudRain,
  Droplets,
  Lightbulb,
  MapPin,
  ShieldAlert,
  Sprout,
  Wheat,
  ZoomIn,
  ZoomOut,
  Compass,
} from 'lucide-react';
import type { LanguageCode } from '../types';
import { TRANSLATIONS } from '../i18n';
import { apiRequest } from '../lib/api';
import { StatusLabel } from './SharedUI';

interface MapMarker {
  id: string;
  kind: 'pest' | 'crop' | 'seed' | 'innovation' | 'weather' | 'soil_water';
  title: string;
  crop: string;
  village: string;
  district: string;
  date: string;
  status: string;
  summary: string;
  lat: number;
  lng: number;
  isSample?: boolean;
}

const KIND_META: Record<
  MapMarker['kind'],
  {
    label: string;
    shortTag: string;
    color: string;
    bg: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pest: { label: 'Pest & Disease', shortTag: 'P', color: '#9B2226', bg: '#FDECEC', icon: Bug },
  crop: { label: 'Crop Performance', shortTag: 'C', color: '#1B4332', bg: '#E9EFE6', icon: Sprout },
  seed: { label: 'Traditional Seeds', shortTag: 'S', color: '#6B4F35', bg: '#F5EFE6', icon: Wheat },
  innovation: { label: 'Farmer Innovations', shortTag: 'I', color: '#2D6A4F', bg: '#E6F4EA', icon: Lightbulb },
  weather: { label: 'Weather Observations', shortTag: 'W', color: '#1D4E89', bg: '#E8F1FA', icon: CloudRain },
  soil_water: { label: 'Soil & Water', shortTag: 'H', color: '#0F766E', bg: '#E6F6F4', icon: Droplets },
};

const REGION_PRESETS = [
  { id: 'all', label: 'All Regions', lat: 13.4, lng: 79.0, zoom: 6 },
  { id: 'tirupati', label: 'Tirupati', lat: 13.6288, lng: 79.4192, zoom: 11 },
  { id: 'chittoor', label: 'Chittoor', lat: 13.2172, lng: 79.1003, zoom: 10 },
  { id: 'tamilnadu', label: 'Tamil Nadu', lat: 11.4, lng: 78.6, zoom: 7 },
  { id: 'thanjavur', label: 'Thanjavur (TN)', lat: 10.787, lng: 79.138, zoom: 10 },
  { id: 'vellore', label: 'Vellore (TN)', lat: 12.9165, lng: 79.1325, zoom: 10 },
  { id: 'coimbatore', label: 'Coimbatore (TN)', lat: 10.85, lng: 77.0, zoom: 10 },
];

export const KnowledgeMapModule: React.FC<{ lang: LanguageCode }> = ({ lang }) => {
  const t = TRANSLATIONS[lang];
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [cropFilter, setCropFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [selected, setSelected] = useState<MapMarker | null>(null);
  const [activeRegion, setActiveRegion] = useState('all');
  const [mapMode, setMapMode] = useState<'osm' | 'offline'>('osm');
  const [tileError, setTileError] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);

  const loadMarkers = async () => {
    try {
      const params = new URLSearchParams();
      if (kindFilter !== 'all') params.set('kind', kindFilter);
      if (cropFilter) params.set('crop', cropFilter);
      if (villageFilter) params.set('village', villageFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (dateFrom) params.set('dateFrom', dateFrom);
      const res = await apiRequest<{ markers: MapMarker[] }>(`/api/map-markers?${params.toString()}`);
      setMarkers(res.markers);
      if (res.markers.length > 0) {
        setSelected((prev) =>
          prev && res.markers.some((m) => m.id === prev.id) ? prev : res.markers[0]
        );
      } else {
        setSelected(null);
      }
    } catch {
      // keep existing when offline
    }
  };

  useEffect(() => {
    loadMarkers();
  }, [kindFilter, cropFilter, villageFilter, statusFilter, dateFrom]);

  // Initialize Leaflet Real Street/Topographic Map (OpenStreetMap)
  useEffect(() => {
    if (mapMode !== 'osm' || !mapContainerRef.current) return;
    if (leafletMapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [13.4, 79.0],
      zoom: 6,
      zoomControl: false,
      attributionControl: true,
    });

    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    });

    let errCount = 0;
    tiles.on('tileerror', () => {
      errCount += 1;
      if (errCount >= 4) {
        setTileError(true);
      }
    });

    tiles.addTo(map);
    const layerGroup = L.layerGroup().addTo(map);

    map.whenReady(() => {
      map.invalidateSize();
    });

    leafletMapRef.current = map;
    markerLayerRef.current = layerGroup;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      markerLayerRef.current = null;
    };
  }, [mapMode]);

  // Render markers & privacy radius circles onto Leaflet
  useEffect(() => {
    const map = leafletMapRef.current;
    const layerGroup = markerLayerRef.current;
    if (!map || !layerGroup || mapMode !== 'osm') return;

    layerGroup.clearLayers();

    markers.forEach((m, idx) => {
      const meta = KIND_META[m.kind];
      const isSel = selected?.id === m.id;
      const offsetLat = m.lat + Math.sin(idx * 2.1) * 0.004;
      const offsetLng = m.lng + Math.cos(idx * 2.1) * 0.004;

      // Privacy-preserving 1.5 km approximate village zone circle
      L.circle([offsetLat, offsetLng], {
        radius: 1500,
        color: meta.color,
        weight: isSel ? 2 : 1,
        opacity: 0.45,
        fillColor: meta.color,
        fillOpacity: isSel ? 0.16 : 0.07,
      }).addTo(layerGroup);

      const safeLabel = `${m.title} in ${m.village}, ${m.district}`.replace(/"/g, '&quot;');
      const icon = L.divIcon({
        className: 'farmsci-leaflet-marker',
        html: `<button type="button" aria-label="${safeLabel}" style="width:${
          isSel ? 34 : 28
        }px;height:${isSel ? 34 : 28}px;border-radius:9999px;background:${
          meta.color
        };color:#ffffff;border:2.5px solid #ffffff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.28);cursor:pointer;">${
          meta.shortTag
        }</button>`,
        iconSize: [isSel ? 34 : 28, isSel ? 34 : 28],
        iconAnchor: [isSel ? 17 : 14, isSel ? 17 : 14],
      });

      const marker = L.marker([offsetLat, offsetLng], { icon, keyboard: false });
      marker.on('click', () => {
        setSelected(m);
        setAnnouncement(`Selected ${m.title} in ${m.village}, ${m.district}. Status: ${m.status}.`);
      });
      marker.bindTooltip(`${m.title} (${m.village})`, { direction: 'top', offset: [0, -14] });
      marker.addTo(layerGroup);
    });
  }, [markers, selected, mapMode]);

  const focusRegion = (presetId: string) => {
    const preset = REGION_PRESETS.find((r) => r.id === presetId);
    if (!preset) return;
    setActiveRegion(presetId);
    setAnnouncement(`Map centered on ${preset.label}.`);
    if (leafletMapRef.current && mapMode === 'osm') {
      leafletMapRef.current.flyTo([preset.lat, preset.lng], preset.zoom, { duration: 0.6 });
    }
  };

  const selectAndPanToMarker = (m: MapMarker) => {
    setSelected(m);
    setAnnouncement(`Focused on ${m.title} in ${m.village}, ${m.district}.`);
    if (leafletMapRef.current && mapMode === 'osm') {
      leafletMapRef.current.flyTo([m.lat, m.lng], 11, { duration: 0.6 });
    }
  };

  // Offline SVG projection covering South India (Tamil Nadu, Tirupati, Chittoor, Telangana)
  const minLat = 9.8;
  const maxLat = 18.6;
  const minLng = 76.5;
  const maxLng = 80.5;
  const projectOffline = (lat: number, lng: number) => ({
    x: Math.max(36, Math.min(764, ((lng - minLng) / (maxLng - minLng)) * 700 + 50)),
    y: Math.max(36, Math.min(444, (1 - (lat - minLat) / (maxLat - minLat)) * 380 + 50)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1B4332]">
            Village Agricultural Knowledge Map
          </h2>
          <p className="text-sm text-[#4B594F] mt-1">
            Interactive accessible map across Tirupati, Chittoor, Tamil Nadu, and Telangana—plotting farmer observations, seeds, innovations, pests, and weather logs.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E9EFE6] rounded-lg shrink-0 w-fit">
          <button
            type="button"
            onClick={() => setMapMode('osm')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              mapMode === 'osm' ? 'bg-[#1B4332] text-white' : 'text-[#1B4332]'
            }`}
          >
            Live Street Map (OSM)
          </button>
          <button
            type="button"
            onClick={() => setMapMode('offline')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              mapMode === 'offline' ? 'bg-[#1B4332] text-white' : 'text-[#1B4332]'
            }`}
          >
            Offline Vector Grid
          </button>
        </div>
      </div>

      {/* Screen-reader live region */}
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      <div className="p-4 rounded-xl bg-white border border-[#1B4332]/15 flex items-start gap-3 text-xs text-[#4B594F]">
        <ShieldAlert className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#1B4332]">Accessibility & Privacy Protection:</strong> Farmer names, mobile numbers, and exact farm coordinates are never exposed publicly—markers show ~1.5 km approximate village zones. Use the region focus buttons or keyboard-accessible marker list below to navigate directly to Tirupati, Chittoor, or Tamil Nadu clusters.
        </div>
      </div>

      {tileError && mapMode === 'osm' && (
        <div className="p-3.5 rounded-xl bg-[#FDF8EC] border border-[#8A5A19]/30 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B4F35]">
          <span>
            Map tiles could not load (network offline or blocked). Switch to the Offline Vector Grid for full rural offline map access.
          </span>
          <button
            type="button"
            onClick={() => setMapMode('offline')}
            className="px-3 py-1.5 rounded-lg bg-[#1B4332] text-white font-semibold cursor-pointer"
          >
            Switch to Offline Map
          </button>
        </div>
      )}

      {/* Region Quick-Jump Bar */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Focus map on region">
        <span className="text-xs font-semibold text-[#1B4332] inline-flex items-center gap-1.5 mr-1">
          <Compass className="w-4 h-4 text-[#2D6A4F]" />
          Jump to Region:
        </span>
        {REGION_PRESETS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => focusRegion(r.id)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeRegion === r.id
                ? 'bg-[#1B4332] text-white'
                : 'bg-white border border-[#1B4332]/20 text-[#1B4332] hover:bg-[#E9EFE6]'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#1B4332]/15 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <select
          aria-label="Filter by observation category"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        >
          <option value="all">All Categories</option>
          <option value="pest">Pest & Disease</option>
          <option value="crop">Crop Performance</option>
          <option value="seed">Traditional Seeds</option>
          <option value="innovation">Farmer Innovations</option>
          <option value="weather">Weather Observations</option>
          <option value="soil_water">Soil & Water</option>
        </select>
        <input
          type="text"
          aria-label="Filter by crop"
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          placeholder="Filter by crop..."
          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        />
        <input
          type="text"
          aria-label="Filter by village or district"
          value={villageFilter}
          onChange={(e) => setVillageFilter(e.target.value)}
          placeholder="Filter by village or district..."
          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        />
        <select
          aria-label="Filter by verification status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        >
          <option value="all">All Verification States</option>
          <option value="Verified">Verified</option>
          <option value="Pending Review">Pending Review</option>
          <option value="More Information Required">More Information Required</option>
          <option value="Promising Innovation">Promising Innovation</option>
        </select>
        <input
          type="date"
          aria-label="Filter from date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="min-h-[42px] px-3 py-2 rounded-lg border border-[#1B4332]/20 bg-[#F7F5EE]/50 text-sm"
        />
      </div>

      {/* Map + Accessible Marker Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#1B4332]/15 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#1B4332]/10 flex flex-wrap items-center justify-between gap-3 bg-[#F7F5EE]/70">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {(Object.keys(KIND_META) as MapMarker['kind'][]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(kindFilter === k ? 'all' : k)}
                  className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                    kindFilter === k ? 'underline text-[#1B4332] font-bold' : 'text-[#4B594F]'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold text-white"
                    style={{ backgroundColor: KIND_META[k].color }}
                  >
                    {KIND_META[k].shortTag}
                  </span>
                  <span>{KIND_META[k].label}</span>
                </button>
              ))}
            </div>

            {mapMode === 'osm' && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => leafletMapRef.current?.zoomIn()}
                  aria-label="Zoom in map"
                  className="p-2 rounded-lg border border-[#1B4332]/20 bg-white text-[#1B4332] cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => leafletMapRef.current?.zoomOut()}
                  aria-label="Zoom out map"
                  className="p-2 rounded-lg border border-[#1B4332]/20 bg-white text-[#1B4332] cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {mapMode === 'osm' ? (
            <div
              ref={mapContainerRef}
              aria-label="Interactive OpenStreetMap of Tirupati, Chittoor, Tamil Nadu, and Telangana agricultural observations"
              className="w-full h-[460px] lg:h-[520px] z-0"
            />
          ) : (
            <div className="relative flex-1 min-h-[460px] overflow-auto bg-[#EEF2EA]">
              <svg viewBox="0 0 800 480" className="w-full h-full min-h-[460px]">
                <defs>
                  <pattern id="agri-grid" width="80" height="80" patternUnits="userSpaceOnUse">
                    <path
                      d="M 80 0 L 0 0 0 80"
                      fill="none"
                      stroke="#1B4332"
                      strokeOpacity="0.08"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect width="800" height="480" fill="url(#agri-grid)" />
                {[
                  { name: 'Tirupati & Chittoor (AP)', lat: 13.45, lng: 79.0 },
                  { name: 'Vellore & Tiruvannamalai (TN)', lat: 12.55, lng: 79.1 },
                  { name: 'Thanjavur Delta (Tamil Nadu)', lat: 10.72, lng: 79.2 },
                  { name: 'Coimbatore Belt (Tamil Nadu)', lat: 10.85, lng: 77.05 },
                  { name: 'Siddipet & Warangal (Telangana)', lat: 18.02, lng: 79.35 },
                ].map((dl) => {
                  const pos = projectOffline(dl.lat, dl.lng);
                  return (
                    <g key={dl.name}>
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={38}
                        fill="#1B4332"
                        fillOpacity="0.05"
                        stroke="#1B4332"
                        strokeOpacity="0.16"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={pos.x}
                        y={pos.y - 42}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#4B594F"
                      >
                        {dl.name}
                      </text>
                    </g>
                  );
                })}
                {markers.map((m, idx) => {
                  const base = projectOffline(m.lat, m.lng);
                  const angle = (idx * 137.5 * Math.PI) / 180;
                  const x = base.x + Math.cos(angle) * 14;
                  const y = base.y + Math.sin(angle) * 14;
                  const meta = KIND_META[m.kind];
                  const isSel = selected?.id === m.id;
                  return (
                    <g
                      key={m.id}
                      onClick={() => selectAndPanToMarker(m)}
                      className="cursor-pointer"
                    >
                      <circle cx={x} cy={y} r={isSel ? 22 : 16} fill={meta.color} fillOpacity={0.14} />
                      <circle
                        cx={x}
                        cy={y}
                        r={isSel ? 12 : 10}
                        fill={meta.color}
                        stroke="#FFFFFF"
                        strokeWidth="2.5"
                      />
                      <text
                        x={x}
                        y={y + 3.5}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#FFFFFF"
                      >
                        {meta.shortTag}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        {/* Accessible Selected Pin Details + Keyboard Marker Directory */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#1B4332]/15 p-5 flex flex-col justify-between space-y-4">
          {selected ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-semibold px-2.5 py-1 rounded-md"
                  style={{
                    color: KIND_META[selected.kind].color,
                    backgroundColor: KIND_META[selected.kind].bg,
                  }}
                >
                  {KIND_META[selected.kind].label}
                </span>
                <StatusLabel status={selected.status} />
              </div>

              <div>
                <h3 className="font-display text-lg font-bold text-[#1B4332]">{selected.title}</h3>
                <div className="text-xs text-[#4B594F] mt-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  <span>
                    {selected.village}, {selected.district} · {selected.date}
                  </span>
                </div>
                {selected.isSample && (
                  <div className="text-xs text-[#6B4F35] mt-1">{t.sampleBadge}</div>
                )}
              </div>

              <p className="text-sm text-[#1A241E] leading-relaxed bg-[#F7F5EE] p-3.5 rounded-xl">
                {selected.summary}
              </p>

              <div className="text-xs font-mono text-[#4B594F] tabular-nums">
                Approx. Village Zone: {selected.lat}°N, {selected.lng}°E
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-sm text-[#4B594F]">
              No map markers match the current filters.
            </div>
          )}

          <div className="pt-4 border-t border-[#1B4332]/10">
            <div className="text-xs font-semibold text-[#1B4332] mb-2 tabular-nums">
              Accessible Marker List ({markers.length})
            </div>
            <div
              role="listbox"
              aria-label="Agricultural field observations on map"
              className="max-h-56 overflow-y-auto divide-y divide-[#1B4332]/10"
            >
              {markers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="option"
                  aria-selected={selected?.id === m.id}
                  onClick={() => selectAndPanToMarker(m)}
                  className={`w-full text-left py-2.5 px-2.5 text-xs rounded transition-colors cursor-pointer ${
                    selected?.id === m.id
                      ? 'bg-[#E9EFE6] font-semibold text-[#1B4332]'
                      : 'text-[#4B594F] hover:bg-[#F7F5EE]'
                  }`}
                >
                  <div className="truncate">{m.title}</div>
                  <div className="text-[11px] opacity-85">
                    {m.village}, {m.district} · {m.status}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
