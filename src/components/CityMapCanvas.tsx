import React, { useEffect, useRef } from 'react';
import { LiveBus, ROUTES, STOP_MAP, STOPS } from '../simulation/maduraiTransit';

interface CityMapCanvasProps {
  buses: LiveBus[];
  selectedBusId: string;
  highlightedRouteId: string;
  filterMode: 'all' | 'delayed';
  onSelectBus: (bus: LiveBus) => void;
  tilt3d?: boolean;
  compact?: boolean;
}

export const CityMapCanvas: React.FC<CityMapCanvasProps> = ({
  buses,
  selectedBusId,
  highlightedRouteId,
  filterMode,
  onSelectBus,
  tilt3d = false,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ buses, selectedBusId, highlightedRouteId, filterMode, compact });
  propsRef.current = { buses, selectedBusId, highlightedRouteId, filterMode, compact };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let rafId = 0;
    const draw = () => {
      const { buses: curBuses, selectedBusId: selId, highlightedRouteId: hiRoute, filterMode: fMode, compact: isCompact } =
        propsRef.current;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.clearRect(0, 0, w, h);

      // Tactical Grid
      ctx.strokeStyle = isCompact ? 'rgba(79, 70, 51, 0.2)' : 'rgba(79, 70, 51, 0.22)';
      ctx.lineWidth = 1;
      const step = isCompact ? 40 : 48;
      for (let gx = 0; gx < w; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Vaigai River stylized corridor
      ctx.beginPath();
      ctx.moveTo(0, h * 0.42);
      ctx.bezierCurveTo(w * 0.35, h * 0.38, w * 0.65, h * 0.48, w, h * 0.44);
      ctx.strokeStyle = 'rgba(173, 221, 255, 0.14)';
      ctx.lineWidth = isCompact ? 14 : 18;
      ctx.stroke();

      // Routes
      ROUTES.forEach((r) => {
        const isHighlighted = r.id === hiRoute;
        ctx.beginPath();
        r.stops.forEach((sid, i) => {
          const s = STOP_MAP[sid];
          if (!s) return;
          const px = s.x * w;
          const py = s.y * h;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = isHighlighted ? '#FFD165' : 'rgba(155, 143, 121, 0.28)';
        ctx.lineWidth = isHighlighted ? 3.5 : 1.5;
        ctx.stroke();
      });

      // 32 Stops
      STOPS.forEach((s) => {
        const px = s.x * w;
        const py = s.y * h;
        ctx.beginPath();
        ctx.arc(px, py, s.hub ? (isCompact ? 4 : 5) : isCompact ? 2.5 : 3, 0, Math.PI * 2);
        ctx.fillStyle = s.hub ? '#FFD165' : '#9B8F79';
        ctx.fill();
        if (s.hub) {
          ctx.font = isCompact ? '500 10px "IBM Plex Mono", monospace' : '500 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = '#E8E1DD';
          ctx.fillText(s.name, px + 8, py + 4);
        }
      });

      // 25 Buses
      curBuses.forEach((b) => {
        if (fMode === 'delayed' && b.status === 'ACTIVE') return;
        const px = b.x * w;
        const py = b.y * h;
        const isSel = b.id === selId;

        if (isSel) {
          ctx.beginPath();
          ctx.arc(px, py, isCompact ? 11 : 14, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 209, 101, 0.72)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        const fill =
          b.status === 'BREAKDOWN'
            ? '#FFB4AB'
            : b.status === 'DELAYED'
              ? '#EAB308'
              : b.status === 'DWELLING'
                ? '#ADDDFF'
                : '#4AE176';

        if (isCompact) {
          ctx.beginPath();
          ctx.arc(px, py, isSel ? 6 : 5, 0, Math.PI * 2);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.font = isSel ? '600 10px "IBM Plex Mono", monospace' : '500 10px "IBM Plex Mono", monospace';
          ctx.fillStyle = isSel ? '#FFD165' : '#E8E1DD';
          ctx.fillText(b.id, px + 8, py + 3);
        } else {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(b.heading);
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-6, -5);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-6, 5);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.restore();

          if (isSel) {
            ctx.font = '600 11px "IBM Plex Mono", monospace';
            ctx.fillStyle = '#FFD165';
            ctx.fillText(b.id, px + 12, py - 8);
          }
        }
      });

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) / rect.width;
    const cy = (e.clientY - rect.top) / rect.height;

    let closest: LiveBus | null = null;
    let bestDist = 0.04;
    for (const b of buses) {
      if (filterMode === 'delayed' && b.status === 'ACTIVE') continue;
      const d = Math.hypot(b.x - cx, b.y - cy);
      if (d < bestDist) {
        bestDist = d;
        closest = b;
      }
    }
    if (closest) {
      onSelectBus(closest);
    }
  };

  return (
    <div
      className={`w-full h-full transition-transform duration-200 ease-out ${
        tilt3d ? 'map-3d-tilt' : ''
      }`}
    >
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        aria-label="Madurai live transit network map"
        className="w-full h-full block cursor-pointer"
      />
    </div>
  );
};
