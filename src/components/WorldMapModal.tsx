import React, { useEffect, useRef, useState } from 'react';
import { Compass, Home, Mountain, Navigation, X } from 'lucide-react';
import { BIOME_PALETTE, BiomeId, TILE_SIZE, WorldGen } from '../game/worldGen';

interface WorldMapModalProps {
  worldGen: WorldGen;
  seedText: string;
  heroX: number;
  heroY: number;
  exploredKeys: string[];
  discoveredLandmarks: string[];
  clearedLandmarks: string[];
  structures: Array<{ x: number; y: number; kind: string }>;
  onClose: () => void;
}

const LEGEND_BIOMES: BiomeId[] = [
  'meadow',
  'sunflower',
  'forest',
  'redwood',
  'jungle',
  'cherry',
  'autumn',
  'mushroom_forest',
  'swamp',
  'highland',
  'snow',
  'desert',
  'crystal',
  'ember',
  'water',
];

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  worldGen,
  seedText,
  heroX,
  heroY,
  exploredKeys,
  discoveredLandmarks,
  clearedLandmarks,
  structures,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [focusMode, setFocusMode] = useState<'hero' | 'origin'>('hero');

  const heroTileX = Math.round(heroX / TILE_SIZE);
  const heroTileY = Math.round(heroY / TILE_SIZE);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 640;
    const h = 400;
    const halfTilesX = 132;
    const halfTilesY = 84;
    const step = 5; // Crisp cartographer resolution, renders once on open/focus in <5ms!

    const centerTileX = focusMode === 'hero' ? Math.floor(heroX / TILE_SIZE) : 0;
    const centerTileY = focusMode === 'hero' ? Math.floor(heroY / TILE_SIZE) : 0;
    const centerWx = centerTileX * TILE_SIZE;
    const centerWy = centerTileY * TILE_SIZE;

    const exploredSet = new Set(exploredKeys);
    const discoveredSet = new Set(discoveredLandmarks);
    const clearedSet = new Set(clearedLandmarks);
    const isExploredTile = (gx: number, gy: number) => {
      if (Math.hypot(gx, gy) < 22) return true;
      const rx = Math.floor(gx / 8);
      const ry = Math.floor(gy / 8);
      return (
        exploredSet.has(`${rx},${ry}`) ||
        exploredSet.has(`${rx - 1},${ry}`) ||
        exploredSet.has(`${rx + 1},${ry}`) ||
        exploredSet.has(`${rx},${ry - 1}`) ||
        exploredSet.has(`${rx},${ry + 1}`)
      );
    };

    for (let py = 0; py < h; py += step) {
      for (let px = 0; px < w; px += step) {
        const gx = centerTileX + Math.floor(((px / w) * 2 - 1) * halfTilesX);
        const gy = centerTileY + Math.floor(((py / h) * 2 - 1) * halfTilesY);
        const sample = worldGen.sample(gx, gy);
        const pal = BIOME_PALETTE[sample.biome];
        ctx.fillStyle = worldGen.isOnOpenRoad(gx, gy) ? '#c29356' : pal.base;
        ctx.fillRect(px, py, step, step);

        if (!isExploredTile(gx, gy)) {
          ctx.fillStyle = 'rgba(18, 22, 24, 0.56)';
          ctx.fillRect(px, py, step, step);
        }
      }
    }

    const toMap = (wx: number, wy: number) => ({
      x: ((wx / TILE_SIZE - centerTileX) / halfTilesX + 1) * 0.5 * w,
      y: ((wy / TILE_SIZE - centerTileY) / halfTilesY + 1) * 0.5 * h,
    });
    const inBounds = (p: { x: number; y: number }) => p.x >= 4 && p.x <= w - 4 && p.y >= 4 && p.y <= h - 4;

    // Subtle cartographer compass grid lines
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo((w * i) / 4, 0);
      ctx.lineTo((w * i) / 4, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (h * i) / 4);
      ctx.lineTo(w, (h * i) / 4);
      ctx.stroke();
    }

    // Kingdom hub beacon (if visible in current map frame)
    const origin = toMap(0, -34);
    if (inBounds(origin)) {
      ctx.fillStyle = '#ff9838';
      ctx.strokeStyle = '#1b140d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Kingdom structures
    for (const s of structures) {
      const p = toMap(s.x, s.y);
      if (!inBounds(p)) continue;
      ctx.fillStyle = s.kind === 'santuario' ? '#70e4ff' : '#f2d080';
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }

    const queryRadiusPx = Math.max(halfTilesX, halfTilesY) * TILE_SIZE;

    // Infinite Discoverable World Mines in current viewport
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    for (const mine of worldGen.getMinesNear(centerWx, centerWy, queryRadiusPx)) {
      const p = toMap(mine.x, mine.y);
      if (!inBounds(p)) continue;
      const col =
        mine.tier === 'oro'
          ? '#ffd24c'
          : mine.tier === 'cristal'
            ? '#cc8eff'
            : mine.tier === 'obsidiana'
              ? '#ff7040'
              : mine.tier === 'cobre'
                ? '#e68c4c'
                : '#80e2ff';

      ctx.fillStyle = col;
      ctx.strokeStyle = '#141210';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 6);
      ctx.lineTo(p.x + 5.5, p.y);
      ctx.lineTo(p.x, p.y + 6);
      ctx.lineTo(p.x - 5.5, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const tw = ctx.measureText(mine.name).width + 8;
      ctx.fillStyle = 'rgba(18, 16, 14, 0.84)';
      ctx.beginPath();
      ctx.roundRect(p.x - tw * 0.5, p.y - 20, tw, 12.5, 3);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.fillText(mine.name, p.x, p.y - 11);
    }

    // Infinite Discoverable World Landmarks in current viewport
    for (const lm of worldGen.getLandmarksNear(centerWx, centerWy, queryRadiusPx)) {
      const p = toMap(lm.x, lm.y);
      if (!inBounds(p)) continue;
      const discovered = discoveredSet.has(lm.id);
      const cleared = clearedSet.has(lm.id);

      ctx.fillStyle = cleared ? '#8ee3a1' : discovered ? lm.accent : 'rgba(244, 224, 178, 0.78)';
      ctx.strokeStyle = '#14110e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (lm.peaceful) {
        ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
      } else {
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 7 : 3.2;
          const a = (i * Math.PI) / 4 - Math.PI / 2;
          const vx = p.x + Math.cos(a) * r;
          const vy = p.y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();

      const label = discovered ? (cleared ? `${lm.name} ✓` : lm.name) : '?';
      const tw = ctx.measureText(label).width + 8;
      ctx.fillStyle = 'rgba(18, 15, 14, 0.86)';
      ctx.beginPath();
      ctx.roundRect(p.x - tw * 0.5, p.y + 8, tw, 12.5, 3);
      ctx.fill();
      ctx.fillStyle = cleared ? '#9bf2ad' : discovered ? lm.accent : '#e8d7b2';
      ctx.fillText(label, p.x, p.y + 17);
    }

    // Hero current position
    const hp = toMap(heroX, heroY);
    if (inBounds(hp)) {
      ctx.strokeStyle = 'rgba(126, 232, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#121820';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldGen, focusMode]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mapa del Mundo de Michi Mundo"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border-2 border-[#d4ae66]/75 bg-[#191714] text-[#f5eedc] shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        <div className="flex items-center justify-between gap-2 border-b border-[#3a3126] bg-[#14120f] px-5 py-3.5">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-[#f7dc9b]">
              <Compass className="h-5 w-5 text-[#ffd166]" />
              Mapa Infinito · Semilla {seedText}
            </h2>
            <p className="text-xs text-[#c7bca4]">
              Posición: X {heroTileX}, Z {heroTileY} · Estructuras descubiertas: {discoveredLandmarks.length} · Generación infinita por regiones
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFocusMode(focusMode === 'hero' ? 'origin' : 'hero')}
              className="flex items-center gap-1.5 rounded-lg border border-[#443a2e] bg-[#241f19] px-2.5 py-1.5 text-xs font-semibold text-[#f3e4be] hover:bg-[#332b22] cursor-pointer"
              title="Alternar vista entre tu posición actual y el Reino inicial"
            >
              {focusMode === 'hero' ? (
                <>
                  <Home className="h-3.5 w-3.5 text-[#ff9838]" />
                  Ver Reino
                </>
              ) : (
                <>
                  <Navigation className="h-3.5 w-3.5 text-[#7ee8ff]" />
                  Ver Mi Posición
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Mapa"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#443a2e] bg-[#241f19] text-[#efe5cf] hover:bg-[#332b22] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 p-4 overflow-y-auto">
          <div className="relative mx-auto overflow-hidden rounded-lg border-2 border-[#594b38] bg-[#121617]">
            <canvas ref={canvasRef} width={640} height={400} className="block w-full max-w-[640px] h-auto" />
          </div>

          {/* Clean unboxed biome legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-[#ded3bc]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {LEGEND_BIOMES.map((b) => (
                <span key={b} className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-xs border border-black/50"
                    style={{ backgroundColor: BIOME_PALETTE[b].base }}
                  />
                  {BIOME_PALETTE[b].name}
                </span>
              ))}
            </div>
            <span className="flex items-center gap-1.5 font-semibold text-[#ffd166]">
              <Mountain className="h-3.5 w-3.5" />
              Mundo Infinito · Minas y Templos sin límite
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
