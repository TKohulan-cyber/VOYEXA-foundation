import { ItineraryItem, WeatherSnapshot } from '../types/voyexa';

export type WeatherAlertSeverity = 'rain' | 'snow' | 'wind' | 'extreme_heat' | 'extreme_cold';

export interface DayWeatherAlert {
  severity: WeatherAlertSeverity;
  dayNumber: number;
  destinationName: string;
  headline: string;
  detail: string;
  targetStopName: string;
  indoorSwapPrompt: string;
  cachedAt: string;
  source: string;
}

/**
 * WMO Weather Interpretation Codes indicating precipitation / storms:
 * 51-57: Drizzle, 61-67: Rain, 80-82: Rain showers, 95-99: Thunderstorm
 */
export function isRainWeatherCode(code: number | null | undefined): boolean {
  if (typeof code !== 'number' || !Number.isFinite(code)) return false;
  return (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    (code >= 95 && code <= 99)
  );
}

/**
 * WMO Weather Interpretation Codes indicating snow / sleet showers:
 * 71-77: Snow fall / snow grains, 85-86: Snow showers
 */
export function isSnowWeatherCode(code: number | null | undefined): boolean {
  if (typeof code !== 'number' || !Number.isFinite(code)) return false;
  return (code >= 71 && code <= 77) || (code >= 85 && code <= 86);
}

export const HEAVY_WIND_KMH_THRESHOLD = 35;
export const EXTREME_HEAT_C_THRESHOLD = 35;
export const EXTREME_COLD_C_THRESHOLD = 0;

function pickPrimaryStopName(dayItems: ItineraryItem[], dayNumber: number): string {
  const ordered = [...dayItems].sort((a, b) => a.sortOrder - b.sortOrder);
  // Prefer an Attraction or Activity stop first, then fall back to the first scheduled stop
  const preferred =
    ordered.find((item) => item.itemType === 'Attraction' || item.itemType === 'Activity') ??
    ordered[0];
  return preferred?.title?.trim() || `Day ${dayNumber} stops`;
}

/**
 * Evaluates cached WeatherSnapshot data for a specific trip day and returns an actionable
 * amber itinerary advisory when rain, snow, heavy wind, or extreme temperatures are detected.
 * Returns null gracefully when weather data is missing or conditions are mild/clear.
 */
export function evaluateDayWeatherAlert(params: {
  weather: WeatherSnapshot | null | undefined;
  dayNumber: number;
  destinationName: string;
  dayItems: ItineraryItem[];
}): DayWeatherAlert | null {
  const { weather, dayNumber, destinationName, dayItems } = params;
  if (!weather) return null;

  const cleanDay = Math.max(1, Math.floor(dayNumber || 1));
  const cleanDest = (destinationName || 'your destination').trim();
  const targetStopName = pickPrimaryStopName(dayItems, cleanDay);

  const { weatherCode, windKmh, temperatureC, fetchedAt, source } = weather;
  const safeFetchedAt = fetchedAt || 'Cached offline';
  const safeSource = source || 'Cached weather snapshot';

  if (isRainWeatherCode(weatherCode)) {
    const tempPart =
      typeof temperatureC === 'number' && Number.isFinite(temperatureC)
        ? `${Math.round(temperatureC)}°C`
        : null;
    const windPart =
      typeof windKmh === 'number' && Number.isFinite(windKmh)
        ? `${Math.round(windKmh)} km/h wind`
        : null;
    const metrics = [tempPart, windPart].filter(Boolean).join(' · ');

    return {
      severity: 'rain',
      dayNumber: cleanDay,
      destinationName: cleanDest,
      headline: `Rain expected on Day ${cleanDay}. Consider indoor alternatives.`,
      detail: metrics
        ? `Cached forecast (${metrics}) indicates rain or showers in ${cleanDest}.`
        : `Cached forecast indicates rain or showers in ${cleanDest}.`,
      targetStopName,
      indoorSwapPrompt: `It's raining on Day ${cleanDay} in ${cleanDest}. Suggest 2 indoor alternatives for ${targetStopName}.`,
      cachedAt: safeFetchedAt,
      source: safeSource,
    };
  }

  if (isSnowWeatherCode(weatherCode)) {
    return {
      severity: 'snow',
      dayNumber: cleanDay,
      destinationName: cleanDest,
      headline: `Snow expected on Day ${cleanDay}. Consider indoor alternatives.`,
      detail: `Cached forecast indicates snowy conditions in ${cleanDest}.`,
      targetStopName,
      indoorSwapPrompt: `It's snowing on Day ${cleanDay} in ${cleanDest}. Suggest 2 indoor alternatives for ${targetStopName}.`,
      cachedAt: safeFetchedAt,
      source: safeSource,
    };
  }

  if (typeof windKmh === 'number' && Number.isFinite(windKmh) && windKmh >= HEAVY_WIND_KMH_THRESHOLD) {
    const roundedWind = Math.round(windKmh);
    return {
      severity: 'wind',
      dayNumber: cleanDay,
      destinationName: cleanDest,
      headline: `Heavy wind (${roundedWind} km/h) expected on Day ${cleanDay}. Consider indoor alternatives.`,
      detail: `Strong gusts in ${cleanDest} may affect outdoor viewpoints, boat routes, or mountain walks.`,
      targetStopName,
      indoorSwapPrompt: `Heavy wind (${roundedWind} km/h) is expected on Day ${cleanDay} in ${cleanDest}. Suggest 2 indoor alternatives for ${targetStopName}.`,
      cachedAt: safeFetchedAt,
      source: safeSource,
    };
  }

  if (
    typeof temperatureC === 'number' &&
    Number.isFinite(temperatureC) &&
    temperatureC >= EXTREME_HEAT_C_THRESHOLD
  ) {
    const roundedTemp = Math.round(temperatureC);
    return {
      severity: 'extreme_heat',
      dayNumber: cleanDay,
      destinationName: cleanDest,
      headline: `Extreme heat (${roundedTemp}°C) expected on Day ${cleanDay}. Consider indoor alternatives.`,
      detail: `High midday heat in ${cleanDest} — plan shaded museums, galleries, or air-conditioned stops.`,
      targetStopName,
      indoorSwapPrompt: `Extreme heat (${roundedTemp}°C) is expected on Day ${cleanDay} in ${cleanDest}. Suggest 2 indoor alternatives for ${targetStopName}.`,
      cachedAt: safeFetchedAt,
      source: safeSource,
    };
  }

  if (
    typeof temperatureC === 'number' &&
    Number.isFinite(temperatureC) &&
    temperatureC <= EXTREME_COLD_C_THRESHOLD
  ) {
    const roundedTemp = Math.round(temperatureC);
    return {
      severity: 'extreme_cold',
      dayNumber: cleanDay,
      destinationName: cleanDest,
      headline: `Freezing temperatures (${roundedTemp}°C) expected on Day ${cleanDay}. Consider indoor alternatives.`,
      detail: `Sub-zero conditions in ${cleanDest} — warm indoor cultural stops are recommended.`,
      targetStopName,
      indoorSwapPrompt: `Freezing temperatures (${roundedTemp}°C) are expected on Day ${cleanDay} in ${cleanDest}. Suggest 2 indoor alternatives for ${targetStopName}.`,
      cachedAt: safeFetchedAt,
      source: safeSource,
    };
  }

  return null;
}
