export interface Stop {
  id: string;
  name: string;
  x: number;
  y: number;
  hub?: boolean;
}

export interface RouteDef {
  id: string;
  name: string;
  color: string;
  stops: string[];
}

export type VehicleStatus = 'ACTIVE' | 'DELAYED' | 'DWELLING' | 'BREAKDOWN';

export type RoutePreference = 'fastest' | 'transfers' | 'accessible';

export interface LiveBus {
  id: string;
  routeId: string;
  operator: string;
  category: 'Low-Floor EV' | 'City Express';
  phase: number;
  speedFactor: number;
  status: VehicleStatus;
  occupancy: number;
  capacity: number;
  x: number;
  y: number;
  heading: number;
  nextStop: string;
  prevStop: string;
  progress: number;
  speedKmh: number;
  distToNextKm: number;
  etaNextMin: number;
}

export interface SimOverrides {
  paused: boolean;
  speedMultiplier: 1 | 2 | 5;
  delayedIds: string[];
  breakdownIds: string[];
  dwellingIds: string[];
  occupancyByBus: Record<string, number>;
  operatorByBus: Record<string, string>;
  driverVehicleId: string;
}

export interface JourneyRecommendation {
  bestBus: LiveBus;
  matchingRoute: RouteDef;
  fromStop: Stop;
  toStop: Stop;
  etaMin: number;
  stopCount: number;
  travelMin: number;
  transfers: number;
  instruction: string;
}

export const DEFAULT_DELAYED_IDS = ['VZ-05', 'VZ-14', 'VZ-22'];

export const STOPS: Stop[] = [
  { id: 'S01', name: 'Mattuthavani', x: 0.78, y: 0.22, hub: true },
  { id: 'S02', name: 'KK Nagar', x: 0.70, y: 0.30 },
  { id: 'S03', name: 'Anna Nagar', x: 0.64, y: 0.36 },
  { id: 'S04', name: 'Goripalayam', x: 0.52, y: 0.40, hub: true },
  { id: 'S05', name: 'Simmakkal', x: 0.46, y: 0.48 },
  { id: 'S06', name: 'Periyar', x: 0.42, y: 0.58, hub: true },
  { id: 'S07', name: 'Palanganatham', x: 0.32, y: 0.68 },
  { id: 'S08', name: 'Thiruparankundram', x: 0.22, y: 0.82, hub: true },
  { id: 'S09', name: 'Arapalayam', x: 0.30, y: 0.44, hub: true },
  { id: 'S10', name: 'Kalavasal', x: 0.24, y: 0.54 },
  { id: 'S11', name: 'Ellis Nagar', x: 0.36, y: 0.60 },
  { id: 'S12', name: 'Teppakulam', x: 0.66, y: 0.56, hub: true },
  { id: 'S13', name: 'Munichalai', x: 0.56, y: 0.54 },
  { id: 'S14', name: 'Nelpettai', x: 0.50, y: 0.50 },
  { id: 'S15', name: 'Sellur', x: 0.44, y: 0.32 },
  { id: 'S16', name: 'Bibikulam', x: 0.54, y: 0.26 },
  { id: 'S17', name: 'Tallakulam', x: 0.56, y: 0.34 },
  { id: 'S18', name: 'Alagar Kovil Rd', x: 0.60, y: 0.20 },
  { id: 'S19', name: 'K.Pudur', x: 0.68, y: 0.18 },
  { id: 'S20', name: 'Othakadai', x: 0.88, y: 0.14 },
  { id: 'S21', name: 'Vilangudi', x: 0.26, y: 0.28 },
  { id: 'S22', name: 'Fathima College', x: 0.34, y: 0.36 },
  { id: 'S23', name: 'Bypass Road', x: 0.20, y: 0.62 },
  { id: 'S24', name: 'Pasumalai', x: 0.26, y: 0.74 },
  { id: 'S25', name: 'Thirunagar', x: 0.16, y: 0.88 },
  { id: 'S26', name: 'Jaihindpuram', x: 0.40, y: 0.70 },
  { id: 'S27', name: 'Villapuram', x: 0.48, y: 0.76 },
  { id: 'S28', name: 'Avaniyapuram', x: 0.54, y: 0.86 },
  { id: 'S29', name: 'Vandalur Gate', x: 0.74, y: 0.66 },
  { id: 'S30', name: 'Viraganoor', x: 0.82, y: 0.60 },
  { id: 'S31', name: 'Uthangudi', x: 0.84, y: 0.26 },
  { id: 'S32', name: 'Iyer Bungalow', x: 0.58, y: 0.14 },
];

export const ROUTES: RouteDef[] = [
  { id: 'R1', name: 'Mattuthavani — Periyar Express', color: '#FFD165', stops: ['S01', 'S02', 'S03', 'S04', 'S05', 'S06'] },
  { id: 'R2', name: 'Arapalayam — Thiruparankundram', color: '#4AE176', stops: ['S09', 'S10', 'S11', 'S06', 'S07', 'S24', 'S08', 'S25'] },
  { id: 'R3', name: 'Mattuthavani — Teppakulam Ring', color: '#ADDDFF', stops: ['S01', 'S03', 'S12', 'S13', 'S14', 'S05', 'S04', 'S17', 'S01'] },
  { id: 'R4', name: 'Periyar — Avaniyapuram', color: '#EAB308', stops: ['S06', 'S26', 'S27', 'S28'] },
  { id: 'R5', name: 'Sellur — Iyer Bungalow', color: '#4AE176', stops: ['S06', 'S05', 'S15', 'S16', 'S18', 'S32'] },
  { id: 'R6', name: 'Vilangudi — Arapalayam', color: '#ADDDFF', stops: ['S21', 'S22', 'S09', 'S10', 'S23'] },
  { id: 'R7', name: 'Othakadai — Mattuthavani', color: '#FFD165', stops: ['S20', 'S31', 'S01', 'S19', 'S18'] },
  { id: 'R8', name: 'Teppakulam — Viraganoor', color: '#4AE176', stops: ['S12', 'S29', 'S30'] },
  { id: 'R9', name: 'Goripalayam — Bypass', color: '#ADDDFF', stops: ['S04', 'S09', 'S10', 'S23', 'S07'] },
  { id: 'R10', name: 'Cross-City Rapid', color: '#FFD165', stops: ['S01', 'S04', 'S06', 'S07', 'S08'] },
];

export const OPERATORS = ['TNSTC Madurai', 'Vazhi Metro Shuttle', 'Pandian Express', 'Vaigai Transit'];

export const STOP_MAP: Record<string, Stop> = Object.fromEntries(STOPS.map((s) => [s.id, s]));
export const ROUTE_MAP: Record<string, RouteDef> = Object.fromEntries(ROUTES.map((r) => [r.id, r]));

interface BusSeed {
  id: string;
  routeId: string;
  operator: string;
  category: 'Low-Floor EV' | 'City Express';
  phase: number;
  baseSpeedFactor: number;
  defaultOccupancy: number;
}

export const BUS_SEEDS: BusSeed[] = Array.from({ length: 25 }, (_, i) => {
  const route = ROUTES[i % ROUTES.length];
  return {
    id: `VZ-${String(i + 1).padStart(2, '0')}`,
    routeId: route.id,
    operator: OPERATORS[i % OPERATORS.length],
    category: i % 5 === 0 ? 'Low-Floor EV' : 'City Express',
    phase: (i * 0.137) % 1,
    baseSpeedFactor: 0.85 + (i % 4) * 0.12,
    defaultOccupancy: 14 + ((i * 7) % 34),
  };
});

export const INITIAL_OVERRIDES: SimOverrides = {
  paused: false,
  speedMultiplier: 1,
  delayedIds: [...DEFAULT_DELAYED_IDS],
  breakdownIds: [],
  dwellingIds: [],
  occupancyByBus: {},
  operatorByBus: {},
  driverVehicleId: 'VZ-01',
};

export function computeLiveBuses(simSec: number, overrides: SimOverrides): LiveBus[] {
  const cycleDuration = 95;
  return BUS_SEEDS.map((seed, idx) => {
    let status: VehicleStatus = 'ACTIVE';
    if (overrides.breakdownIds.includes(seed.id)) {
      status = 'BREAKDOWN';
    } else if (overrides.delayedIds.includes(seed.id)) {
      status = 'DELAYED';
    } else if (overrides.dwellingIds.includes(seed.id)) {
      status = 'DWELLING';
    }

    const effectiveSpeed = status === 'DELAYED' ? 0.55 : seed.baseSpeedFactor;
    const route = ROUTE_MAP[seed.routeId];
    const pts = route.stops;
    const totalSegs = pts.length - 1;

    const t =
      status === 'BREAKDOWN' || status === 'DWELLING'
        ? ((simSec / cycleDuration) * 0.0001 + seed.phase) % 1
        : ((simSec / cycleDuration) * effectiveSpeed + seed.phase) % 1;

    const scaled = t * totalSegs;
    const segIdx = Math.min(Math.floor(scaled), totalSegs - 1);
    const segFrac = scaled - segIdx;

    const a = STOP_MAP[pts[segIdx]];
    const b = STOP_MAP[pts[segIdx + 1]];

    const x = a.x + (b.x - a.x) * segFrac;
    const y = a.y + (b.y - a.y) * segFrac;
    const heading = Math.atan2(b.y - a.y, b.x - a.x);

    const speedKmh =
      status === 'BREAKDOWN' || status === 'DWELLING'
        ? 0
        : Math.max(10, Math.round(28 * effectiveSpeed + Math.sin(simSec + idx) * 4));

    const distToNextKm = Number((0.4 + (1 - segFrac) * 1.4).toFixed(1));
    const etaNextMin = status === 'BREAKDOWN' ? 0 : Math.max(1, Math.round(distToNextKm * 2.5));

    return {
      id: seed.id,
      routeId: seed.routeId,
      operator: overrides.operatorByBus[seed.id] || seed.operator,
      category: seed.category,
      phase: seed.phase,
      speedFactor: effectiveSpeed,
      status,
      occupancy: overrides.occupancyByBus[seed.id] ?? seed.defaultOccupancy,
      capacity: 50,
      x,
      y,
      heading,
      prevStop: a.name,
      nextStop: b.name,
      progress: t,
      speedKmh,
      distToNextKm,
      etaNextMin,
    };
  });
}

export function findJourneyRecommendation(
  fromId: string,
  toId: string,
  pref: RoutePreference,
  liveBuses: LiveBus[]
): JourneyRecommendation {
  const fromStop = STOP_MAP[fromId] || STOPS[0];
  const toStop = STOP_MAP[toId] || STOPS[5];

  // Find direct forward routes first, then reverse-compatible routes, then transfer routes
  const forwardRoutes = ROUTES.filter((r) => {
    const i1 = r.stops.indexOf(fromId);
    const i2 = r.stops.indexOf(toId);
    return i1 !== -1 && i2 !== -1 && i1 < i2;
  });

  const anyDirectionRoutes = ROUTES.filter((r) => {
    return r.stops.includes(fromId) && r.stops.includes(toId);
  });

  let matchingRoute = forwardRoutes[0] || anyDirectionRoutes[0];
  let transfers = 0;

  if (!matchingRoute) {
    matchingRoute = ROUTES.find((r) => r.stops.includes(fromId)) || ROUTES[0];
    transfers = fromId === toId ? 0 : 1;
  }

  // If preference is fastest and there are multiple direct routes, pick fewest stops
  if (pref === 'fastest' && forwardRoutes.length > 1) {
    matchingRoute = [...forwardRoutes].sort((a, b) => {
      const spanA = Math.abs(a.stops.indexOf(toId) - a.stops.indexOf(fromId));
      const spanB = Math.abs(b.stops.indexOf(toId) - b.stops.indexOf(fromId));
      return spanA - spanB;
    })[0];
  }

  let candidates = liveBuses.filter((b) => b.routeId === matchingRoute.id && b.status !== 'BREAKDOWN');
  if (candidates.length === 0) {
    candidates = liveBuses.filter((b) => b.status !== 'BREAKDOWN');
  }
  if (candidates.length === 0) {
    candidates = liveBuses;
  }

  let bestBus = candidates[0];
  if (pref === 'accessible') {
    const evBus = candidates.find((b) => b.category === 'Low-Floor EV');
    if (evBus) bestBus = evBus;
  } else {
    // Pick bus closest to fromStop
    bestBus = [...candidates].sort((a, b) => {
      const da = Math.hypot(a.x - fromStop.x, a.y - fromStop.y);
      const db = Math.hypot(b.x - fromStop.x, b.y - fromStop.y);
      return da - db;
    })[0];
  }

  const distToBoard = Math.hypot(bestBus.x - fromStop.x, bestBus.y - fromStop.y);
  const etaMin = Math.max(1, Math.round(distToBoard * 28));
  const i1 = matchingRoute.stops.indexOf(fromId);
  const i2 = matchingRoute.stops.indexOf(toId);
  const stopCount = fromId === toId ? 0 : i1 !== -1 && i2 !== -1 ? Math.max(1, Math.abs(i2 - i1)) : 5;
  const travelMin = stopCount * 3 + transfers * 5;

  const accessibilityNote = pref === 'accessible' && bestBus.category === 'Low-Floor EV' ? ' · Low-Floor EV' : '';
  const instruction = `Simulated Bus ${bestBus.id} (${bestBus.operator}${accessibilityNote}) is ${etaMin} min from ${fromStop.name}, heading toward ${toStop.name} (${transfers === 0 ? 'direct' : '1 transfer via Goripalayam'}).`;

  return {
    bestBus,
    matchingRoute,
    fromStop,
    toStop,
    etaMin,
    stopCount,
    travelMin,
    transfers,
    instruction,
  };
}
