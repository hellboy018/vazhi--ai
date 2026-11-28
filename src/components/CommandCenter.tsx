import React, { useMemo, useState } from 'react';
import { useTransit } from '../context/TransitContext';
import { ROUTES } from '../simulation/maduraiTransit';
import { CityMapCanvas } from './CityMapCanvas';

type CommandTab = 'fleet' | 'incidents' | 'routes';

export const CommandCenter: React.FC = () => {
  const {
    setActivePortal,
    buses,
    overrides,
    togglePause,
    setSpeedMultiplier,
    resetSimulation,
    delayVehicle,
    breakdownVehicle,
    restoreVehicle,
  } = useTransit();

  const [activeTab, setActiveTab] = useState<CommandTab>('fleet');
  const [selectedBusId, setSelectedBusId] = useState<string>('VZ-01');
  const [highlightedRouteId, setHighlightedRouteId] = useState<string>('R1');
  const [cmdInput, setCmdInput] = useState<string>('');
  const [cmdOutput, setCmdOutput] = useState<string>(
    'System ready. 25 simulated vehicles streaming telemetry.'
  );

  const metrics = useMemo(() => {
    let active = 0;
    let delayed = 0;
    let down = 0;
    let occSum = 0;
    buses.forEach((b) => {
      if (b.status === 'BREAKDOWN') {
        down++;
      } else if (b.status === 'DELAYED') {
        delayed++;
        active++;
      } else {
        active++;
      }
      occSum += (b.occupancy / b.capacity) * 100;
    });
    return {
      total: buses.length,
      active,
      delayed,
      down,
      avgOcc: Math.round(occSum / buses.length),
    };
  }, [buses]);

  const flaggedBuses = useMemo(
    () => buses.filter((b) => b.status !== 'ACTIVE'),
    [buses]
  );

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = cmdInput.trim().toLowerCase();
    if (!q) return;

    if (q.includes('delayed')) {
      const d = buses.filter((b) => b.status === 'DELAYED');
      setCmdOutput(
        d.length
          ? `DELAYED (${d.length}): ${d.map((b) => `${b.id} (${b.routeId})`).join(', ')}`
          : 'No delayed vehicles.'
      );
    } else if (q.includes('breakdown') || q.includes('incident') || q.includes('down')) {
      const bd = buses.filter((b) => b.status === 'BREAKDOWN');
      setCmdOutput(
        bd.length
          ? `BREAKDOWNS (${bd.length}): ${bd.map((b) => `${b.id} (${b.routeId} near ${b.nextStop})`).join(', ')}`
          : 'No active vehicle breakdowns.'
      );
    } else if (/route\s*(\d+)|\br(\d+)\b/.test(q)) {
      const match = q.match(/route\s*(\d+)|\br(\d+)\b/);
      const num = match?.[1] || match?.[2] || '1';
      const rid = `R${num}`;
      const matched = buses.filter((b) => b.routeId === rid);
      if (matched.length) {
        setHighlightedRouteId(rid);
        setCmdOutput(
          `ROUTE ${rid} (${matched.length} buses): ${matched.map((b) => `${b.id} [${b.status}]`).join(', ')}`
        );
      } else {
        setCmdOutput(`No buses found on route ${rid}. Valid corridors: R1–R10.`);
      }
    } else if (/vz-\d+/.test(q)) {
      const match = q.match(/vz-(\d+)/);
      const id = `VZ-${String(parseInt(match?.[1] || '1', 10)).padStart(2, '0')}`;
      const found = buses.find((b) => b.id === id);
      if (found) {
        setSelectedBusId(found.id);
        setHighlightedRouteId(found.routeId);
        setCmdOutput(
          `${found.id} · Route ${found.routeId} [${found.status}] · Next: ${found.nextStop} · Speed ${found.speedKmh} km/h · Occ ${found.occupancy}/${found.capacity}`
        );
      } else {
        setCmdOutput(`Vehicle ${id} not found in fleet.`);
      }
    } else {
      setCmdOutput(
        `OPERATING: ${metrics.active}/${metrics.total} simulated vehicles active across 10 routes (${metrics.delayed} delayed, ${metrics.down} down).`
      );
    }
  };

  return (
    <div className="min-h-screen w-full bg-surface-container-lowest flex flex-col">
      {/* COMMAND CENTER TOP BAR */}
      <header className="bg-surface-container-low border-b border-outline-variant px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-sm bg-primary text-on-primary flex items-center justify-center shrink-0">
            <span
              className="material-symbols-outlined text-[20px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              radar
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-headline text-[18px] leading-[24px] font-bold text-on-surface whitespace-nowrap">
                VAZHIAI COMMAND CENTER
              </h1>
              <span className="px-2 py-0.5 rounded-sm bg-surface-container-high border border-secondary/40 text-secondary font-mono text-[11px] whitespace-nowrap">
                SIMULATION ENGINE
              </span>
            </div>
            <p className="font-mono text-[11px] text-outline">
              AUTHORITY OPERATIONS · MADURAI TRANSIT NETWORK
            </p>
          </div>
        </div>

        <nav aria-label="Portal Navigation" className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePortal('passenger')}
            className="px-3 py-1 rounded-sm bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary hover:text-on-surface font-body text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Passenger World
          </button>
          <button
            type="button"
            onClick={() => setActivePortal('driver')}
            className="px-3 py-1 rounded-sm bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary hover:text-on-surface font-body text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Driver Console
          </button>
          <button
            type="button"
            onClick={() => setActivePortal('command')}
            className="px-3 py-1 rounded-sm bg-primary text-on-primary font-body text-[13px] font-semibold whitespace-nowrap shrink-0"
          >
            Command Center
          </button>
        </nav>

        {/* SIMULATION ENGINE CONTROLS */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={togglePause}
            className="px-3 py-1.5 rounded-sm bg-primary text-on-primary hover:bg-primary-container font-mono text-[11px] font-semibold whitespace-nowrap"
          >
            {overrides.paused ? 'RESUME SIM' : 'PAUSE SIM'}
          </button>
          <select
            value={overrides.speedMultiplier}
            onChange={(e) => setSpeedMultiplier(Number(e.target.value) as 1 | 2 | 5)}
            aria-label="Simulation Speed"
            className="rounded-sm bg-surface-container-lowest border border-outline-variant px-2 py-1.5 font-mono text-[11px] text-on-surface focus:border-primary focus:outline-none"
          >
            <option value={1}>1x REALTIME</option>
            <option value={2}>2x FAST</option>
            <option value={5}>5x ACCEL</option>
          </select>
          <button
            type="button"
            onClick={resetSimulation}
            className="px-3 py-1.5 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-mono text-[11px] text-on-surface whitespace-nowrap"
          >
            RESET
          </button>
        </div>
      </header>

      {/* FLEET TELEMETRY STRIP */}
      <section
        aria-label="Fleet KPIs"
        className="grid grid-cols-2 md:grid-cols-5 border-b border-outline-variant bg-surface-container-low"
      >
        <div className="p-4 border-r border-outline-variant">
          <span className="block font-mono text-[11px] text-outline">TOTAL FLEET (SIM)</span>
          <span className="font-mono text-[28px] leading-[34px] font-bold text-on-surface tabular-nums">
            {metrics.total}
          </span>
        </div>
        <div className="p-4 border-r border-outline-variant">
          <span className="block font-mono text-[11px] text-outline">ACTIVE ON ROUTE</span>
          <span className="font-mono text-[28px] leading-[34px] font-bold text-secondary tabular-nums">
            {metrics.active}
          </span>
        </div>
        <div className="p-4 border-r border-outline-variant">
          <span className="block font-mono text-[11px] text-outline">DELAYED</span>
          <span className="font-mono text-[28px] leading-[34px] font-bold text-primary tabular-nums">
            {metrics.delayed}
          </span>
        </div>
        <div className="p-4 border-r border-outline-variant">
          <span className="block font-mono text-[11px] text-outline">INCIDENTS / DOWN</span>
          <span className="font-mono text-[28px] leading-[34px] font-bold text-error tabular-nums">
            {metrics.down}
          </span>
        </div>
        <div className="p-4 col-span-2 md:col-span-1">
          <span className="block font-mono text-[11px] text-outline">AVG OCCUPANCY</span>
          <span className="font-mono text-[28px] leading-[34px] font-bold text-tertiary tabular-nums">
            {metrics.avgOcc}%
          </span>
        </div>
      </section>

      {/* MAIN OPERATIONS GRID */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        {/* LEFT: LIVE OPERATIONS MAP + COMMAND INTERFACE */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative rounded bg-surface-container-low border border-outline-variant overflow-hidden min-h-[460px] flex-1">
            <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-sm bg-surface-container-lowest/90 border border-outline-variant font-mono text-[11px] text-primary">
              LIVE NETWORK TWIN · 10 ROUTES · 32 STOPS
            </div>
            <CityMapCanvas
              buses={buses}
              selectedBusId={selectedBusId}
              highlightedRouteId={highlightedRouteId}
              filterMode="all"
              compact
              onSelectBus={(bus) => {
                setSelectedBusId(bus.id);
                setHighlightedRouteId(bus.routeId);
                setCmdOutput(
                  `SELECTED ${bus.id} · Route ${bus.routeId} [${bus.status}] · Next: ${bus.nextStop} · Occ ${bus.occupancy}/${bus.capacity}`
                );
              }}
            />
          </div>

          {/* OFFICIAL VOICE / TEXT COMMAND INTERFACE */}
          <article className="rounded bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-primary">
                AUTHORITY COMMAND INTERFACE
              </span>
              <span className="font-mono text-[11px] text-outline">
                QUERIES ACTUAL SIM STATE
              </span>
            </div>
            <form onSubmit={handleCommandSubmit} className="flex gap-2">
              <input
                type="text"
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                placeholder='Try: "Show all delayed buses", "How many vehicles are operating?", "Show buses on route 4"'
                className="flex-1 rounded-sm bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-[13px] text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-container font-body text-[13px] font-semibold"
              >
                Execute
              </button>
            </form>
            <div className="p-2.5 rounded-sm bg-surface-container-lowest border border-outline-variant font-mono text-[13px] text-secondary">
              {cmdOutput}
            </div>
          </article>
        </section>

        {/* RIGHT: FLEET, ROUTES & INCIDENT MANAGEMENT */}
        <section className="lg:col-span-5 flex flex-col gap-3">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Command Views"
            className="inline-flex rounded-sm bg-surface-container-low border border-outline-variant p-1 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'fleet'}
              onClick={() => setActiveTab('fleet')}
              className={`flex-1 py-1.5 rounded-sm font-body text-[13px] font-semibold transition-colors ${
                activeTab === 'fleet'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Fleet ({buses.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'incidents'}
              onClick={() => setActiveTab('incidents')}
              className={`flex-1 py-1.5 rounded-sm font-body text-[13px] font-semibold transition-colors ${
                activeTab === 'incidents'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Incidents ({flaggedBuses.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'routes'}
              onClick={() => setActiveTab('routes')}
              className={`flex-1 py-1.5 rounded-sm font-body text-[13px] font-semibold transition-colors ${
                activeTab === 'routes'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Routes ({ROUTES.length})
            </button>
          </div>

          {/* Panel: Fleet */}
          {activeTab === 'fleet' && (
            <div className="rounded bg-surface-container-low border border-outline-variant p-3 flex flex-col gap-2 max-h-[560px] overflow-y-auto">
              <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant">
                <span className="font-mono text-[11px] text-outline">
                  CLICK VEHICLE TO SIMULATE DELAY / BREAKDOWN
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {buses.map((b) => {
                  const statusCls =
                    b.status === 'BREAKDOWN'
                      ? 'text-error'
                      : b.status === 'DELAYED'
                        ? 'text-primary'
                        : b.status === 'DWELLING'
                          ? 'text-tertiary'
                          : 'text-secondary';
                  const isSel = b.id === selectedBusId;
                  return (
                    <div
                      key={b.id}
                      onClick={() => {
                        setSelectedBusId(b.id);
                        setHighlightedRouteId(b.routeId);
                      }}
                      className={`p-2 rounded-sm bg-surface-container-lowest border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isSel
                          ? 'border-primary/70'
                          : 'border-outline-variant hover:border-outline'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[13px] text-on-surface">{b.id}</span>
                        <span className="font-mono text-[11px] text-outline ml-2 tabular-nums">
                          {b.routeId} · {b.occupancy}/50
                        </span>
                      </div>
                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className={`font-mono text-[11px] ${statusCls} mr-1.5`}>
                          {b.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => delayVehicle(b.id)}
                          className="px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant font-mono text-[11px] text-primary hover:border-primary"
                        >
                          Delay
                        </button>
                        <button
                          type="button"
                          onClick={() => breakdownVehicle(b.id)}
                          className="px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant font-mono text-[11px] text-error hover:border-error"
                        >
                          Down
                        </button>
                        <button
                          type="button"
                          onClick={() => restoreVehicle(b.id)}
                          className="px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant font-mono text-[11px] text-secondary hover:border-secondary"
                        >
                          Restore
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Panel: Incidents */}
          {activeTab === 'incidents' && (
            <div className="rounded bg-surface-container-low border border-outline-variant p-3 flex flex-col gap-2 max-h-[560px] overflow-y-auto">
              <span className="font-mono text-[11px] text-error">
                ACTIVE INCIDENTS &amp; DISRUPTIONS
              </span>
              {flaggedBuses.length === 0 ? (
                <p className="font-body text-[13px] text-outline py-4">
                  No active incidents in simulation.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {flaggedBuses.map((b) => (
                    <div
                      key={b.id}
                      className="p-2.5 rounded-sm bg-surface-container-lowest border border-error/40 flex items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-mono text-[11px] text-error">
                          {b.status} · {b.id}
                        </span>
                        <p className="font-body text-[13px] text-on-surface-variant">
                          Route {b.routeId} near {b.nextStop}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => restoreVehicle(b.id)}
                        className="px-2.5 py-1 rounded-sm bg-secondary text-on-secondary hover:bg-secondary-container font-mono text-[11px] font-semibold"
                      >
                        RESOLVE
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Panel: Routes */}
          {activeTab === 'routes' && (
            <div className="rounded bg-surface-container-low border border-outline-variant p-3 flex flex-col gap-2 max-h-[560px] overflow-y-auto">
              <span className="font-mono text-[11px] text-primary">CORRIDOR PERFORMANCE</span>
              <div className="flex flex-col gap-1.5">
                {ROUTES.map((r) => {
                  const cnt = buses.filter((b) => b.routeId === r.id).length;
                  const isHi = highlightedRouteId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setHighlightedRouteId(r.id)}
                      className={`p-2.5 rounded-sm bg-surface-container-lowest border flex items-center justify-between text-left transition-colors ${
                        isHi
                          ? 'border-primary/70'
                          : 'border-outline-variant hover:border-outline'
                      }`}
                    >
                      <div>
                        <span className="font-mono text-[11px] text-primary">{r.id}</span>
                        <span className="font-body text-[13px] text-on-surface ml-2">
                          {r.name}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-secondary tabular-nums whitespace-nowrap">
                        {cnt} BUSES
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
