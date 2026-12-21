import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Bookmark,
  BookmarkCheck,
  Bus,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  ConciergeBell,
  Copy,
  Download,
  ExternalLink,
  Footprints,
  HelpCircle,
  Landmark,
  Laptop,
  Layers,
  MapPin,
  Navigation,
  Phone,
  Plane,
  PlugZap,
  Plus,
  Route,
  Search,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Star,
  Ticket,
  TrainFront,
  Volume1,
  Wifi,
  X,
} from 'lucide-react';
import { FREE_TIME_SPOTS } from '../data/freeTimeSpots';
import {
  NOMAD_CHECKIN_OFFLINE_LABEL,
  NOMAD_SPOTS,
} from '../data/nomadSpots';
import { TRANSIT_HUBS } from '../data/transitHubs';
import { formatHeritageScoreLabel } from '../lib/historicalHeritage';
import {
  buildSafeHavenPool,
  buildSosBroadcastMessage,
  buildSosSmsHref,
  buildSosWhatsAppHref,
  calculateOnDeviceSafeCorridor,
  findNearestSafeHaven,
  GeoPoint,
  SAFE_CORRIDOR_PRIVACY_NOTE,
  SafeCorridorRoute,
  SafeCorridorTravelMode,
} from '../lib/safeCorridor';
import { isReservableServiceProvider } from '../lib/sandboxReservations';
import {
  buildOsmTileUrl,
  DISTRICT_LABEL_MIN_ZOOM,
  getVisibleDistrictLabels,
  MapDistrictLabel,
  normalizeMapLanguage,
  OSM_ATTRIBUTION,
  OSM_STANDARD_TILE_TEMPLATE,
  resolveEffectiveMapTheme,
  shouldShowDistrictLabels,
} from '../lib/mapLocalization';
import { ThemeMode } from '../lib/theme';
import {
  Destination,
  EmergencyContact,
  FreeTimeSpot,
  HealthcareProvider,
  ItineraryItem,
  NomadCheckInRecord,
  NomadSpot,
  OfflineAreaSnapshot,
  Place,
  SupportedLanguage,
  TransitHub,
  TransitHubKind,
  Trip,
} from '../types/voyexa';
import { HistoricalTimelineModal } from './HistoricalTimelineModal';
import {
  hasDismissedOfflineMapsTooltip,
  OfflineMapsTooltip,
  persistOfflineMapsTooltipDismissed,
} from './OfflineMapsTooltip';

interface GlobalMapViewProps {
  destinations: Destination[];
  places: Place[];
  healthcareProviders: HealthcareProvider[];
  trips: Trip[];
  itineraryItems: ItineraryItem[];
  savedPlaceIds: string[];
  offlineAreas: OfflineAreaSnapshot[];
  nomadCheckIns?: Record<string, NomadCheckInRecord>;
  emergencyContacts?: EmergencyContact[];
  stealthMode?: boolean;
  theme?: ThemeMode;
  preferredLanguage?: SupportedLanguage;
  focusDestinationId: string | null;
  focusHeritageDestinationId?: string | null;
  focusNomadHubDestinationId?: string | null;
  focusFreeTimeDestinationId?: string | null;
  focusFreeTimeSpotId?: string | null;
  autoTriggerSafeCorridor?: boolean;
  onClearFocusDestination: () => void;
  onClearFocusHeritageDestination?: () => void;
  onClearFocusNomadHub?: () => void;
  onClearFocusFreeTime?: () => void;
  onClearAutoTriggerSafeCorridor?: () => void;
  onToggleSavePlace: (placeId: string) => void;
  onToggleNomadCheckIn?: (spot: NomadSpot) => void;
  onSelectPlaceDetail: (place: Place) => void;
  onSelectDestinationDetail: (destinationId: string) => void;
  onAddPlaceToTrip: (place: Place, tripId: string, dayNumber: number) => void;
  onSaveOfflineArea: (snapshot: OfflineAreaSnapshot) => void;
  onOpenSandboxReservation?: (place: Place) => void;
  onOpenPartnerBooking?: (place: Place, tripId?: string) => void;
  onAskHeritageAi?: (prompt: string) => void;
  onToast?: (message: string) => void;
}

type LayerKey =
  | 'destinations'
  | 'airports'
  | 'railwayStations'
  | 'busStations'
  | 'nomadHub'
  | 'freeTimeSpots'
  | 'historicalTimelines'
  | 'attractions'
  | 'diningHotels'
  | 'providers'
  | 'healthcare'
  | 'saved';

interface GeocodeResult {
  id: string;
  displayName: string;
  latitude: number;
  longitude: number;
  category: string;
}

interface RouteSummary {
  source: string;
  profile: 'walking' | 'driving';
  isFallback: boolean;
  distanceKm: number;
  durationMin: number;
}

type SelectedPin =
  | { kind: 'destination'; data: Destination }
  | { kind: 'heritage'; data: Destination }
  | { kind: 'nomadSpot'; data: NomadSpot }
  | { kind: 'freeTimeSpot'; data: FreeTimeSpot }
  | { kind: 'transitHub'; data: TransitHub }
  | { kind: 'place'; data: Place }
  | { kind: 'healthcare'; data: HealthcareProvider }
  | { kind: 'geocode'; data: GeocodeResult };

function createMarkerIcon(color: string, label?: string): L.DivIcon {
  const html = label
    ? `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${color};color:#FFFFFF;border:2px solid #FFFFFF;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;box-shadow:0 2px 6px rgba(11,31,59,0.35);">${label}</div>`
    : `<div style="width:16px;height:16px;border-radius:9999px;background:${color};border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(11,31,59,0.35);"></div>`;

  return L.divIcon({
    className: 'voyexa-custom-marker',
    html,
    iconSize: label ? [28, 28] : [16, 16],
    iconAnchor: label ? [14, 14] : [8, 8],
  });
}

function createHeritageMarkerIcon(): L.DivIcon {
  const html = `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:linear-gradient(135deg,#FBBF24,#D97706);color:#0B1F3B;border:2.5px solid #FEF3C7;box-shadow:0 0 0 4px rgba(245,158,11,0.32),0 4px 12px rgba(11,31,59,0.45);"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg></div>`;
  return L.divIcon({
    className: 'voyexa-heritage-marker',
    html,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function createNomadMarkerIcon(checkedIn: boolean): L.DivIcon {
  const ringColor = checkedIn ? 'rgba(0,212,255,0.55)' : 'rgba(0,212,255,0.28)';
  const bg = checkedIn ? 'linear-gradient(135deg,#00D4FF,#0284C7)' : '#0B1F3B';
  const stroke = checkedIn ? '#0B1F3B' : '#00D4FF';
  const html = `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:${bg};color:${stroke};border:2.5px solid #00D4FF;box-shadow:0 0 0 4px ${ringColor},0 4px 12px rgba(11,31,59,0.45);"><svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" x2="12.01" y1="20" y2="20"/></svg></div>`;
  return L.divIcon({
    className: 'voyexa-nomad-marker',
    html,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function createFreeTimeMarkerIcon(isTheatre: boolean): L.DivIcon {
  const bg = isTheatre ? 'linear-gradient(135deg,#F59E0B,#D97706)' : 'linear-gradient(135deg,#10B981,#047857)';
  const border = isTheatre ? '#FEF3C7' : '#D1FAE5';
  const ring = isTheatre ? 'rgba(245,158,11,0.3)' : 'rgba(16,185,129,0.3)';
  const glyph = isTheatre
    ? '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10s3-3 3-8"/><path d="M22 10s-3-3-3-8"/><path d="M10 2c0 4.4-3.6 8-8 8"/><path d="M14 2c0 4.4 3.6 8 8 8"/><path d="M2 10s2 2 2 5"/><path d="M22 10s-2 2-2 5"/><path d="M8 15h8"/><path d="M2 22v-1a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1"/><path d="M14 22v-1a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1"/></svg>'
    : '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
  const html = `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${bg};color:#FFFFFF;border:2px solid ${border};box-shadow:0 0 0 4px ${ring},0 4px 12px rgba(11,31,59,0.4);">${glyph}</div>`;
  return L.divIcon({
    className: 'voyexa-freetime-marker',
    html,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function createTransitHubMarkerIcon(hubType: TransitHubKind): L.DivIcon {
  const config =
    hubType === 'Airport'
      ? {
          bg: '#0284C7',
          ring: 'rgba(2,132,199,0.28)',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
        }
      : hubType === 'Railway Station'
      ? {
          bg: '#7C3AED',
          ring: 'rgba(124,58,237,0.28)',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/></svg>',
        }
      : {
          bg: '#059669',
          ring: 'rgba(5,150,105,0.28)',
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>',
        };

  const html = `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${config.bg};color:#FFFFFF;border:2.5px solid #FFFFFF;box-shadow:0 0 0 3px ${config.ring},0 3px 10px rgba(11,31,59,0.42);">${config.svg}</div>`;
  return L.divIcon({
    className: 'voyexa-transit-hub-marker',
    html,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function transitHubToPlace(hub: TransitHub): Place {
  return {
    id: hub.id,
    destinationId: hub.destinationId,
    name: hub.name,
    category:
      hub.hubType === 'Airport'
        ? 'Flight'
        : hub.hubType === 'Railway Station'
        ? 'Train'
        : 'Transport',
    description: `${hub.operatorLabel} · ${hub.connectivityNote}`,
    address: hub.address,
    latitude: hub.latitude,
    longitude: hub.longitude,
    website: hub.website,
    openingHours: hub.openingHours,
    infoSource: 'Verified',
    listingStatus: 'Published',
  };
}

function escapeDistrictHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createDistrictLabelIcon(label: MapDistrictLabel, isDark: boolean): L.DivIcon {
  const bg = isDark ? 'rgba(11, 31, 59, 0.86)' : 'rgba(255, 255, 255, 0.88)';
  const border = isDark ? 'rgba(0, 212, 255, 0.45)' : 'rgba(11, 31, 59, 0.2)';
  const titleColor = isDark ? '#F5F7FA' : '#0B1F3B';
  const subColor = isDark ? '#00D4FF' : '#0284C7';
  const html = `<div style="pointer-events:none;display:inline-flex;flex-direction:column;align-items:center;white-space:nowrap;padding:4px 10px;border-radius:10px;background:${bg};border:1px solid ${border};backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 4px 14px rgba(11,31,59,0.18);transform:translate(-50%,-50%);"><span style="font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:11px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:${titleColor};line-height:1.15;">${escapeDistrictHtml(label.name)}</span><span style="font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:600;color:${subColor};line-height:1.2;margin-top:1px;">${escapeDistrictHtml(label.subtitle)}</span></div>`;
  return L.divIcon({
    className: 'voyexa-district-label',
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export const GlobalMapView: React.FC<GlobalMapViewProps> = ({
  destinations,
  places,
  healthcareProviders,
  trips,
  itineraryItems,
  savedPlaceIds,
  offlineAreas,
  nomadCheckIns = {},
  emergencyContacts = [],
  stealthMode = false,
  theme = 'light',
  preferredLanguage = 'en',
  focusDestinationId,
  focusHeritageDestinationId = null,
  focusNomadHubDestinationId = null,
  focusFreeTimeDestinationId = null,
  focusFreeTimeSpotId = null,
  autoTriggerSafeCorridor = false,
  onClearFocusDestination,
  onClearFocusHeritageDestination,
  onClearFocusNomadHub,
  onClearFocusFreeTime,
  onClearAutoTriggerSafeCorridor,
  onToggleSavePlace,
  onToggleNomadCheckIn,
  onSelectPlaceDetail,
  onSelectDestinationDetail,
  onAddPlaceToTrip,
  onSaveOfflineArea,
  onOpenSandboxReservation,
  onOpenPartnerBooking,
  onAskHeritageAi,
  onToast,
}) => {
  const currentLanguage = normalizeMapLanguage(preferredLanguage);
  const effectiveMapTheme = resolveEffectiveMapTheme(theme, stealthMode);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const districtLabelLayerRef = useRef<L.LayerGroup | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const safeCorridorLayerRef = useRef<L.LayerGroup | null>(null);
  const [mapZoom, setMapZoom] = useState<number>(2.5);
  const [viewportTick, setViewportTick] = useState<number>(0);

  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    destinations: true,
    airports: true,
    railwayStations: true,
    busStations: true,
    nomadHub: Boolean(focusNomadHubDestinationId),
    freeTimeSpots: Boolean(focusFreeTimeDestinationId),
    historicalTimelines: false,
    attractions: true,
    diningHotels: true,
    providers: true,
    healthcare: true,
    saved: true,
  });
  const [layersOpen, setLayersOpen] = useState(true);
  const [selectedPin, setSelectedPin] = useState<SelectedPin | null>(null);
  const [activeHeritageModalDest, setActiveHeritageModalDest] = useState<Destination | null>(null);
  const [activeDestId, setActiveDestId] = useState<string>(
    focusFreeTimeDestinationId ||
      focusNomadHubDestinationId ||
      focusHeritageDestinationId ||
      focusDestinationId ||
      'kyoto'
  );
  const [routeTripId, setRouteTripId] = useState<string>('');
  const [routeProfile, setRouteProfile] = useState<'walking' | 'driving'>('walking');
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [cachingOffline, setCachingOffline] = useState(false);
  const [offlineTooltipOpen, setOfflineTooltipOpen] = useState<boolean>(
    () => offlineAreas.length === 0 && !hasDismissedOfflineMapsTooltip()
  );

  const dismissOfflineTooltip = () => {
    setOfflineTooltipOpen(false);
    persistOfflineMapsTooltipDismissed();
  };

  // Stage 4J: On-Device Safe Corridor Navigator state (strictly ephemeral in memory — never stored or sent to server)
  const [safeCorridorOpen, setSafeCorridorOpen] = useState(false);
  const [safeCorridorLocating, setSafeCorridorLocating] = useState(false);
  const [safeCorridorError, setSafeCorridorError] = useState<string | null>(null);
  const [safeCorridorOrigin, setSafeCorridorOrigin] = useState<{
    point: GeoPoint;
    label: string;
  } | null>(null);
  const [safeCorridorMode, setSafeCorridorMode] = useState<SafeCorridorTravelMode>('walking');
  const [safeCorridorCategory, setSafeCorridorCategory] = useState<
    'All' | 'Hospital' | 'Embassy' | 'Police Station'
  >('All');
  const [safeCorridorRoute, setSafeCorridorRoute] = useState<SafeCorridorRoute | null>(null);
  const [sosBroadcastOpen, setSosBroadcastOpen] = useState(false);
  const [sosCopied, setSosCopied] = useState(false);

  // Global Nominatim Place Search State
  const [geoQuery, setGeoQuery] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoResults, setGeoResults] = useState<GeocodeResult[]>([]);
  const [activeGeoPin, setActiveGeoPin] = useState<GeocodeResult | null>(null);
  const searchLayerRef = useRef<L.LayerGroup | null>(null);

  const publishedPlaces = useMemo(
    () => places.filter((p) => p.listingStatus === 'Published'),
    [places]
  );

  const safeHavenPool = useMemo(
    () => buildSafeHavenPool(healthcareProviders),
    [healthcareProviders]
  );

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [24, 25],
      zoom: 2.5,
      minZoom: 2,
      maxZoom: 19,
      zoomControl: true,
    });

    const tileLayer = L.tileLayer(OSM_STANDARD_TILE_TEMPLATE, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current = tileLayer;

    districtLabelLayerRef.current = L.layerGroup().addTo(map);
    markerLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    safeCorridorLayerRef.current = L.layerGroup().addTo(map);
    searchLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const handleZoomOrMove = () => {
      setMapZoom(map.getZoom());
      setViewportTick((tick) => tick + 1);
    };
    map.on('zoomend', handleZoomOrMove);
    map.on('moveend', handleZoomOrMove);

    return () => {
      map.off('zoomend', handleZoomOrMove);
      map.off('moveend', handleZoomOrMove);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      districtLabelLayerRef.current = null;
      markerLayerRef.current = null;
      routeLayerRef.current = null;
      safeCorridorLayerRef.current = null;
      searchLayerRef.current = null;
    };
  }, []);

  // Dynamic District Labels: strictly render only when zoomed in to level 14 or higher to keep global views uncluttered
  useEffect(() => {
    const map = mapRef.current;
    const districtGroup = districtLabelLayerRef.current;
    if (!map || !districtGroup) return;

    districtGroup.clearLayers();
    if (!shouldShowDistrictLabels(mapZoom)) {
      return;
    }

    const rawBounds = map.getBounds();
    const visibleLabels = getVisibleDistrictLabels(mapZoom, {
      north: rawBounds.getNorth(),
      south: rawBounds.getSouth(),
      east: rawBounds.getEast(),
      west: rawBounds.getWest(),
    });

    const isDarkMap = effectiveMapTheme === 'dark';
    visibleLabels.forEach((label) => {
      L.marker([label.latitude, label.longitude], {
        icon: createDistrictLabelIcon(label, isDarkMap),
        interactive: false,
        keyboard: false,
        zIndexOffset: -100,
      }).addTo(districtGroup);
    });
  }, [mapZoom, viewportTick, effectiveMapTheme]);

  // Fly to focused destination when coming from Explore
  useEffect(() => {
    if (!focusDestinationId || !mapRef.current) return;
    const dest = destinations.find((d) => d.id === focusDestinationId);
    if (dest) {
      setActiveDestId(dest.id);
      mapRef.current.flyTo([dest.latitude, dest.longitude], 12, { duration: 0.9 });
      setSelectedPin({ kind: 'destination', data: dest });
    }
    onClearFocusDestination();
  }, [focusDestinationId, destinations, onClearFocusDestination]);

  // Fly to focused Heritage destination when coming from Explore -> Heritage -> Show on Map
  useEffect(() => {
    if (!focusHeritageDestinationId || !mapRef.current) return;
    const dest = destinations.find((d) => d.id === focusHeritageDestinationId);
    if (dest) {
      setLayers((prev) => ({ ...prev, historicalTimelines: true }));
      setActiveDestId(dest.id);
      mapRef.current.flyTo([dest.latitude, dest.longitude], 11, { duration: 0.9 });
      setSelectedPin({ kind: 'heritage', data: dest });
    }
    onClearFocusHeritageDestination?.();
  }, [focusHeritageDestinationId, destinations, onClearFocusHeritageDestination]);

  // Stage 4I: Fly to focused Nomad Hub destination when opened from Explore or Home
  useEffect(() => {
    if (!focusNomadHubDestinationId || !mapRef.current) return;
    setLayers((prev) => ({ ...prev, nomadHub: true }));
    const dest = destinations.find((d) => d.id === focusNomadHubDestinationId);
    const firstSpot = NOMAD_SPOTS.find((s) => s.destinationId === focusNomadHubDestinationId);
    if (dest) {
      setActiveDestId(dest.id);
      mapRef.current.flyTo([dest.latitude, dest.longitude], 13, { duration: 0.9 });
    }
    if (firstSpot) {
      setSelectedPin({ kind: 'nomadSpot', data: firstSpot });
    }
    onClearFocusNomadHub?.();
  }, [focusNomadHubDestinationId, destinations, onClearFocusNomadHub]);

  // Stage 7A: Fly to focused Free Time Spot when opened from Trips -> Free Time Explorer
  useEffect(() => {
    if (!focusFreeTimeDestinationId || !mapRef.current) return;
    setLayers((prev) => ({ ...prev, freeTimeSpots: true }));
    const targetSpot =
      (focusFreeTimeSpotId
        ? FREE_TIME_SPOTS.find((s) => s.id === focusFreeTimeSpotId)
        : null) ?? FREE_TIME_SPOTS.find((s) => s.destinationId === focusFreeTimeDestinationId);
    const dest = destinations.find((d) => d.id === focusFreeTimeDestinationId);
    if (targetSpot) {
      setActiveDestId(targetSpot.destinationId);
      mapRef.current.flyTo([targetSpot.latitude, targetSpot.longitude], 14, { duration: 0.9 });
      setSelectedPin({ kind: 'freeTimeSpot', data: targetSpot });
    } else if (dest) {
      setActiveDestId(dest.id);
      mapRef.current.flyTo([dest.latitude, dest.longitude], 13, { duration: 0.9 });
    }
    onClearFocusFreeTime?.();
  }, [focusFreeTimeDestinationId, focusFreeTimeSpotId, destinations, onClearFocusFreeTime]);

  // Render markers according to enabled layers
  useEffect(() => {
    const group = markerLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (layers.destinations) {
      destinations.forEach((dest) => {
        const marker = L.marker([dest.latitude, dest.longitude], {
          icon: createMarkerIcon('#0B1F3B'),
          title: `${dest.name}, ${dest.country}`,
        });
        marker.on('click', () => {
          setSelectedPin({ kind: 'destination', data: dest });
          setActiveDestId(dest.id);
        });
        marker.addTo(group);
      });
    }

    if (layers.historicalTimelines) {
      destinations.forEach((dest) => {
        if (!dest.heritageSnapshot) return;
        const marker = L.marker([dest.latitude, dest.longitude], {
          icon: createHeritageMarkerIcon(),
          title: `${dest.name} — Historical Heritage (${dest.heritageSnapshot.era})`,
          zIndexOffset: 650,
        });
        marker.on('click', () => {
          setActiveDestId(dest.id);
          setSelectedPin({ kind: 'heritage', data: dest });
          setActiveHeritageModalDest(dest);
        });
        marker.addTo(group);
      });
    }

    publishedPlaces.forEach((place) => {
      const isSaved = savedPlaceIds.includes(place.id);
      const isAttraction = place.category === 'Attraction' || place.category === 'Hidden Gem';
      const isDiningHotel = place.category === 'Restaurant' || place.category === 'Hotel';
      const isProvider =
        place.category === 'Food Delivery' ||
        place.category === 'Gear Rental' ||
        place.category === 'Transport' ||
        place.category === 'Flight' ||
        place.category === 'Train' ||
        place.category === 'Local Guide';

      const visible =
        (isSaved && layers.saved) ||
        (isAttraction && layers.attractions) ||
        (isDiningHotel && layers.diningHotels) ||
        (isProvider && layers.providers);

      if (!visible) return;

      const color = isSaved
        ? '#0284C7'
        : isAttraction
        ? '#0F766E'
        : isDiningHotel
        ? '#D97706'
        : '#4F46E5';

      const marker = L.marker([place.latitude, place.longitude], {
        icon: createMarkerIcon(color),
        title: place.name,
      });
      marker.on('click', () => {
        setSelectedPin({ kind: 'place', data: place });
      });
      marker.addTo(group);
    });

    // Major Airports, Railway Stations & Bus Stations
    TRANSIT_HUBS.forEach((hub) => {
      const visible =
        (hub.hubType === 'Airport' && layers.airports) ||
        (hub.hubType === 'Railway Station' && layers.railwayStations) ||
        (hub.hubType === 'Bus Station' && layers.busStations);

      if (!visible) return;

      const marker = L.marker([hub.latitude, hub.longitude], {
        icon: createTransitHubMarkerIcon(hub.hubType),
        title: `${hub.name} (${hub.hubType})`,
        zIndexOffset: 600,
      });
      marker.bindTooltip(`${hub.name} · ${hub.hubType}`, {
        direction: 'top',
        offset: [0, -14],
      });
      marker.on('click', () => {
        setActiveDestId(hub.destinationId);
        setSelectedPin({ kind: 'transitHub', data: hub });
      });
      marker.addTo(group);
    });

    if (layers.nomadHub) {
      NOMAD_SPOTS.forEach((spot) => {
        const isCheckedIn = Boolean(nomadCheckIns[spot.id]);
        const marker = L.marker([spot.latitude, spot.longitude], {
          icon: createNomadMarkerIcon(isCheckedIn),
          title: `${spot.name} (${spot.spotType} · ${spot.wifiLabel})`,
          zIndexOffset: 700,
        });
        marker.on('click', () => {
          setActiveDestId(spot.destinationId);
          setSelectedPin({ kind: 'nomadSpot', data: spot });
        });
        marker.addTo(group);
      });
    }

    if (layers.freeTimeSpots) {
      FREE_TIME_SPOTS.forEach((spot) => {
        const isTheatre = spot.category === 'Theatre & Performance';
        const marker = L.marker([spot.latitude, spot.longitude], {
          icon: createFreeTimeMarkerIcon(isTheatre),
          title: `${spot.name} (${spot.category} · Editorial)`,
          zIndexOffset: 650,
        });
        marker.on('click', () => {
          setActiveDestId(spot.destinationId);
          setSelectedPin({ kind: 'freeTimeSpot', data: spot });
        });
        marker.addTo(group);
      });
    }

    if (layers.healthcare) {
      healthcareProviders.forEach((provider) => {
        const marker = L.marker([provider.latitude, provider.longitude], {
          icon: createMarkerIcon('#DC2626', '+'),
          title: provider.name,
        });
        marker.on('click', () => {
          setSelectedPin({ kind: 'healthcare', data: provider });
        });
        marker.addTo(group);
      });
    }
  }, [layers, destinations, publishedPlaces, healthcareProviders, savedPlaceIds, nomadCheckIns]);

  // Render active geocoded search pin
  useEffect(() => {
    const group = searchLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!activeGeoPin) return;
    const pin = L.marker([activeGeoPin.latitude, activeGeoPin.longitude], {
      icon: createMarkerIcon('#00D4FF', '★'),
      title: activeGeoPin.displayName,
    });
    pin.on('click', () => setSelectedPin({ kind: 'geocode', data: activeGeoPin }));
    pin.addTo(group);
  }, [activeGeoPin]);

  // Render optional Trip Day-Route polyline with real OSRM routing + graceful fallback
  useEffect(() => {
    const routeGroup = routeLayerRef.current;
    const map = mapRef.current;
    if (!routeGroup || !map) return;
    routeGroup.clearLayers();
    setRouteSummary(null);
    if (!routeTripId) return;

    let cancelled = false;
    const coords: Array<[number, number]> = [];
    const items = itineraryItems
      .filter((i) => i.tripId === routeTripId && i.latitude !== undefined && i.longitude !== undefined)
      .sort((a, b) => (a.dayNumber !== b.dayNumber ? a.dayNumber - b.dayNumber : a.sortOrder - b.sortOrder));

    items.forEach((item, index) => {
      if (item.latitude === undefined || item.longitude === undefined) return;
      coords.push([item.latitude, item.longitude]);
      const pin = L.marker([item.latitude, item.longitude], {
        icon: createMarkerIcon('#0B1F3B', String(index + 1)),
        title: `Day ${item.dayNumber}: ${item.title}`,
      });
      pin.bindTooltip(`#${index + 1} · Day ${item.dayNumber}: ${item.title}`, { direction: 'top' });
      pin.addTo(routeGroup);
    });

    if (coords.length === 1) {
      map.flyTo(coords[0], 13, { duration: 0.7 });
      return;
    }

    if (coords.length >= 2) {
      const fetchRoute = async () => {
        setRouteLoading(true);
        try {
          const lonLatParam = coords.map(([lat, lon]) => `${lon},${lat}`).join(';');
          const res = await fetch(
            `/api/map/route?coords=${encodeURIComponent(lonLatParam)}&profile=${routeProfile}`
          );
          if (!res.ok) throw new Error('Route endpoint unavailable');
          const data = (await res.json()) as {
            source: string;
            profile: 'walking' | 'driving';
            isFallback: boolean;
            distanceKm: number;
            durationMin: number;
            coordinates: Array<[number, number]>;
          };
          if (cancelled || !routeLayerRef.current || !mapRef.current) return;
          const polyline = L.polyline(
            data.coordinates?.length >= 2 ? data.coordinates : coords,
            {
              color: data.isFallback ? '#0284C7' : '#0B1F3B',
              weight: 4,
              dashArray: data.isFallback ? '8 6' : undefined,
              opacity: 0.9,
            }
          ).addTo(routeLayerRef.current);
          mapRef.current.fitBounds(polyline.getBounds(), { padding: [50, 50], maxZoom: 14 });
          setRouteSummary({
            source: data.source,
            profile: data.profile,
            isFallback: data.isFallback,
            distanceKm: data.distanceKm,
            durationMin: data.durationMin,
          });
        } catch {
          if (cancelled || !routeLayerRef.current || !mapRef.current) return;
          const polyline = L.polyline(coords, {
            color: '#0284C7',
            weight: 3.5,
            dashArray: '8 6',
          }).addTo(routeLayerRef.current);
          mapRef.current.fitBounds(polyline.getBounds(), { padding: [50, 50], maxZoom: 13 });
        } finally {
          if (!cancelled) setRouteLoading(false);
        }
      };
      void fetchRoute();
    }

    return () => {
      cancelled = true;
    };
  }, [routeTripId, routeProfile, itineraryItems]);

  // Stage 4J: Compute and draw on-device Safe Corridor polyline (zero server transmission, zero storage)
  useEffect(() => {
    const layer = safeCorridorLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (!safeCorridorOpen || !safeCorridorOrigin) {
      setSafeCorridorRoute(null);
      return;
    }

    const nearest = findNearestSafeHaven(
      safeCorridorOrigin.point,
      safeHavenPool,
      safeCorridorCategory
    );
    if (!nearest) {
      setSafeCorridorRoute(null);
      return;
    }

    const computed = calculateOnDeviceSafeCorridor({
      origin: safeCorridorOrigin.point,
      originLabel: safeCorridorOrigin.label,
      haven: nearest.haven,
      mode: safeCorridorMode,
    });
    setSafeCorridorRoute(computed);

    // Outer cyan glow halo + crisp Electric Cyan Safe Corridor polyline rendered strictly on-device
    L.polyline(computed.polyline, {
      color: '#00D4FF',
      weight: 10,
      opacity: 0.25,
    }).addTo(layer);

    const corridorLine = L.polyline(computed.polyline, {
      color: '#00D4FF',
      weight: 4.5,
      opacity: 0.96,
      dashArray: '10 6',
    }).addTo(layer);

    const originPin = L.marker(
      [computed.origin.latitude, computed.origin.longitude],
      {
        icon: createMarkerIcon('#0B1F3B', 'YOU'),
        title: computed.originLabel,
      }
    );
    originPin.bindTooltip(`${computed.originLabel} (On-Device Only)`, { direction: 'top' });
    originPin.addTo(layer);

    const havenPin = L.marker(
      [computed.haven.latitude, computed.haven.longitude],
      {
        icon: createMarkerIcon('#0284C7', 'SOS'),
        title: computed.haven.name,
      }
    );
    havenPin.bindTooltip(
      `${computed.haven.name} · ${computed.haven.kind} (${computed.distanceKm} km)`,
      { direction: 'top' }
    );
    havenPin.addTo(layer);

    map.fitBounds(corridorLine.getBounds(), { padding: [70, 70], maxZoom: 15 });
  }, [
    safeCorridorOpen,
    safeCorridorOrigin,
    safeCorridorMode,
    safeCorridorCategory,
    safeHavenPool,
  ]);

  const activateSafeCorridorFromDestination = (destId: string, notice?: string) => {
    const dest = destinations.find((d) => d.id === destId) ?? destinations[0];
    if (!dest) return;
    setActiveDestId(dest.id);
    setSafeCorridorOrigin({
      point: { latitude: dest.latitude, longitude: dest.longitude },
      label: `${dest.name} Center (On-Device Reference)`,
    });
    setSafeCorridorError(notice ?? null);
    setSafeCorridorOpen(true);
    setSelectedPin(null);
  };

  const handleActivateSafeCorridor = () => {
    setSafeCorridorError(null);
    setSosBroadcastOpen(false);
    setSosCopied(false);
    setSelectedPin(null);

    if (stealthMode) {
      activateSafeCorridorFromDestination(
        activeDestId,
        'Stealth Mode keeps GPS off. Showing on-device Safe Corridor from your selected destination.'
      );
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      activateSafeCorridorFromDestination(
        activeDestId,
        'Device GPS unavailable — showing on-device Safe Corridor from the selected destination.'
      );
      return;
    }

    setSafeCorridorOpen(true);
    setSafeCorridorLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSafeCorridorLocating(false);
        // Ephemeral in-memory coordinates only — never stored and never sent to any server
        setSafeCorridorOrigin({
          point: {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          },
          label: 'Your Live Device Location',
        });
      },
      (err) => {
        setSafeCorridorLocating(false);
        const msg =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission declined — using your selected destination as an on-device reference.'
            : 'Unable to lock GPS right now — using your selected destination as an on-device reference.';
        activateSafeCorridorFromDestination(activeDestId, msg);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const handleCloseSafeCorridor = () => {
    setSafeCorridorOpen(false);
    setSafeCorridorOrigin(null);
    setSafeCorridorRoute(null);
    setSafeCorridorError(null);
    setSosBroadcastOpen(false);
    setSosCopied(false);
    safeCorridorLayerRef.current?.clearLayers();
  };

  // Trigger Safe Corridor automatically when launched from Health & Safety -> Emergency Hub
  useEffect(() => {
    if (!autoTriggerSafeCorridor) return;
    handleActivateSafeCorridor();
    onClearAutoTriggerSafeCorridor?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTriggerSafeCorridor]);

  const handleGeocodeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (geoQuery.trim().length < 2) return;
    setGeoLoading(true);
    setGeoError(null);
    try {
      const res = await fetch(`/api/map/geocode?q=${encodeURIComponent(geoQuery.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setGeoError(data.error || 'Place search failed.');
        setGeoResults([]);
        return;
      }
      const list = Array.isArray(data.results) ? (data.results as GeocodeResult[]) : [];
      setGeoResults(list);
      if (list.length === 0) {
        setGeoError('No matching global places found. Try a broader city or landmark name.');
      }
    } catch {
      setGeoError('Offline — global address search requires an active connection.');
      setGeoResults([]);
    } finally {
      setGeoLoading(false);
    }
  };

  const handleSelectGeocodeResult = (result: GeocodeResult) => {
    setActiveGeoPin(result);
    setSelectedPin({ kind: 'geocode', data: result });
    setGeoResults([]);
    mapRef.current?.flyTo([result.latitude, result.longitude], 13, { duration: 0.9 });
  };

  const handleFlyToDestination = (destId: string) => {
    setActiveDestId(destId);
    const dest = destinations.find((d) => d.id === destId);
    if (dest && mapRef.current) {
      mapRef.current.flyTo([dest.latitude, dest.longitude], 12, { duration: 0.8 });
      setSelectedPin({ kind: 'destination', data: dest });
    }
  };

  const handleCacheOfflineArea = async () => {
    const dest = destinations.find((d) => d.id === activeDestId) ?? destinations[0];
    if (!dest) return;
    setCachingOffline(true);

    try {
      // Warm tile cache for current destination center at zoom 12 (3x3 sector) + zoom 13 center
      const zoom = 12;
      const latRad = (dest.latitude * Math.PI) / 180;
      const n = 2 ** zoom;
      const xTile = Math.floor(((dest.longitude + 180) / 360) * n);
      const yTile = Math.floor(
        ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
      );

      const tileUrls: string[] = [];
      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dy = -1; dy <= 1; dy += 1) {
          tileUrls.push(buildOsmTileUrl(zoom, xTile + dx, yTile + dy));
        }
      }
      const zoom13 = 13;
      const n13 = 2 ** zoom13;
      const x13 = Math.floor(((dest.longitude + 180) / 360) * n13);
      const y13 = Math.floor(
        ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n13
      );
      tileUrls.push(buildOsmTileUrl(zoom13, x13, y13));

      const cache =
        typeof window !== 'undefined' && 'caches' in window
          ? await window.caches.open('voyexa-osm-tiles').catch(() => null)
          : null;

      await Promise.all(
        tileUrls.map(async (url) => {
          try {
            const response = await fetch(url, { mode: 'no-cors' });
            if (cache && response) {
              await cache.put(url, response.clone()).catch(() => null);
            }
          } catch {
            // Skip unreachable tile silently when offline
          }
        })
      );

      const destPlaceCount = publishedPlaces.filter((p) => p.destinationId === dest.id).length;
      const mapStyleLabel = effectiveMapTheme === 'dark' ? 'OpenStreetMap Dark' : 'OpenStreetMap';
      dismissOfflineTooltip();
      onSaveOfflineArea({
        id: `offline-${dest.id}`,
        destinationId: dest.id,
        destinationName: `${dest.name}, ${dest.country}`,
        savedAt: new Date().toISOString(),
        placeCount: destPlaceCount,
        zoomBoundsLabel: `Zoom ${zoom}–${zoom13} · ${tileUrls.length} ${mapStyleLabel} tiles + ${destPlaceCount} POI records`,
      });
    } finally {
      setCachingOffline(false);
    }
  };

  const toggleLayer = (key: LayerKey) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex flex-col bg-[#F5F7FA] dark:bg-[#0B1F3B]">
      {/* Compact Top Map Control Strip */}
      <div className="border-b border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-lg font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
              VOYEXA Global Interactive Map
            </h1>
            <select
              aria-label="Jump to destination on map"
              value={activeDestId}
              onChange={(e) => handleFlyToDestination(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-1.5 text-sm font-medium text-[#0B1F3B] dark:text-[#F5F7FA]"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  Fly to: {d.name}, {d.country}
                </option>
              ))}
            </select>

            {trips.length > 0 && (
              <div className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-slate-50 dark:bg-[#0E2444] px-2.5 py-1">
                <Route className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                <select
                  aria-label="Overlay trip route"
                  value={routeTripId}
                  onChange={(e) => setRouteTripId(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] focus:outline-none"
                >
                  <option value="">Trip Route Overlay: Off</option>
                  {trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      Route: {t.name}
                    </option>
                  ))}
                </select>
                {routeTripId && (
                  <div className="ml-1 flex items-center gap-1 border-l border-slate-200 dark:border-[#1E3A63] pl-2">
                    <button
                      type="button"
                      onClick={() => setRouteProfile('walking')}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                        routeProfile === 'walking'
                          ? 'bg-[#0B1F3B] text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70'
                      }`}
                    >
                      <Footprints className="h-3 w-3" />
                      Walk
                    </button>
                    <button
                      type="button"
                      onClick={() => setRouteProfile('driving')}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                        routeProfile === 'driving'
                          ? 'bg-[#0B1F3B] text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70'
                      }`}
                    >
                      <Car className="h-3 w-3" />
                      Drive
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Global Place / Address Geocoding Search */}
            <form onSubmit={handleGeocodeSearch} className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={geoQuery}
                onChange={(e) => setGeoQuery(e.target.value)}
                placeholder="Search any city or address..."
                className="min-h-[38px] w-48 rounded-l-lg border border-r-0 border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] pl-8 pr-2.5 text-xs text-[#0B1F3B] dark:text-[#F5F7FA] placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none sm:w-56"
              />
              <button
                type="submit"
                disabled={geoLoading || geoQuery.trim().length < 2}
                className="min-h-[38px] rounded-r-lg border border-slate-200 dark:border-[#1E3A63] bg-slate-50 dark:bg-[#0E2444] px-3 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-100 dark:hover:bg-[#183864] disabled:opacity-50"
              >
                {geoLoading ? '...' : 'Find'}
              </button>
            </form>

            <button
              type="button"
              onClick={handleActivateSafeCorridor}
              aria-pressed={safeCorridorOpen}
              className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
                safeCorridorOpen
                  ? 'border-[#00D4FF] bg-[#0B1F3B] text-[#00D4FF] shadow-[0_0_16px_rgba(0,212,255,0.4)]'
                  : 'border-[#0284C7]/45 bg-[#00D4FF]/14 text-[#0B1F3B] hover:bg-[#00D4FF]/24 dark:border-[#00D4FF]/45 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF] dark:hover:bg-[#00D4FF]/25'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Safe Corridor
            </button>
            <button
              type="button"
              onClick={() => toggleLayer('nomadHub')}
              aria-pressed={layers.nomadHub}
              className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
                layers.nomadHub
                  ? 'border-[#00D4FF]/70 bg-[#00D4FF] text-[#0B1F3B] shadow-sm'
                  : 'border-slate-200 bg-white text-[#0B1F3B] hover:border-[#00D4FF]/60 hover:bg-cyan-50/70 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-[#183864]'
              }`}
            >
              <Laptop className="h-3.5 w-3.5" />
              Nomad Hub
            </button>
            <button
              type="button"
              onClick={() => toggleLayer('historicalTimelines')}
              aria-pressed={layers.historicalTimelines}
              className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
                layers.historicalTimelines
                  ? 'border-amber-400/70 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-[#0B1F3B] shadow-sm'
                  : 'border-slate-200 bg-white text-[#0B1F3B] hover:border-amber-400/60 hover:bg-amber-50/70 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:bg-amber-950/30'
              }`}
            >
              <Landmark className="h-3.5 w-3.5" />
              Historical Timelines
            </button>
            <div className="relative inline-flex items-center gap-1">
              <button
                type="button"
                onClick={handleCacheOfflineArea}
                disabled={cachingOffline}
                aria-describedby={offlineTooltipOpen ? 'voyexa-offline-maps-tooltip' : undefined}
                className="voyexa-tap relative inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0B1F3B] px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5 text-[#00D4FF]" />
                {cachingOffline ? 'Caching Map Area...' : 'Save Area for Offline'}
                {offlineTooltipOpen && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 flex h-2.5 w-2.5"
                  >
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00D4FF] opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#00D4FF]" />
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setOfflineTooltipOpen((open) => !open)}
                aria-label="How Offline Maps work"
                aria-expanded={offlineTooltipOpen}
                aria-controls="voyexa-offline-maps-tooltip"
                title="How Offline Maps work"
                className={`voyexa-tap inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border transition-all active:scale-95 ${
                  offlineTooltipOpen
                    ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#0284C7] dark:text-[#00D4FF]'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-[#00D4FF]/60 hover:text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-300 dark:hover:text-[#00D4FF]'
                }`}
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <OfflineMapsTooltip
                isOpen={offlineTooltipOpen}
                activeDestinationName={
                  destinations.find((d) => d.id === activeDestId)?.name ??
                  destinations[0]?.name ??
                  'Area'
                }
                currentLanguageCode={currentLanguage}
                cachingOffline={cachingOffline}
                onSaveCurrentSector={() => void handleCacheOfflineArea()}
                onDismiss={dismissOfflineTooltip}
              />
            </div>
            <button
              type="button"
              onClick={() => setLayersOpen((o) => !o)}
              className="voyexa-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-3 py-1.5 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] transition-all hover:bg-slate-50 dark:hover:bg-[#183864] active:scale-95"
            >
              <Layers className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
              Layers
            </button>
          </div>
        </div>

        {/* Geocode Results / Route Metrics Sub-strip */}
        {(geoError || geoResults.length > 0 || routeLoading || routeSummary) && (
          <div className="border-t border-slate-100 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] px-4 py-2 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
              {routeLoading && (
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Calculating street route via OpenStreetMap Routing (OSRM)...
                </span>
              )}
              {routeSummary && !routeLoading && (
                <span className="font-mono font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {routeSummary.profile === 'driving' ? 'Driving' : 'Walking'} Route:{' '}
                  <span className="text-[#0284C7] dark:text-[#00D4FF]">{routeSummary.distanceKm} km</span> · ~
                  {routeSummary.durationMin} min ·{' '}
                  <span className="font-sans font-normal text-slate-500 dark:text-slate-400">
                    {routeSummary.source}
                  </span>
                </span>
              )}
              {geoError && <span className="font-medium text-amber-800">{geoError}</span>}
              {geoResults.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">OpenStreetMap Results:</span>
                  {geoResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => handleSelectGeocodeResult(res)}
                      className="max-w-xs truncate rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1 text-left font-medium text-[#0B1F3B] dark:text-[#F5F7FA] hover:border-[#0284C7]"
                    >
                      {res.displayName}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setGeoResults([])}
                    className="text-slate-400 hover:text-slate-600"
                    aria-label="Clear search results"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Map Stage */}
      <div className="relative h-[68vh] min-h-[480px] w-full">
        <div
          ref={mapContainerRef}
          className={`h-full w-full ${effectiveMapTheme === 'dark' ? 'voyexa-map-dark' : ''}`}
        />

        {/* Collapsible Layer Toggles Panel */}
        {layersOpen && (
          <div className="absolute right-4 top-4 z-[400] max-h-[62vh] w-64 overflow-y-auto rounded-xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur-sm dark:border-[#1E3A63] dark:bg-[#112A4D]/95">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Map Layers
              </p>
              <button
                type="button"
                onClick={() => setLayersOpen(false)}
                aria-label="Hide layers panel"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              {(
                [
                  ['destinations', 'Destinations', '#0B1F3B'],
                  ['airports', 'Airports', '#0284C7'],
                  ['railwayStations', 'Railway Stations', '#7C3AED'],
                  ['busStations', 'Bus Stations', '#059669'],
                  ['nomadHub', 'Nomad Hub (Wi-Fi & Work)', '#00D4FF'],
                  ['freeTimeSpots', 'Free Time Spots', '#10B981'],
                  ['historicalTimelines', 'Historical Timelines', '#F59E0B'],
                  ['attractions', 'Attractions & Hidden Gems', '#0F766E'],
                  ['diningHotels', 'Hotels & Restaurants', '#D97706'],
                  ['providers', 'Guides, Rentals & Delivery', '#4F46E5'],
                  ['healthcare', 'Verified Healthcare ($0.00)', '#DC2626'],
                  ['saved', 'My Saved Places', '#0284C7'],
                ] as Array<[LayerKey, string, string]>
              ).map(([key, label, dotColor]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-[#183864]"
                >
                  <span className="flex items-center gap-2 font-medium text-[#0B1F3B] dark:text-[#F5F7FA]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                    {label}
                  </span>
                  <input
                    type="checkbox"
                    checked={layers[key]}
                    onChange={() => toggleLayer(key)}
                    className="h-4 w-4 accent-[#0B1F3B]"
                  />
                </label>
              ))}
            </div>
            <p className="mt-3 border-t border-slate-100 dark:border-[#1E3A63] pt-2.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              <MapPin className="mr-1 inline h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
              {shouldShowDistrictLabels(mapZoom) ? (
                <span className="font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                  District labels active (Zoom <span className="font-mono tabular-nums">{Math.floor(mapZoom)}</span>)
                </span>
              ) : (
                <span>
                  Zoom to level <span className="font-mono font-semibold tabular-nums">{DISTRICT_LABEL_MIN_ZOOM}+</span> to reveal neighbourhood district labels.
                </span>
              )}
            </p>
            <p className="mt-2 border-t border-slate-100 dark:border-[#1E3A63] pt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              <Shield className="mr-1 inline h-3 w-3 text-[#0284C7] dark:text-[#00D4FF]" />
              Privacy guarantee: No live user or minor GPS coordinates are exposed on this map.
            </p>
          </div>
        )}

        {/* Selected Pin Preview Card */}
        {selectedPin && (
          <div
            className={`absolute bottom-4 left-4 right-4 z-[400] max-w-md rounded-2xl p-5 shadow-xl backdrop-blur-md sm:right-auto ${
              selectedPin.kind === 'heritage'
                ? 'border border-amber-400/60 bg-gradient-to-br from-amber-50/95 via-white/95 to-amber-50/90 dark:border-amber-400/45 dark:from-amber-950/90 dark:via-[#112A4D]/95 dark:to-amber-950/85'
                : selectedPin.kind === 'nomadSpot'
                ? 'border border-[#00D4FF]/50 bg-[#0B1F3B]/92 text-[#F5F7FA]'
                : 'border border-slate-200 bg-white dark:border-[#1E3A63] dark:bg-[#112A4D]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    selectedPin.kind === 'heritage'
                      ? 'text-amber-700 dark:text-amber-300'
                      : selectedPin.kind === 'nomadSpot'
                      ? 'text-[#00D4FF]'
                      : 'text-[#0284C7] dark:text-[#00D4FF]'
                  }`}
                >
                  {selectedPin.kind === 'heritage'
                    ? `Historical Heritage Pin · ${selectedPin.data.heritageSnapshot?.era ?? selectedPin.data.region}`
                    : selectedPin.kind === 'nomadSpot'
                    ? `Nomad Hub · ${selectedPin.data.spotType} · ${NOMAD_CHECKIN_OFFLINE_LABEL}`
                    : selectedPin.kind === 'freeTimeSpot'
                    ? `Free Time · ${selectedPin.data.category} · ${selectedPin.data.infoSource}`
                    : selectedPin.kind === 'transitHub'
                    ? `${selectedPin.data.hubType} · ${selectedPin.data.code} · ${selectedPin.data.serviceCoverage}`
                    : selectedPin.kind === 'destination'
                    ? `${selectedPin.data.region} · Destination`
                    : selectedPin.kind === 'place'
                    ? `${selectedPin.data.category} · ${selectedPin.data.infoSource}`
                    : selectedPin.kind === 'geocode'
                    ? 'OpenStreetMap (Nominatim) · Global Search Result'
                    : `${selectedPin.data.providerType} · Healthcare ($0.00)`}
                </p>
                <h2
                  className={`mt-1 font-display text-lg font-bold ${
                    selectedPin.kind === 'nomadSpot'
                      ? 'text-white'
                      : 'text-[#0B1F3B] dark:text-[#F5F7FA]'
                  }`}
                >
                  {selectedPin.kind === 'geocode'
                    ? selectedPin.data.displayName.split(',')[0]
                    : selectedPin.data.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPin(null)}
                aria-label="Close pin preview"
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg p-1.5 ${
                  selectedPin.kind === 'nomadSpot'
                    ? 'text-slate-300 hover:bg-white/10 hover:text-white'
                    : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-[#183864]'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedPin.kind === 'nomadSpot' && (() => {
              const spot = selectedPin.data;
              const checkIn = nomadCheckIns[spot.id];
              const isCheckedIn = Boolean(checkIn);
              return (
                <>
                  <p className="mt-2 text-xs leading-relaxed text-slate-200">
                    {spot.description}
                  </p>
                  <p className="mt-2 flex items-center gap-1 text-xs text-slate-300">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
                    {spot.address}
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-white/12 bg-white/6 p-3 text-xs">
                    <div>
                      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        <Wifi className="h-3 w-3 text-[#00D4FF]" />
                        Wi-Fi
                      </span>
                      <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-emerald-300">
                        {spot.wifiLabel}
                      </p>
                    </div>
                    <div>
                      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        <Volume1 className="h-3 w-3 text-[#00D4FF]" />
                        Noise
                      </span>
                      <p className="mt-0.5 font-semibold text-white">{spot.noiseLevel}</p>
                    </div>
                    <div>
                      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        <PlugZap className="h-3 w-3 text-[#00D4FF]" />
                        Outlets
                      </span>
                      <p className="mt-0.5 font-semibold text-white">{spot.powerOutlets}</p>
                    </div>
                  </div>

                  {isCheckedIn && (
                    <p className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-[#00D4FF]/35 bg-[#00D4FF]/12 px-3 py-1.5 text-xs font-semibold text-[#00D4FF]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        I&apos;m working here · {NOMAD_CHECKIN_OFFLINE_LABEL}
                      </span>
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleNomadCheckIn?.(spot)}
                      aria-pressed={isCheckedIn}
                      className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
                        isCheckedIn
                          ? 'bg-[#00D4FF] text-[#0B1F3B] hover:bg-[#38E1FF]'
                          : 'border border-[#00D4FF]/55 bg-[#00D4FF]/15 text-[#00D4FF] hover:bg-[#00D4FF]/25'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isCheckedIn ? "Checked In (I'm working here)" : 'Check In'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectDestinationDetail(spot.destinationId)}
                      className="voyexa-tap min-h-[44px] touch-manipulation rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-white/15 active:scale-95"
                    >
                      Destination Guide
                    </button>
                  </div>
                </>
              );
            })()}

            {selectedPin.kind === 'freeTimeSpot' && (() => {
              const spot = selectedPin.data;
              const isTheatre = spot.category === 'Theatre & Performance';
              return (
                <>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-200">
                    {spot.editorialNote}
                  </p>
                  <p className="mt-2.5 rounded-xl border border-slate-200/80 bg-[#F5F7FA] px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:border-[#1E3A63] dark:bg-[#0B1F3B]/80 dark:text-slate-300">
                    <strong className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                      Quiet tip:
                    </strong>{' '}
                    {spot.quietTip}
                  </p>
                  {isTheatre && spot.bookingHint && (
                    <p className="mt-2.5 rounded-xl border border-amber-400/45 bg-amber-50 px-3 py-2 text-[11px] font-medium leading-relaxed text-amber-900 dark:border-amber-400/35 dark:bg-amber-950/40 dark:text-amber-200">
                      {spot.bookingHint}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectDestinationDetail(spot.destinationId)}
                      className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#132E54] motion-safe:active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Destination Guide
                    </button>
                  </div>
                </>
              );
            })()}

            {selectedPin.kind === 'heritage' && selectedPin.data.heritageSnapshot && (
              <>
                <div className="mt-2 inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-100/80 px-2 py-0.5 text-[11px] font-bold text-amber-950 dark:border-amber-400/35 dark:bg-amber-500/20 dark:text-amber-200">
                  <Star className="h-3 w-3 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400" />
                  <span className="font-mono tabular-nums">
                    {formatHeritageScoreLabel(selectedPin.data.heritageSnapshot.heritageScore)}
                  </span>
                </div>
                <p className="mt-2 line-clamp-3 text-sm text-slate-700 dark:text-slate-200">
                  {selectedPin.data.heritageSnapshot.context}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveHeritageModalDest(selectedPin.data)}
                    className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border border-amber-500/60 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 px-3.5 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm transition-all hover:brightness-105 active:scale-95"
                  >
                    <Landmark className="h-3.5 w-3.5" />
                    Open Historical Timeline
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectDestinationDetail(selectedPin.data.id)}
                    className="voyexa-tap min-h-[44px] rounded-lg bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95"
                  >
                    Destination Guide
                  </button>
                </div>
              </>
            )}

            {selectedPin.kind === 'destination' && (
              <>
                <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                  {selectedPin.data.summary}
                </p>
                <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {selectedPin.data.latitude.toFixed(4)}, {selectedPin.data.longitude.toFixed(4)} · Best{' '}
                  {selectedPin.data.bestSeason}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectDestinationDetail(selectedPin.data.id)}
                    className="voyexa-tap min-h-[44px] rounded-lg bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95"
                  >
                    Open Destination Guide
                  </button>
                  {selectedPin.data.heritageSnapshot && (
                    <button
                      type="button"
                      onClick={() => setActiveHeritageModalDest(selectedPin.data)}
                      className="voyexa-tap inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition-all hover:bg-amber-100 active:scale-95 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
                    >
                      <Landmark className="h-3.5 w-3.5" />
                      Heritage Timeline
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      mapRef.current?.flyTo(
                        [selectedPin.data.latitude, selectedPin.data.longitude],
                        14,
                        { duration: 0.7 }
                      )
                    }
                    className="voyexa-tap inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] transition-all hover:bg-slate-50 dark:hover:bg-[#183864] active:scale-95"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Zoom Street Level
                  </button>
                </div>
              </>
            )}

            {selectedPin.kind === 'place' && (
              <>
                <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                  {selectedPin.data.description}
                </p>
                <p className="mt-2 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {selectedPin.data.address}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleSavePlace(selectedPin.data.id)}
                    className={`voyexa-tap inline-flex min-h-[40px] items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold ${
                      savedPlaceIds.includes(selectedPin.data.id)
                        ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                        : 'border-slate-200 dark:border-[#1E3A63] text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864]'
                    }`}
                  >
                    <span
                      key={savedPlaceIds.includes(selectedPin.data.id) ? 'saved' : 'unsaved'}
                      className={savedPlaceIds.includes(selectedPin.data.id) ? 'voyexa-pop inline-flex' : 'inline-flex'}
                    >
                      {savedPlaceIds.includes(selectedPin.data.id) ? (
                        <BookmarkCheck className="h-3.5 w-3.5 text-[#00D4FF] dark:text-[#0B1F3B]" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" />
                      )}
                    </span>
                    {savedPlaceIds.includes(selectedPin.data.id) ? 'Saved' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPlaceDetail(selectedPin.data)}
                    className="voyexa-tap min-h-[44px] rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] transition-all hover:bg-slate-50 dark:hover:bg-[#183864] active:scale-95"
                  >
                    Open Details
                  </button>
                  {isReservableServiceProvider(selectedPin.data) && onOpenSandboxReservation && (
                    <button
                      type="button"
                      onClick={() => onOpenSandboxReservation(selectedPin.data)}
                      title="Sandbox Reservation Request (DEC-17 · 0% Commission)"
                      className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-lg border border-[#00D4FF]/45 bg-[#00D4FF]/12 px-3 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-[#00D4FF]/22 active:scale-95 dark:border-[#00D4FF]/40 dark:bg-[#00D4FF]/15 dark:text-[#00D4FF]"
                    >
                      <ConciergeBell className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                      Request Reservation
                    </button>
                  )}
                  {trips[0] && (
                    <button
                      type="button"
                      onClick={() => onAddPlaceToTrip(selectedPin.data, trips[0].id, 1)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#0B1F3B] px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#00D4FF]" />
                      Add to Trip
                    </button>
                  )}
                  <a
                    href={selectedPin.data.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF] hover:underline"
                  >
                    Website
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </>
            )}

            {selectedPin.kind === 'transitHub' && (() => {
              const hub = selectedPin.data;
              const hubPlace = transitHubToPlace(hub);
              const HubIcon =
                hub.hubType === 'Airport'
                  ? Plane
                  : hub.hubType === 'Railway Station'
                  ? TrainFront
                  : Bus;

              return (
                <>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1 font-mono font-bold text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#00D4FF]">
                      <HubIcon className="h-3.5 w-3.5" />
                      {hub.code}
                    </span>
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      {hub.operatorLabel}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {hub.connectivityNote}
                  </p>

                  <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                      <span>{hub.address}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
                      <span>Hours: {hub.openingHours}</span>
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-slate-400">
                      {hub.latitude.toFixed(4)}, {hub.longitude.toFixed(4)}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {hub.hubType === 'Airport' && onOpenPartnerBooking && (
                      <button
                        type="button"
                        onClick={() => onOpenPartnerBooking(hubPlace, trips[0]?.id)}
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#00D4FF] px-3.5 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#38E1FF] active:scale-95"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        Search Flight Tickets
                      </button>
                    )}

                    {hub.hubType === 'Railway Station' && onOpenPartnerBooking && (
                      <button
                        type="button"
                        onClick={() => onOpenPartnerBooking(hubPlace, trips[0]?.id)}
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#00D4FF] px-3.5 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#38E1FF] active:scale-95"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        Search Train Tickets
                      </button>
                    )}

                    {hub.hubType === 'Bus Station' && onOpenPartnerBooking && (
                      <button
                        type="button"
                        onClick={() => onOpenPartnerBooking(hubPlace, trips[0]?.id)}
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#00D4FF] px-3.5 py-2 text-xs font-bold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#38E1FF] active:scale-95"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        Book Bus / Coach
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        mapRef.current?.flyTo([hub.latitude, hub.longitude], 15, {
                          duration: 0.7,
                        })
                      }
                      className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl bg-[#0B1F3B] px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95"
                    >
                      <Navigation className="h-3.5 w-3.5 text-[#00D4FF]" />
                      Zoom Street Level
                    </button>

                    {trips[0] && (
                      <button
                        type="button"
                        onClick={() => onAddPlaceToTrip(hubPlace, trips[0].id, 1)}
                        className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0B1F3B] transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:text-[#F5F7FA] dark:hover:bg-[#183864]"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                        Add to Trip
                      </button>
                    )}

                    <a
                      href={hub.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto inline-flex min-h-[44px] items-center gap-1 px-1 text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#00D4FF]"
                    >
                      Website
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </>
              );
            })()}

            {selectedPin.kind === 'healthcare' && (
              <>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{selectedPin.data.address}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Specialties: {selectedPin.data.specialties.join(' · ')}
                </p>
                <p className="mt-2 text-xs font-semibold text-[#0284C7] dark:text-[#00D4FF]">
                  VOYEXA Patient Platform Fee: $0.00 · Non-EHR Administrative Discovery
                </p>
              </>
            )}

            {selectedPin.kind === 'geocode' && (
              <>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedPin.data.displayName}
                </p>
                <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {selectedPin.data.latitude.toFixed(5)}, {selectedPin.data.longitude.toFixed(5)} · Category: {selectedPin.data.category}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      mapRef.current?.flyTo(
                        [selectedPin.data.latitude, selectedPin.data.longitude],
                        15,
                        { duration: 0.7 }
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#143058]"
                  >
                    <Navigation className="h-3.5 w-3.5 text-[#00D4FF]" />
                    Zoom Street Level
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveGeoPin(null);
                      setSelectedPin(null);
                    }}
                    className="rounded-lg border border-slate-200 dark:border-[#1E3A63] px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#183864]"
                  >
                    Clear Pin
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Stage 4J: Floating Glassmorphic Safe Corridor Card (100% On-Device · Zero Server Transmission) */}
        {safeCorridorOpen && (
          <div
            role="region"
            aria-label="Safe Corridor Navigator"
            className="absolute bottom-4 left-4 right-4 z-[1001] max-h-[75vh] overflow-y-auto rounded-2xl border border-[#00D4FF]/55 bg-[#0B1F3B]/92 p-5 text-[#F5F7FA] shadow-[0_18px_48px_rgba(7,21,43,0.55)] backdrop-blur-md sm:left-4 sm:right-auto sm:w-[420px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#00D4FF]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  Safe Corridor Navigator · On-Device
                </p>
                <h2 className="mt-1 font-display text-lg font-extrabold leading-snug text-white">
                  {safeCorridorLocating
                    ? 'Locating nearest safe haven...'
                    : safeCorridorRoute
                    ? safeCorridorRoute.haven.name
                    : 'Select a destination reference'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseSafeCorridor}
                aria-label="Close Safe Corridor Navigator"
                className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 hover:bg-[#163663] hover:text-white active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {safeCorridorError && (
              <p className="mt-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {safeCorridorError}
              </p>
            )}

            {/* Category Filter & Mode Switcher */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {(['All', 'Hospital', 'Embassy', 'Police Station'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSafeCorridorCategory(cat)}
                  className={`voyexa-tap min-h-[44px] touch-manipulation rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                    safeCorridorCategory === cat
                      ? 'bg-[#00D4FF] text-[#0B1F3B]'
                      : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {safeCorridorRoute && !safeCorridorLocating && (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#00D4FF]/25 bg-[#07152B]/80 p-3">
                  <div>
                    <p className="text-[11px] text-slate-400">Safe Corridor Distance</p>
                    <p className="mt-0.5 font-mono text-lg font-extrabold tabular-nums text-[#00D4FF]">
                      {safeCorridorRoute.distanceKm} km
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">
                      Est. {safeCorridorMode === 'driving' ? 'Drive' : 'Walk'} Time
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-extrabold tabular-nums text-white">
                      ~{safeCorridorRoute.estimatedMinutes} min
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-xs text-slate-300">
                  <p className="font-medium text-white">
                    {safeCorridorRoute.haven.kind} · {safeCorridorRoute.haven.verificationLabel}
                  </p>
                  <p>{safeCorridorRoute.haven.address}</p>
                  <p className="font-mono text-[11px] text-slate-400">
                    Origin: {safeCorridorRoute.originLabel} · {safeCorridorRoute.sourceLabel}
                  </p>
                </div>

                {/* Walking / Driving + Re-center Destination Switch */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSafeCorridorMode('walking')}
                    className={`voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
                      safeCorridorMode === 'walking'
                        ? 'bg-[#00D4FF] text-[#0B1F3B]'
                        : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Footprints className="h-3.5 w-3.5" />
                    Walk
                  </button>
                  <button
                    type="button"
                    onClick={() => setSafeCorridorMode('driving')}
                    className={`voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
                      safeCorridorMode === 'driving'
                        ? 'bg-[#00D4FF] text-[#0B1F3B]'
                        : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Car className="h-3.5 w-3.5" />
                    Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => setSosBroadcastOpen((prev) => !prev)}
                    className="voyexa-tap inline-flex min-h-[44px] flex-[1.4] touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-red-500 active:scale-95"
                  >
                    <ShieldAlert className="h-4 w-4" />
                    SOS Broadcast
                  </button>
                </div>

                {/* Inline SOS Broadcast Composer */}
                {sosBroadcastOpen && (() => {
                  const sosMessage = buildSosBroadcastMessage(safeCorridorRoute.haven.name);
                  const primaryContact = emergencyContacts[0];
                  return (
                    <div className="space-y-3 rounded-xl border border-red-400/40 bg-[#07152B]/95 p-3.5">
                      <p className="text-xs font-bold text-white">
                        SOS Broadcast Message Preview
                      </p>
                      <p
                        data-testid="safe-corridor-sos-preview"
                        className="rounded-lg border border-white/10 bg-white/5 p-2.5 text-xs leading-relaxed text-[#F5F7FA]"
                      >
                        {sosMessage}
                      </p>

                      {emergencyContacts.length > 0 ? (
                        <div className="space-y-1">
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#00D4FF]">
                            <Phone className="h-3 w-3" />
                            Emergency Contacts ({emergencyContacts.length})
                          </p>
                          <ul className="space-y-1 text-xs text-slate-200">
                            {emergencyContacts.slice(0, 3).map((c) => (
                              <li key={c.id} className="flex items-center justify-between gap-2">
                                <span className="truncate font-semibold">{c.name}</span>
                                <span className="font-mono tabular-nums text-slate-300">
                                  {c.phone}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400">
                          No personal emergency contacts saved yet — copy or share directly with
                          anyone, or add contacts in Health &amp; Safety.
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(sosMessage);
                              setSosCopied(true);
                              onToast?.('SOS Broadcast message copied to clipboard.');
                              window.setTimeout(() => setSosCopied(false), 2500);
                            } catch {
                              onToast?.('Select and copy the SOS Broadcast preview above.');
                            }
                          }}
                          className="voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 active:scale-95"
                        >
                          {sosCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#00D4FF]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[#00D4FF]" />
                              Copy SOS
                            </>
                          )}
                        </button>
                        <a
                          href={buildSosSmsHref(sosMessage, primaryContact?.phone)}
                          className="voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-lg bg-[#00D4FF] px-3 py-2 text-xs font-bold text-[#0B1F3B] hover:bg-[#38E1FF] active:scale-95"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          SMS Contact
                        </a>
                        <a
                          href={buildSosWhatsAppHref(sosMessage, primaryContact?.phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="voyexa-tap inline-flex min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-[#00D4FF]/45 bg-[#00D4FF]/15 px-3 py-2 text-xs font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/25 active:scale-95"
                        >
                          WhatsApp
                        </a>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Strict Privacy Notice */}
            <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] leading-relaxed text-slate-300">
              {SAFE_CORRIDOR_PRIVACY_NOTE}
            </p>
          </div>
        )}
      </div>

      {/* Offline Cached Areas Ledger */}
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
                Offline Map Areas & Tile Snapshots
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                OpenStreetMap tiles viewed or saved below are cached locally by the VOYEXA PWA Service Worker for low-connectivity navigation.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
              {offlineAreas.length} cached area{offlineAreas.length === 1 ? '' : 's'}
            </span>
          </div>

          {offlineAreas.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Select a destination above and click “Save Area for Offline” to store its map tiles and points of interest locally.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {offlineAreas.map((area) => (
                <div
                  key={area.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">{area.destinationName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{area.zoomBoundsLabel}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      Saved {new Date(area.savedAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFlyToDestination(area.destinationId)}
                    className="rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#112A4D] px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#183864]"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {/* Historical Timeline Modal */}
      {activeHeritageModalDest && (
        <HistoricalTimelineModal
          destination={activeHeritageModalDest}
          onClose={() => setActiveHeritageModalDest(null)}
          onAskThenAndNowAi={(prompt) => onAskHeritageAi?.(prompt)}
          onOpenDestinationGuide={onSelectDestinationDetail}
        />
      )}
    </div>
  );
};
