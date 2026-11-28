import React, { useMemo, useState } from 'react';
import { useTransit } from '../context/TransitContext';
import { ROUTE_MAP } from '../simulation/maduraiTransit';

export const DriverConsole: React.FC = () => {
  const {
    setActivePortal,
    buses,
    overrides,
    adjustOccupancy,
    toggleDwellVehicle,
    delayVehicle,
    breakdownVehicle,
    restoreVehicle,
    syncDriverVehicle,
  } = useTransit();

  const vehicle = useMemo(() => {
    return buses.find((b) => b.id === overrides.driverVehicleId) || buses[0];
  }, [buses, overrides.driverVehicleId]);

  const route = ROUTE_MAP[vehicle.routeId];
  const isDwelling = overrides.dwellingIds.includes(vehicle.id);
  const isBreakdown = overrides.breakdownIds.includes(vehicle.id);

  const [operatorInput, setOperatorInput] = useState<string>('TNSTC (Govt)');
  const [vehicleIdInput, setVehicleIdInput] = useState<string>(overrides.driverVehicleId);
  const [showConfirmBreakdown, setShowConfirmBreakdown] = useState<boolean>(false);
  const [voiceStatus, setVoiceStatus] = useState<'READY' | 'LISTENING' | 'SPEAKING'>('READY');
  const [voiceReply, setVoiceReply] = useState<string>(
    `Next stop is ${vehicle.nextStop} in ${vehicle.etaNextMin} minutes. Corridor is clear.`
  );

  const speakDriver = (msg: string) => {
    setVoiceReply(msg);
    setVoiceStatus('SPEAKING');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(msg);
        utter.lang = 'en-IN';
        utter.onend = () => setVoiceStatus('READY');
        utter.onerror = () => setVoiceStatus('READY');
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Fallback timer below
      }
    }
    window.setTimeout(() => setVoiceStatus('READY'), 1200);
  };

  const handleDriverVoiceButton = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'en-IN';
        setVoiceStatus('LISTENING');
        rec.onresult = (ev) => {
          const transcript = (ev.results?.[0]?.[0]?.transcript || '').toLowerCase();
          if (transcript.includes('control')) {
            speakDriver(`Control room notified of status for simulated vehicle ${vehicle.id}.`);
          } else {
            speakDriver(
              `Next stop is ${vehicle.nextStop} in ${vehicle.etaNextMin} minutes, ${vehicle.occupancy} passengers aboard.`
            );
          }
        };
        rec.onerror = () => setVoiceStatus('READY');
        rec.start();
        return;
      } catch {
        // Fallback below
      }
    }
    speakDriver(
      `Next stop is ${vehicle.nextStop}, ${vehicle.occupancy} passengers aboard.`
    );
  };

  const statusPillClass =
    vehicle.status === 'BREAKDOWN'
      ? 'bg-error text-on-error'
      : vehicle.status === 'DELAYED'
        ? 'bg-primary text-on-primary'
        : vehicle.status === 'DWELLING'
          ? 'bg-tertiary text-on-tertiary'
          : 'bg-secondary text-on-secondary';

  const progressPct = Math.round(vehicle.progress * 100);

  return (
    <div className="min-h-screen w-full bg-surface flex justify-center">
      <div className="min-h-screen w-full max-w-md bg-surface-container-lowest border-x border-outline-variant flex flex-col">
        {/* MOBILE DRIVER HEADER */}
        <header className="bg-surface-container-low border-b border-outline-variant px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-sm bg-primary text-on-primary flex items-center justify-center shrink-0">
              <span
                className="material-symbols-outlined text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                directions_bus
              </span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-headline text-[15px] font-semibold text-on-surface whitespace-nowrap">
                  VAZHIAI DRIVER
                </span>
                <span className="px-1.5 py-0.5 rounded-sm bg-surface-container-high border border-secondary/40 text-secondary font-mono text-[10px] whitespace-nowrap">
                  SIMULATED
                </span>
              </div>
              <p className="font-mono text-[11px] text-outline">
                SHIFT #MDU-402 · {vehicle.operator}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePortal('passenger')}
            className="px-2.5 py-1 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-mono text-[11px] text-on-surface-variant hover:text-on-surface transition-colors whitespace-nowrap"
          >
            PASSENGER
          </button>
        </header>

        {/* MAIN MOBILE CONSOLE */}
        <main className="flex-1 p-4 flex flex-col gap-4">
          {/* SAFETY NOTICE */}
          <div className="px-3 py-2 rounded-sm bg-surface-container border border-outline-variant flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary shrink-0" aria-hidden="true">
              shield
            </span>
            <p className="font-body text-[13px] text-on-surface-variant">
              Use hands-free Vazhi Voice while the vehicle is in motion.
            </p>
          </div>

          {/* ASSIGNED VEHICLE TELEMETRY */}
          <section
            aria-label="Active Assignment"
            className="rounded bg-surface-container-low border border-primary/50 p-4 flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] tracking-[0.5px] text-primary">
                  ASSIGNED VEHICLE · DEMO
                </span>
                <h1 className="font-headline text-[28px] leading-[32px] font-bold text-on-surface mt-0.5">
                  {vehicle.id} · {vehicle.routeId}
                </h1>
                <p className="font-body text-[13px] text-on-surface-variant">{route?.name}</p>
              </div>
              <span
                className={`px-2 py-1 rounded-sm font-mono text-[11px] font-semibold whitespace-nowrap ${statusPillClass}`}
              >
                {vehicle.status}
              </span>
            </div>

            {/* Next Stop Focal Box */}
            <div className="p-3 rounded-sm bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-2">
              <div>
                <span className="block font-mono text-[11px] text-outline">NEXT STOP</span>
                <span className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
                  {vehicle.nextStop}
                </span>
              </div>
              <div className="text-right">
                <span className="block font-mono text-[11px] text-outline">DIST / ETA</span>
                <span className="font-mono text-[18px] text-primary tabular-nums">
                  {vehicle.distToNextKm.toFixed(1)} km · {vehicle.etaNextMin}m
                </span>
              </div>
            </div>

            {/* Route Progress Bar */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-[11px] text-outline">CORRIDOR PROGRESS</span>
                <span className="font-mono text-[11px] text-secondary tabular-nums">
                  {progressPct}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                <div
                  className="h-full bg-secondary transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </section>

          {/* PASSENGER OCCUPANCY & DWELL CONTROLS */}
          <section
            aria-label="Occupancy Controls"
            className="rounded bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-[11px] text-outline">PASSENGER OCCUPANCY</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="font-mono text-[28px] leading-[34px] font-bold text-on-surface tabular-nums">
                    {vehicle.occupancy}
                  </span>
                  <span className="font-mono text-[13px] text-outline">/ 50 SEATS</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustOccupancy(vehicle.id, -1)}
                  aria-label="Passenger alighted"
                  className="w-12 h-12 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-mono text-[18px] text-on-surface active:scale-95 transition-transform"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => adjustOccupancy(vehicle.id, 1)}
                  aria-label="Passenger boarded"
                  className="w-12 h-12 rounded-sm bg-primary text-on-primary hover:bg-primary-container font-mono text-[18px] font-semibold active:scale-95 transition-transform"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => toggleDwellVehicle(vehicle.id)}
                className={`py-3 rounded-sm border font-body text-[13px] font-semibold transition-colors ${
                  isDwelling
                    ? 'bg-tertiary text-on-tertiary border-tertiary'
                    : 'bg-surface-container border-outline-variant hover:border-primary text-on-surface'
                }`}
              >
                {isDwelling ? 'Resume Route' : 'Dwell at Stop'}
              </button>
              <button
                type="button"
                onClick={() => {
                  delayVehicle(vehicle.id);
                  setVoiceReply(
                    `Simulated delay logged for ${vehicle.id} and broadcast to Command Center.`
                  );
                }}
                className="py-3 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-body text-[13px] font-semibold text-primary transition-colors"
              >
                Report +5m Delay
              </button>
            </div>
          </section>

          {/* DRIVER VOICE ASSISTANT (HANDS-FREE) */}
          <section
            aria-label="Driver Voice Assistant"
            className="rounded bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-primary">VAZHI DRIVER VOICE</span>
              <span className="font-mono text-[11px] text-outline">{voiceStatus}</span>
            </div>
            <button
              type="button"
              onClick={handleDriverVoiceButton}
              className="w-full py-4 rounded-sm bg-primary text-on-primary hover:bg-primary-container flex items-center justify-center gap-2 font-headline text-[18px] font-semibold active:scale-[0.98] transition-transform duration-150"
            >
              <span
                className="material-symbols-outlined text-[24px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                mic
              </span>
              <span>Tap to Speak to Vazhi</span>
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => speakDriver(`Next stop is ${vehicle.nextStop}.`)}
                className="py-2 px-2 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-mono text-[11px] text-on-surface-variant"
              >
                &ldquo;Next stop?&rdquo;
              </button>
              <button
                type="button"
                onClick={() =>
                  speakDriver(`Control room notified of status for simulated vehicle ${vehicle.id}.`)
                }
                className="py-2 px-2 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-mono text-[11px] text-on-surface-variant"
              >
                &ldquo;Control room&rdquo;
              </button>
            </div>
            <p className="font-body text-[13px] text-on-surface-variant bg-surface-container-lowest p-2.5 rounded-sm border border-outline-variant">
              {voiceReply}
            </p>
          </section>

          {/* DEMO VEHICLE REGISTRATION & INCIDENT */}
          <section
            aria-label="Registration and Incidents"
            className="rounded bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-3"
          >
            <h2 className="font-headline text-[15px] font-semibold text-on-surface">
              Demo Vehicle &amp; Incident Control
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const targetId = vehicleIdInput.trim().toUpperCase() || 'VZ-01';
                syncDriverVehicle(targetId, operatorInput);
                setVoiceReply(`Demo vehicle ${targetId} (${operatorInput}) synced to simulation.`);
              }}
              className="flex flex-col gap-2"
            >
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="font-mono text-[11px] text-outline">OPERATOR</span>
                  <select
                    value={operatorInput}
                    onChange={(e) => setOperatorInput(e.target.value)}
                    className="rounded-sm bg-surface-container-lowest border border-outline-variant px-2 py-1.5 font-body text-[13px] text-on-surface focus:border-primary focus:outline-none"
                  >
                    <option value="TNSTC (Govt)">TNSTC (Govt)</option>
                    <option value="Pandian Express">Pandian Express</option>
                    <option value="Vazhi Metro">Vazhi Metro</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-mono text-[11px] text-outline">VEHICLE ID</span>
                  <input
                    type="text"
                    value={vehicleIdInput}
                    onChange={(e) => setVehicleIdInput(e.target.value)}
                    placeholder="VZ-01 .. VZ-25"
                    className="rounded-sm bg-surface-container-lowest border border-outline-variant px-2 py-1.5 font-mono text-[13px] text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-sm bg-surface-container-high border border-outline-variant hover:border-primary font-body text-[13px] font-semibold text-on-surface transition-colors"
              >
                Sync Demo Vehicle to Simulation
              </button>
            </form>

            {isBreakdown ? (
              <button
                type="button"
                onClick={() => {
                  restoreVehicle(vehicle.id);
                  setVoiceReply(`${vehicle.id} cleared and restored to active service.`);
                }}
                className="w-full py-2 rounded-sm bg-secondary text-on-secondary hover:bg-secondary-container font-body text-[13px] font-semibold transition-colors duration-150"
              >
                Clear Breakdown &amp; Resume Service
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirmBreakdown(true)}
                className="w-full py-2 rounded-sm bg-error-container text-on-error-container border border-error/40 hover:bg-error hover:text-on-error font-body text-[13px] font-semibold transition-colors duration-150"
              >
                Report Breakdown (Requires Confirm)
              </button>
            )}

            {showConfirmBreakdown && (
              <div className="p-2.5 rounded-sm bg-surface-container-lowest border border-error flex items-center justify-between gap-2">
                <span className="font-body text-[13px] text-error">
                  Confirm simulated breakdown?
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      breakdownVehicle(vehicle.id);
                      setShowConfirmBreakdown(false);
                      setVoiceReply(
                        `BREAKDOWN reported for ${vehicle.id}. Authority Command Center alerted.`
                      );
                    }}
                    className="px-2.5 py-1 rounded-sm bg-error text-on-error font-mono text-[11px] font-semibold"
                  >
                    CONFIRM
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConfirmBreakdown(false)}
                    className="px-2.5 py-1 rounded-sm bg-surface-container text-on-surface font-mono text-[11px]"
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>

        {/* BOTTOM PORTAL LINK */}
        <footer className="bg-surface-container-low border-t border-outline-variant px-4 py-2.5 flex items-center justify-between">
          <span className="font-mono text-[11px] text-outline">CONNECTED TO VAZHIAI CORE</span>
          <button
            type="button"
            onClick={() => setActivePortal('command')}
            className="font-mono text-[11px] text-primary hover:underline"
          >
            COMMAND CENTER →
          </button>
        </footer>
      </div>
    </div>
  );
};
