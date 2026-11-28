import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTransit } from '../context/TransitContext';
import {
  findJourneyRecommendation,
  JourneyRecommendation,
  RoutePreference,
  STOP_MAP,
  STOPS,
} from '../simulation/maduraiTransit';
import { CityMapCanvas } from './CityMapCanvas';

interface ChatEntry {
  id: string;
  sender: 'VAZHI · EN/TA' | 'YOU' | 'VAZHI AI';
  text: string;
}

type VoiceLang = 'tanglish' | 'en-IN' | 'ta-IN' | 'hi-IN';

export const PassengerWorld: React.FC = () => {
  const {
    setActivePortal,
    buses,
    clockText,
    reducedMotion,
    toggleReducedMotion,
  } = useTransit();

  const [originId, setOriginId] = useState<string>('S01');
  const [destId, setDestId] = useState<string>('S06');
  const [pref, setPref] = useState<RoutePreference>('fastest');
  const [selectedBusId, setSelectedBusId] = useState<string>('VZ-01');
  const [highlightedRouteId, setHighlightedRouteId] = useState<string>('R1');
  const [filterMode, setFilterMode] = useState<'all' | 'delayed'>('all');
  const [tilt3d, setTilt3d] = useState<boolean>(false);

  const [activeRec, setActiveRec] = useState<JourneyRecommendation | null>(null);
  const [liveJourneyBusId, setLiveJourneyBusId] = useState<string | null>(null);

  // Vazhi Voice state
  const [voiceLang, setVoiceLang] = useState<VoiceLang>('tanglish');
  const [voiceSpeed, setVoiceSpeed] = useState<string>('1');
  const [voiceState, setVoiceState] = useState<'READY' | 'LISTENING' | 'SPEAKING'>('READY');
  const [voiceTextInput, setVoiceTextInput] = useState<string>('');
  const [lastSpokenText, setLastSpokenText] = useState<string>('');
  const [waveHeights, setWaveHeights] = useState<number[]>([6, 12, 8, 14, 10, 16, 6]);
  const [history, setHistory] = useState<ChatEntry[]>([
    {
      id: 'init-1',
      sender: 'VAZHI · EN/TA',
      text: 'Vanakkam! Ask me in English, Tamil, or Tanglish — try "Mattuthavani lendhu Periyar epdi porathu?"',
    },
  ]);

  const historyEndRef = useRef<HTMLDivElement | null>(null);
  const hasSpeechRec =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition);

  // Compute initial recommendation once buses are ready and keep live rec synced
  const currentRec = useMemo(() => {
    if (activeRec) {
      const updatedBus = buses.find((b) => b.id === activeRec.bestBus.id) || activeRec.bestBus;
      return { ...activeRec, bestBus: updatedBus };
    }
    return findJourneyRecommendation(originId, destId, pref, buses);
  }, [activeRec, originId, destId, pref, buses]);

  const selectedBus = useMemo(
    () => buses.find((b) => b.id === selectedBusId) || buses[0],
    [buses, selectedBusId]
  );

  const activeCount = useMemo(
    () => buses.filter((b) => b.status !== 'BREAKDOWN').length,
    [buses]
  );

  const liveJourneyBus = useMemo(
    () => (liveJourneyBusId ? buses.find((b) => b.id === liveJourneyBusId) || null : null),
    [buses, liveJourneyBusId]
  );

  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [history, reducedMotion]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setWaveHeights((prev) =>
        prev.map((_, idx) =>
          voiceState === 'SPEAKING' || voiceState === 'LISTENING'
            ? 6 + Math.floor(Math.random() * 12)
            : 4 + (idx % 3) * 3
        )
      );
    }, 140);
    return () => window.clearInterval(id);
  }, [voiceState]);

  const appendLog = (sender: ChatEntry['sender'], text: string) => {
    setHistory((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, sender, text }]);
  };

  const speakResponse = (text: string) => {
    setLastSpokenText(text);
    setVoiceState('SPEAKING');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = parseFloat(voiceSpeed || '1');
        utter.lang = voiceLang === 'tanglish' ? 'en-IN' : voiceLang;
        utter.onend = () => setVoiceState('READY');
        utter.onerror = () => setVoiceState('READY');
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Fallback timer below
      }
    }
    window.setTimeout(() => setVoiceState('READY'), 1500);
  };

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setVoiceState('READY');
  };

  const runPlanner = (fromId: string, toId: string, preference: RoutePreference = pref) => {
    const rec = findJourneyRecommendation(fromId, toId, preference, buses);
    setActiveRec(rec);
    setSelectedBusId(rec.bestBus.id);
    setHighlightedRouteId(rec.matchingRoute.id);
    return rec;
  };

  const handleJourneySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runPlanner(originId, destId, pref);
  };

  const handleQuickCorridor = (fromName: string, toName: string) => {
    const fromS = STOPS.find((s) => s.name === fromName);
    const toS = STOPS.find((s) => s.name === toName);
    if (!fromS || !toS) return;
    setOriginId(fromS.id);
    setDestId(toS.id);
    const rec = runPlanner(fromS.id, toS.id, pref);
    speakResponse(
      `Take simulated bus ${rec.bestBus.id} from ${rec.fromStop.name} to ${rec.toStop.name}. Arriving in ${rec.etaMin} minutes.`
    );
  };

  const handleVoiceQuery = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    appendLog('YOU', q);
    const lower = q.toLowerCase();

    if (lower.includes('stop speaking')) {
      stopSpeech();
      return;
    }

    let reply = '';
    const matchedStops = STOPS.filter((s) => lower.includes(s.name.toLowerCase()));
    if (matchedStops.length >= 2 || (lower.includes('mattuthavani') && lower.includes('periyar'))) {
      const s1 = matchedStops[0] || STOP_MAP['S01'];
      const s2 = matchedStops[1] || STOP_MAP['S06'];
      setOriginId(s1.id);
      setDestId(s2.id);
      const rec = runPlanner(s1.id, s2.id, pref);
      if (voiceLang === 'tanglish') {
        reply = `Vanakkam! ${rec.fromStop.name} lendhu ${rec.toStop.name} poga simulated Bus ${rec.bestBus.id} (Route ${rec.matchingRoute.id}) edunga. ${rec.etaMin} nimishathula varum.`;
      } else if (voiceLang === 'ta-IN') {
        reply = `வணக்கம்! ${rec.fromStop.name} இருந்து ${rec.toStop.name} செல்ல பேருந்து ${rec.bestBus.id} (வழித்தடம் ${rec.matchingRoute.id}) ${rec.etaMin} நிமிடங்களில் வரும்.`;
      } else if (voiceLang === 'hi-IN') {
        reply = `नमस्ते! ${rec.fromStop.name} से ${rec.toStop.name} जाने के लिए बस ${rec.bestBus.id} (रूट ${rec.matchingRoute.id}) लगभग ${rec.etaMin} मिनट में आएगी।`;
      } else {
        reply = `Take simulated Bus ${rec.bestBus.id} on Route ${rec.matchingRoute.id} from ${rec.fromStop.name} to ${rec.toStop.name}. Estimated arrival is ${rec.etaMin} minutes.`;
      }
    } else if (lower.includes('how many') || lower.includes('running')) {
      reply = `There are currently ${activeCount} simulated buses operating across 10 routes in Madurai.`;
    } else if (lower.includes('delayed')) {
      const delayed = buses.filter((b) => b.status === 'DELAYED');
      setFilterMode('delayed');
      reply = delayed.length
        ? `${delayed.length} simulated vehicles are delayed: ${delayed.map((b) => b.id).join(', ')}. Map filtered to delayed fleet.`
        : 'All 25 simulated vehicles are currently running on schedule.';
    } else {
      reply = `I heard "${q}". Showing live simulated telemetry for ${selectedBus.id} approaching ${selectedBus.nextStop}.`;
    }

    appendLog('VAZHI AI', reply);
    speakResponse(reply);
  };

  const handleOrbClick = () => {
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
        rec.lang = voiceLang === 'tanglish' ? 'en-IN' : voiceLang;
        setVoiceState('LISTENING');
        rec.onresult = (ev) => {
          setVoiceState('READY');
          const transcript = ev.results?.[0]?.[0]?.transcript || '';
          handleVoiceQuery(transcript);
        };
        rec.onerror = () => {
          setVoiceState('READY');
        };
        rec.start();
        return;
      } catch {
        // Fallback to sample Tanglish query
      }
    }
    handleVoiceQuery('Mattuthavani lendhu Periyar epdi porathu?');
  };

  const statusBadgeClass =
    selectedBus.status === 'ACTIVE'
      ? 'bg-secondary/20 text-secondary border border-secondary/40'
      : selectedBus.status === 'DWELLING'
        ? 'bg-tertiary/20 text-tertiary border border-tertiary/40'
        : selectedBus.status === 'DELAYED'
          ? 'bg-primary/20 text-primary border border-primary/40'
          : 'bg-error-container text-on-error-container border border-error/40';

  const voiceStateLabel =
    voiceState === 'LISTENING'
      ? 'LISTENING...'
      : voiceState === 'SPEAKING'
        ? 'VAZHI SPEAKING...'
        : 'VAZHI VOICE READY';

  return (
    <div
      id="app-root"
      className={`relative min-h-screen w-full overflow-hidden bg-surface-container-lowest flex flex-col ${
        reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {/* FULL-BLEED INTERACTIVE CITY MAP CANVAS */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-surface-container-lowest">
        <CityMapCanvas
          buses={buses}
          selectedBusId={selectedBus.id}
          highlightedRouteId={highlightedRouteId}
          filterMode={filterMode}
          tilt3d={tilt3d}
          onSelectBus={(bus) => {
            setSelectedBusId(bus.id);
            setHighlightedRouteId(bus.routeId);
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-surface-container-lowest/70 via-transparent to-surface-container-lowest/85" />
      </div>

      {/* TOP SPATIAL TELEMETRY BAR */}
      <header className="relative z-20 mx-4 mt-4 rounded bg-surface-container-low/95 border border-outline-variant px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-sm bg-primary flex items-center justify-center text-on-primary shrink-0">
            <span
              className="material-symbols-outlined text-[20px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              hub
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-headline text-[18px] leading-[24px] font-bold tracking-tight text-on-surface whitespace-nowrap">
                VAZHIAI
              </span>
              <span
                role="status"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-surface-container-high border border-secondary/40 text-secondary font-mono text-[11px] leading-[14px] font-medium whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-secondary" aria-hidden="true" />
                <span>SIMULATED LIVE</span>
              </span>
            </div>
            <p className="font-mono text-[11px] leading-[14px] tracking-[0.5px] text-outline">
              MADURAI DIGITAL TWIN · 32 STOPS · 10 ROUTES
            </p>
          </div>
        </div>

        {/* Portal Navigation */}
        <nav aria-label="Portal Navigation" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePortal('passenger')}
            className="px-3 py-1 rounded-sm bg-primary text-on-primary font-body text-[13px] font-semibold whitespace-nowrap shrink-0"
          >
            Passenger World
          </button>
          <button
            type="button"
            onClick={() => setActivePortal('driver')}
            className="px-3 py-1 rounded-sm bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary hover:text-on-surface font-body text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Driver Console
          </button>
          <button
            type="button"
            onClick={() => setActivePortal('command')}
            className="px-3 py-1 rounded-sm bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary hover:text-on-surface font-body text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Command Center
          </button>
        </nav>

        {/* Live Clock & Display Toggles */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3 py-1 rounded-sm bg-surface-container-lowest border border-outline-variant flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
              directions_bus
            </span>
            <span className="font-mono text-[13px] text-on-surface tabular-nums">
              {activeCount}/{buses.length}
            </span>
            <span className="text-outline-variant">|</span>
            <span className="font-mono text-[13px] text-primary tabular-nums">{clockText}</span>
          </div>
          <button
            type="button"
            onClick={() => setTilt3d((v) => !v)}
            aria-pressed={tilt3d}
            className={`px-3 py-1 rounded-sm border font-mono text-[11px] font-medium transition-colors duration-150 whitespace-nowrap ${
              tilt3d
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container text-on-surface border-outline-variant hover:border-primary'
            }`}
          >
            3D TILT
          </button>
          <button
            type="button"
            onClick={toggleReducedMotion}
            aria-pressed={reducedMotion}
            title="Toggle Reduced Motion"
            aria-label="Toggle reduced motion"
            className={`w-8 h-8 rounded-sm border inline-flex items-center justify-center transition-colors duration-150 ${
              reducedMotion
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container text-on-surface border-outline-variant hover:border-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              animation
            </span>
          </button>
        </div>
      </header>

      {/* MAIN SPATIAL WORKSPACE */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 pointer-events-none">
        {/* LEFT RAIL: JOURNEY PLANNER & LIVE JOURNEY */}
        <section
          aria-label="Journey Intelligence"
          className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3 pointer-events-auto lg:max-h-[calc(100vh-220px)] overflow-y-auto pr-1"
        >
          {/* Journey Search Card */}
          <article className="rounded bg-surface-container-low/95 border border-outline-variant p-4 flex flex-col gap-3">
            <header className="flex items-center justify-between">
              <div>
                <h1 className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface">
                  Journey Planner
                </h1>
                <p className="font-body text-[13px] text-on-surface-variant">
                  Real-time simulated ETA &amp; routing
                </p>
              </div>
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                route
              </span>
            </header>

            <form onSubmit={handleJourneySubmit} className="flex flex-col gap-2">
              <label className="flex flex-col gap-1">
                <span className="font-mono text-[11px] tracking-[0.5px] text-outline">
                  ORIGIN STOP
                </span>
                <select
                  value={originId}
                  onChange={(e) => setOriginId(e.target.value)}
                  className="w-full rounded-sm bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-[13px] text-on-surface focus:border-primary focus:outline-none"
                >
                  {STOPS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-mono text-[11px] tracking-[0.5px] text-outline">
                  DESTINATION STOP
                </span>
                <select
                  value={destId}
                  onChange={(e) => setDestId(e.target.value)}
                  className="w-full rounded-sm bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-[13px] text-on-surface focus:border-primary focus:outline-none"
                >
                  {STOPS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-3 gap-1 pt-1">
                {(
                  [
                    { key: 'fastest', label: 'Fastest' },
                    { key: 'transfers', label: 'Direct' },
                    { key: 'accessible', label: 'Accessible' },
                  ] as const
                ).map((item) => {
                  const active = pref === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setPref(item.key);
                        runPlanner(originId, destId, item.key);
                      }}
                      className={`px-2 py-1.5 rounded-sm font-mono text-[11px] text-center transition-colors duration-150 ${
                        active
                          ? 'bg-primary text-on-primary font-semibold'
                          : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-container font-body text-[13px] font-semibold transition-colors duration-150"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  navigation
                </span>
                <span>Find Simulated Bus</span>
              </button>
            </form>
          </article>

          {/* RECOMMENDED ROUTE / LIVE JOURNEY CARD */}
          <article className="rounded bg-surface-container-low/95 border border-primary/50 p-4 flex flex-col gap-3">
            <header className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] tracking-[0.5px] text-primary">
                  RECOMMENDED · SIMULATED
                </span>
                <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface mt-0.5">
                  Bus {currentRec.bestBus.id} · Route {currentRec.matchingRoute.id}
                </h2>
              </div>
              <span className="px-2 py-1 rounded-sm bg-secondary text-on-secondary font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap">
                ETA {currentRec.etaMin}m
              </span>
            </header>

            <div className="grid grid-cols-3 gap-2 p-2 rounded-sm bg-surface-container-lowest border border-outline-variant">
              <div>
                <span className="block font-mono text-[10px] text-outline">BOARDING</span>
                <span className="font-body text-[13px] text-on-surface font-semibold truncate block">
                  {currentRec.fromStop.name}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] text-outline">STOPS</span>
                <span className="font-mono text-[13px] text-on-surface tabular-nums">
                  {currentRec.stopCount} stops
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] text-outline">TRAVEL</span>
                <span className="font-mono text-[13px] text-primary tabular-nums">
                  {currentRec.travelMin} min
                </span>
              </div>
            </div>

            <p className="font-body text-[13px] leading-[18px] text-on-surface-variant">
              {currentRec.instruction}
            </p>

            {liveJourneyBus && (
              <div className="flex flex-col gap-2 pt-2 border-t border-outline-variant">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-secondary">LIVE JOURNEY ACTIVE</span>
                  <span className="font-mono text-[11px] text-primary tabular-nums">
                    {Math.round(liveJourneyBus.progress * 100)}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                  <div
                    className="h-full bg-secondary transition-all duration-150"
                    style={{ width: `${Math.round(liveJourneyBus.progress * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-on-surface">Next: {liveJourneyBus.nextStop}</span>
                  <button
                    type="button"
                    onClick={() => setLiveJourneyBusId(null)}
                    className="font-mono text-[11px] text-error hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setLiveJourneyBusId(currentRec.bestBus.id);
                  speakResponse(
                    `Live journey started on simulated bus ${currentRec.bestBus.id}.`
                  );
                }}
                className="flex-1 px-3 py-2 rounded-sm bg-secondary text-on-secondary hover:bg-secondary-container font-body text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap"
              >
                {liveJourneyBus ? 'Tracking Live Bus' : 'Start Live Journey'}
              </button>
              <button
                type="button"
                onClick={() => speakResponse(currentRec.instruction)}
                aria-label="Speak recommendation"
                className="px-3 py-2 rounded-sm bg-surface-container border border-outline-variant hover:border-primary text-on-surface inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  volume_up
                </span>
              </button>
            </div>
          </article>

          {/* QUICK CORRIDORS · MADURAI */}
          <article className="rounded bg-surface-container-low/95 border border-outline-variant p-3 flex flex-col gap-2">
            <span className="font-mono text-[11px] tracking-[0.5px] text-outline">
              QUICK CORRIDORS · MADURAI
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickCorridor('Mattuthavani', 'Periyar')}
                className="px-2.5 py-1 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-body text-[12px] text-on-surface transition-colors"
              >
                Mattuthavani → Periyar
              </button>
              <button
                type="button"
                onClick={() => handleQuickCorridor('Arapalayam', 'Thiruparankundram')}
                className="px-2.5 py-1 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-body text-[12px] text-on-surface transition-colors"
              >
                Arapalayam → Thiruparankundram
              </button>
              <button
                type="button"
                onClick={() => handleQuickCorridor('Anna Nagar', 'Simmakkal')}
                className="px-2.5 py-1 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-body text-[12px] text-on-surface transition-colors"
              >
                Anna Nagar → Simmakkal
              </button>
            </div>
          </article>
        </section>

        {/* CENTER SPACER FOR MAP VISIBILITY */}
        <div className="hidden lg:block lg:col-span-4 xl:col-span-6" />

        {/* RIGHT RAIL: TELEMETRY INSPECTOR & VAZHI TRANSCRIPT */}
        <section
          aria-label="Live Telemetry Inspector"
          className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3 pointer-events-auto lg:max-h-[calc(100vh-220px)] overflow-y-auto"
        >
          {/* Vehicle Detail Panel */}
          <article className="rounded bg-surface-container-low/95 border border-outline-variant p-4 flex flex-col gap-3">
            <header className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] tracking-[0.5px] text-secondary">
                  VEHICLE TELEMETRY · SIMULATED
                </span>
                <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface mt-0.5">
                  {selectedBus.id} · Route {selectedBus.routeId}
                </h2>
              </div>
              <span
                className={`px-2 py-0.5 rounded-sm font-mono text-[11px] whitespace-nowrap ${statusBadgeClass}`}
              >
                {selectedBus.status}
              </span>
            </header>

            <div className="grid grid-cols-2 gap-2 text-[13px]">
              <div className="p-2 rounded-sm bg-surface-container-lowest border border-outline-variant">
                <span className="block font-mono text-[10px] text-outline">OPERATOR</span>
                <span className="text-on-surface font-medium truncate block">
                  {selectedBus.operator}
                </span>
              </div>
              <div className="p-2 rounded-sm bg-surface-container-lowest border border-outline-variant">
                <span className="block font-mono text-[10px] text-outline">SPEED</span>
                <span className="font-mono text-on-surface tabular-nums">
                  {selectedBus.speedKmh} km/h
                </span>
              </div>
              <div className="p-2 rounded-sm bg-surface-container-lowest border border-outline-variant">
                <span className="block font-mono text-[10px] text-outline">NEXT STOP</span>
                <span className="text-on-surface font-medium truncate block">
                  {selectedBus.nextStop}
                </span>
              </div>
              <div className="p-2 rounded-sm bg-surface-container-lowest border border-outline-variant">
                <span className="block font-mono text-[10px] text-outline">OCCUPANCY</span>
                <span className="font-mono text-primary tabular-nums">
                  {selectedBus.occupancy} / {selectedBus.capacity}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
              <span className="font-mono text-[11px] text-outline">MAP FILTER</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`px-2.5 py-0.5 rounded-sm font-mono text-[11px] transition-colors ${
                    filterMode === 'all'
                      ? 'bg-primary text-on-primary font-semibold'
                      : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary'
                  }`}
                >
                  ALL ({buses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('delayed')}
                  className={`px-2.5 py-0.5 rounded-sm font-mono text-[11px] transition-colors ${
                    filterMode === 'delayed'
                      ? 'bg-primary text-on-primary font-semibold'
                      : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary'
                  }`}
                >
                  DELAYED
                </button>
              </div>
            </div>
          </article>

          {/* VAZHI CONVERSATION HISTORY */}
          <article className="rounded bg-surface-container-low/95 border border-outline-variant p-4 flex flex-col gap-2">
            <header className="flex items-center justify-between">
              <span className="font-mono text-[11px] tracking-[0.5px] text-primary">
                VAZHI VOICE LOG
              </span>
              <button
                type="button"
                onClick={() => setHistory([])}
                className="font-mono text-[11px] text-outline hover:text-on-surface"
              >
                Clear
              </button>
            </header>
            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto text-[13px] pr-1">
              {history.length === 0 ? (
                <p className="font-body text-[12px] text-outline py-2">
                  Conversation cleared. Ask Vazhi below or tap a quick prompt.
                </p>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className={`p-2 rounded-sm border ${
                      item.sender === 'YOU'
                        ? 'bg-surface-container-highest border-outline-variant text-on-surface'
                        : 'bg-surface-container border-primary/40 text-on-surface-variant'
                    }`}
                  >
                    <span
                      className={`block font-mono text-[10px] mb-0.5 ${
                        item.sender === 'YOU' ? 'text-secondary' : 'text-primary'
                      }`}
                    >
                      {item.sender}
                    </span>
                    {item.text}
                  </div>
                ))
              )}
              <div ref={historyEndRef} />
            </div>
          </article>
        </section>
      </main>

      {/* BOTTOM-CENTER VAZHI VOICE INTELLIGENCE DOCK */}
      <footer className="relative z-30 mx-auto mb-4 w-full max-w-3xl px-4">
        <div className="rounded bg-surface-container-low/95 border border-outline-variant p-3 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Voice Orb + State */}
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center">
                {voiceState !== 'READY' && (
                  <span className="voice-ring absolute inset-0 rounded-full bg-primary/40" />
                )}
                <button
                  type="button"
                  onClick={handleOrbClick}
                  aria-label="Activate Vazhi Voice Assistant"
                  className="relative w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container active:scale-95 transition-transform duration-150"
                >
                  <span
                    className="material-symbols-outlined text-[24px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    mic
                  </span>
                </button>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="font-headline text-[15px] font-semibold text-on-surface">
                    {voiceStateLabel}
                  </span>
                  <span className="font-mono text-[11px] text-outline">
                    {hasSpeechRec ? 'MIC + TEXT' : 'TEXT FALLBACK (NO MIC API)'}
                  </span>
                </div>
                <div className="flex items-end gap-1 h-4 mt-1" aria-hidden="true">
                  {waveHeights.map((hPx, idx) => (
                    <span
                      key={idx}
                      className={`w-1 rounded-full transition-all duration-100 ${
                        idx === 3 ? 'bg-secondary' : 'bg-primary/80'
                      }`}
                      style={{ height: `${hPx}px` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Language & Speech Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={voiceLang}
                onChange={(e) => setVoiceLang(e.target.value as VoiceLang)}
                aria-label="Preferred Voice Language"
                className="rounded-sm bg-surface-container-lowest border border-outline-variant px-2 py-1 font-mono text-[11px] text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="tanglish">Tanglish (TA-EN)</option>
                <option value="en-IN">English (IN)</option>
                <option value="ta-IN">Tamil (தமிழ்)</option>
                <option value="hi-IN">Hindi (हिन्दी)</option>
              </select>
              <select
                value={voiceSpeed}
                onChange={(e) => setVoiceSpeed(e.target.value)}
                aria-label="Speaking Speed"
                className="rounded-sm bg-surface-container-lowest border border-outline-variant px-2 py-1 font-mono text-[11px] text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="1">1.0x</option>
                <option value="0.8">0.8x Slow</option>
                <option value="1.2">1.2x Fast</option>
              </select>
              <button
                type="button"
                onClick={stopSpeech}
                title="Stop Speaking"
                className="px-2 py-1 rounded-sm bg-surface-container border border-outline-variant hover:border-error text-on-surface-variant hover:text-error font-mono text-[11px]"
              >
                STOP
              </button>
              <button
                type="button"
                onClick={() => {
                  if (lastSpokenText) speakResponse(lastSpokenText);
                }}
                title="Repeat Last Response"
                className="px-2 py-1 rounded-sm bg-surface-container border border-outline-variant hover:border-primary text-on-surface-variant hover:text-primary font-mono text-[11px]"
              >
                REPEAT
              </button>
            </div>
          </div>

          {/* Text Command Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVoiceQuery(voiceTextInput);
              setVoiceTextInput('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={voiceTextInput}
              onChange={(e) => setVoiceTextInput(e.target.value)}
              placeholder='Ask Vazhi: "Mattuthavani lendhu Periyar epdi porathu?" or "Show delayed buses"'
              className="flex-1 rounded-sm bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-[13px] text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-container font-body text-[13px] font-semibold"
            >
              Ask
            </button>
          </form>

          {/* One-tap Test Prompts */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] text-outline mr-1">TRY:</span>
            {[
              'Mattuthavani lendhu Periyar epdi porathu?',
              'How many buses are running?',
              'Show delayed vehicles',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleVoiceQuery(prompt)}
                className="px-2 py-0.5 rounded-sm bg-surface-container border border-outline-variant hover:border-primary font-mono text-[11px] text-on-surface-variant hover:text-on-surface transition-colors"
              >
                &ldquo;{prompt}&rdquo;
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
