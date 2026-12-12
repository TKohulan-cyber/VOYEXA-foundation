import { useCallback, useEffect, useRef, useState } from 'react';
import {
  findNearbySavedPlaces,
  GeolocationPermissionState,
  isGeolocationSupported,
  NEAR_ME_PLACE_COOLDOWN_MS,
  NEAR_ME_RADIUS_METERS,
  NEAR_ME_THROTTLE_MS,
  persistNearMeAlertsEnabled,
  queryGeolocationPermissionState,
  readNearMeAlertsEnabled,
  selectNextNearMeAlert,
  shouldRunThrottledCheck,
} from '../lib/nearMeAlerts';
import { STEALTH_LOCATION_BLOCKED_NOTICE } from '../lib/stealthMode';
import { Place } from '../types/voyexa';

interface UseNearMeAlertsOptions {
  savedPlaces: Place[];
  forceDisabled?: boolean;
  onToast: (message: string) => void;
}

export interface UseNearMeAlertsState {
  enabled: boolean;
  permissionState: GeolocationPermissionState;
  isWatching: boolean;
  toggleNearMeAlerts: (nextEnabled: boolean) => void;
}

/**
 * On-device geofenced "Near Me" watcher using navigator.geolocation.watchPosition.
 * - Strictly 100% client-side ($0.00); coordinates are NEVER stored in React state,
 *   NEVER displayed in the UI, and NEVER uploaded to any server.
 * - Throttled to check at most once every 60 seconds to conserve battery.
 */
export function useNearMeAlerts({
  savedPlaces,
  forceDisabled = false,
  onToast,
}: UseNearMeAlertsOptions): UseNearMeAlertsState {
  const [enabled, setEnabled] = useState<boolean>(() =>
    !forceDisabled && isGeolocationSupported() ? readNearMeAlertsEnabled() : false
  );
  const [permissionState, setPermissionState] = useState<GeolocationPermissionState>(() =>
    isGeolocationSupported() ? 'prompt' : 'unsupported'
  );
  const [isWatching, setIsWatching] = useState(false);

  const savedPlacesRef = useRef<Place[]>(savedPlaces);
  savedPlacesRef.current = savedPlaces;

  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;

  const lastCheckAtRef = useRef<number | null>(null);
  const alertedPlaceAtRef = useRef<Record<string, number>>({});

  // Immediately stop Near Me alerts if Stealth Mode forces location off
  useEffect(() => {
    if (forceDisabled && enabled) {
      setEnabled(false);
      setIsWatching(false);
      persistNearMeAlertsEnabled(false);
    }
  }, [forceDisabled, enabled]);

  // Inspect existing permission status silently on mount
  useEffect(() => {
    let active = true;
    void queryGeolocationPermissionState().then((state) => {
      if (!active) return;
      setPermissionState(state);
      if (state === 'denied' || state === 'unsupported') {
        setEnabled(false);
        persistNearMeAlertsEnabled(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Run battery-friendly watchPosition while enabled and clean up strictly on disable/unmount
  useEffect(() => {
    if (forceDisabled || !enabled) {
      setIsWatching(false);
      return;
    }

    if (!isGeolocationSupported()) {
      setPermissionState('unsupported');
      setEnabled(false);
      persistNearMeAlertsEnabled(false);
      setIsWatching(false);
      return;
    }

    setIsWatching(true);

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setPermissionState('granted');
        const nowMs = Date.now();

        // Battery-saving 60-second check throttle
        if (!shouldRunThrottledCheck(lastCheckAtRef.current, nowMs, NEAR_ME_THROTTLE_MS)) {
          return;
        }
        lastCheckAtRef.current = nowMs;

        // Read coordinates ephemerally inside this callback only — never persisted or rendered
        const { latitude, longitude } = position.coords;
        const matches = findNearbySavedPlaces(
          latitude,
          longitude,
          savedPlacesRef.current,
          NEAR_ME_RADIUS_METERS
        );

        const nextAlert = selectNextNearMeAlert(
          matches,
          alertedPlaceAtRef.current,
          nowMs,
          NEAR_ME_PLACE_COOLDOWN_MS
        );

        if (nextAlert) {
          alertedPlaceAtRef.current[nextAlert.place.id] = nowMs;
          onToastRef.current(nextAlert.message);
        }
      },
      (error) => {
        // Error code 1 = PERMISSION_DENIED
        if (error && error.code === 1) {
          setPermissionState('denied');
          setEnabled(false);
          setIsWatching(false);
          persistNearMeAlertsEnabled(false);
          onToastRef.current(
            'Location permission was denied. You can re-enable Location Alerts anytime in your browser site settings.'
          );
        }
      },
      {
        enableHighAccuracy: false,
        maximumAge: NEAR_ME_THROTTLE_MS,
        timeout: 15_000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
      setIsWatching(false);
    };
  }, [enabled, forceDisabled]);

  const toggleNearMeAlerts = useCallback(
    (nextEnabled: boolean) => {
      if (nextEnabled && forceDisabled) {
        setEnabled(false);
        setIsWatching(false);
        onToastRef.current(STEALTH_LOCATION_BLOCKED_NOTICE);
        return;
      }

      if (!nextEnabled) {
        setEnabled(false);
        persistNearMeAlertsEnabled(false);
        lastCheckAtRef.current = null;
        onToastRef.current('Location Alerts paused. Your device location is no longer watched.');
        return;
      }

      if (!isGeolocationSupported()) {
        setPermissionState('unsupported');
        setEnabled(false);
        persistNearMeAlertsEnabled(false);
        onToastRef.current('Geolocation is not supported in this browser environment.');
        return;
      }

      lastCheckAtRef.current = null;
      persistNearMeAlertsEnabled(true);
      setEnabled(true);
      onToastRef.current(
        'Location Alerts enabled — checking saved places within 500m every 60s on your device.'
      );
    },
    [forceDisabled]
  );

  return {
    enabled: forceDisabled ? false : enabled,
    permissionState,
    isWatching: forceDisabled ? false : isWatching,
    toggleNearMeAlerts,
  };
}
