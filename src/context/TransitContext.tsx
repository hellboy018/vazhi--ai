import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeLiveBuses,
  INITIAL_OVERRIDES,
  LiveBus,
  SimOverrides,
} from '../simulation/maduraiTransit';

export type PortalView = 'passenger' | 'driver' | 'command';

interface TransitContextValue {
  activePortal: PortalView;
  setActivePortal: (portal: PortalView) => void;
  buses: LiveBus[];
  overrides: SimOverrides;
  simTimeSec: number;
  clockText: string;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  togglePause: () => void;
  setSpeedMultiplier: (speed: 1 | 2 | 5) => void;
  resetSimulation: () => void;
  delayVehicle: (busId: string) => void;
  breakdownVehicle: (busId: string) => void;
  restoreVehicle: (busId: string) => void;
  toggleDwellVehicle: (busId: string) => void;
  adjustOccupancy: (busId: string, delta: number) => void;
  syncDriverVehicle: (busId: string, operator: string) => void;
}

const STORAGE_KEY = 'vazhi_sim_state_v1';

function loadInitialOverrides(): SimOverrides {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_OVERRIDES;
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_OVERRIDES,
      ...parsed,
      occupancyByBus: parsed.occupancyByBus || {},
      operatorByBus: parsed.operatorByBus || {},
      delayedIds: Array.isArray(parsed.delayedIds) ? parsed.delayedIds : INITIAL_OVERRIDES.delayedIds,
      breakdownIds: Array.isArray(parsed.breakdownIds) ? parsed.breakdownIds : [],
      dwellingIds: Array.isArray(parsed.dwellingIds) ? parsed.dwellingIds : [],
    };
  } catch {
    return INITIAL_OVERRIDES;
  }
}

const TransitContext = createContext<TransitContextValue | null>(null);

export const TransitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePortal, setActivePortal] = useState<PortalView>('passenger');
  const [overrides, setOverrides] = useState<SimOverrides>(loadInitialOverrides);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const simTimeRef = useRef<number>(Date.now() / 1000);
  const lastFrameRef = useRef<number>(performance.now());
  const [simTimeSec, setSimTimeSec] = useState<number>(simTimeRef.current);
  const [clockText, setClockText] = useState<string>(() => new Date().toTimeString().slice(0, 8));

  const overridesRef = useRef(overrides);
  overridesRef.current = overrides;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
    } catch {
      // Ignore storage failures in sandboxed contexts
    }
  }, [overrides]);

  useEffect(() => {
    let rafId = 0;
    let lastUiUpdate = 0;

    const tick = (now: number) => {
      const dtSec = Math.min(0.25, Math.max(0, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const ov = overridesRef.current;
      if (!ov.paused) {
        simTimeRef.current += dtSec * ov.speedMultiplier;
      }

      // Throttle React state updates to ~20fps for crisp smoothness without excess renders
      if (now - lastUiUpdate >= 50) {
        lastUiUpdate = now;
        setSimTimeSec(simTimeRef.current);
        setClockText(new Date().toTimeString().slice(0, 8));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const buses = useMemo(() => computeLiveBuses(simTimeSec, overrides), [simTimeSec, overrides]);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => !prev);
  }, []);

  const togglePause = useCallback(() => {
    setOverrides((prev) => ({ ...prev, paused: !prev.paused }));
  }, []);

  const setSpeedMultiplier = useCallback((speed: 1 | 2 | 5) => {
    setOverrides((prev) => ({ ...prev, speedMultiplier: speed }));
  }, []);

  const resetSimulation = useCallback(() => {
    simTimeRef.current = Date.now() / 1000;
    setSimTimeSec(simTimeRef.current);
    setOverrides(INITIAL_OVERRIDES);
  }, []);

  const delayVehicle = useCallback((busId: string) => {
    setOverrides((prev) => ({
      ...prev,
      delayedIds: prev.delayedIds.includes(busId) ? prev.delayedIds : [...prev.delayedIds, busId],
    }));
  }, []);

  const breakdownVehicle = useCallback((busId: string) => {
    setOverrides((prev) => ({
      ...prev,
      breakdownIds: prev.breakdownIds.includes(busId) ? prev.breakdownIds : [...prev.breakdownIds, busId],
    }));
  }, []);

  const restoreVehicle = useCallback((busId: string) => {
    setOverrides((prev) => ({
      ...prev,
      delayedIds: prev.delayedIds.filter((id) => id !== busId),
      breakdownIds: prev.breakdownIds.filter((id) => id !== busId),
      dwellingIds: prev.dwellingIds.filter((id) => id !== busId),
    }));
  }, []);

  const toggleDwellVehicle = useCallback((busId: string) => {
    setOverrides((prev) => {
      const exists = prev.dwellingIds.includes(busId);
      return {
        ...prev,
        dwellingIds: exists
          ? prev.dwellingIds.filter((id) => id !== busId)
          : [...prev.dwellingIds, busId],
      };
    });
  }, []);

  const adjustOccupancy = useCallback((busId: string, delta: number) => {
    setOverrides((prev) => {
      const seedIdx = Math.max(0, parseInt(busId.replace(/\D/g, ''), 10) - 1);
      const fallback = 14 + ((seedIdx * 7) % 34);
      const current = prev.occupancyByBus[busId] ?? fallback;
      const next = Math.max(0, Math.min(50, current + delta));
      return {
        ...prev,
        occupancyByBus: { ...prev.occupancyByBus, [busId]: next },
      };
    });
  }, []);

  const syncDriverVehicle = useCallback((busId: string, operator: string) => {
    const cleanId = busId.trim().toUpperCase() || 'VZ-01';
    setOverrides((prev) => ({
      ...prev,
      driverVehicleId: cleanId,
      operatorByBus: { ...prev.operatorByBus, [cleanId]: operator },
    }));
  }, []);

  const value: TransitContextValue = {
    activePortal,
    setActivePortal,
    buses,
    overrides,
    simTimeSec,
    clockText,
    reducedMotion,
    toggleReducedMotion,
    togglePause,
    setSpeedMultiplier,
    resetSimulation,
    delayVehicle,
    breakdownVehicle,
    restoreVehicle,
    toggleDwellVehicle,
    adjustOccupancy,
    syncDriverVehicle,
  };

  return <TransitContext.Provider value={value}>{children}</TransitContext.Provider>;
};

export function useTransit(): TransitContextValue {
  const ctx = useContext(TransitContext);
  if (!ctx) throw new Error('useTransit must be used within a TransitProvider');
  return ctx;
}
