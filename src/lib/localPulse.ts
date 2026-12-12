import { Destination, Trip, WeatherSnapshot } from '../types/voyexa';

export type LocalPulseLevel = 'vibrant' | 'steady' | 'calm';

export interface LocalPulseReading {
  tripId: string;
  tripName: string;
  destinationId: string;
  destinationName: string;
  vibeScore: number; // 0..100 integer
  level: LocalPulseLevel;
  headline: string;
  disclaimer: 'Estimated Vibe (Offline)';
  factorsSummary: string;
  timePeriodLabel: string;
  weatherLabel: string;
}

export const LOCAL_PULSE_OFFLINE_LABEL = 'Estimated Vibe (Offline)' as const;

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Finds the user's currently active trip (departureDate <= today <= returnDate).
 * Pure and 100% offline.
 */
export function findActiveTrip(trips: Trip[], now: Date = new Date()): Trip | null {
  if (!Array.isArray(trips) || trips.length === 0) return null;
  const todayIso = toLocalIsoDate(now);
  const activeTrips = trips.filter((t) => {
    if (!t.departureDate || !t.returnDate) return false;
    return t.departureDate <= todayIso && todayIso <= t.returnDate;
  });
  if (activeTrips.length === 0) return null;
  return activeTrips.sort((a, b) => a.returnDate.localeCompare(b.returnDate))[0];
}

function getTimeOfDayProfile(hour: number): { baseScore: number; label: string } {
  if (hour >= 18 && hour <= 21) {
    return { baseScore: 84, label: 'Evening' };
  }
  if (hour >= 15 && hour <= 17) {
    return { baseScore: 76, label: 'Late Afternoon' };
  }
  if (hour >= 11 && hour <= 14) {
    return { baseScore: 72, label: 'Midday' };
  }
  if (hour >= 6 && hour <= 10) {
    return { baseScore: 60, label: 'Morning' };
  }
  if (hour >= 22) {
    return { baseScore: 54, label: 'Late Night' };
  }
  return { baseScore: 34, label: 'Early Morning' };
}

function getWeatherAdjustment(weather?: WeatherSnapshot | null): {
  delta: number;
  label: string;
} {
  const code = weather?.weatherCode;
  if (typeof code !== 'number' || !Number.isFinite(code)) {
    return { delta: 0, label: 'Offline time baseline' };
  }
  if (code <= 1) {
    return { delta: 12, label: 'Sunny / Clear (cached)' };
  }
  if (code <= 3) {
    return { delta: 4, label: 'Partly Cloudy (cached)' };
  }
  if (code === 45 || code === 48) {
    return { delta: -8, label: 'Misty / Foggy (cached)' };
  }
  if (code >= 51 && code <= 67) {
    return { delta: -22, label: 'Rainy (cached)' };
  }
  if (code >= 71 && code <= 77) {
    return { delta: -14, label: 'Snowy (cached)' };
  }
  if (code >= 80) {
    return { delta: -26, label: 'Showers / Storm (cached)' };
  }
  return { delta: 0, label: 'Cached local weather' };
}

/**
 * Deterministically simulates a destination's "Local Pulse" Vibe Score (0-100%)
 * using local time and cached weather only ($0.00 offline, zero network calls).
 * Explicitly labeled "Estimated Vibe (Offline)" to avoid fabricating live telemetry.
 */
export function computeLocalPulse(params: {
  trip: Trip;
  destination?: Destination;
  weather?: WeatherSnapshot | null;
  now?: Date;
}): LocalPulseReading {
  const { trip, destination, weather = null, now = new Date() } = params;
  const destinationName = destination?.name || trip.destinationId || 'Your Destination';
  const hour = now.getHours();

  const timeProfile = getTimeOfDayProfile(hour);
  const weatherProfile = getWeatherAdjustment(weather);
  const vibeScore = Math.max(8, Math.min(96, Math.round(timeProfile.baseScore + weatherProfile.delta)));

  let level: LocalPulseLevel = 'steady';
  let headline = `${destinationName} has steady ${vibeScore}% activity right now. Great pace for walking around.`;

  if (vibeScore >= 70) {
    level = 'vibrant';
    headline = `${destinationName} is currently vibrant with ${vibeScore}% activity. Perfect for exploring.`;
  } else if (vibeScore < 45) {
    level = 'calm';
    headline = `${destinationName} is calm and quiet at ${vibeScore}% activity. Ideal for indoor cafés or peaceful planning.`;
  }

  return {
    tripId: trip.id,
    tripName: trip.name,
    destinationId: trip.destinationId,
    destinationName,
    vibeScore,
    level,
    headline,
    disclaimer: LOCAL_PULSE_OFFLINE_LABEL,
    factorsSummary: `${timeProfile.label} · ${weatherProfile.label}`,
    timePeriodLabel: timeProfile.label,
    weatherLabel: weatherProfile.label,
  };
}
