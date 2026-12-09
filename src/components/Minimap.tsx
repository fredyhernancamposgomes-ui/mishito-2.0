import React, { useEffect, useRef } from 'react';
import { Map as MapIcon } from 'lucide-react';
import { BIOME_PALETTE, TILE_SIZE, WorldGen } from '../game/worldGen';

export interface MinimapProps {
  worldGen: WorldGen;
  heroX: number;
  heroY: number;
  heroFacingX: number;
  heroFacingY: number;
  michis: Array<{ x: number; y: number; isHero: boolean }>;
  structures: Array<{ x: number; y: number; kind: string }>;
  clearedLandmarks?: string[];
  onOpenWorldMap: () => void;
}

export const Minimap: React.FC<MinimapProps> = ({
  worldGen,
  heroX,
  heroY,
  heroFacingX,
  heroFacingY,
  michis,
  structures,
  clearedLandmarks = [],
  onOpenWorldMap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const terrainCacheRef = useRef<{
    canvas: HTMLCanvasElement;
    anchorGx: number;
    anchorGy: number;
    seed: number;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 124;
    const radiusTiles = 36; // Wider minimap span for grand forests & tank expeditions
    const padTiles = 10; // Extra cached border so we only re-bake every 8 tiles of hero travel!
    const totalRadius = radiusTiles + padTiles;
    const step = 3; // 3px per cell -> super crisp & ultra fast to bake
    const pxPerTile = size / (radiusTiles * 2);
    const cacheSize = Math.ceil((totalRadius * 2) * pxPerTile);

    const heroGx = heroX / TILE_SIZE;
    const heroGy = heroY / TILE_SIZE;

    let cache = terrainCacheRef.current;
    if (
      !cache ||
      cache.seed !== worldGen.seed ||
      Math.abs(heroGx - cache.anchorGx) > 7.5 ||
      Math.abs(heroGy - cache.anchorGy) > 7.5
    ) {
      const off = cache?.canvas ?? document.createElement('canvas');
      if (off.width !== cacheSize || off.height !== cacheSize) {
        off.width = cacheSize;
        off.height = cacheSize;
      }
      const octx = off.getContext('2d')!;
      const anchorGx = Math.round(heroGx);
      const anchorGy = Math.round(heroGy);

      octx.fillStyle = '#141918';
      octx.fillRect(0, 0, cacheSize, cacheSize);

      for (let py = 0; py < cacheSize; py += step) {
        const gy = Math.floor(anchorGy + ((py / cacheSize) * 2 - 1) * totalRadius);
        for (let px = 0; px < cacheSize; px += step) {
          const gx = Math.floor(anchorGx + ((px / cacheSize) * 2 - 1) * totalRadius);
          const sample = worldGen.sample(gx, gy);
          const pal = BIOME_PALETTE[sample.biome];
          octx.fillStyle = worldGen.isOnOpenRoad(gx, gy) ? '#b88951' : pal.base;
          octx.fillRect(px, py, step, step);
        }
      }

      cache = { canvas: off, anchorGx, anchorGy, seed: worldGen.seed };
      terrainCacheRef.current = cache;
    }

    // Blit cached terrain smoothly offset by hero position (~0.04ms!)
    ctx.fillStyle = '#141918';
    ctx.fillRect(0, 0, size, size);
    const dxPx = (heroGx - cache.anchorGx) * pxPerTile;
    const dyPx = (heroGy - cache.anchorGy) * pxPerTile;
    const srcX = (cache.canvas.width - size) * 0.5 + dxPx;
    const srcY = (cache.canvas.height - size) * 0.5 + dyPx;
    ctx.drawImage(cache.canvas, srcX, srcY, size, size, 0, 0, size, size);

    const toMini = (wx: number, wy: number) => ({
      x: ((wx / TILE_SIZE - heroGx) / radiusTiles + 1) * 0.5 * size,
      y: ((wy / TILE_SIZE - heroGy) / radiusTiles + 1) * 0.5 * size,
    });

    const miniQueryPx = (radiusTiles + 4) * TILE_SIZE;

    // World Mines pins (starter + infinite regional mines!)
    for (const mine of worldGen.getMinesNear(heroX, heroY, miniQueryPx)) {
      const p = toMini(mine.x, mine.y);
      if (p.x < 3 || p.x > size - 3 || p.y < 3 || p.y > size - 3) continue;
      ctx.fillStyle =
        mine.tier === 'oro'
          ? '#ffd24c'
          : mine.tier === 'cristal'
            ? '#c98aff'
            : mine.tier === 'obsidiana'
              ? '#ff6b35'
              : '#7ee0ff';
      ctx.strokeStyle = '#141210';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 4);
      ctx.lineTo(p.x + 3.5, p.y);
      ctx.lineTo(p.x, p.y + 4);
      ctx.lineTo(p.x - 3.5, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Discoverable World Landmarks (starter + infinite procedural regions!)
    const clearedSet = new Set(clearedLandmarks);
    for (const lm of worldGen.getLandmarksNear(heroX, heroY, miniQueryPx)) {
      const p = toMini(lm.x, lm.y);
      if (p.x < 3 || p.x > size - 3 || p.y < 3 || p.y > size - 3) continue;
      ctx.fillStyle = clearedSet.has(lm.id) ? '#8ee3a1' : lm.accent;
      ctx.strokeStyle = '#141210';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Kingdom structures (warm timber squares)
    for (const st of structures) {
      const p = toMini(st.x, st.y);
      if (p.x < 2 || p.x > size - 2 || p.y < 2 || p.y > size - 2) continue;
      ctx.fillStyle = st.kind === 'santuario' ? '#70e4ff' : st.kind === 'fogata' ? '#ff9838' : '#e6c57a';
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }

    // Colony Michis
    for (const m of michis) {
      if (m.isHero) continue;
      const p = toMini(m.x, m.y);
      if (p.x < 2 || p.x > size - 2 || p.y < 2 || p.y > size - 2) continue;
      ctx.fillStyle = '#a8f79c';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hero live directional marker at center
    const ang = Math.atan2(heroFacingY, heroFacingX);
    ctx.save();
    ctx.translate(size * 0.5, size * 0.5);
    ctx.rotate(ang);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0d1a24';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(5.5, 0);
    ctx.lineTo(-3.5, -3.5);
    ctx.lineTo(-1.8, 0);
    ctx.lineTo(-3.5, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [worldGen, heroX, heroY, heroFacingX, heroFacingY, michis, structures, clearedLandmarks]);

  return (
    <button
      type="button"
      onClick={onOpenWorldMap}
      title="Abrir Mapa del Mundo (N)"
      aria-label="Abrir Mapa del Mundo"
      className="group relative mt-1 overflow-hidden rounded-lg border-2 border-[#b99b6b]/75 bg-[#151817] shadow-[0_6px_18px_rgba(0,0,0,0.72)] transition hover:border-[#ffe082] cursor-pointer"
    >
      <canvas ref={canvasRef} width={124} height={124} className="block h-[96px] w-[96px]" />
      <span className="pointer-events-none absolute top-1 left-1.5 text-[9px] font-bold text-[#f7ecd0] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
        N
      </span>
      <span className="pointer-events-none absolute right-1 bottom-1 flex items-center gap-0.5 rounded bg-[#151310]/85 px-1 py-0.5 text-[8.5px] font-bold text-[#f4e4bc]">
        <MapIcon className="h-2.5 w-2.5 text-[#ffd166]" />
        Mapa
      </span>
    </button>
  );
};
