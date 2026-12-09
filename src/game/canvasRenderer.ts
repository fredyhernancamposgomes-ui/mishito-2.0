import {
  ArmorTier,
  ColonyState,
  EquippedToolTier,
  getHeroMichi,
  HoeTier,
  matchesCommandTarget,
} from './colonySim';
import { getEnemyDef, getItemDef } from './gameData';
import { EnemyEntity } from './gameEngine';
import {
  DRAG_PLACE_KINDS,
  getMichiDef,
  getStructureDef,
  KingdomEra,
  KingdomStructureInstance,
  MICHI_JOBS,
  MichiJob,
  MichiOrderKind,
  snapStructureCoords,
  StructureKind,
  TANK_BLUEPRINTS,
  TankEntity,
  WALL_STRUCTURE_KINDS,
} from './michiData';
import { drawMichiSprite } from './michiSprites';
import { isPhotoCutoutMichi } from './michiCutouts';
import {
  BIOME_PALETTE,
  BiomeId,
  CHUNK_PX,
  CHUNK_TILES,
  hash2D,
  ResourceInstance,
  TILE_SIZE,
  WeatherMode,
  WorldGen,
} from './worldGen';
import {
  drawAnimatedWaterLife,
  drawForestSunbeams,
  drawMineEntrance,
  drawPainterlyResource,
  drawWorldLandmark,
} from './worldArt';
import { drawWildlifeCritter, isAirborneWildlife, WildlifeCritter } from './wildlife';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  life: number;
  radius?: number;
  splashRadius?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface TreasureChest {
  id: string;
  x: number;
  y: number;
  opened: boolean;
  loot: Record<string, number>;
  landmarkId?: string;
  tier?: 'arcano' | 'reliquia' | 'guerra' | 'alquimico' | 'glacial' | 'legendario' | 'suministros';
  sealed?: boolean;
  label?: string;
}

export interface SaplingEntity {
  id: string;
  x: number;
  y: number;
  progress: number;
  treeKind: string;
}

export interface RenderState {
  worldGen: WorldGen;
  cameraX: number;
  cameraY: number;
  elapsed: number;
  time: number;
  era: KingdomEra;
  armorTier?: ArmorTier;
  toolTiers?: {
    axe: EquippedToolTier;
    pickaxe: EquippedToolTier;
    hoe: HoeTier;
    weapon: EquippedToolTier;
  };
  openStorageId?: string | null;
  nightDarkness: number;
  biome?: BiomeId;
  weather: WeatherMode;
  chunks: Map<string, ResourceInstance[]>;
  structures: KingdomStructureInstance[];
  tanks: TankEntity[];
  activeTankId: string | null;
  saplings: SaplingEntity[];
  chests: TreasureChest[];
  colony: ColonyState;
  wildlife?: WildlifeCritter[];
  enemies: EnemyEntity[];
  projectiles: Projectile[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  abilityRings: Array<{ x: number; y: number; radius: number; maxRadius: number; color: string; life: number; maxLife: number }>;
  rainbowTrail: Array<{ x: number; y: number; life: number }>;
  heroAttackSwing: number;
  buildMode: boolean;
  buildKind: StructureKind;
  pointerWorldX: number;
  pointerWorldY: number;
  pendingOrder: MichiOrderKind | null;
}

interface DrawItem {
  y: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

export class CanvasRenderer {
  public zoom = 1.56;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private chunkCanvasCache = new Map<string, HTMLCanvasElement>();
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;

    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 256;
    this.lightCanvas.height = 144;
    const lctx = this.lightCanvas.getContext('2d');
    if (!lctx) throw new Error('Lighting canvas unavailable');
    this.lightCtx = lctx;
  }

  public resetWorldCache(): void {
    this.chunkCanvasCache.clear();
  }

  private ensureSize(): { w: number; h: number } {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(320, Math.round(rect.width * dpr));
    const targetH = Math.max(240, Math.round(rect.height * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: rect.width, h: rect.height };
  }

  private getOrBakeChunk(worldGen: WorldGen, cx: number, cy: number): HTMLCanvasElement {
    const key = `${cx},${cy}`;
    const existing = this.chunkCanvasCache.get(key);
    if (existing) return existing;

    const c = document.createElement('canvas');
    c.width = CHUNK_PX;
    c.height = CHUNK_PX;
    const g = c.getContext('2d')!;
    const baseTx = cx * CHUNK_TILES;
    const baseTy = cy * CHUNK_TILES;

    // Pass 1: Smooth continuous base biome / water fill (no harsh checker grid!)
    for (let ty = 0; ty < CHUNK_TILES; ty++) {
      for (let tx = 0; tx < CHUNK_TILES; tx++) {
        const gx = baseTx + tx;
        const gy = baseTy + ty;
        const tile = worldGen.sample(gx, gy);
        const pal = BIOME_PALETTE[tile.biome];
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;

        if (tile.water) {
          g.fillStyle = pal.base;
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          // Smooth organic water depth ripples & sunlit reflections
          const w1 = hash2D(gx, gy, worldGen.seed + 211);
          const w2 = hash2D(gx + 3, gy - 2, worldGen.seed + 419);
          g.fillStyle = 'rgba(132, 168, 160, 0.16)';
          g.beginPath();
          g.ellipse(px + w1 * 18 + 3, py + w2 * 16 + 4, 11, 5, 0.1, 0, Math.PI * 2);
          g.fill();
          if (w1 > 0.72) {
            // Submerged mossy riverbed pebble
            g.fillStyle = 'rgba(38, 56, 52, 0.34)';
            g.beginPath();
            g.ellipse(px + 12, py + 13, 6.5, 4, 0.2, 0, Math.PI * 2);
            g.fill();
          }
          if (w2 > 0.65) {
            g.fillStyle = 'rgba(198, 224, 214, 0.18)';
            g.fillRect(px + 3, py + 10 + Math.floor(w1 * 6), 13, 1.5);
          }
        } else {
          // Uniform smooth biome base, then layered organic painterly dabs
          g.fillStyle = pal.base;
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // Pass 2: Painterly organic texture dabs, warm dirt path blending, and dense HD-2D grass tufts!
    for (let ty = 0; ty < CHUNK_TILES; ty++) {
      for (let tx = 0; tx < CHUNK_TILES; tx++) {
        const gx = baseTx + tx;
        const gy = baseTy + ty;
        const tile = worldGen.sample(gx, gy);
        if (tile.water) continue;

        const pal = BIOME_PALETTE[tile.biome];
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;
        const h1 = hash2D(gx, gy, worldGen.seed + 313);
        const h2 = hash2D(gx * 3 + 1, gy * 5 + 2, worldGen.seed + 617);

        // Soft organic biome-seam & shoreline blending so borders look hand-painted instead of rigid 24px squares!
        const leftTile = worldGen.sample(gx - 1, gy);
        const topTile = worldGen.sample(gx, gy - 1);
        if (!leftTile.water && leftTile.biome !== tile.biome) {
          const lpal = BIOME_PALETTE[leftTile.biome];
          g.fillStyle = lpal.base;
          g.beginPath();
          g.ellipse(px + 2, py + 7 + h1 * 10, 7 + h2 * 4, 10 + h1 * 4, 0, 0, Math.PI * 2);
          g.fill();
        }
        if (!topTile.water && topTile.biome !== tile.biome) {
          const tpal = BIOME_PALETTE[topTile.biome];
          g.fillStyle = tpal.base;
          g.beginPath();
          g.ellipse(px + 7 + h2 * 10, py + 2, 10 + h1 * 4, 7 + h2 * 4, 0, 0, Math.PI * 2);
          g.fill();
        }

        // Soft organic sunlit & shadow canopy mottling across tiles (kills grid lines!)
        g.fillStyle = h1 > 0.5 ? pal.alt : pal.dark;
        g.globalAlpha = 0.28;
        g.beginPath();
        g.ellipse(
          px + 5 + h1 * 14,
          py + 5 + h2 * 14,
          14 + h1 * 7,
          10 + h2 * 6,
          h1 * 2.4,
          0,
          Math.PI * 2
        );
        g.fill();
        g.globalAlpha = 1;

        // Smooth hand-painted forest trail along the 4 open roads & subtle warm hearthstone earth around campfire!
        const distCamp = Math.hypot(gx, gy + 1.4);
        const onRoad = worldGen.isOnOpenRoad(gx, gy);

        if (distCamp < 1.9 && !onRoad) {
          // Soft circular worn earth hearth beneath the starter campfire
          g.fillStyle = '#b99762';
          g.globalAlpha = 0.72;
          g.beginPath();
          g.ellipse(px + 12, py + 12, 13, 11, h1, 0, Math.PI * 2);
          g.fill();
          g.globalAlpha = 1;
          continue;
        }

        if (onRoad) {
          const roadBase = '#bfa06b';
          const roadEdge = '#a68755';
          // Smooth continuous roadbed fill (no ugly caterpillar circles!)
          g.fillStyle = roadBase;
          g.fillRect(px, py, TILE_SIZE, TILE_SIZE);

          // Organic grassy encroachment on tiles that sit at the edge of the road
          const nRoad = worldGen.isOnOpenRoad(gx, gy - 1);
          const sRoad = worldGen.isOnOpenRoad(gx, gy + 1);
          const wRoad = worldGen.isOnOpenRoad(gx - 1, gy);
          const eRoad = worldGen.isOnOpenRoad(gx + 1, gy);

          g.fillStyle = pal.base;
          if (!nRoad) {
            g.fillRect(px, py, TILE_SIZE, 4 + Math.floor(h1 * 3));
            g.beginPath();
            g.ellipse(px + 6 + h2 * 12, py + 5, 7, 3.5, 0, 0, Math.PI * 2);
            g.fill();
          }
          if (!sRoad) {
            g.fillRect(px, py + TILE_SIZE - 5 - Math.floor(h2 * 3), TILE_SIZE, 8);
            g.beginPath();
            g.ellipse(px + 6 + h1 * 12, py + TILE_SIZE - 5, 7, 3.5, 0, 0, Math.PI * 2);
            g.fill();
          }
          if (!wRoad) {
            g.fillRect(px, py, 4 + Math.floor(h2 * 3), TILE_SIZE);
            g.beginPath();
            g.ellipse(px + 5, py + 6 + h1 * 12, 3.5, 7, 0, 0, Math.PI * 2);
            g.fill();
          }
          if (!eRoad) {
            g.fillRect(px + TILE_SIZE - 5 - Math.floor(h1 * 3), py, 8, TILE_SIZE);
            g.beginPath();
            g.ellipse(px + TILE_SIZE - 5, py + 6 + h2 * 12, 3.5, 7, 0, 0, Math.PI * 2);
            g.fill();
          }

          // Subtle worn earth grain & warm flagstones
          g.fillStyle = roadEdge;
          g.globalAlpha = 0.35;
          g.beginPath();
          g.ellipse(px + 7 + h1 * 10, py + 7 + h2 * 10, 6.5, 4.2, h1, 0, Math.PI * 2);
          g.fill();
          g.globalAlpha = 1;

          if (h1 > 0.66) {
            g.fillStyle = '#9c9280';
            g.beginPath();
            g.ellipse(px + 7 + h2 * 10, py + 7 + h1 * 9, 3.4, 2.2, h2 * 0.6, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#c4baa6';
            g.beginPath();
            g.ellipse(px + 6.5 + h2 * 10, py + 6.5 + h1 * 9, 2.0, 1.2, h2 * 0.6, 0, Math.PI * 2);
            g.fill();
          }
          continue;
        }

        // Biome-specific organic ground details (grass blades, petals, autumn leaves, sunflowers, bioluminescent spores, snowdrifts)
        if (
          tile.biome === 'meadow' ||
          tile.biome === 'forest' ||
          tile.biome === 'redwood' ||
          tile.biome === 'jungle' ||
          tile.biome === 'sunflower' ||
          tile.biome === 'cherry' ||
          tile.biome === 'swamp'
        ) {
          const tuftCount = h1 > 0.35 ? 3 : 2;
          for (let k = 0; k < tuftCount; k++) {
            const txOff = ((h1 * 31 + k * 7.3) % 1) * 18 + 3;
            const tyOff = ((h2 * 29 + k * 9.1) % 1) * 18 + 4;
            g.fillStyle = k === 0 ? pal.dark : pal.alt;
            g.fillRect(px + txOff, py + tyOff - 3, 1.6, 4.2);
            g.fillRect(px + txOff + 2.2, py + tyOff - 4.2, 1.6, 5.2);
            g.fillRect(px + txOff + 4.3, py + tyOff - 2.4, 1.5, 3.6);
          }
          if (h1 > 0.72) {
            g.fillStyle =
              tile.biome === 'sunflower'
                ? h2 > 0.45
                  ? '#ffd43b'
                  : '#b689f2'
                : pal.accent;
            g.beginPath();
            g.arc(
              px + 5 + h2 * 13,
              py + 6 + h1 * 11,
              tile.biome === 'cherry' || tile.biome === 'sunflower' ? 1.9 : 1.5,
              0,
              Math.PI * 2
            );
            g.fill();
          }
        } else if (tile.biome === 'mushroom_forest' && h1 > 0.62) {
          g.fillStyle = h2 > 0.5 ? 'rgba(123, 247, 212, 0.55)' : 'rgba(196, 138, 255, 0.52)';
          g.beginPath();
          g.arc(px + 6 + h2 * 12, py + 6 + h1 * 12, 2.0, 0, Math.PI * 2);
          g.fill();
        } else if (tile.biome === 'autumn' && h1 > 0.55) {
          g.fillStyle = h2 > 0.5 ? '#e07b34' : '#f0b844';
          g.beginPath();
          g.ellipse(px + 6 + h1 * 12, py + 6 + h2 * 12, 2.6, 1.4, h1 * 3, 0, Math.PI * 2);
          g.fill();
        } else if (tile.biome === 'desert' && h1 > 0.62) {
          g.fillStyle = 'rgba(248, 232, 182, 0.35)';
          g.fillRect(px + 3, py + 8 + h2 * 8, 15, 1.5);
        } else if (tile.biome === 'snow' && h1 > 0.6) {
          g.fillStyle = 'rgba(255, 255, 255, 0.52)';
          g.beginPath();
          g.ellipse(px + 12, py + 12, 9, 4.5, 0.2, 0, Math.PI * 2);
          g.fill();
        } else if (tile.biome === 'crystal' && h1 > 0.72) {
          g.fillStyle = 'rgba(148, 240, 255, 0.55)';
          g.fillRect(px + 6 + h2 * 10, py + 6 + h1 * 10, 2.2, 2.2);
        } else if (tile.biome === 'ember' && h1 > 0.78) {
          g.fillStyle = 'rgba(255, 118, 52, 0.55)';
          g.fillRect(px + 6 + h2 * 10, py + 6 + h1 * 10, 2.4, 1.6);
        }
      }
    }

    // Pass 3: True 2.5D vertical earthen/stone riverbank cliff ledges + shoreline reeds/cattails!
    for (let ty = 0; ty < CHUNK_TILES; ty++) {
      for (let tx = 0; tx < CHUNK_TILES; tx++) {
        const gx = baseTx + tx;
        const gy = baseTy + ty;
        const tile = worldGen.sample(gx, gy);
        if (!tile.water) continue;

        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;
        const h = hash2D(gx, gy, worldGen.seed + 823);

        const north = worldGen.sample(gx, gy - 1);
        const west = worldGen.sample(gx - 1, gy);
        const east = worldGen.sample(gx + 1, gy);
        const south = worldGen.sample(gx, gy + 1);

        if (!north.water) {
          // Vertical earthen/rocky cliff face dropping into water
          g.fillStyle = '#533f31';
          g.fillRect(px, py, TILE_SIZE, 10);
          g.fillStyle = '#755a44';
          g.fillRect(px, py + 1.5, TILE_SIZE, 4.5);
          // Stone speckles on bank wall
          if (h > 0.45) {
            g.fillStyle = '#8b735c';
            g.fillRect(px + 4 + h * 10, py + 3, 5, 3);
          }
          // Lush overhanging grass lip
          g.fillStyle = '#577c32';
          g.fillRect(px, py, TILE_SIZE, 3);
          g.fillStyle = '#7ea343';
          g.fillRect(px + 2, py, TILE_SIZE - 4, 1.5);
          // Dark water shadow & soft foam line
          g.fillStyle = 'rgba(22, 34, 32, 0.36)';
          g.fillRect(px, py + 10, TILE_SIZE, 3.5);
          g.fillStyle = 'rgba(210, 232, 224, 0.3)';
          g.fillRect(px + 1, py + 11, TILE_SIZE - 2, 1.5);

          // Shoreline reeds / cattails on select bank tiles (like reference!)
          if (h > 0.68) {
            g.fillStyle = '#4e732d';
            g.fillRect(px + 7, py - 5, 1.6, 9);
            g.fillRect(px + 11, py - 7, 1.6, 11);
            g.fillStyle = '#6c4728';
            g.fillRect(px + 10.6, py - 7, 2.4, 3.5);
          }
        }
        if (!west.water) {
          g.fillStyle = '#5c4736';
          g.fillRect(px, py, 5, TILE_SIZE);
          g.fillStyle = '#628438';
          g.fillRect(px, py, 2.5, TILE_SIZE);
          g.fillStyle = 'rgba(210, 232, 224, 0.25)';
          g.fillRect(px + 5, py + 1, 1.6, TILE_SIZE - 2);
        }
        if (!east.water) {
          g.fillStyle = '#4a382a';
          g.fillRect(px + TILE_SIZE - 5, py, 5, TILE_SIZE);
          g.fillStyle = '#52752e';
          g.fillRect(px + TILE_SIZE - 2.5, py, 2.5, TILE_SIZE);
          g.fillStyle = 'rgba(210, 232, 224, 0.25)';
          g.fillRect(px + TILE_SIZE - 6.6, py + 1, 1.6, TILE_SIZE - 2);
        }
        if (!south.water) {
          g.fillStyle = 'rgba(210, 232, 224, 0.26)';
          g.fillRect(px + 1, py + TILE_SIZE - 2.8, TILE_SIZE - 2, 1.8);
          if (h > 0.72) {
            g.fillStyle = '#577a32';
            g.fillRect(px + 9, py + TILE_SIZE - 6, 1.6, 6);
            g.fillRect(px + 12, py + TILE_SIZE - 8, 1.6, 8);
            g.fillStyle = '#6e492a';
            g.fillRect(px + 11.6, py + TILE_SIZE - 8, 2.4, 3);
          }
        }
      }
    }

    if (this.chunkCanvasCache.size > 48) {
      const oldest = this.chunkCanvasCache.keys().next().value;
      if (oldest) this.chunkCanvasCache.delete(oldest);
    }
    this.chunkCanvasCache.set(key, c);
    return c;
  }

  public render(state: RenderState): void {
    const { w, h } = this.ensureSize();
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#2d4438';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-state.cameraX, -state.cameraY);

    const halfW = w / (2 * this.zoom) + 64;
    const halfH = h / (2 * this.zoom) + 64;
    const minCx = Math.floor((state.cameraX - halfW) / CHUNK_PX);
    const maxCx = Math.floor((state.cameraX + halfW) / CHUNK_PX);
    const minCy = Math.floor((state.cameraY - halfH) / CHUNK_PX);
    const maxCy = Math.floor((state.cameraY + halfH) / CHUNK_PX);

    // 1. Draw pre-baked HD-2D terrain chunks (+1px overlap eliminates subpixel seams)
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const baked = this.getOrBakeChunk(state.worldGen, cx, cy);
        ctx.drawImage(baked, cx * CHUNK_PX, cy * CHUNK_PX, CHUNK_PX + 1, CHUNK_PX + 1);
      }
    }

    // 2. Animated water lilies, swimming koi fish, wave glints + stepping stones + boat + bridges
    const minTx = Math.floor((state.cameraX - halfW) / TILE_SIZE);
    const maxTx = Math.ceil((state.cameraX + halfW) / TILE_SIZE);
    const minTy = Math.floor((state.cameraY - halfH) / TILE_SIZE);
    const maxTy = Math.ceil((state.cameraY + halfH) / TILE_SIZE);
    drawAnimatedWaterLife(
      ctx,
      minTx,
      maxTx,
      minTy,
      maxTy,
      state.elapsed,
      state.worldGen.seed,
      (gx, gy) => state.worldGen.isWaterAt(gx, gy)
    );
    this.drawRiverProps(ctx, state);

    // 3. Runic Sanctuary ground magic circle + rainbow trails + ability shockwaves + order marker
    this.drawGroundOverlays(ctx, state);

    // 4. Build Y-sorted draw queue for crisp 2.5D depth
    const drawList: DrawItem[] = [];
    const hero = getHeroMichi(state.colony);

    // Discoverable 2.5D Carved World Mines (starter + infinite procedural regions!)
    const viewRadius = Math.max(halfW, halfH) + 160;
    for (const mine of state.worldGen.getMinesNear(state.cameraX, state.cameraY, viewRadius)) {
      if (
        Math.abs(mine.x - state.cameraX) > halfW + 90 ||
        Math.abs(mine.y - state.cameraY) > halfH + 90
      ) {
        continue;
      }
      drawList.push({
        y: mine.y + 8,
        draw: (c) => drawMineEntrance(c, mine, state.elapsed),
      });
    }

    // Discoverable 2.5D World Landmarks (starter + infinite procedural temples, towers & sanctuaries!)
    for (const lm of state.worldGen.getLandmarksNear(state.cameraX, state.cameraY, viewRadius)) {
      if (
        Math.abs(lm.x - state.cameraX) > halfW + 120 ||
        Math.abs(lm.y - state.cameraY) > halfH + 130
      ) {
        continue;
      }
      drawList.push({
        y: lm.y - 6,
        draw: (c) => drawWorldLandmark(c, lm, state.elapsed),
      });
    }

    // Camp Island decorative tent + glowing orange campfire (north island!)
    const campIsland = state.worldGen.campIsland;
    drawList.push({
      y: campIsland.y - 16,
      draw: (c) => this.drawCampTent(c, campIsland.x - 16, campIsland.y - 16),
    });
    drawList.push({
      y: campIsland.y + 4,
      draw: (c) => this.drawCampfireProp(c, campIsland.x + 10, campIsland.y + 4, state.elapsed, 0.9),
    });

    // Resources (painterly 2.5D trees, flora, berry shrubs, faceted rocks & ore veins!)
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const list = state.chunks.get(`${cx},${cy}`);
        if (!list) continue;
        for (const r of list) {
          if (
            Math.abs(r.x - state.cameraX) > halfW + 100 ||
            r.y - state.cameraY > halfH + 150 ||
            state.cameraY - r.y > halfH + 64
          ) {
            continue;
          }
          drawList.push({
            y: r.y,
            draw: (c) => {
              drawPainterlyResource(c, r, state.elapsed, hero.x, hero.y);
              // Diegetic chopping/mining progress bar while resource is damaged
              if (r.hp > 0 && r.hp < r.maxHp) {
                const pct = Math.max(0, Math.min(1, r.hp / Math.max(1, r.maxHp)));
                const barY = r.y - 24;
                c.fillStyle = 'rgba(14, 16, 14, 0.85)';
                c.fillRect(r.x - 11, barY, 22, 3.8);
                c.fillStyle = pct > 0.45 ? '#ffd166' : '#ff7b54';
                c.fillRect(r.x - 10, barY + 0.8, 20 * pct, 2.2);
              }
            },
          });
        }
      }
    }

    // Planted growing saplings (reforestation cycle!)
    for (const sap of state.saplings) {
      if (
        Math.abs(sap.x - state.cameraX) > halfW + 40 ||
        Math.abs(sap.y - state.cameraY) > halfH + 40
      ) {
        continue;
      }
      drawList.push({
        y: sap.y,
        draw: (c) => this.drawSapling(c, sap, state.elapsed),
      });
    }

    // Treasure chests
    for (const chest of state.chests) {
      drawList.push({
        y: chest.y,
        draw: (c) => this.drawTreasureChest(c, chest, state.elapsed),
      });
    }

    // Kingdom structures (excluding bridges, stone roads & spike traps which are drawn flat on ground/water)
    for (const s of state.structures) {
      if (s.kind === 'puente' || s.kind === 'camino' || s.kind === 'trampa_estacas') continue;
      drawList.push({
        y: s.kind === 'parcela' ? s.y - 16 : s.y,
        draw: (c) =>
          this.drawStructure(
            c,
            s,
            state.elapsed,
            state.era,
            s.id === state.openStorageId,
            state.nightDarkness,
            state.structures
          ),
      });
    }

    // Enemies
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      drawList.push({
        y: e.y,
        draw: (c) => this.drawEnemy(c, e),
      });
    }

    // Pilotable Michi Tanks!
    for (const tank of state.tanks) {
      drawList.push({
        y: tank.y + 4,
        draw: (c) =>
          this.drawTank(c, tank, tank.id === state.activeTankId, state.elapsed, state.nightDarkness),
      });
    }

    // All Colony Michis + Playable Michi Hero!
    for (const m of state.colony.michis) {
      const isHero = m.instanceId === hero.instanceId;
      if (isHero && state.activeTankId) {
        // Hero Michi is currently inside the piloted tank commander hatch!
        continue;
      }
      const isSelected = matchesCommandTarget(m, state.colony.selectedTarget, hero.instanceId);
      const inShallowWater = state.worldGen.isWaterAt(Math.floor(m.x / TILE_SIZE), Math.floor(m.y / TILE_SIZE));
      drawList.push({
        y: m.y,
        draw: (c) => {
          // Cute animated water ripple ring when wading through shallow lakes/rivers!
          if (inShallowWater) {
            const rip = (state.elapsed * 2.2 + m.x * 0.03) % 1;
            c.strokeStyle = `rgba(218, 248, 246, ${(1 - rip) * 0.68})`;
            c.lineWidth = 1.3;
            c.beginPath();
            c.ellipse(m.x, m.y + 4, 8 + rip * 10, 3.5 + rip * 4.5, 0, 0, Math.PI * 2);
            c.stroke();
          }

          // Subtle ground ring for Hero or Selected Michis
          if (isHero) {
            c.strokeStyle = 'rgba(130, 232, 255, 0.72)';
            c.lineWidth = 1.6;
            c.beginPath();
            c.ellipse(m.x, m.y + 4, 12, 5.2, 0, 0, Math.PI * 2);
            c.stroke();
          } else if (isSelected && state.colony.selectedTarget.scope === 'single') {
            c.strokeStyle = 'rgba(255, 214, 102, 0.9)';
            c.lineWidth = 1.8;
            c.beginPath();
            c.ellipse(m.x, m.y + 4, 12, 5.2, 0, 0, Math.PI * 2);
            c.stroke();
          }

          const isPhoto = isPhotoCutoutMichi(m.defId);

          drawMichiSprite(c, {
            defId: m.defId,
            x: m.x,
            y: m.y,
            animPhase: m.animPhase,
            facingX: m.facingX,
            isMoving: m.state === 'move' || m.state === 'fight',
            isAbilityActive: m.abilityActiveTimer > 0,
            isQuirking: m.state === 'quirk',
            isGiant: m.giantTimer > 0,
            isFloppaMode: m.floppaModeTimer > 0,
            breadLost: m.breadLostTimer > 0,
            isSleeping: m.state === 'sleep',
            hitFlash: m.hitFlash > 0,
            scale: isPhoto ? 1.18 : 1.16,
          });

          // Visible animated tool in paw (Axe / Pickaxe / Hoe / Hammer / Sword / Sapling)!
          const working =
            m.state === 'gather' ||
            m.state === 'build' ||
            m.state === 'fight' ||
            (isHero && state.heroAttackSwing > 0);
          this.drawHeldTool(
            c,
            m.x,
            m.y,
            m.facingX,
            m.job ?? 'guardia',
            m.defId,
            isHero,
            working,
            state.elapsed,
            m.animPhase,
            state.toolTiers
          );

          // Hero attack slash arc
          if (isHero && state.heroAttackSwing > 0) {
            const ang = Math.atan2(m.facingY, m.facingX);
            c.strokeStyle = 'rgba(255, 240, 192, 0.85)';
            c.lineWidth = 3;
            c.beginPath();
            c.arc(m.x, m.y - 8, 24, ang - 0.85, ang + 0.85);
            c.stroke();
          }

          // Armor shield badge on King and Guardias/Bananas when Kingdom Armor is crafted!
          const armorTier = state.armorTier ?? 'ninguna';
          if (armorTier !== 'ninguna' && (isHero || m.job === 'guardia')) {
            const armorColors: Record<Exclude<ArmorTier, 'ninguna'>, { fill: string; rim: string }> = {
              cuero: { fill: '#a86a42', rim: '#f0cfa8' },
              bronce: { fill: '#d49246', rim: '#fae0a8' },
              hierro: { fill: '#b8c4cf', rim: '#f8fafc' },
              oro: { fill: '#ffd647', rim: '#fff8c2' },
              cristal: { fill: '#6de3ff', rim: '#e0fbff' },
              blindada: { fill: '#ffd166', rim: '#fff5cc' },
            };
            const palette = armorColors[armorTier];
            c.save();
            c.translate(m.x + 10.5, m.y - 6);
            c.fillStyle = palette.fill;
            c.strokeStyle = '#1e1915';
            c.lineWidth = 1.1;
            c.beginPath();
            c.moveTo(0, -4.5);
            c.lineTo(4, -2.8);
            c.lineTo(3.4, 2.2);
            c.lineTo(0, 5);
            c.lineTo(-3.4, 2.2);
            c.lineTo(-4, -2.8);
            c.closePath();
            c.fill();
            c.stroke();
            c.fillStyle = palette.rim;
            c.fillRect(-1.2, -2.4, 2.4, 4.2);
            c.restore();
          }

          // Visible carried resource bundle when hauling loot to Almacén / Granero!
          if (m.carryingItem && (m.carryingAmount ?? 0) > 0) {
            const itemDef = getItemDef(m.carryingItem);
            const carryY = m.y - (isPhoto ? 34 : 20) + Math.sin(state.elapsed * 4.5 + m.animPhase) * 0.85;
            const carryX = m.x + (m.facingX >= 0 ? 9 : -9);
            c.save();
            c.translate(carryX, carryY);
            c.fillStyle = '#5c3c1e';
            c.strokeStyle = '#1d140c';
            c.lineWidth = 1.1;
            c.beginPath();
            c.roundRect(-6.5, -5.5, 13, 11, 2.5);
            c.fill();
            c.stroke();
            c.fillStyle = itemDef?.color ?? '#ffd166';
            c.fillRect(-4.5, -3.5, 9, 7);
            c.fillStyle = '#14110e';
            c.font = '800 6px "Plus Jakarta Sans", sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText(`${m.carryingAmount}`, 0, 0.5);
            c.restore();
          }

          // Golden King Crown above the active Hero Michi!
          const topOffset = isPhoto ? 42 : 26;
          if (isHero) {
            const bob = Math.sin(state.elapsed * 4) * 1.1;
            const cy = m.y - topOffset - 4 + bob;
            c.save();
            c.translate(m.x, cy);
            c.fillStyle = '#ffd15c';
            c.strokeStyle = '#3a2208';
            c.lineWidth = 1.1;
            c.beginPath();
            c.moveTo(-6, 3);
            c.lineTo(-7, -3);
            c.lineTo(-2.5, 0);
            c.lineTo(0, -5);
            c.lineTo(2.5, 0);
            c.lineTo(7, -3);
            c.lineTo(6, 3);
            c.closePath();
            c.fill();
            c.stroke();
            c.fillStyle = '#e84a5f';
            c.fillRect(-1, -1.5, 2, 2);
            c.restore();
          } else {
            // Crisp specialized job badge pill beneath autonomous michi
            const jobMeta = MICHI_JOBS[m.job ?? 'guardia'];
            if (jobMeta) {
              c.save();
              c.font = '700 6.5px "Plus Jakarta Sans", sans-serif';
              c.textAlign = 'center';
              c.textBaseline = 'middle';
              c.fillStyle = 'rgba(18, 16, 14, 0.82)';
              c.beginPath();
              c.roundRect(m.x - 10, m.y + 5.5, 20, 8.5, 3);
              c.fill();
              c.strokeStyle = jobMeta.color;
              c.lineWidth = 0.85;
              c.stroke();
              c.fillStyle = jobMeta.color;
              c.fillText(jobMeta.short, m.x, m.y + 10);
              c.restore();
            }
          }

          // Compact HP bar if hurt
          if (m.hp < m.maxHp) {
            c.fillStyle = 'rgba(16, 18, 16, 0.75)';
            c.fillRect(m.x - 10, m.y - topOffset, 20, 3);
            c.fillStyle = '#7ee787';
            c.fillRect(m.x - 9.5, m.y - topOffset + 0.5, 19 * Math.max(0, m.hp / m.maxHp), 2);
          }

          // Meme quirk / order speech bubble!
          if (m.bubbleTimer > 0 && m.bubbleText) {
            this.drawSpeechBubble(
              c,
              m.x,
              m.y - (isPhoto ? 49 : 33),
              m.bubbleText,
              Math.min(1, m.bubbleTimer * 2)
            );
          }
        },
      });
    }

    // Peaceful ground wildlife (Y-sorted cleanly with trees, Michis & buildings!)
    if (state.wildlife) {
      for (const critter of state.wildlife) {
        if (isAirborneWildlife(critter.species)) continue;
        if (
          Math.abs(critter.x - state.cameraX) > halfW + 40 ||
          Math.abs(critter.y - state.cameraY) > halfH + 40
        ) {
          continue;
        }
        drawList.push({
          y: critter.y,
          draw: (c) => drawWildlifeCritter(c, critter, state.elapsed, state.nightDarkness),
        });
      }
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) {
      item.draw(ctx);
    }

    // Airborne peaceful wildlife (songbirds, parrots & fluttering butterflies swooping above canopies!)
    if (state.wildlife) {
      for (const critter of state.wildlife) {
        if (!isAirborneWildlife(critter.species)) continue;
        if (
          Math.abs(critter.x - state.cameraX) > halfW + 50 ||
          Math.abs(critter.y - state.cameraY) > halfH + 60
        ) {
          continue;
        }
        drawWildlifeCritter(ctx, critter, state.elapsed, state.nightDarkness);
      }
    }

    // 5. Projectiles, particles, floating combat/loot text & blueprint placement preview
    this.drawFx(ctx, state);

    // 6. Dappled forest sunbeams & drifting biome pollen/petals/spores/fireflies!
    if (state.biome) {
      drawForestSunbeams(
        ctx,
        halfW,
        halfH,
        state.cameraX,
        state.cameraY,
        state.biome,
        state.elapsed,
        state.nightDarkness
      );
    }
    this.drawAmbientMotes(ctx, state, halfW, halfH);

    ctx.restore();

    // 7. Compact night lighting cutout (only runs at dusk/night -> zero midday CPU cost)
    if (state.nightDarkness > 0.03) {
      this.drawNightLighting(ctx, state, w, h);
    }
  }

  private drawRiverProps(ctx: CanvasRenderingContext2D, state: RenderState): void {
    // Stepping stones across the river
    for (const st of state.worldGen.steppingStones) {
      ctx.fillStyle = 'rgba(205, 230, 224, 0.25)';
      ctx.beginPath();
      ctx.ellipse(st.x, st.y + 3, st.r + 2.5, st.r * 0.65 + 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d5246';
      ctx.strokeStyle = '#241e18';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(st.x, st.y + 2, st.r, st.r * 0.66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8b7b68';
      ctx.beginPath();
      ctx.ellipse(st.x - 1, st.y - 0.5, st.r * 0.82, st.r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tiny moss tuft on stone
      ctx.fillStyle = '#62893c';
      ctx.beginPath();
      ctx.arc(st.x - 4, st.y - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moored wooden rowboat gently bobbing near the NW treasure islet
    const b = state.worldGen.rowboatPos;
    const bob = Math.sin(state.elapsed * 2.1) * 1.4;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.rotate(-0.45);
    ctx.fillStyle = 'rgba(20, 32, 30, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7d5636';
    ctx.strokeStyle = '#251a12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#583b24';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9a6d45';
    ctx.fillRect(-2, -4.5, 4, 9);
    ctx.restore();

    // Wooden bridges & Cobblestone roads placed by player
    for (const s of state.structures) {
      if (s.kind === 'puente') {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.globalAlpha = s.built ? 1 : 0.6;
        ctx.fillStyle = '#7e5534';
        ctx.strokeStyle = '#281b11';
        ctx.lineWidth = 1.3;
        ctx.fillRect(-16, -12, 32, 24);
        ctx.strokeRect(-16, -12, 32, 24);
        ctx.fillStyle = '#9b6c44';
        for (let x = -13; x <= 11; x += 6) {
          ctx.fillRect(x, -10, 4.5, 20);
        }
        ctx.fillStyle = '#593b22';
        ctx.fillRect(-16, -12, 32, 3);
        ctx.fillRect(-16, 9, 32, 3);
        ctx.restore();
      } else if (s.kind === 'camino') {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.globalAlpha = s.built ? 0.96 : 0.52;
        // Soft sandy mortar base
        ctx.fillStyle = '#7a7367';
        ctx.beginPath();
        ctx.roundRect(-14, -10, 28, 20, 5);
        ctx.fill();
        // Hand-laid cobblestones
        const stones = [
          [-10, -7, 8, 6, '#aba599'],
          [-1, -7, 10, 6, '#989184'],
          [-11, 0, 10, 7, '#999286'],
          [1, 0, 9, 7, '#b5afa2'],
        ] as const;
        ctx.strokeStyle = '#47423a';
        ctx.lineWidth = 0.85;
        for (const [sx, sy, sw, sh, col] of stones) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.roundRect(sx, sy, sw, sh, 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      } else if (s.kind === 'trampa_estacas') {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.globalAlpha = s.built ? 0.96 : 0.52;
        // Shallow recessed timber pit bed
        ctx.fillStyle = '#5c4936';
        ctx.strokeStyle = '#291e14';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(-14, -10, 28, 20, 4);
        ctx.fill();
        ctx.stroke();
        // Sharpened wooden/iron spikes in staggered 2x3 rows
        const spikes = [
          [-9, -3],
          [0, -3],
          [9, -3],
          [-6, 4],
          [3, 4],
          [10, 4],
        ] as const;
        for (const [sx, sy] of spikes) {
          ctx.fillStyle = '#b8864c';
          ctx.beginPath();
          ctx.moveTo(sx - 2.6, sy + 2);
          ctx.lineTo(sx, sy - 6.5);
          ctx.lineTo(sx + 2.6, sy + 2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#24180d';
          ctx.lineWidth = 0.85;
          ctx.stroke();
          // Glinting stone/iron spike tip
          ctx.fillStyle = '#dbe4ed';
          ctx.beginPath();
          ctx.moveTo(sx - 1.1, sy - 3.2);
          ctx.lineTo(sx, sy - 6.8);
          ctx.lineTo(sx + 1.1, sy - 3.2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  private drawGroundOverlays(ctx: CanvasRenderingContext2D, state: RenderState): void {
    // Rotating cyan magic rune circle under Runic Sanctuary!
    const sanc = state.structures.find((s) => s.kind === 'santuario');
    if (sanc) {
      ctx.save();
      ctx.translate(sanc.x, sanc.y + 4);
      const pulse = 0.72 + Math.sin(state.elapsed * 2.8) * 0.22;
      ctx.strokeStyle = `rgba(116, 224, 255, ${0.58 * pulse})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 21, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(164, 240, 255, ${0.42 * pulse})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 14.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating runic ticks
      for (let i = 0; i < 8; i++) {
        const a = state.elapsed * 0.45 + (i * Math.PI) / 4;
        const rx = Math.cos(a) * 29;
        const ry = Math.sin(a) * 17.5;
        ctx.fillStyle = `rgba(166, 244, 255, ${0.75 * pulse})`;
        ctx.fillRect(rx - 1.5, ry - 1.5, 3, 3);
      }
      ctx.restore();
    }

    // Ñam rainbow ground trail
    for (let i = 0; i < state.rainbowTrail.length; i++) {
      const tr = state.rainbowTrail[i];
      const alpha = Math.min(0.7, tr.life * 0.6);
      const colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#9b5de5'];
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = alpha;
      ctx.fillRect(tr.x - 3, tr.y - 1, 6, 3);
    }
    ctx.globalAlpha = 1;

    // Ability shockwave rings
    for (const ring of state.abilityRings) {
      const alpha = Math.max(0, ring.life / ring.maxLife);
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y + 2, ring.radius, ring.radius * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Command order flag marker in world
    const marker = state.colony.globalOrderMarker;
    if (marker) {
      const col =
        marker.kind === 'gather'
          ? '#96f279'
          : marker.kind === 'build'
            ? '#ffd166'
            : marker.kind === 'defend'
              ? '#ff7d6b'
              : '#74dcff';
      const pulse = 1 + Math.sin(state.elapsed * 7) * 0.14;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(marker.x, marker.y, 16 * pulse, 9.5 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Mini flagpole
      ctx.strokeStyle = '#f5eedc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(marker.x, marker.y);
      ctx.lineTo(marker.x, marker.y - 18);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(marker.x, marker.y - 18);
      ctx.lineTo(marker.x + 10, marker.y - 14);
      ctx.lineTo(marker.x, marker.y - 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawTank(
    ctx: CanvasRenderingContext2D,
    tank: TankEntity,
    isPiloted: boolean,
    elapsed: number,
    nightDarkness: number
  ): void {
    const bp = TANK_BLUEPRINTS[tank.kind];
    const isHeavy = tank.kind === 'michi_tanque';
    const scale = isHeavy ? 1.12 : 0.94;
    const hullMain = isHeavy ? '#586778' : '#f4cb42';
    const hullDark = isHeavy ? '#37424f' : '#c69720';
    const hullAccent = isHeavy ? '#e5bc63' : '#fff1a8';
    const turretMain = isHeavy ? '#68798c' : '#fbd858';
    const stroke = '#1c1f24';

    ctx.save();
    ctx.translate(tank.x, tank.y);

    // Subtle command ring when piloted
    if (isPiloted) {
      ctx.strokeStyle = 'rgba(255, 224, 122, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 6, 25 * scale, 13 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground contact shadow
    ctx.fillStyle = 'rgba(14, 18, 15, 0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 7, 23 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // --- HULL & ANIMATED TREADS (rotated along hullAngle) ---
    ctx.save();
    ctx.scale(scale, scale);
    ctx.rotate(tank.hullAngle);

    // Night / active headlight beams projecting forward (+X)
    if (isPiloted || nightDarkness > 0.16) {
      const beamAlpha = Math.max(isPiloted ? 0.14 : 0, nightDarkness * 0.34);
      const grad = ctx.createLinearGradient(18, 0, 82, 0);
      grad.addColorStop(0, `rgba(255, 240, 175, ${beamAlpha})`);
      grad.addColorStop(1, 'rgba(255, 240, 175, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(18, -9);
      ctx.lineTo(82, -24);
      ctx.lineTo(82, 24);
      ctx.lineTo(18, 9);
      ctx.closePath();
      ctx.fill();
    }

    // Left and right armored tracks
    for (const ty of [-13.5, 8.5]) {
      ctx.fillStyle = '#25292e';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-20, ty, 40, 5.4, 2.2);
      ctx.fill();
      ctx.stroke();

      // Animated scrolling cleats
      const offset = ((tank.treadPhase * 5) % 6 + 6) % 6;
      ctx.fillStyle = '#535b66';
      for (let cx = -18 + offset; cx < 18; cx += 6) {
        ctx.fillRect(cx, ty + 0.8, 2.2, 3.8);
      }
    }

    // Armored hull base
    ctx.fillStyle = hullDark;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-17.5, -10.5, 35, 21, 4);
    ctx.fill();
    ctx.stroke();

    // Sloped upper armor plate
    ctx.fillStyle = hullMain;
    ctx.beginPath();
    ctx.roundRect(-15, -8.5, 29, 17, 3);
    ctx.fill();

    // Front reinforced ram prow
    ctx.fillStyle = isHeavy ? '#cfd8e3' : '#5e4b2c';
    ctx.beginPath();
    ctx.moveTo(16, -9);
    ctx.lineTo(21, -6.5);
    ctx.lineTo(21, 6.5);
    ctx.lineTo(16, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accent trim & rear engine grille
    ctx.fillStyle = hullAccent;
    ctx.fillRect(8, -7, 3, 14);
    ctx.fillStyle = '#2b3036';
    ctx.fillRect(-15, -6, 6, 12);
    ctx.fillStyle = '#6f7b87';
    ctx.fillRect(-14, -4.5, 4, 2);
    ctx.fillRect(-14, -1, 4, 2);
    ctx.fillRect(-14, 2.5, 4, 2);

    // Headlight bulbs
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(15.5, -7.5, 2.4, 3);
    ctx.fillRect(15.5, 4.5, 2.4, 3);

    // Turbo ram flame burst when ramming!
    if (tank.ramCd > 4.4) {
      const flick = 1 + Math.sin(elapsed * 42) * 0.25;
      ctx.fillStyle = '#ff8b2b';
      ctx.beginPath();
      ctx.moveTo(-18, -5);
      ctx.lineTo(-30 * flick, 0);
      ctx.lineTo(-18, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff08a';
      ctx.beginPath();
      ctx.moveTo(-18, -2.5);
      ctx.lineTo(-24 * flick, 0);
      ctx.lineTo(-18, 2.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // --- INDEPENDENTLY ROTATING TURRET & CANNON ---
    ctx.save();
    ctx.translate(0, -3.5 * scale);
    ctx.scale(scale, scale);
    ctx.rotate(tank.turretAngle);

    const recoilShift = -tank.recoil * 5.5;
    const barrelLen = isHeavy ? 25 : 20;
    const barrelW = isHeavy ? 5.6 : 4.4;

    // Main cannon barrel with recoil
    ctx.fillStyle = '#3c4652';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(4 + recoilShift, -barrelW / 2, barrelLen, barrelW, 1.5);
    ctx.fill();
    ctx.stroke();

    // Flared muzzle brake
    ctx.fillStyle = isHeavy ? '#e5bc63' : '#262b30';
    ctx.fillRect(4 + barrelLen - 3.5 + recoilShift, -barrelW / 2 - 1, 4.2, barrelW + 2);
    ctx.strokeRect(4 + barrelLen - 3.5 + recoilShift, -barrelW / 2 - 1, 4.2, barrelW + 2);

    // Turret cupola
    ctx.fillStyle = turretMain;
    ctx.beginPath();
    ctx.roundRect(-10.5, -8.5, 20, 17, 5);
    ctx.fill();
    ctx.stroke();

    // Turret specular bevel
    ctx.fillStyle = hullAccent;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-7, -6.5, 13, 3);
    ctx.globalAlpha = 1;

    // Commander hatch (with Hero Michi ears poking out when piloted!)
    ctx.fillStyle = '#252b33';
    ctx.beginPath();
    ctx.arc(-2, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isPiloted) {
      // Cute hero Michi helmet & ears peeking out of hatch
      ctx.fillStyle = '#f8e6c1';
      ctx.beginPath();
      ctx.arc(-1.8, 0, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(-4.5, -3.2);
      ctx.lineTo(-6.2, -6.2);
      ctx.lineTo(-1.8, -4.2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4.5, 3.2);
      ctx.lineTo(-6.2, 6.2);
      ctx.lineTo(-1.8, 4.2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Closed hatch latch
      ctx.fillStyle = hullDark;
      ctx.beginPath();
      ctx.arc(-2, 0, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Crisp armor durability bar when damaged (or hit flash)
    if (tank.hp < tank.maxHp) {
      const w = 36;
      const ratio = Math.max(0, Math.min(1, tank.hp / Math.max(1, tank.maxHp)));
      ctx.fillStyle = 'rgba(18, 16, 14, 0.85)';
      ctx.fillRect(-w / 2, -26 * scale, w, 4.5);
      ctx.fillStyle = ratio > 0.35 ? '#f2c14e' : '#ef5350';
      ctx.fillRect(-w / 2 + 1, -26 * scale + 1, (w - 2) * ratio, 2.5);
    }

    // Subtle label badge on parked heavy tanks only when undamaged & unpiloted? No, keep world clean!
    void bp;
    ctx.restore();
  }

  private drawCampTent(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(18, 22, 16, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#73533d';
    ctx.strokeStyle = '#241a13';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, 6);
    ctx.lineTo(0, -24);
    ctx.lineTo(16, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#33221a';
    ctx.beginPath();
    ctx.moveTo(-5, 6);
    ctx.lineTo(0, -10);
    ctx.lineTo(5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawCampfireProp(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    elapsed: number,
    scale = 1
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Warm ground light pool (calm cozy campfire glow)
    const flick = 0.9 + Math.sin(elapsed * 5.2 + x) * 0.08;
    ctx.fillStyle = `rgba(255, 146, 52, ${0.24 * flick})`;
    ctx.beginPath();
    ctx.ellipse(0, 2, 34 * flick, 20 * flick, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stones & logs
    ctx.fillStyle = '#5c5852';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 9, Math.sin(a) * 5 + 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#52341d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, 3);
    ctx.lineTo(7, -1);
    ctx.moveTo(-6, -1);
    ctx.lineTo(6, 4);
    ctx.stroke();

    // Layered animated flame
    const h1 = 15 + Math.sin(elapsed * 6.5 + x) * 2.1;
    ctx.fillStyle = '#ff6d1f';
    ctx.beginPath();
    ctx.moveTo(-7, 1);
    ctx.quadraticCurveTo(-5, -h1 * 0.65, 0, -h1);
    ctx.quadraticCurveTo(6, -h1 * 0.6, 7, 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd15c';
    ctx.beginPath();
    ctx.moveTo(-4, 1);
    ctx.quadraticCurveTo(-2, -h1 * 0.5, 0, -h1 * 0.72);
    ctx.quadraticCurveTo(3, -h1 * 0.45, 4, 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawTreasureChest(ctx: CanvasRenderingContext2D, c: TreasureChest, elapsed: number): void {
    ctx.save();
    ctx.translate(c.x, c.y);

    const tierStyle =
      c.tier === 'arcano'
        ? { body: '#5c4196', lid: '#7b58c4', trim: '#c7a4ff', glow: '185, 136, 255' }
        : c.tier === 'reliquia'
          ? { body: '#b38624', lid: '#e0b03b', trim: '#fff19e', glow: '255, 218, 96' }
          : c.tier === 'guerra'
            ? { body: '#5a626e', lid: '#7a8494', trim: '#f2b149', glow: '255, 168, 76' }
            : c.tier === 'alquimico'
              ? { body: '#277a6d', lid: '#3da896', trim: '#92ffe8', glow: '84, 245, 206' }
              : c.tier === 'glacial'
                ? { body: '#3b7fa8', lid: '#68b6e0', trim: '#dcf7ff', glow: '126, 232, 255' }
                : c.tier === 'legendario'
                  ? { body: '#362238', lid: '#59293d', trim: '#ff9642', glow: '255, 114, 56' }
                  : { body: '#a8642d', lid: '#c47b3a', trim: '#f2c85b', glow: '255, 224, 122' };

    const isSpecial = Boolean(c.tier && c.tier !== 'suministros');

    // Subtle sparkle or magic seal aura if unopened
    if (!c.opened) {
      const pulse = 0.55 + Math.sin(elapsed * 4) * 0.35;
      ctx.fillStyle = `rgba(${c.sealed ? '255, 96, 122' : tierStyle.glow}, ${(c.sealed ? 0.28 : 0.26) * pulse})`;
      ctx.beginPath();
      ctx.ellipse(0, 1, isSpecial ? 18 : 15, isSpecial ? 11 : 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rotating arcane barrier ring while guardians remain alive
      if (c.sealed) {
        ctx.save();
        ctx.translate(0, 1);
        ctx.scale(1, 0.55);
        ctx.rotate(elapsed * 1.4);
        ctx.strokeStyle = `rgba(255, 118, 148, ${0.7 + 0.25 * pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    ctx.fillStyle = 'rgba(18, 22, 16, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 5.5, isSpecial ? 13 : 11, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    const w = isSpecial ? 22 : 18;
    const hw = w * 0.5;

    ctx.fillStyle = c.opened ? '#574334' : tierStyle.body;
    ctx.strokeStyle = '#1f1610';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-hw, -6.5, w, 11.5);
    ctx.strokeRect(-hw, -6.5, w, 11.5);

    // Lid
    ctx.fillStyle = c.opened ? '#3f2e22' : tierStyle.lid;
    ctx.fillRect(-hw - 0.6, c.opened ? -10.5 : -8.5, w + 1.2, 4.8);
    ctx.strokeRect(-hw - 0.6, c.opened ? -10.5 : -8.5, w + 1.2, 4.8);

    // Decorative corner bands on special chests
    if (isSpecial) {
      ctx.fillStyle = c.opened ? '#7a6c5d' : tierStyle.trim;
      ctx.fillRect(-hw + 1, -8, 2.2, 12.5);
      ctx.fillRect(hw - 3.2, -8, 2.2, 12.5);
    }

    // Center clasp or glowing magic lock
    ctx.fillStyle = !c.opened && c.sealed ? '#ff6987' : tierStyle.trim;
    ctx.fillRect(-2.2, -4.5, 4.4, 4.6);

    if (!c.opened && c.sealed) {
      // Floating glowing seal padlock rune above chest
      const bob = Math.sin(elapsed * 3.5) * 2;
      ctx.strokeStyle = '#ffd1dc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -17 + bob, 3, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#ff5c7c';
      ctx.fillRect(-3.5, -17 + bob, 7, 5.5);
    }

    ctx.restore();
  }

  private drawSapling(ctx: CanvasRenderingContext2D, sap: SaplingEntity, elapsed: number): void {
    ctx.save();
    ctx.translate(sap.x, sap.y);
    const sway = Math.sin(elapsed * 2.5 + sap.x * 0.1) * 1.1;
    const growth = 0.45 + sap.progress * 0.85;

    // Soft dug soil mound
    ctx.fillStyle = '#5c4129';
    ctx.beginPath();
    ctx.ellipse(0, 2.5, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Young trunk & foliage scaled by growth progress
    ctx.scale(growth, growth);
    ctx.strokeStyle = '#6c492a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(sway * 0.5, -11);
    ctx.stroke();

    const leafCol = sap.treeKind === 'cherry_tree' ? '#f29bc0' : sap.treeKind === 'pine' ? '#3f7d45' : '#6ec24b';
    const hiCol = sap.treeKind === 'cherry_tree' ? '#ffd1e5' : '#a4e86b';
    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.ellipse(-4 + sway, -10, 5.2, 3.8, -0.35, 0, Math.PI * 2);
    ctx.ellipse(4 + sway, -10, 5.2, 3.8, 0.35, 0, Math.PI * 2);
    ctx.ellipse(sway, -14, 5.8, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hiCol;
    ctx.beginPath();
    ctx.ellipse(-1 + sway, -15, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawHeldTool(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    facingX: number,
    job: MichiJob,
    defId: string,
    isHero: boolean,
    isWorking: boolean,
    elapsed: number,
    animPhase: number,
    toolTiers?: RenderState['toolTiers']
  ): void {
    const dir = facingX >= 0 ? 1 : -1;
    const tiers = toolTiers ?? { axe: 'piedra', pickaxe: 'piedra', hoe: 'ninguna', weapon: 'piedra' };
    const headPalette: Record<Exclude<EquippedToolTier, 'ninguna'>, { fill: string; hi: string }> = {
      madera: { fill: '#b87f42', hi: '#e8c18b' },
      piedra: { fill: '#9aa4b2', hi: '#e2e8f0' },
      bronce: { fill: '#d49246', hi: '#fae0a8' },
      lingote: { fill: '#e0a94a', hi: '#fff1b8' },
      cristal: { fill: '#6de3ff', hi: '#e0fbff' },
    };

    let kind: 'axe' | 'pickaxe' | 'hoe' | 'hammer' | 'sword' | 'sapling' | null = null;
    let tier: Exclude<EquippedToolTier, 'ninguna'> = 'piedra';

    if (job === 'lenador' && !isHero) {
      if (tiers.axe === 'ninguna') return;
      kind = 'axe';
      tier = tiers.axe;
    } else if (job === 'minero' && !isHero) {
      if (tiers.pickaxe === 'ninguna') return;
      kind = 'pickaxe';
      tier = tiers.pickaxe;
    } else if (job === 'granjero' && !isHero) {
      if (tiers.hoe === 'ninguna') return;
      kind = 'hoe';
      tier = tiers.hoe;
    } else if (job === 'constructor' && !isHero) {
      kind = 'hammer';
      tier = tiers.pickaxe === 'cristal' ? 'cristal' : tiers.pickaxe === 'lingote' ? 'lingote' : 'piedra';
    } else if (job === 'reforestador' && !isHero) {
      kind = 'sapling';
    } else if (isHero || job === 'guardia') {
      if (!isHero && tiers.weapon === 'ninguna' && defId !== 'michi_banana') return;
      kind = 'sword';
      tier = tiers.weapon === 'ninguna' ? 'madera' : tiers.weapon;
    }

    if (!kind) return;

    const swing = isWorking
      ? Math.sin(elapsed * 4.2 + animPhase) * 0.62 - 0.12
      : Math.sin(elapsed * 1.4 + animPhase) * 0.06;
    const pal = headPalette[tier];

    ctx.save();
    ctx.translate(x + dir * 10.5, y - 8.5);
    ctx.scale(dir, 1);
    ctx.rotate(swing);

    if (kind === 'sapling') {
      ctx.strokeStyle = '#6c492a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(0, -6);
      ctx.stroke();
      ctx.fillStyle = '#73d65b';
      ctx.beginPath();
      ctx.ellipse(-2.2, -6.5, 2.5, 1.6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(2.2, -6.5, 2.5, 1.6, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Wooden handle
    ctx.strokeStyle = '#24170c';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 4.5);
    ctx.lineTo(0, -9);
    ctx.stroke();

    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, 4.5);
    ctx.lineTo(0, -9);
    ctx.stroke();

    ctx.fillStyle = pal.fill;
    ctx.strokeStyle = '#1b1815';
    ctx.lineWidth = 1;

    if (kind === 'axe') {
      // Axe blade facing forward
      ctx.beginPath();
      ctx.moveTo(-1, -9.5);
      ctx.lineTo(5.8, -11);
      ctx.quadraticCurveTo(7.4, -7.2, 5.2, -4.2);
      ctx.lineTo(-1, -5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.hi;
      ctx.fillRect(3.6, -9.4, 1.5, 3.8);
    } else if (kind === 'pickaxe') {
      // Curved twin-pointed pickaxe head
      ctx.beginPath();
      ctx.moveTo(-6, -6.8);
      ctx.quadraticCurveTo(0, -11.8, 6.5, -6.5);
      ctx.lineTo(5.2, -5);
      ctx.quadraticCurveTo(0, -9, -4.8, -5.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.hi;
      ctx.fillRect(-1.5, -10.2, 3.4, 1.4);
    } else if (kind === 'hoe') {
      // L-shaped farming hoe blade
      ctx.beginPath();
      ctx.moveTo(-1, -9.5);
      ctx.lineTo(6.2, -9.5);
      ctx.lineTo(5.2, -6.2);
      ctx.lineTo(3.2, -6.6);
      ctx.lineTo(3.4, -7.8);
      ctx.lineTo(-1, -7.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'hammer') {
      // Heavy mallet head
      ctx.fillRect(-4.5, -11, 9, 4.6);
      ctx.strokeRect(-4.5, -11, 9, 4.6);
      ctx.fillStyle = pal.hi;
      ctx.fillRect(-3.5, -10.3, 7, 1.3);
    } else if (kind === 'sword') {
      // Crossguard & blade (golden banana tint if Michi Banana with low tier!)
      const bladeFill = defId === 'michi_banana' && tier === 'madera' ? '#ffe052' : pal.fill;
      ctx.fillStyle = '#d4a24c';
      ctx.fillRect(-3.6, -2.5, 7.2, 2);
      ctx.strokeRect(-3.6, -2.5, 7.2, 2);
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.moveTo(-1.8, -2.5);
      ctx.lineTo(-1.5, -12.2);
      ctx.lineTo(0, -14.8);
      ctx.lineTo(1.5, -12.2);
      ctx.lineTo(1.8, -2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawStorageOverlay(
    ctx: CanvasRenderingContext2D,
    s: KingdomStructureInstance,
    isOpen: boolean,
    badgeX: number,
    badgeY: number,
    elapsed: number
  ): void {
    const entries = Object.entries(s.storedItems ?? {}).filter(([, v]) => v > 0);
    const total = entries.reduce((acc, [, v]) => acc + v, 0);

    if (isOpen) {
      const pulse = 0.7 + Math.sin(elapsed * 5) * 0.25;
      ctx.strokeStyle = `rgba(255, 224, 118, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 6, 22, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Small visible preview blocks of stored items peeking out
    if (entries.length > 0) {
      const preview = entries.slice(0, 4);
      const startX = -((preview.length - 1) * 5.2) / 2;
      for (let i = 0; i < preview.length; i++) {
        const [itemId] = preview[i];
        const def = getItemDef(itemId);
        const bx = startX + i * 5.2;
        const by = s.kind === 'cofre' ? (isOpen ? -9 : -2.5) : 7.5;
        ctx.fillStyle = def?.color ?? '#ffd166';
        ctx.strokeStyle = '#1b140d';
        ctx.lineWidth = 0.85;
        ctx.fillRect(bx - 2.3, by - 2.3, 4.6, 4.6);
        ctx.strokeRect(bx - 2.3, by - 2.3, 4.6, 4.6);
      }

      // Crisp item count badge
      ctx.save();
      ctx.font = '800 6.5px "Plus Jakarta Sans", sans-serif';
      const label = `${total}`;
      const bw = Math.max(13, label.length * 4.5 + 6);
      ctx.fillStyle = 'rgba(20, 16, 12, 0.88)';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(badgeX - bw / 2, badgeY - 4.5, bw, 9, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe58f';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, badgeX, badgeY + 0.3);
      ctx.restore();
    }
  }

  private drawWarmWindow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    nightDarkness: number,
    elapsed: number
  ): void {
    const flicker = 0.9 + Math.sin(elapsed * 5.2 + x) * 0.1;
    const glowStrength = Math.min(1, 0.25 + nightDarkness * 0.95) * flicker;
    if (nightDarkness > 0.08) {
      ctx.fillStyle = `rgba(255, 200, 92, ${0.32 * glowStrength})`;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w * 1.45, h * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = nightDarkness > 0.15 ? '#ffd46b' : '#f2b84b';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
  }

  private getWallConnections(
    s: KingdomStructureInstance,
    allStructures: KingdomStructureInstance[]
  ): { n: boolean; s: boolean; e: boolean; w: boolean } {
    let n = false;
    let south = false;
    let e = false;
    let w = false;
    for (const o of allStructures) {
      if (o.id === s.id) continue;
      const connects =
        WALL_STRUCTURE_KINDS.has(o.kind) ||
        o.kind === 'torre' ||
        o.kind === 'torre_balista' ||
        o.kind === 'torre_canon' ||
        o.kind === 'castillo';
      if (!connects) continue;
      const dx = o.x - s.x;
      const dy = o.y - s.y;
      if (Math.abs(dx) <= 15 && dy < -10 && dy >= -44) n = true;
      if (Math.abs(dx) <= 15 && dy > 10 && dy <= 44) south = true;
      if (Math.abs(dy) <= 15 && dx > 10 && dx <= 44) e = true;
      if (Math.abs(dy) <= 15 && dx < -10 && dx >= -44) w = true;
    }
    return { n, s: south, e, w };
  }

  private drawStructure(
    ctx: CanvasRenderingContext2D,
    s: KingdomStructureInstance,
    elapsed: number,
    era: KingdomEra = 1,
    isOpenStorage = false,
    nightDarkness = 0,
    allStructures: KingdomStructureInstance[] = []
  ): void {
    ctx.save();
    ctx.translate(s.x, s.y);

    if (!s.built) {
      // Unfinished blueprint scaffolding + diegetic progress bar
      ctx.fillStyle = 'rgba(105, 196, 255, 0.16)';
      ctx.strokeStyle = 'rgba(130, 224, 255, 0.85)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Wooden stakes
      ctx.fillStyle = '#b48652';
      ctx.fillRect(-13, -10, 3, 14);
      ctx.fillRect(10, -10, 3, 14);
      ctx.fillRect(-13, -6, 26, 2.5);

      const pct = Math.min(1, s.buildProgress / Math.max(0.1, s.buildWork));
      ctx.fillStyle = 'rgba(16, 18, 16, 0.85)';
      ctx.fillRect(-16, -20, 32, 5);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-15, -19, 30 * pct, 3);
      ctx.restore();
      return;
    }

    switch (s.kind) {
      case 'fogata':
        ctx.restore();
        this.drawCampfireProp(ctx, s.x, s.y, elapsed, 1.15);
        return;

      case 'santuario': {
        // Tall carved monolith stone + floating cyan crystal!
        ctx.fillStyle = 'rgba(18, 22, 18, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 6, 15, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#7c848c';
        ctx.strokeStyle = '#202428';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(-9, 6);
        ctx.lineTo(-7, -24);
        ctx.lineTo(0, -30);
        ctx.lineTo(7, -24);
        ctx.lineTo(9, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing cyan engraved rune
        const glow = 0.72 + Math.sin(elapsed * 3.4) * 0.28;
        ctx.strokeStyle = `rgba(116, 232, 255, ${glow})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -21);
        ctx.lineTo(0, -4);
        ctx.moveTo(-4, -15);
        ctx.lineTo(0, -19);
        ctx.lineTo(4, -15);
        ctx.stroke();

        // Floating mana crystal on top
        const bob = Math.sin(elapsed * 3.2) * 2.5;
        ctx.fillStyle = '#8ef0ff';
        ctx.beginPath();
        ctx.moveTo(0, -39 + bob);
        ctx.lineTo(4, -33 + bob);
        ctx.lineTo(0, -28 + bob);
        ctx.lineTo(-4, -33 + bob);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'cabana': {
        // Cozy thatch-roof Michi Cottage with brick chimney, flowerbox & glowing night window
        ctx.fillStyle = 'rgba(16, 20, 14, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 9.5, 27, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cozy stone chimney + drifting hearth smoke
        ctx.fillStyle = '#8b6352';
        ctx.strokeStyle = '#281a12';
        ctx.lineWidth = 1.2;
        ctx.fillRect(9, -31, 5.5, 13);
        ctx.strokeRect(9, -31, 5.5, 13);
        const puff = (elapsed * 0.55 + s.x * 0.01) % 1;
        ctx.fillStyle = `rgba(240, 236, 224, ${(1 - puff) * 0.48})`;
        ctx.beginPath();
        ctx.arc(11.7 + Math.sin(elapsed * 1.6 + s.x) * 2.2, -33 - puff * 10, 2.4 + puff * 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Timber plaster walls + stone base footing
        ctx.fillStyle = '#d1bc96';
        ctx.strokeStyle = '#291e14';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-18, -12, 36, 21);
        ctx.strokeRect(-18, -12, 36, 21);
        ctx.fillStyle = '#8d877a';
        ctx.fillRect(-18, 5, 36, 4);

        // Timber corner beams
        ctx.fillStyle = '#6c4b2e';
        ctx.fillRect(-18, -12, 3.8, 21);
        ctx.fillRect(14.2, -12, 3.8, 21);
        ctx.fillRect(-18, -12, 36, 2.4);

        // Rounded wooden door with brass knob
        ctx.fillStyle = '#5c3c22';
        ctx.beginPath();
        ctx.roundRect(-6, -4, 10, 13, [4, 4, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(1.8, 3, 1.1, 0, Math.PI * 2);
        ctx.fill();

        // Glowing warm window + cute flowerbox underneath
        this.drawWarmWindow(ctx, 6.5, -6.5, 6.5, 6.5, nightDarkness, elapsed);
        ctx.fillStyle = '#734824';
        ctx.fillRect(6, 0.2, 7.5, 2.5);
        ctx.fillStyle = '#59b34d';
        ctx.fillRect(6.5, -1, 6.5, 1.4);
        ctx.fillStyle = '#ff708d';
        ctx.fillRect(7.5, -1.5, 1.5, 1.5);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(10.5, -1.5, 1.5, 1.5);

        // Layered thatch roof with eaves shadow & straw texture lines
        ctx.fillStyle = '#9c7c48';
        ctx.strokeStyle = '#291e14';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-24, -10);
        ctx.lineTo(0, -31);
        ctx.lineTo(24, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#bd9c5d';
        ctx.beginPath();
        ctx.moveTo(-19, -13);
        ctx.lineTo(0, -29.5);
        ctx.lineTo(19, -13);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(85, 58, 24, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-14, -17);
        ctx.lineTo(14, -17);
        ctx.moveTo(-9, -22);
        ctx.lineTo(9, -22);
        ctx.stroke();

        // Cute cat ears on roof ridge!
        ctx.fillStyle = '#7e5c31';
        ctx.strokeStyle = '#291e14';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-6, -25);
        ctx.lineTo(-9, -33.5);
        ctx.lineTo(-2, -28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(6, -25);
        ctx.lineTo(9, -33.5);
        ctx.lineTo(2, -28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'cofre': {
        ctx.fillStyle = 'rgba(18, 22, 16, 0.36)';
        ctx.beginPath();
        ctx.ellipse(0, 6.5, 13.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        if (isOpenStorage) {
          ctx.fillStyle = 'rgba(255, 214, 102, 0.3)';
          ctx.beginPath();
          ctx.ellipse(0, -2, 19, 13, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Wooden chest body + plank grain
        ctx.fillStyle = '#a86b32';
        ctx.strokeStyle = '#25190e';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-11, -7, 22, 13);
        ctx.strokeRect(-11, -7, 22, 13);
        ctx.strokeStyle = 'rgba(65, 38, 15, 0.45)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-10, -1);
        ctx.lineTo(10, -1);
        ctx.stroke();
        // Iron corner reinforcement bands
        ctx.fillStyle = '#4e5661';
        ctx.fillRect(-11, -7, 2.6, 13);
        ctx.fillRect(8.4, -7, 2.6, 13);
        ctx.strokeStyle = '#25190e';
        ctx.lineWidth = 1.4;
        if (isOpenStorage) {
          ctx.fillStyle = '#2c1c0f';
          ctx.fillRect(-9.5, -10.5, 19, 5);
          ctx.strokeRect(-9.5, -10.5, 19, 5);
          ctx.fillStyle = '#cf8c44';
          ctx.fillRect(-12, -16.5, 24, 6);
          ctx.strokeRect(-12, -16.5, 24, 6);
          ctx.fillStyle = '#4e5661';
          ctx.fillRect(-12, -16.5, 2.8, 6);
          ctx.fillRect(9.2, -16.5, 2.8, 6);
        } else {
          ctx.fillStyle = '#cf8c44';
          ctx.fillRect(-12, -10.5, 24, 5.5);
          ctx.strokeRect(-12, -10.5, 24, 5.5);
          ctx.fillStyle = '#4e5661';
          ctx.fillRect(-12, -10.5, 2.8, 5.5);
          ctx.fillRect(9.2, -10.5, 2.8, 5.5);
        }
        // Gleaming brass lock clasp
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(-2.8, -6, 5.6, 4.8);
        ctx.strokeRect(-2.8, -6, 5.6, 4.8);
        ctx.fillStyle = '#3b2610';
        ctx.fillRect(-0.8, -4.3, 1.6, 2);
        this.drawStorageOverlay(ctx, s, isOpenStorage, 11, -12, elapsed);
        break;
      }

      case 'mesa_crafteo': {
        // Minecraft-style Crafting Table with 3x3 top grid & hanging tools
        ctx.fillStyle = 'rgba(18, 22, 16, 0.36)';
        ctx.beginPath();
        ctx.ellipse(0, 8, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Table body
        ctx.fillStyle = '#9c6635';
        ctx.strokeStyle = '#26180c';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-12, -6, 24, 14);
        ctx.strokeRect(-12, -6, 24, 14);
        // Top workbench surface
        ctx.fillStyle = '#d39a58';
        ctx.fillRect(-13, -13, 26, 9);
        ctx.strokeRect(-13, -13, 26, 9);
        // 3x3 crafting grid lines on top
        ctx.strokeStyle = '#6c421e';
        ctx.lineWidth = 0.9;
        for (const gx of [-4.5, 4.5]) {
          ctx.beginPath();
          ctx.moveTo(gx, -12.5);
          ctx.lineTo(gx, -4.5);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-12, -8.5);
        ctx.lineTo(12, -8.5);
        ctx.stroke();
        // Little steel saw & hammer detail on front panel
        ctx.fillStyle = '#cfd8e3';
        ctx.fillRect(-8, -2, 6, 3);
        ctx.fillStyle = '#5c3718';
        ctx.fillRect(3, -3, 2.5, 7);
        ctx.fillStyle = '#9aa4ad';
        ctx.fillRect(1, -4, 6.5, 2.5);
        break;
      }

      case 'almacen': {
        // Large timber-and-stone Royal Warehouse with cross-braced barn doors, crates & lantern
        ctx.fillStyle = 'rgba(18, 22, 16, 0.44)';
        ctx.beginPath();
        ctx.ellipse(0, 12.5, 28, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Stone footing & timber walls
        ctx.fillStyle = '#8b939c';
        ctx.strokeStyle = '#211c17';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-21, -8, 42, 20);
        ctx.strokeRect(-21, -8, 42, 20);
        ctx.fillStyle = '#ad7b47';
        ctx.fillRect(-19, -6, 38, 13);
        // Wide double barn doors with X cross-braces
        ctx.fillStyle = '#5c3c1e';
        ctx.fillRect(-9, -2, 18, 14);
        ctx.strokeRect(-9, -2, 18, 14);
        ctx.strokeStyle = '#8b5e34';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(0, 12);
        ctx.moveTo(-8, -1);
        ctx.lineTo(-1, 11);
        ctx.moveTo(1, -1);
        ctx.lineTo(8, 11);
        ctx.stroke();
        // Glowing side lantern
        this.drawWarmWindow(ctx, 12, -2, 5, 5, nightDarkness, elapsed);
        // Steep slate-brown shingled roof
        ctx.fillStyle = '#6e4a2b';
        ctx.strokeStyle = '#211c17';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-25.5, -7);
        ctx.lineTo(0, -25);
        ctx.lineTo(25.5, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 225, 170, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-16, -13);
        ctx.lineTo(16, -13);
        ctx.moveTo(-9, -18);
        ctx.lineTo(9, -18);
        ctx.stroke();
        // Gold warehouse crate emblem
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(-5, -15, 10, 7);
        ctx.strokeStyle = '#3a2510';
        ctx.lineWidth = 1;
        ctx.strokeRect(-5, -15, 10, 7);
        // Stacked wooden crates & barrel outside
        ctx.fillStyle = '#c98842';
        ctx.fillRect(-24, 4.5, 7.5, 7.5);
        ctx.strokeRect(-24, 4.5, 7.5, 7.5);
        ctx.fillStyle = '#b37435';
        ctx.fillRect(16.5, 5, 7, 7);
        ctx.strokeRect(16.5, 5, 7, 7);
        this.drawStorageOverlay(ctx, s, isOpenStorage, 18, -19, elapsed);
        break;
      }

      case 'granero': {
        // Cozy Red Michi Barn + Banded Wheat Silo + Hayloft Window
        ctx.fillStyle = 'rgba(18, 22, 16, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 11.5, 25, 9.8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cylindrical wheat silo on the right with steel bands
        ctx.fillStyle = '#dfd0a6';
        ctx.strokeStyle = '#261b12';
        ctx.lineWidth = 1.4;
        ctx.fillRect(9, -18, 11, 28);
        ctx.strokeRect(9, -18, 11, 28);
        ctx.fillStyle = '#7c858f';
        ctx.fillRect(9, -10, 11, 1.8);
        ctx.fillRect(9, -2, 11, 1.8);
        ctx.fillStyle = '#8b939c';
        ctx.beginPath();
        ctx.arc(14.5, -18, 5.5, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        // Red barn body
        ctx.fillStyle = '#bf4536';
        ctx.fillRect(-19, -8, 30, 19);
        ctx.strokeRect(-19, -8, 30, 19);
        // White X-braced barn door
        ctx.fillStyle = '#732820';
        ctx.fillRect(-11, -1, 14, 12);
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(-11, -1, 14, 12);
        ctx.beginPath();
        ctx.moveTo(-11, -1);
        ctx.lineTo(3, 11);
        ctx.moveTo(3, -1);
        ctx.lineTo(-11, 11);
        ctx.stroke();
        // Gambrel barn roof + warm hayloft window
        ctx.fillStyle = '#5c3824';
        ctx.strokeStyle = '#261b12';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-22, -7);
        ctx.lineTo(-14, -18);
        ctx.lineTo(-4, -23.5);
        ctx.lineTo(6, -18);
        ctx.lineTo(14, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        this.drawWarmWindow(ctx, -6.5, -16, 5, 5, nightDarkness, elapsed);
        // Golden hay bales outside
        ctx.fillStyle = '#e8c547';
        ctx.strokeStyle = '#5c4212';
        ctx.lineWidth = 1.1;
        ctx.fillRect(-23.5, 5, 8.5, 6);
        ctx.strokeRect(-23.5, 5, 8.5, 6);
        ctx.fillStyle = '#f2d563';
        ctx.fillRect(-21, 1, 6, 4.5);
        ctx.strokeRect(-21, 1, 6, 4.5);
        this.drawStorageOverlay(ctx, s, isOpenStorage, 16, -22, elapsed);
        break;
      }

      case 'armeria': {
        // Fortified Iron-Banded Royal Armory with Forge Chimney, Shield Crest & Outside Anvil
        ctx.fillStyle = 'rgba(18, 22, 16, 0.44)';
        ctx.beginPath();
        ctx.ellipse(0, 10.5, 24, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Stone forge chimney + subtle smoke puff
        ctx.fillStyle = '#5a6470';
        ctx.strokeStyle = '#1b2026';
        ctx.lineWidth = 1.3;
        ctx.fillRect(-16, -27, 6, 15);
        ctx.strokeRect(-16, -27, 6, 15);
        const puff = (elapsed * 0.7 + s.y * 0.01) % 1;
        ctx.fillStyle = `rgba(220, 224, 232, ${(1 - puff) * 0.45})`;
        ctx.beginPath();
        ctx.arc(-13 + puff * 4, -29 - puff * 10, 2.4 + puff * 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Dark stone hall with masonry lines
        ctx.fillStyle = '#7b8794';
        ctx.strokeStyle = '#1b2026';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-19, -10, 38, 20);
        ctx.strokeRect(-19, -10, 38, 20);
        ctx.strokeStyle = 'rgba(30, 38, 46, 0.35)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-18, -3);
        ctx.lineTo(18, -3);
        ctx.moveTo(-18, 4);
        ctx.lineTo(18, 4);
        ctx.stroke();
        // Iron roof
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#1b2026';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-22, -9);
        ctx.lineTo(0, -23.5);
        ctx.lineTo(22, -9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing forge doorway
        const glow = 0.8 + Math.sin(elapsed * 6.5) * 0.2;
        ctx.fillStyle = `rgba(255, 152, 56, ${glow})`;
        ctx.fillRect(-6, 0, 12, 10);
        ctx.strokeRect(-6, 0, 12, 10);
        // Royal Shield crest on pediment
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(0, -19.5);
        ctx.lineTo(6, -16.5);
        ctx.lineTo(5, -10.5);
        ctx.lineTo(0, -7.5);
        ctx.lineTo(-5, -10.5);
        ctx.lineTo(-6, -16.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Small iron anvil prop outside right
        ctx.fillStyle = '#374151';
        ctx.fillRect(14, 5, 7, 3);
        ctx.fillRect(15.5, 8, 4, 2.5);
        this.drawStorageOverlay(ctx, s, isOpenStorage, 16, -18, elapsed);
        break;
      }

      case 'taladro': {
        ctx.fillStyle = 'rgba(18, 22, 16, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 6, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6c7684';
        ctx.strokeStyle = '#1f2328';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-11, -15, 22, 20);
        ctx.strokeRect(-11, -15, 22, 20);
        // Spinning gear
        const spin = elapsed * 4;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -6, 5, spin, spin + 4.5);
        ctx.stroke();
        break;
      }

      case 'horno': {
        ctx.fillStyle = 'rgba(18, 22, 16, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 6.5, 14.5, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Chimney pipe + gentle smoke puff
        ctx.fillStyle = '#6e4738';
        ctx.strokeStyle = '#261812';
        ctx.lineWidth = 1.3;
        ctx.fillRect(-3.5, -22, 7, 9);
        ctx.strokeRect(-3.5, -22, 7, 9);
        const puff = (elapsed * 0.75 + s.x * 0.02) % 1;
        ctx.fillStyle = `rgba(235, 228, 218, ${(1 - puff) * 0.5})`;
        ctx.beginPath();
        ctx.arc(Math.sin(elapsed * 2) * 1.8, -24 - puff * 9, 2.2 + puff * 2.6, 0, Math.PI * 2);
        ctx.fill();
        // Domed brick smelter
        ctx.fillStyle = '#8b5c49';
        ctx.beginPath();
        ctx.arc(0, -4, 12, Math.PI, 0);
        ctx.lineTo(12, 6);
        ctx.lineTo(-12, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing animated oven mouth
        const heat = 0.8 + Math.sin(elapsed * 7) * 0.2;
        ctx.fillStyle = `rgba(255, 152, 56, ${heat})`;
        ctx.beginPath();
        ctx.arc(0, 5, 5.5, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#fff099';
        ctx.beginPath();
        ctx.arc(0, 5, 2.8, Math.PI, 0);
        ctx.fill();
        break;
      }

      case 'parcela': {
        // Warm tilled farmland plot with wooden fence & swaying wheat / glowing catnip (or empty soil waiting for seeds!)
        const isPlanted = s.planted !== false;
        const pct = isPlanted ? Math.max(0, Math.min(1, s.cropProgress ?? 0)) : 0;
        const isCatnip = s.cropKind === 'hierba_gatera';
        ctx.fillStyle = isPlanted ? '#5c4027' : '#4a321e';
        ctx.strokeStyle = '#2b1c10';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-20, -13, 40, 26, 4);
        ctx.fill();
        ctx.stroke();

        // Tilled soil furrows
        ctx.fillStyle = isPlanted ? '#47301c' : '#382414';
        for (let ry = -9; ry <= 8; ry += 5.5) {
          ctx.fillRect(-16, ry, 32, 2.5);
        }

        // Corner wooden posts
        ctx.fillStyle = '#9a6d42';
        for (const [px, py] of [[-19, -13], [16, -13], [-19, 9], [16, 9]]) {
          ctx.fillRect(px, py - 2, 3, 5);
        }

        if (!isPlanted) {
          // Small subtle seed indicator dot so player sees plot is ready for seeds
          ctx.fillStyle = 'rgba(155, 217, 90, 0.72)';
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Growing crop rows (sprouts -> mid -> golden wheat / emerald catnip!)
          const stalkH = 3 + pct * 9;
          const sway = Math.sin(elapsed * 2.6 + s.x * 0.08) * (0.6 + pct * 1.4);
          for (let row = -8; row <= 8; row += 5.5) {
            for (let col = -13; col <= 13; col += 5.2) {
              ctx.strokeStyle = pct < 0.45 ? '#6bb847' : isCatnip ? '#49c77f' : '#c99c32';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(col, row + 1);
              ctx.lineTo(col + sway, row + 1 - stalkH);
              ctx.stroke();

              if (pct >= 0.6) {
                ctx.fillStyle = isCatnip ? '#7af5ab' : pct >= 1 ? '#ffe066' : '#e5b942';
                ctx.beginPath();
                ctx.ellipse(col + sway, row - stalkH, 1.9, 3.1, sway * 0.12, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }

        // Golden shimmer sparkle when harvest-ready!
        if (isPlanted && pct >= 1) {
          const pulse = 0.55 + Math.sin(elapsed * 5 + s.x) * 0.35;
          ctx.strokeStyle = isCatnip
            ? `rgba(122, 245, 171, ${pulse})`
            : `rgba(255, 224, 102, ${pulse})`;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(-21, -14, 42, 28);
        }
        break;
      }

      case 'molino': {
        // Cozy medieval Windmill with gently spinning wooden & cloth sails!
        ctx.fillStyle = 'rgba(16, 20, 14, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 9, 20, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tapered stone & timber tower
        ctx.fillStyle = '#d4c8ae';
        ctx.strokeStyle = '#261d14';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-13, 8);
        ctx.lineTo(-9, -24);
        ctx.lineTo(9, -24);
        ctx.lineTo(13, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Stone base band & door
        ctx.fillStyle = '#8b877d';
        ctx.fillRect(-12, 1, 24, 7);
        ctx.fillStyle = '#5c3b21';
        ctx.beginPath();
        ctx.arc(0, 3, 4.5, Math.PI, 0);
        ctx.lineTo(4.5, 8);
        ctx.lineTo(-4.5, 8);
        ctx.closePath();
        ctx.fill();

        // Conical red-ochre roof cap
        ctx.fillStyle = '#a44a32';
        ctx.beginPath();
        ctx.moveTo(-12, -23);
        ctx.lineTo(0, -35);
        ctx.lineTo(12, -23);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rotating 4-blade windmill sails (gentle breeze pace)
        ctx.save();
        ctx.translate(0, -19);
        ctx.rotate(elapsed * 0.48 + s.x * 0.02);
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.strokeStyle = '#59391e';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -21);
          ctx.stroke();

          ctx.fillStyle = '#f5ebd1';
          ctx.strokeStyle = '#755333';
          ctx.lineWidth = 1;
          ctx.fillRect(1, -20, 6.5, 14);
          ctx.strokeRect(1, -20, 6.5, 14);
        }
        ctx.fillStyle = '#5c3c22';
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'panaderia': {
        // Warm Royal Bakery with brick chimney, glowing hearth & bread sign!
        ctx.fillStyle = 'rgba(16, 20, 14, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 9, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Brick chimney + animated puffs of warm baking smoke
        ctx.fillStyle = '#8b4e38';
        ctx.strokeStyle = '#281811';
        ctx.lineWidth = 1.3;
        ctx.fillRect(8, -32, 6, 16);
        ctx.strokeRect(8, -32, 6, 16);
        const puff = (elapsed * 0.9) % 1;
        ctx.fillStyle = `rgba(245, 238, 225, ${(1 - puff) * 0.55})`;
        ctx.beginPath();
        ctx.arc(11 + Math.sin(elapsed * 2) * 2, -35 - puff * 10, 3 + puff * 3, 0, Math.PI * 2);
        ctx.fill();

        // Timber bakery walls
        ctx.fillStyle = '#e0cca7';
        ctx.strokeStyle = '#291e14';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-16, -12, 32, 20);
        ctx.strokeRect(-16, -12, 32, 20);

        // Glowing bakery oven arch
        ctx.fillStyle = '#6e3b28';
        ctx.beginPath();
        ctx.arc(-5, 2, 6, Math.PI, 0);
        ctx.lineTo(1, 8);
        ctx.lineTo(-11, 8);
        ctx.closePath();
        ctx.fill();
        const glow = 0.8 + Math.sin(elapsed * 8) * 0.2;
        ctx.fillStyle = `rgba(255, 162, 56, ${glow})`;
        ctx.beginPath();
        ctx.arc(-5, 5, 4, Math.PI, 0);
        ctx.fill();

        // Bakery counter window with fresh golden bread loaf + striped awning!
        ctx.fillStyle = '#694426';
        ctx.fillRect(3.5, -5, 10, 7.5);
        ctx.fillStyle = '#f2b154';
        ctx.beginPath();
        ctx.ellipse(8.5, -0.8, 3.4, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cute striped bakery awning
        for (let ai = 0; ai < 4; ai++) {
          ctx.fillStyle = ai % 2 === 0 ? '#d94c3d' : '#f7edd4';
          ctx.fillRect(3 + ai * 2.8, -7.8, 2.8, 3.2);
        }
        ctx.strokeStyle = '#291e14';
        ctx.lineWidth = 1;
        ctx.strokeRect(3, -7.8, 11.2, 3.2);

        // Warm terracotta tiled roof with tile course accents
        ctx.fillStyle = '#bf5c34';
        ctx.strokeStyle = '#291e14';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-20.5, -10);
        ctx.lineTo(0, -26.5);
        ctx.lineTo(20.5, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 220, 175, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-12, -16);
        ctx.lineTo(12, -16);
        ctx.moveTo(-6, -21);
        ctx.lineTo(6, -21);
        ctx.stroke();
        break;
      }

      case 'torre': {
        ctx.fillStyle = 'rgba(18, 22, 16, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 7.5, 16, 6.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#858a7e';
        ctx.strokeStyle = '#20221e';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-10, -24, 20, 30);
        ctx.strokeRect(-10, -24, 20, 30);
        // Stone masonry courses
        ctx.strokeStyle = 'rgba(30, 34, 28, 0.35)';
        ctx.lineWidth = 0.9;
        for (const my of [-16, -8, 0]) {
          ctx.beginPath();
          ctx.moveTo(-9.5, my);
          ctx.lineTo(9.5, my);
          ctx.stroke();
        }
        // Battlements
        ctx.fillStyle = '#a4a89a';
        ctx.strokeStyle = '#20221e';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-12, -28, 6, 5);
        ctx.strokeRect(-12, -28, 6, 5);
        ctx.fillRect(-3, -28, 6, 5);
        ctx.strokeRect(-3, -28, 6, 5);
        ctx.fillRect(6, -28, 6, 5);
        ctx.strokeRect(6, -28, 6, 5);
        // Glowing lookout window
        this.drawWarmWindow(ctx, -2.5, -18, 5, 6.5, nightDarkness, elapsed);
        // Small waving watchtower pennant
        const sway = Math.sin(elapsed * 4.2 + s.x) * 1.5;
        ctx.strokeStyle = '#5c4124';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(9, -28);
        ctx.lineTo(9, -37);
        ctx.stroke();
        ctx.fillStyle = '#d94a3d';
        ctx.beginPath();
        ctx.moveTo(9, -37);
        ctx.lineTo(17, -34.5 + sway * 0.4);
        ctx.lineTo(9, -32);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'castillo': {
        // Ground contact shadow
        ctx.fillStyle = 'rgba(16, 20, 14, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 14, 38 + era * 3, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        const wave = Math.sin(elapsed * 4.2) * 2.5;
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 1.8;

        if (era === 1) {
          // Era I: Campamento Real de Madera
          ctx.fillStyle = '#8b5c34';
          ctx.fillRect(-26, -16, 52, 28);
          ctx.strokeRect(-26, -16, 52, 28);
          // Wooden palisade logs
          ctx.fillStyle = '#a57142';
          for (let lx = -24; lx <= 18; lx += 7) {
            ctx.fillRect(lx, -21, 5, 6);
          }
          // Thatched royal gable roof
          ctx.fillStyle = '#d19a47';
          ctx.beginPath();
          ctx.moveTo(-30, -14);
          ctx.lineTo(0, -34);
          ctx.lineTo(30, -14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Gate
          ctx.fillStyle = '#3f2814';
          ctx.beginPath();
          ctx.arc(0, 12, 8, Math.PI, 0);
          ctx.fill();
        } else if (era === 2) {
          // Era II: Castillo de Piedra con Almenas y Dos Torres
          ctx.fillStyle = '#8d949b';
          ctx.fillRect(-28, -22, 56, 34);
          ctx.strokeRect(-28, -22, 56, 34);
          // Flanking stone towers
          ctx.fillStyle = '#a2a9b0';
          ctx.fillRect(-34, -34, 15, 46);
          ctx.strokeRect(-34, -34, 15, 46);
          ctx.fillRect(19, -34, 15, 46);
          ctx.strokeRect(19, -34, 15, 46);
          // Crenelations
          ctx.fillStyle = '#bcc2c7';
          for (let cx = -34; cx <= 28; cx += 9) {
            ctx.fillRect(cx, -38, 6, 5);
          }
          // Iron-bound oak gate
          ctx.fillStyle = '#4a311a';
          ctx.beginPath();
          ctx.arc(0, 12, 10, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
        } else if (era === 3) {
          // Era III: Ciudadela Industrial de Hierro y Vapor
          ctx.fillStyle = '#6a727c';
          ctx.fillRect(-32, -26, 64, 38);
          ctx.strokeRect(-32, -26, 64, 38);
          // Iron-plated bastions + steam smokestacks
          ctx.fillStyle = '#505761';
          ctx.fillRect(-36, -38, 16, 50);
          ctx.strokeRect(-36, -38, 16, 50);
          ctx.fillRect(20, -38, 16, 50);
          ctx.strokeRect(20, -38, 16, 50);
          // Brass smokestacks with rising steam puffs
          ctx.fillStyle = '#3d4149';
          ctx.fillRect(-31, -48, 6, 12);
          ctx.fillRect(25, -48, 6, 12);
          ctx.fillStyle = '#d4a259';
          ctx.fillRect(-32, -46, 8, 2.5);
          ctx.fillRect(24, -46, 8, 2.5);
          for (let i = 0; i < 2; i++) {
            const p = (elapsed * 0.75 + i * 0.5) % 1;
            ctx.fillStyle = `rgba(235, 240, 246, ${(1 - p) * 0.5})`;
            ctx.beginPath();
            ctx.arc(-28 + p * 6, -50 - p * 14, 3 + p * 4, 0, Math.PI * 2);
            ctx.arc(28 + p * 6, -50 - p * 14, 3 + p * 4, 0, Math.PI * 2);
            ctx.fill();
          }
          // Rotating brass gear crest
          ctx.save();
          ctx.translate(0, -14);
          ctx.rotate(elapsed * 1.4);
          ctx.fillStyle = '#e5b254';
          ctx.beginPath();
          ctx.arc(0, 0, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#474e58';
          ctx.beginPath();
          ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          // Gate
          ctx.fillStyle = '#2d3138';
          ctx.fillRect(-10, -2, 20, 14);
        } else {
          // Era IV: Fortaleza Blindada Imperial
          ctx.fillStyle = '#434d5b';
          ctx.fillRect(-36, -28, 72, 40);
          ctx.strokeRect(-36, -28, 72, 40);
          // Heavy armored steel bastions with twin defense cannons
          ctx.fillStyle = '#596678';
          ctx.fillRect(-40, -40, 18, 52);
          ctx.strokeRect(-40, -40, 18, 52);
          ctx.fillRect(22, -40, 18, 52);
          ctx.strokeRect(22, -40, 18, 52);
          // Glowing cyan-gold reactor core
          const pulse = 0.72 + Math.sin(elapsed * 4.5) * 0.25;
          ctx.fillStyle = `rgba(120, 230, 255, ${pulse})`;
          ctx.beginPath();
          ctx.arc(0, -16, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          // Twin turret barrels
          ctx.fillStyle = '#242b35';
          ctx.fillRect(-35, -46, 5, 10);
          ctx.fillRect(30, -46, 5, 10);
          // Imperial blast gate
          ctx.fillStyle = '#1f2630';
          ctx.fillRect(-12, -2, 24, 14);
          ctx.strokeStyle = '#78e6ff';
          ctx.lineWidth = 1.1;
          ctx.strokeRect(-12, -2, 24, 14);
        }

        // Royal Golden Flag fluttering atop Castle
        const flagTop = era === 1 ? -47 : era === 2 ? -50 : -55;
        ctx.strokeStyle = '#e5c168';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, flagTop + 16);
        ctx.lineTo(0, flagTop);
        ctx.stroke();
        ctx.fillStyle = era === 4 ? '#55d8ff' : '#d63e3e';
        ctx.beginPath();
        ctx.moveTo(0, flagTop);
        ctx.lineTo(15, flagTop + 4 + wave * 0.5);
        ctx.lineTo(0, flagTop + 9);
        ctx.closePath();
        ctx.fill();
        // Tiny crown emblem
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(-3.5, flagTop + 14, 7, 3);
        break;
      }

      case 'cuartel': {
        // Cuartel Banana: wood-and-gold barracks with banana crest!
        ctx.fillStyle = 'rgba(18, 22, 16, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 9, 24, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a07240';
        ctx.strokeStyle = '#231a12';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-20, -14, 40, 22);
        ctx.strokeRect(-20, -14, 40, 22);
        // Yellow-gold pitched roof
        ctx.fillStyle = '#d99f2b';
        ctx.beginPath();
        ctx.moveTo(-24, -13);
        ctx.lineTo(0, -29);
        ctx.lineTo(24, -13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Arch doorway
        ctx.fillStyle = '#3b2413';
        ctx.fillRect(-6, -4, 12, 12);
        // Iconic curved yellow Banana Crest above doorway!
        ctx.strokeStyle = '#fff06b';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, -18, 6, 0.25, Math.PI - 0.25);
        ctx.stroke();
        // Yellow pennant
        const sway = Math.sin(elapsed * 4.5) * 1.8;
        ctx.strokeStyle = '#5a3d20';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(16, -14);
        ctx.lineTo(16, -28);
        ctx.stroke();
        ctx.fillStyle = '#f6d54a';
        ctx.beginPath();
        ctx.moveTo(16, -28);
        ctx.lineTo(26, -25 + sway * 0.5);
        ctx.lineTo(16, -22);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'muralla_madera':
      case 'muralla_ladrillo':
      case 'muro_piedra':
      case 'muralla_acero': {
        const conn = this.getWallConnections(s, allStructures);
        const palette =
          s.kind === 'muralla_madera'
            ? {
                body: '#9c6838',
                top: '#bd844c',
                dark: '#5e3c1e',
                trim: '#402914',
                stroke: '#24170c',
              }
            : s.kind === 'muralla_ladrillo'
              ? {
                  body: '#b85b42',
                  top: '#d6785c',
                  dark: '#823b29',
                  trim: '#dfd3be',
                  stroke: '#2a1610',
                }
              : s.kind === 'muralla_acero'
                ? {
                    body: '#5a6b7d',
                    top: '#8196ab',
                    dark: '#384552',
                    trim: '#cddae6',
                    stroke: '#161d24',
                  }
                : {
                    body: '#8b939b',
                    top: '#b3bbc4',
                    dark: '#575f68',
                    trim: '#474f58',
                    stroke: '#1f2327',
                  };

        ctx.fillStyle = 'rgba(16, 20, 14, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 7, 17, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = palette.stroke;
        ctx.lineWidth = 1.4;

        // North & South connecting segments
        if (conn.n) {
          ctx.fillStyle = palette.body;
          ctx.fillRect(-7, -22, 14, 16);
          ctx.strokeRect(-7, -22, 14, 16);
          ctx.fillStyle = palette.top;
          ctx.fillRect(-7, -23, 14, 4);
        }
        if (conn.s) {
          ctx.fillStyle = palette.body;
          ctx.fillRect(-7, 2, 14, 16);
          ctx.strokeRect(-7, 2, 14, 16);
          ctx.fillStyle = palette.dark;
          ctx.fillRect(-7, 13, 14, 4);
        }

        // West & East connecting segments (default horizontal span if standalone)
        const drawW = conn.w || (!conn.n && !conn.s && !conn.e);
        const drawE = conn.e || (!conn.n && !conn.s && !conn.w);
        if (drawW) {
          ctx.fillStyle = palette.body;
          ctx.fillRect(-17, -12, 14, 18);
          ctx.strokeRect(-17, -12, 14, 18);
          ctx.fillStyle = palette.top;
          ctx.fillRect(-17, -15, 13, 4);
        }
        if (drawE) {
          ctx.fillStyle = palette.body;
          ctx.fillRect(3, -12, 14, 18);
          ctx.strokeRect(3, -12, 14, 18);
          ctx.fillStyle = palette.top;
          ctx.fillRect(4, -15, 13, 4);
        }

        // Center wall bastion core
        ctx.fillStyle = palette.body;
        ctx.fillRect(-10, -13, 20, 20);
        ctx.strokeRect(-10, -13, 20, 20);

        if (s.kind === 'muralla_madera') {
          // Pointed palisade log tips & cross timber lashings
          ctx.fillStyle = palette.top;
          for (const lx of [-13, -7, -1, 5, 11]) {
            if ((lx < -8 && !drawW) || (lx > 6 && !drawE)) continue;
            ctx.beginPath();
            ctx.moveTo(lx - 2.5, -13);
            ctx.lineTo(lx, -19);
            ctx.lineTo(lx + 2.5, -13);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.fillStyle = palette.dark;
          ctx.fillRect(drawW ? -16 : -9, -5, (drawW ? 16 : 9) + (drawE ? 16 : 9), 3);
        } else if (s.kind === 'muralla_ladrillo') {
          // Brick mortar pattern & stone coping
          ctx.fillStyle = palette.dark;
          ctx.fillRect(-8, -7, 7, 3);
          ctx.fillRect(1, -2, 7, 3);
          ctx.fillStyle = palette.trim;
          ctx.fillRect(-10, -16, 7, 4);
          ctx.fillRect(3, -16, 7, 4);
        } else if (s.kind === 'muralla_acero') {
          // Armored steel plate bevels & corner rivets
          ctx.fillStyle = palette.top;
          ctx.fillRect(-9, -15, 18, 4);
          ctx.fillStyle = palette.dark;
          ctx.fillRect(-8, -4, 16, 3);
          ctx.fillStyle = palette.trim;
          for (const [rx, ry] of [[-7, -10], [7, -10], [-7, 3], [7, 3]]) {
            ctx.fillRect(rx - 1, ry - 1, 2, 2);
          }
        } else {
          // Stone battlements & iron strap
          ctx.fillStyle = palette.top;
          ctx.fillRect(-10, -17, 7, 5);
          ctx.fillRect(3, -17, 7, 5);
          ctx.fillStyle = palette.trim;
          ctx.fillRect(drawW ? -16 : -9, -3, (drawW ? 16 : 9) + (drawE ? 16 : 9), 3);
        }
        break;
      }

      case 'porton': {
        const conn = this.getWallConnections(s, allStructures);
        const verticalGate = (conn.n || conn.s) && !conn.e && !conn.w;
        const isOpen = Boolean(s.gateOpen);

        ctx.fillStyle = 'rgba(16, 20, 14, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 7, 17, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#1f2327';
        ctx.lineWidth = 1.4;

        if (verticalGate) {
          // Top & bottom stone gateposts
          ctx.fillStyle = '#8b939b';
          ctx.fillRect(-8, -21, 16, 8);
          ctx.strokeRect(-8, -21, 16, 8);
          ctx.fillRect(-8, 10, 16, 8);
          ctx.strokeRect(-8, 10, 16, 8);
          if (isOpen) {
            // Swung-open wooden leaves
            ctx.fillStyle = '#a46c36';
            ctx.fillRect(-13, -13, 5, 10);
            ctx.strokeRect(-13, -13, 5, 10);
            ctx.fillRect(-13, 1, 5, 10);
            ctx.strokeRect(-13, 1, 5, 10);
          } else {
            // Closed reinforced gate doors
            ctx.fillStyle = '#99622e';
            ctx.fillRect(-5, -13, 10, 23);
            ctx.strokeRect(-5, -13, 10, 23);
            ctx.fillStyle = '#474f58';
            ctx.fillRect(-5, -6, 10, 2.5);
            ctx.fillRect(-5, 3, 10, 2.5);
          }
        } else {
          // Left & right stone gatehouse pillars
          ctx.fillStyle = '#8b939b';
          ctx.fillRect(-17, -17, 7, 24);
          ctx.strokeRect(-17, -17, 7, 24);
          ctx.fillRect(10, -17, 7, 24);
          ctx.strokeRect(10, -17, 7, 24);
          // Archway lintel beam
          ctx.fillStyle = '#6f7780';
          ctx.fillRect(-17, -19, 34, 5);
          ctx.strokeRect(-17, -19, 34, 5);

          if (isOpen) {
            // Warm open stone threshold + tucked open doors
            ctx.fillStyle = 'rgba(255, 224, 130, 0.25)';
            ctx.fillRect(-9, -13, 18, 19);
            ctx.fillStyle = '#a46c36';
            ctx.fillRect(-10, -13, 3.5, 18);
            ctx.strokeRect(-10, -13, 3.5, 18);
            ctx.fillRect(6.5, -13, 3.5, 18);
            ctx.strokeRect(6.5, -13, 3.5, 18);
          } else {
            // Closed twin timber doors with iron hinges & latch
            ctx.fillStyle = '#99622e';
            ctx.fillRect(-10, -13, 10, 19);
            ctx.strokeRect(-10, -13, 10, 19);
            ctx.fillRect(0, -13, 10, 19);
            ctx.strokeRect(0, -13, 10, 19);
            ctx.fillStyle = '#474f58';
            ctx.fillRect(-10, -8, 20, 2.6);
            ctx.fillRect(-10, 0, 20, 2.6);
            ctx.fillStyle = '#ffd166';
            ctx.fillRect(-2, -5, 4, 3);
          }
        }
        break;
      }

      case 'brasero': {
        ctx.fillStyle = 'rgba(16, 20, 14, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 6, 13, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Carved stone pedestal
        ctx.fillStyle = '#7c838a';
        ctx.strokeStyle = '#1f2226';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-7, -6, 14, 12);
        ctx.strokeRect(-7, -6, 14, 12);
        ctx.fillStyle = '#9aa1a8';
        ctx.fillRect(-9, -8, 18, 4);
        ctx.strokeRect(-9, -8, 18, 4);
        // Wrought-iron brazier bowl
        ctx.fillStyle = '#363b42';
        ctx.beginPath();
        ctx.moveTo(-10, -15);
        ctx.lineTo(10, -15);
        ctx.lineTo(7, -8);
        ctx.lineTo(-7, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Flickering fire glow
        const flick = Math.sin(elapsed * 11 + s.x) * 1.6;
        ctx.fillStyle = '#ff6b2b';
        ctx.beginPath();
        ctx.moveTo(-7, -15);
        ctx.quadraticCurveTo(-2, -26 + flick, 0, -28 + flick);
        ctx.quadraticCurveTo(3, -25 - flick, 7, -15);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.moveTo(-4, -15);
        ctx.quadraticCurveTo(0, -23 + flick * 0.6, 4, -15);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'torre_balista': {
        ctx.fillStyle = 'rgba(18, 22, 16, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 8, 18, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Stone & timber fortified tower base
        ctx.fillStyle = '#8b8378';
        ctx.strokeStyle = '#201c18';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-13, -22, 26, 28);
        ctx.strokeRect(-13, -22, 26, 28);
        // Timber platform deck
        ctx.fillStyle = '#9c6838';
        ctx.fillRect(-15, -26, 30, 6);
        ctx.strokeRect(-15, -26, 30, 6);
        // Giant bronze & oak siege ballista mounted on top
        ctx.strokeStyle = '#d49246';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-12, -31);
        ctx.quadraticCurveTo(0, -37, 12, -31);
        ctx.stroke();
        // Bowstring
        ctx.strokeStyle = '#efe2c4';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-11, -31);
        ctx.lineTo(0, -28);
        ctx.lineTo(11, -31);
        ctx.stroke();
        // Heavy piercing bolt stock
        ctx.fillStyle = '#6e4722';
        ctx.fillRect(-2, -35, 4, 11);
        ctx.fillStyle = '#f4c164';
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.lineTo(3.5, -34);
        ctx.lineTo(-3.5, -34);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'fundicion': {
        ctx.fillStyle = 'rgba(18, 20, 16, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 9, 23, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6c5a52';
        ctx.strokeStyle = '#1d1816';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-19, -15, 38, 23);
        ctx.strokeRect(-19, -15, 38, 23);
        // Iron smokestack
        ctx.fillStyle = '#3d4148';
        ctx.fillRect(8, -32, 8, 18);
        ctx.strokeRect(8, -32, 8, 18);
        // Rising steam puff
        const puff = (elapsed * 0.85) % 1;
        ctx.fillStyle = `rgba(232, 238, 245, ${(1 - puff) * 0.55})`;
        ctx.beginPath();
        ctx.arc(12 + puff * 6, -34 - puff * 14, 3 + puff * 4, 0, Math.PI * 2);
        ctx.fill();
        // Molten glowing furnace window
        const heat = 0.72 + Math.sin(elapsed * 6) * 0.22;
        ctx.fillStyle = `rgba(255, 130, 40, ${heat})`;
        ctx.fillRect(-12, -4, 11, 8);
        // Spinning brass gear
        ctx.save();
        ctx.translate(4, -5);
        ctx.rotate(elapsed * 2.4);
        ctx.fillStyle = '#e5b254';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3d342c';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'torre_canon': {
        ctx.fillStyle = 'rgba(18, 22, 16, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 8, 18, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6c737c';
        ctx.strokeStyle = '#1d2024';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-13, -24, 26, 30);
        ctx.strokeRect(-13, -24, 26, 30);
        // Iron turret platform
        ctx.fillStyle = '#474e58';
        ctx.fillRect(-15, -28, 30, 6);
        ctx.strokeRect(-15, -28, 30, 6);
        // Heavy dark-iron cannon barrel
        ctx.fillStyle = '#252a30';
        ctx.fillRect(-4, -34, 18, 7);
        ctx.strokeRect(-4, -34, 18, 7);
        ctx.fillStyle = '#ff9f43';
        ctx.beginPath();
        ctx.arc(-5, -30.5, 3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'fabrica_tanques': {
        ctx.fillStyle = 'rgba(16, 20, 18, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 32, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        // Steel armored hangar
        ctx.fillStyle = '#4c5766';
        ctx.strokeStyle = '#191f26';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-28, -22, 56, 32);
        ctx.strokeRect(-28, -22, 56, 32);
        // Sloped industrial roof
        ctx.fillStyle = '#36404d';
        ctx.fillRect(-30, -28, 60, 8);
        ctx.strokeRect(-30, -28, 60, 8);
        // Glowing cyan tech beacons
        const glow = 0.68 + Math.sin(elapsed * 4) * 0.25;
        ctx.fillStyle = `rgba(120, 230, 255, ${glow})`;
        ctx.fillRect(-24, -26, 6, 3);
        ctx.fillRect(18, -26, 6, 3);
        // Open hangar bay with visible Tank Prototype chassis inside!
        ctx.fillStyle = '#1f252c';
        ctx.fillRect(-18, -10, 36, 20);
        // Miniature tank hull & turret silhouette inside bay
        ctx.fillStyle = '#6f8554';
        ctx.fillRect(-12, -2, 24, 9);
        ctx.fillStyle = '#4b5c37';
        ctx.fillRect(-6, -7, 12, 6);
        ctx.fillRect(4, -5, 11, 2.5);
        // Yellow/black hazard stripe bar across bay top
        ctx.fillStyle = '#f6d54a';
        ctx.fillRect(-18, -12, 36, 2.5);
        break;
      }

      case 'refineria_vapor': {
        ctx.fillStyle = 'rgba(16, 20, 18, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 11, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Brick industrial base
        ctx.fillStyle = '#8b4d3b';
        ctx.strokeStyle = '#221511';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-20, -4, 40, 15);
        ctx.strokeRect(-20, -4, 40, 15);
        // Horizontal copper steam boiler cylinder
        ctx.fillStyle = '#c9783a';
        ctx.beginPath();
        ctx.roundRect(-18, -18, 30, 15, 6);
        ctx.fill();
        ctx.stroke();
        // Brass bands & pressure gauge
        ctx.fillStyle = '#e5bc5b';
        ctx.fillRect(-10, -18, 3, 15);
        ctx.fillRect(2, -18, 3, 15);
        ctx.fillStyle = '#f8f1dc';
        ctx.beginPath();
        ctx.arc(-4, -10.5, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tall iron smokestack + animated steam puff
        ctx.fillStyle = '#3f4752';
        ctx.fillRect(10, -32, 7, 28);
        ctx.strokeRect(10, -32, 7, 28);
        const puffY = -36 - ((elapsed * 14) % 12);
        const puffAlpha = 0.65 - ((elapsed * 14) % 12) / 20;
        ctx.fillStyle = `rgba(235, 242, 246, ${Math.max(0.1, puffAlpha)})`;
        ctx.beginPath();
        ctx.arc(13.5, puffY, 4.8, 0, Math.PI * 2);
        ctx.arc(17, puffY - 3, 3.4, 0, Math.PI * 2);
        ctx.fill();
        // Glowing furnace firebox
        ctx.fillStyle = '#ff7b29';
        ctx.fillRect(-13, 2, 10, 7);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(-11, 4, 6, 4);
        break;
      }

      case 'taller_mecanico': {
        ctx.fillStyle = 'rgba(16, 20, 18, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 11, 27, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Concrete & steel workshop bay
        ctx.fillStyle = '#5f6b78';
        ctx.strokeStyle = '#1b2026';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-22, -18, 44, 28);
        ctx.strokeRect(-22, -18, 44, 28);
        // Corrugated industrial awning roof
        ctx.fillStyle = '#3c4957';
        ctx.fillRect(-24, -24, 48, 8);
        ctx.strokeRect(-24, -24, 48, 8);
        // Hazard stripe band
        ctx.fillStyle = '#f2c14e';
        ctx.fillRect(-20, -16, 40, 3);
        // Open mechanic bay interior
        ctx.fillStyle = '#21272e';
        ctx.fillRect(-14, -7, 28, 17);
        // Rotating brass gear emblem mounted on facade
        ctx.save();
        ctx.translate(0, -18);
        ctx.rotate(elapsed * 1.3);
        ctx.fillStyle = '#e5b852';
        ctx.strokeStyle = '#241b0d';
        ctx.lineWidth = 1;
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.fillRect(-1.4, -7.5, 2.8, 3);
        }
        ctx.beginPath();
        ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3c4957';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Intermittent cyan welding spark inside bay
        if (Math.sin(elapsed * 8.5) > 0.55) {
          ctx.fillStyle = '#8ef0ff';
          ctx.beginPath();
          ctx.arc(4, 2, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(4, 2, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'huerto': {
        // Raised wooden berry garden bed with lush berry bushes
        ctx.fillStyle = 'rgba(16, 20, 14, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 8, 21, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7d522d';
        ctx.strokeStyle = '#24180d';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-18, -10, 36, 20, 3.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4c3420';
        ctx.fillRect(-15, -7, 30, 14);
        // Three leafy berry shrubs
        for (const [bx, by] of [[-9, -1], [0, -3], [9, 0]]) {
          ctx.fillStyle = '#3d7d3d';
          ctx.beginPath();
          ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#57a84f';
          ctx.beginPath();
          ctx.arc(bx - 1, by - 1.5, 4.2, 0, Math.PI * 2);
          ctx.fill();
          // Bright red berries
          ctx.fillStyle = '#ff5470';
          ctx.beginPath();
          ctx.arc(bx - 2, by, 1.5, 0, Math.PI * 2);
          ctx.arc(bx + 2, by - 1, 1.5, 0, Math.PI * 2);
          ctx.arc(bx, by + 2, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'pozo': {
        // Cozy Stone Water Well with timber canopy & water shimmer
        ctx.fillStyle = 'rgba(16, 20, 14, 0.36)';
        ctx.beginPath();
        ctx.ellipse(0, 8, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Stone circular wall
        ctx.fillStyle = '#8b9094';
        ctx.strokeStyle = '#232629';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-11, -3, 22, 11);
        ctx.strokeRect(-11, -3, 22, 11);
        ctx.fillStyle = '#a4a9ad';
        ctx.beginPath();
        ctx.ellipse(0, -3, 12, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Shimmering blue water inside well
        ctx.fillStyle = '#4da8d6';
        ctx.beginPath();
        ctx.ellipse(0, -3, 8.5, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        const glint = 0.55 + Math.sin(elapsed * 3) * 0.35;
        ctx.fillStyle = `rgba(215, 248, 255, ${glint})`;
        ctx.fillRect(-3, -4, 4.5, 1.4);
        // Timber posts, crossbar rope with hanging wooden bucket & pitched shingled roof
        ctx.fillStyle = '#6c4829';
        ctx.fillRect(-10, -21, 3, 19);
        ctx.fillRect(7, -21, 3, 19);
        ctx.strokeStyle = '#d9c68a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(0, -9);
        ctx.stroke();
        ctx.fillStyle = '#a36c38';
        ctx.strokeStyle = '#26180d';
        ctx.lineWidth = 1;
        ctx.fillRect(-2.5, -10, 5, 4.5);
        ctx.strokeRect(-2.5, -10, 5, 4.5);
        ctx.fillStyle = '#a36e3e';
        ctx.strokeStyle = '#23170d';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-15.5, -18);
        ctx.lineTo(0, -29.5);
        ctx.lineTo(15.5, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 224, 175, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-8, -23);
        ctx.lineTo(8, -23);
        ctx.stroke();
        break;
      }

      case 'comedor': {
        // Cozy covered Michi Dining Hall / Pavilion with bread & soup bowls
        ctx.fillStyle = 'rgba(16, 20, 14, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Stone deck
        ctx.fillStyle = '#9a9387';
        ctx.strokeStyle = '#241d16';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-20, -2, 40, 12);
        ctx.strokeRect(-20, -2, 40, 12);
        // Long wooden banquet table with golden bread & bowls
        ctx.fillStyle = '#8b5a2e';
        ctx.fillRect(-14, 0, 28, 7);
        ctx.strokeRect(-14, 0, 28, 7);
        ctx.fillStyle = '#f2be54';
        ctx.fillRect(-9, 1.5, 6, 3.5);
        ctx.fillStyle = '#f5eedc';
        ctx.beginPath();
        ctx.arc(3, 3.2, 2.2, 0, Math.PI * 2);
        ctx.arc(9, 3.2, 2.2, 0, Math.PI * 2);
        ctx.fill();
        // Support pillars & warm timber canopy roof
        ctx.fillStyle = '#613d1e';
        ctx.fillRect(-18, -17, 3.5, 22);
        ctx.fillRect(14.5, -17, 3.5, 22);
        ctx.fillStyle = '#b96534';
        ctx.beginPath();
        ctx.moveTo(-24, -14);
        ctx.lineTo(0, -29);
        ctx.lineTo(24, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Hanging warm lantern under gable
        ctx.fillStyle = '#ffd966';
        ctx.beginPath();
        ctx.arc(0, -11, 2.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'aserradero': {
        // Craft Sawmill with stacked logs, plank table & spinning circular saw blade
        ctx.fillStyle = 'rgba(16, 20, 14, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 9, 23, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        // Timber bench & stone supports
        ctx.fillStyle = '#7e848a';
        ctx.strokeStyle = '#211c17';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-18, -4, 36, 13);
        ctx.strokeRect(-18, -4, 36, 13);
        ctx.fillStyle = '#a87442';
        ctx.fillRect(-20, -10, 40, 7);
        ctx.strokeRect(-20, -10, 40, 7);
        // Spinning iron sawblade
        ctx.save();
        ctx.translate(0, -11);
        ctx.rotate(elapsed * 2.8);
        ctx.fillStyle = '#cfd8e3';
        ctx.strokeStyle = '#262d36';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Stacked cut planks on right & raw log on left
        ctx.fillStyle = '#6c4727';
        ctx.fillRect(-18, -14, 11, 4.5);
        ctx.strokeRect(-18, -14, 11, 4.5);
        ctx.fillStyle = '#e0b06e';
        ctx.fillRect(8, -14, 10, 3);
        ctx.fillRect(9, -17, 10, 3);
        break;
      }

      case 'farol': {
        // Cozy wooden streetlamp with warm glowing lantern
        const flick = 0.88 + Math.sin(elapsed * 4 + s.x) * 0.12;
        ctx.fillStyle = `rgba(255, 214, 102, ${0.24 * flick})`;
        ctx.beginPath();
        ctx.ellipse(0, 2, 22 * flick, 13 * flick, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6c4727';
        ctx.strokeStyle = '#23170d';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-2.2, -22, 4.4, 27);
        ctx.strokeRect(-2.2, -22, 4.4, 27);
        ctx.fillRect(-2, -22, 9, 3);
        // Hanging glass lantern
        ctx.fillStyle = '#ffdf78';
        ctx.fillRect(3.5, -19, 5.5, 6.5);
        ctx.strokeRect(3.5, -19, 5.5, 6.5);
        ctx.fillStyle = '#3b2e23';
        ctx.fillRect(2.5, -20.5, 7.5, 2);
        break;
      }

      case 'cerca': {
        const conn = this.getWallConnections(s, allStructures);
        const drawW = conn.w || (!conn.n && !conn.s && !conn.e);
        const drawE = conn.e || (!conn.n && !conn.s && !conn.w);
        // Rustic auto-connecting wooden fence section
        ctx.fillStyle = 'rgba(16, 20, 14, 0.28)';
        ctx.beginPath();
        ctx.ellipse(0, 5, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9c6c3c';
        ctx.strokeStyle = '#24180d';
        ctx.lineWidth = 1.3;
        if (conn.n) {
          ctx.fillRect(-2.5, -20, 5, 16);
          ctx.strokeRect(-2.5, -20, 5, 16);
        }
        if (conn.s) {
          ctx.fillRect(-2.5, 0, 5, 16);
          ctx.strokeRect(-2.5, 0, 5, 16);
        }
        if (drawW) {
          ctx.fillRect(-16, -9, 16, 3.2);
          ctx.strokeRect(-16, -9, 16, 3.2);
          ctx.fillRect(-16, -3, 16, 3.2);
          ctx.strokeRect(-16, -3, 16, 3.2);
        }
        if (drawE) {
          ctx.fillRect(0, -9, 16, 3.2);
          ctx.strokeRect(0, -9, 16, 3.2);
          ctx.fillRect(0, -3, 16, 3.2);
          ctx.strokeRect(0, -3, 16, 3.2);
        }
        // Central & side fence posts
        ctx.fillStyle = '#b68049';
        ctx.fillRect(-2.5, -13, 5, 18);
        ctx.strokeRect(-2.5, -13, 5, 18);
        if (drawW && !conn.w) {
          ctx.fillRect(-14, -12, 4, 16);
          ctx.strokeRect(-14, -12, 4, 16);
        }
        if (drawE && !conn.e) {
          ctx.fillRect(10, -12, 4, 16);
          ctx.strokeRect(10, -12, 4, 16);
        }
        break;
      }

      case 'colmena': {
        // Wooden slatted beehives on a raised stand + orbiting tiny bees
        ctx.fillStyle = 'rgba(16, 20, 14, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 7, 19, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Wooden stand
        ctx.fillStyle = '#754922';
        ctx.strokeStyle = '#24180d';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-15, 1, 30, 4);
        ctx.strokeRect(-15, 1, 30, 4);
        // Two slatted hives
        for (const [hx, hy] of [[-12, -13], [2, -11]]) {
          ctx.fillStyle = '#f2be49';
          ctx.fillRect(hx, hy, 11, 14);
          ctx.strokeRect(hx, hy, 11, 14);
          ctx.strokeStyle = 'rgba(110, 65, 18, 0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(hx + 1, hy + 5);
          ctx.lineTo(hx + 10, hy + 5);
          ctx.moveTo(hx + 1, hy + 9);
          ctx.lineTo(hx + 10, hy + 9);
          ctx.stroke();
          // Hive roof
          ctx.fillStyle = '#9c6a38';
          ctx.strokeStyle = '#24180d';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(hx - 2, hy + 1);
          ctx.lineTo(hx + 5.5, hy - 5);
          ctx.lineTo(hx + 13, hy + 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Little entrance hole + honey drip
          ctx.fillStyle = '#38220f';
          ctx.beginPath();
          ctx.arc(hx + 5.5, hy + 11, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        // Two gently orbiting bees
        for (let i = 0; i < 2; i++) {
          const ang = elapsed * (2.6 + i * 0.7) + i * Math.PI + s.x * 0.05;
          const bx = Math.cos(ang) * (13 + i * 3);
          const by = -14 + Math.sin(ang * 1.4) * 5;
          ctx.fillStyle = '#ffe359';
          ctx.beginPath();
          ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#24180d';
          ctx.fillRect(bx - 0.5, by - 1.5, 1, 3);
        }
        break;
      }

      case 'estanque': {
        // Serene stone-rimmed koi/fish pond with gentle water ripples & lily pad
        ctx.fillStyle = 'rgba(16, 20, 14, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 7, 23, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cobblestone border
        ctx.fillStyle = '#8b949c';
        ctx.strokeStyle = '#232629';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 2, 21, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Clear blue pond water
        ctx.fillStyle = '#47a3cf';
        ctx.beginPath();
        ctx.ellipse(0, 2, 17, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        // Animated ripple ring
        const rPhase = (elapsed * 0.45 + s.x * 0.02) % 1;
        ctx.strokeStyle = `rgba(205, 244, 255, ${(1 - rPhase) * 0.65})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(-2, 2, 3 + rPhase * 9, 1.6 + rPhase * 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Lily pad + pink lotus dot
        ctx.fillStyle = '#53b54e';
        ctx.beginPath();
        ctx.ellipse(-7, 0, 4.5, 2.5, 0, 0.2, Math.PI * 2 - 0.2);
        ctx.fill();
        ctx.fillStyle = '#ff8fb1';
        ctx.beginPath();
        ctx.arc(-8, -0.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
        // Darting orange fish silhouette
        const fx = Math.cos(elapsed * 1.4 + s.y * 0.03) * 8;
        const fy = 2 + Math.sin(elapsed * 2.1 + s.x * 0.03) * 3.5;
        ctx.fillStyle = '#ff964f';
        ctx.beginPath();
        ctx.ellipse(fx, fy, 3.2, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'telar': {
        // Artisanal timber weaving loom with woven cream-red tapestry & moving shuttle
        ctx.fillStyle = 'rgba(16, 20, 14, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 8, 19, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8f5b2d';
        ctx.strokeStyle = '#24180d';
        ctx.lineWidth = 1.4;
        // Upright posts + crossbeam
        ctx.fillRect(-14, -18, 3.5, 24);
        ctx.strokeRect(-14, -18, 3.5, 24);
        ctx.fillRect(10.5, -18, 3.5, 24);
        ctx.strokeRect(10.5, -18, 3.5, 24);
        ctx.fillRect(-15, -19, 30, 3.5);
        ctx.strokeRect(-15, -19, 30, 3.5);
        // Woven cloth sheet
        ctx.fillStyle = '#f0e2c6';
        ctx.fillRect(-10.5, -15, 21, 16);
        ctx.strokeRect(-10.5, -15, 21, 16);
        ctx.fillStyle = '#d96748';
        ctx.fillRect(-10, -10, 20, 3);
        ctx.fillStyle = '#e5b84b';
        ctx.fillRect(-10, -4, 20, 2.5);
        // Sliding wooden shuttle
        const sx = Math.sin(elapsed * 2.8) * 6;
        ctx.fillStyle = '#5c381a';
        ctx.fillRect(sx - 4, -7.5, 8, 2.5);
        break;
      }

      case 'alfareria': {
        // Domed terracotta brick kiln with chimney smoke, brick stack & gleaming glass
        ctx.fillStyle = 'rgba(16, 20, 14, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 8.5, 21, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Chimney + warm smoke puff
        ctx.fillStyle = '#9c4b33';
        ctx.strokeStyle = '#241711';
        ctx.lineWidth = 1.4;
        ctx.fillRect(6, -26, 6, 12);
        ctx.strokeRect(6, -26, 6, 12);
        const puff = (elapsed * 0.65 + s.x * 0.01) % 1;
        ctx.fillStyle = `rgba(235, 232, 224, ${(1 - puff) * 0.5})`;
        ctx.beginPath();
        ctx.arc(9 + puff * 4, -28 - puff * 10, 2.5 + puff * 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Terracotta dome kiln
        ctx.fillStyle = '#c96847';
        ctx.beginPath();
        ctx.arc(0, -3, 15, Math.PI, 0);
        ctx.lineTo(15, 8);
        ctx.lineTo(-15, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing kiln firebox
        const heat = 0.78 + Math.sin(elapsed * 5.2) * 0.2;
        ctx.fillStyle = `rgba(255, 145, 45, ${heat})`;
        ctx.beginPath();
        ctx.arc(0, 8, 5.5, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        // Side bricks & glass pane
        ctx.fillStyle = '#d96748';
        ctx.fillRect(-20, 2, 7, 4.5);
        ctx.strokeRect(-20, 2, 7, 4.5);
        ctx.fillStyle = '#a8e8f8';
        ctx.fillRect(14, 1, 5.5, 6);
        ctx.strokeRect(14, 1, 5.5, 6);
        break;
      }

      case 'cocina': {
        // Warm Era II Royal Kitchen with steaming hearth chimney & glowing window
        ctx.fillStyle = 'rgba(16, 20, 14, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Brick chimney + tasty soup steam
        ctx.fillStyle = '#9e4c36';
        ctx.strokeStyle = '#241811';
        ctx.lineWidth = 1.4;
        ctx.fillRect(10, -32, 6, 14);
        ctx.strokeRect(10, -32, 6, 14);
        const puff = (elapsed * 0.6 + s.y * 0.01) % 1;
        ctx.fillStyle = `rgba(255, 248, 232, ${(1 - puff) * 0.52})`;
        ctx.beginPath();
        ctx.arc(13 + Math.sin(elapsed * 2) * 2, -34 - puff * 11, 2.8 + puff * 3, 0, Math.PI * 2);
        ctx.fill();
        // Cream walls & terracotta gable roof
        ctx.fillStyle = '#dec6a0';
        ctx.fillRect(-20, -12, 40, 21);
        ctx.strokeRect(-20, -12, 40, 21);
        ctx.fillStyle = '#8b572c';
        ctx.fillRect(-10, -3, 10, 12);
        ctx.strokeRect(-10, -3, 10, 12);
        this.drawWarmWindow(ctx, 5, -6, 9, 7, nightDarkness, elapsed);
        ctx.fillStyle = '#c45835';
        ctx.beginPath();
        ctx.moveTo(-24, -11);
        ctx.lineTo(0, -29);
        ctx.lineTo(24, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Hanging pot emblem under gable
        ctx.fillStyle = '#3b424c';
        ctx.beginPath();
        ctx.arc(0, -16, 3.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'herreria': {
        // Era II Royal Smithy with glowing forge hearth, anvil & bronze ingot rack
        ctx.fillStyle = 'rgba(16, 20, 14, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6f6964';
        ctx.strokeStyle = '#1e1a18';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-20, -13, 40, 22);
        ctx.strokeRect(-20, -13, 40, 22);
        // Dark tiled roof
        ctx.fillStyle = '#8a3e28';
        ctx.beginPath();
        ctx.moveTo(-24, -12);
        ctx.lineTo(0, -28);
        ctx.lineTo(24, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing forge opening
        const ember = 0.78 + Math.sin(elapsed * 6.5) * 0.2;
        ctx.fillStyle = `rgba(255, 130, 38, ${ember})`;
        ctx.fillRect(-14, -4, 12, 11);
        ctx.strokeRect(-14, -4, 12, 11);
        // Outdoor iron anvil + bronze bar
        ctx.fillStyle = '#363d47';
        ctx.fillRect(5, 1, 11, 5);
        ctx.strokeRect(5, 1, 11, 5);
        ctx.fillRect(7, 6, 7, 3);
        ctx.fillStyle = '#d49246';
        ctx.fillRect(7, -1.5, 6, 2.5);
        break;
      }

      case 'mercado': {
        // Era II Village Market Stall with striped awning, supply crates & hanging lantern
        ctx.fillStyle = 'rgba(16, 20, 14, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Timber counter base
        ctx.fillStyle = '#ad7540';
        ctx.strokeStyle = '#24180d';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-20, -2, 40, 12);
        ctx.strokeRect(-20, -2, 40, 12);
        // Corner awning poles
        ctx.fillStyle = '#69411f';
        ctx.fillRect(-19, -18, 3, 17);
        ctx.fillRect(16, -18, 3, 17);
        // Red & cream striped canopy
        ctx.fillStyle = '#d64747';
        ctx.beginPath();
        ctx.moveTo(-23, -13);
        ctx.lineTo(-19, -24);
        ctx.lineTo(19, -24);
        ctx.lineTo(23, -13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f7efe0';
        ctx.fillRect(-12, -23.5, 6, 10);
        ctx.fillRect(4, -23.5, 6, 10);
        // Goods displayed on counter (cheese, berries, milk)
        ctx.fillStyle = '#ffd966';
        ctx.beginPath();
        ctx.arc(-10, -3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff6b7a';
        ctx.beginPath();
        ctx.arc(0, -3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5f5ef';
        ctx.fillRect(8, -7, 4.5, 5);
        // Warm hanging lantern
        const sway = Math.sin(elapsed * 2.5) * 1.2;
        ctx.fillStyle = nightDarkness > 0.1 ? '#ffe478' : '#ffd166';
        ctx.beginPath();
        ctx.arc(sway, -10, 2.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'botica': {
        // Era II Whimsical Apothecary Cottage with violet roof, crystal window & alchemy motes
        ctx.fillStyle = 'rgba(16, 20, 14, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 9.5, 24, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Pale lavender plaster walls
        ctx.fillStyle = '#dfd4eb';
        ctx.strokeStyle = '#24182b';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-17, -12, 34, 20);
        ctx.strokeRect(-17, -12, 34, 20);
        // Arched wooden door
        ctx.fillStyle = '#57366e';
        ctx.beginPath();
        ctx.roundRect(-7, -3, 9, 11, [4, 4, 0, 0]);
        ctx.fill();
        ctx.stroke();
        // Glowing turquoise potion window
        const glow = 0.78 + Math.sin(elapsed * 3.8) * 0.2;
        ctx.fillStyle = `rgba(116, 238, 255, ${glow})`;
        ctx.beginPath();
        ctx.arc(9, -3, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pointed violet shingled roof
        ctx.fillStyle = '#794aa6';
        ctx.beginPath();
        ctx.moveTo(-22, -11);
        ctx.lineTo(0, -31);
        ctx.lineTo(22, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Floating pink-cyan alchemy sparkles above roof
        for (let i = 0; i < 2; i++) {
          const p = (elapsed * 0.7 + i * 0.5) % 1;
          ctx.fillStyle = i === 0 ? `rgba(247, 154, 211, ${1 - p})` : `rgba(124, 240, 255, ${1 - p})`;
          ctx.beginPath();
          ctx.arc((i === 0 ? -5 : 6) + Math.sin(elapsed * 3 + i) * 2, -26 - p * 12, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
    }

    ctx.restore();
  }

  // Resource drawing is now delegated cleanly to drawPainterlyResource in ./worldArt.ts

  private drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
    ctx.save();
    ctx.translate(e.x, e.y);
    const r = e.radius;
    const isFlyer = e.type === 'buho_arcano' || e.type === 'avispa' || e.type === 'diablillo_brasa';
    const hop = isFlyer
      ? 5 + Math.sin(e.animPhase * 1.4) * 3.5
      : Math.abs(Math.sin(e.animPhase)) * (e.boss ? 2.4 : 3.5);
    const bodyCol = e.hitFlash > 0 ? '#ffffff' : e.color;

    // Ground shadow
    ctx.fillStyle = 'rgba(18, 22, 16, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 4, r + 2.5, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss menacing aura ring on ground
    if (e.boss) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 4, r + 5, r * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(0, -hop);
    ctx.strokeStyle = '#1a1614';
    ctx.lineWidth = 1.6;

    switch (e.type) {
      case 'buho_arcano': {
        // Flapping arcane owl wings
        const flap = Math.sin(e.animPhase * 2.2) * 5;
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#58489c';
        ctx.beginPath();
        ctx.ellipse(-r * 1.05, -r * 0.5 + flap * 0.35, r * 0.65, r * 0.35, -0.4, 0, Math.PI * 2);
        ctx.ellipse(r * 1.05, -r * 0.5 + flap * 0.35, r * 0.65, r * 0.35, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Owl round feathered body + horned tufts
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.55, r * 0.85, r * 0.95, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r * 0.6, -r * 1.15);
        ctx.lineTo(-r * 0.95, -r * 1.6);
        ctx.lineTo(-r * 0.2, -r * 1.3);
        ctx.moveTo(r * 0.6, -r * 1.15);
        ctx.lineTo(r * 0.95, -r * 1.6);
        ctx.lineTo(r * 0.2, -r * 1.3);
        ctx.fill();
        ctx.stroke();
        // Glowing violet owl eyes + golden beak
        ctx.fillStyle = '#e7b8ff';
        ctx.beginPath();
        ctx.arc(-3.5, -r * 0.78, 2.4, 0, Math.PI * 2);
        ctx.arc(3.5, -r * 0.78, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5c04e';
        ctx.beginPath();
        ctx.moveTo(-2, -r * 0.55);
        ctx.lineTo(2, -r * 0.55);
        ctx.lineTo(0, -r * 0.25);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'ent_musgoso': {
        // Hulking bark treant boss with leafy shoulder canopy
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.roundRect(-r * 0.85, -r * 1.35, r * 1.7, r * 1.45, 5);
        ctx.fill();
        ctx.stroke();
        // Leafy moss crown & branches
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#4fa847';
        ctx.beginPath();
        ctx.arc(-r * 0.65, -r * 1.25, r * 0.52, 0, Math.PI * 2);
        ctx.arc(r * 0.65, -r * 1.25, r * 0.52, 0, Math.PI * 2);
        ctx.arc(0, -r * 1.5, r * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Glowing amber treant eyes
        ctx.fillStyle = '#a4ff6b';
        ctx.fillRect(-5, -r * 0.82, 3.5, 3);
        ctx.fillRect(1.5, -r * 0.82, 3.5, 3);
        break;
      }

      case 'mono_saqueador': {
        // Curled monkey tail
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(r * 0.9, -r * 0.35, 5, -0.6, Math.PI * 1.2);
        ctx.stroke();
        ctx.strokeStyle = '#1a1614';
        ctx.lineWidth = 1.5;
        // Nimble monkey body & round ears
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.arc(-r * 0.82, -r * 0.72, 3.4, 0, Math.PI * 2);
        ctx.arc(r * 0.82, -r * 0.72, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.55, r * 0.85, r * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tan snout face
        ctx.fillStyle = '#e5be91';
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.45, r * 0.58, r * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1f1610';
        ctx.fillRect(-3.4, -r * 0.65, 2.2, 2.2);
        ctx.fillRect(1.2, -r * 0.65, 2.2, 2.2);
        break;
      }

      case 'guardian_tiki': {
        // Carved golden-stone Tiki mask totem boss
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.roundRect(-r * 0.82, -r * 1.55, r * 1.64, r * 1.62, 4);
        ctx.fill();
        ctx.stroke();
        // Carved feather crown on top
        ctx.fillStyle = '#3dc963';
        for (const fx of [-8, 0, 8]) {
          ctx.beginPath();
          ctx.ellipse(fx, -r * 1.72, 3.4, 6.2, fx * 0.04, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Fierce glowing turquoise Tiki mask eyes & grin
        ctx.fillStyle = '#62ffdb';
        ctx.fillRect(-6.5, -r * 1.05, 4.5, 3.5);
        ctx.fillRect(2, -r * 1.05, 4.5, 3.5);
        ctx.fillStyle = '#3b240c';
        ctx.fillRect(-6, -r * 0.42, 12, 3.5);
        break;
      }

      case 'perro_bandido': {
        // Floppy hound ears + body + red pirate bandana
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(-r * 0.85, -r * 0.5, 3.5, 6, 0.35, 0, Math.PI * 2);
        ctx.ellipse(r * 0.85, -r * 0.5, 3.5, 6, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.55, r * 0.92, r * 0.84, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Red bandana headband
        ctx.fillStyle = '#d93838';
        ctx.fillRect(-r * 0.86, -r * 1.08, r * 1.72, 4.2);
        ctx.strokeRect(-r * 0.86, -r * 1.08, r * 1.72, 4.2);
        ctx.fillStyle = '#ffe97d';
        ctx.fillRect(-3.8, -r * 0.65, 2.5, 2.5);
        ctx.fillRect(1.3, -r * 0.65, 2.5, 2.5);
        break;
      }

      case 'artillero_chatarra': {
        // Steel-helmeted scrap gunner with shoulder mini-cannon
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.55, r * 0.95, r * 0.88, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Iron dome helmet
        ctx.fillStyle = '#4e5561';
        ctx.beginPath();
        ctx.arc(0, -r * 0.85, r * 0.92, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Side scrap cannon barrel
        ctx.fillStyle = '#333840';
        ctx.fillRect(r * 0.45, -r * 0.75, 9, 4.5);
        ctx.strokeRect(r * 0.45, -r * 0.75, 9, 4.5);
        ctx.fillStyle = '#ff9838';
        ctx.fillRect(-3.8, -r * 0.6, 2.6, 2.6);
        ctx.fillRect(1.2, -r * 0.6, 2.6, 2.6);
        break;
      }

      case 'capitan_chatarra': {
        // Armored scrap pirate boss with tricorn captain hat & eyepatch
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.65, r, r * 0.92, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Iron shoulder pauldrons
        ctx.fillStyle = '#5c636e';
        ctx.beginPath();
        ctx.arc(-r * 0.88, -r * 0.55, 5.5, 0, Math.PI * 2);
        ctx.arc(r * 0.88, -r * 0.55, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pirate Tricorn Hat with gold trim
        ctx.fillStyle = '#2a2024';
        ctx.beginPath();
        ctx.moveTo(-r * 1.15, -r * 1.12);
        ctx.lineTo(0, -r * 1.85);
        ctx.lineTo(r * 1.15, -r * 1.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(-2.5, -r * 1.48, 5, 3);
        // Glowing red eye + black eyepatch
        ctx.fillStyle = '#141214';
        ctx.fillRect(-6, -r * 0.82, 4.5, 3.5);
        ctx.fillStyle = '#ff6b4a';
        ctx.fillRect(2, -r * 0.82, 3.5, 3);
        break;
      }

      case 'espora_saltarina':
      case 'coloso_fungico': {
        // Mushroom stem body + glowing spotted fungal cap
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#ede4cf';
        ctx.beginPath();
        ctx.roundRect(-r * 0.56, -r * 0.85, r * 1.12, r * 0.9, 4);
        ctx.fill();
        ctx.stroke();
        // Mushroom cap
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.82, r * 1.12, r * 0.72, 0, Math.PI, 0);
        ctx.quadraticCurveTo(0, -r * 0.52, -r * 1.12, -r * 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing spots on cap
        ctx.fillStyle = '#9effea';
        ctx.beginPath();
        ctx.arc(-r * 0.45, -r * 1.08, r * 0.16, 0, Math.PI * 2);
        ctx.arc(r * 0.35, -r * 1.16, r * 0.18, 0, Math.PI * 2);
        ctx.fill();
        // Eyes on stem
        ctx.fillStyle = '#251a30';
        ctx.fillRect(-3.6, -r * 0.52, 2.4, 2.6);
        ctx.fillRect(1.2, -r * 0.52, 2.4, 2.6);
        break;
      }

      case 'lobo_escarcha': {
        // Sleek icy wolf silhouette with jagged frost mane
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.55, r * 1.05, r * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pointy wolf ears
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, -r * 0.95);
        ctx.lineTo(-r * 0.9, -r * 1.55);
        ctx.lineTo(-r * 0.25, -r * 1.18);
        ctx.moveTo(r * 0.72, -r * 0.95);
        ctx.lineTo(r * 0.9, -r * 1.55);
        ctx.lineTo(r * 0.25, -r * 1.18);
        ctx.fill();
        ctx.stroke();
        // Icy white chest ruff & glowing cyan eyes
        ctx.fillStyle = '#e5f9ff';
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.25, r * 0.55, r * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6cf2ff';
        ctx.fillRect(-4, -r * 0.78, 2.8, 2.4);
        ctx.fillRect(1.2, -r * 0.78, 2.8, 2.4);
        break;
      }

      case 'golem_hielo': {
        // Faceted crystalline ice colossus boss
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.72);
        ctx.lineTo(r * 1.05, -r * 1.05);
        ctx.lineTo(r * 0.88, 0);
        ctx.lineTo(-r * 0.88, 0);
        ctx.lineTo(-r * 1.05, -r * 1.05);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Inner crystalline sheen facet
        ctx.fillStyle = 'rgba(235, 252, 255, 0.42)';
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.62);
        ctx.lineTo(r * 0.45, -r * 0.95);
        ctx.lineTo(0, -r * 0.2);
        ctx.lineTo(-r * 0.45, -r * 0.95);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-5.5, -r * 1.02, 3.8, 3);
        ctx.fillRect(1.8, -r * 1.02, 3.8, 3);
        break;
      }

      case 'diablillo_brasa': {
        // Horned volcanic magma imp with glowing flame crest
        ctx.fillStyle = '#ffcf54';
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.65);
        ctx.lineTo(r * 0.45, -r * 0.95);
        ctx.lineTo(-r * 0.45, -r * 0.95);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.58, r * 0.88, r * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Curved dark obsidian horns
        ctx.fillStyle = '#291c24';
        ctx.beginPath();
        ctx.moveTo(-r * 0.5, -r * 1.05);
        ctx.lineTo(-r * 1.05, -r * 1.52);
        ctx.lineTo(-r * 0.2, -r * 1.2);
        ctx.moveTo(r * 0.5, -r * 1.05);
        ctx.lineTo(r * 1.05, -r * 1.52);
        ctx.lineTo(r * 0.2, -r * 1.2);
        ctx.fill();
        ctx.fillStyle = '#fff394';
        ctx.fillRect(-3.6, -r * 0.68, 2.5, 2.5);
        ctx.fillRect(1.1, -r * 0.68, 2.5, 2.5);
        break;
      }

      case 'titan_obsidiana': {
        // Towering volcanic obsidian boss with glowing magma ribs & horns
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(-r * 0.95, 2);
        ctx.lineTo(-r * 1.15, -r * 1.18);
        ctx.lineTo(-r * 0.55, -r * 1.72);
        ctx.lineTo(r * 0.55, -r * 1.72);
        ctx.lineTo(r * 1.15, -r * 1.18);
        ctx.lineTo(r * 0.95, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing magma core fissures
        ctx.strokeStyle = '#ff7b36';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, -r * 0.45);
        ctx.lineTo(0, -r * 0.72);
        ctx.lineTo(r * 0.55, -r * 0.45);
        ctx.moveTo(0, -r * 0.72);
        ctx.lineTo(0, -r * 0.15);
        ctx.stroke();
        // Blazing yellow-orange eyes
        ctx.fillStyle = '#ffe56b';
        ctx.fillRect(-6.5, -r * 1.2, 4.5, 3.2);
        ctx.fillRect(2, -r * 1.2, 4.5, 3.2);
        break;
      }

      default: {
        // Classic goblin/bug silhouette for starter enemies
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.5, r, r * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r * 0.8, -r * 0.8);
        ctx.lineTo(-r * 1.4, -r * 1.3);
        ctx.lineTo(-r * 0.2, -r * 1.1);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(r * 0.8, -r * 0.8);
        ctx.lineTo(r * 1.4, -r * 1.3);
        ctx.lineTo(r * 0.2, -r * 1.1);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = e.confusedTimer > 0 ? '#d88aff' : '#ffef85';
        ctx.fillRect(-4, -r * 0.7, 2.5, 2.5);
        ctx.fillRect(1.5, -r * 0.7, 2.5, 2.5);
        break;
      }
    }

    // Golden mini-boss crown above bosses
    const topY = e.boss ? -r * 1.92 : -r - 8;
    if (e.boss) {
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#3b2408';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, topY + 2);
      ctx.lineTo(-7, topY - 4);
      ctx.lineTo(-3, topY - 1);
      ctx.lineTo(0, topY - 6);
      ctx.lineTo(3, topY - 1);
      ctx.lineTo(7, topY - 4);
      ctx.lineTo(6, topY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Status icon
    if (e.stunTimer > 0) {
      ctx.fillStyle = '#ffe082';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', 0, topY - 8);
    } else if (e.confusedTimer > 0) {
      ctx.fillStyle = '#d39bff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?!', 0, topY - 8);
    }

    // HP bar (wider + labeled for bosses!)
    if (e.hp < e.maxHp || e.boss) {
      const bw = e.boss ? 34 : 24;
      const barY = e.boss ? topY - 11 : -r - 8;
      ctx.fillStyle = 'rgba(18, 16, 16, 0.84)';
      ctx.fillRect(-bw * 0.5, barY, bw, 4);
      ctx.fillStyle = e.boss ? '#ff9f43' : '#ff6b6b';
      ctx.fillRect(-bw * 0.5 + 0.6, barY + 0.6, (bw - 1.2) * Math.max(0, e.hp / e.maxHp), 2.8);
      if (e.boss) {
        ctx.font = '700 7.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffe7a6';
        ctx.fillText(getEnemyDef(e.type)?.name ?? 'Jefe', 0, barY - 3);
      }
    }

    ctx.restore();
  }

  private drawSpeechBubble(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.font = '600 8px "Plus Jakarta Sans", sans-serif';
    const w = Math.max(36, ctx.measureText(text).width + 10);
    const h = 13;
    const bx = x - w * 0.5;
    const by = y - h;
    ctx.fillStyle = 'rgba(24, 20, 17, 0.88)';
    ctx.strokeStyle = 'rgba(232, 206, 152, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, h, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbf4e2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, by + h * 0.5 + 0.5);
    ctx.restore();
  }

  private drawFx(ctx: CanvasRenderingContext2D, state: RenderState): void {
    // Projectiles (arrows, cannonballs, imperial bolts)
    for (const p of state.projectiles) {
      const r = p.radius ?? 3;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      if (r >= 4.5) {
        ctx.strokeStyle = '#261810';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Particles
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Blueprint ghost preview (grid-snapped for walls, gates, roads & traps!)
    if (state.buildMode) {
      const def = getStructureDef(state.buildKind);
      const snapped = snapStructureCoords(state.buildKind, state.pointerWorldX, state.pointerWorldY);
      const isGridTile = DRAG_PLACE_KINDS.has(state.buildKind);
      ctx.save();
      ctx.translate(snapped.x, snapped.y);
      ctx.fillStyle = 'rgba(116, 224, 255, 0.25)';
      ctx.strokeStyle = '#74e0ff';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      if (isGridTile) {
        ctx.roundRect(-16, -16, 32, 32, 4);
      } else {
        ctx.ellipse(0, 0, def.radius + 4, (def.radius + 4) * 0.65, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(def.name, 0, isGridTile ? -21 : -def.radius - 6);
      ctx.restore();
    }

    // Floating combat / loot text
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    for (const t of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.fillStyle = '#181412';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawAmbientMotes(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    halfW: number,
    halfH: number
  ): void {
    // Biome-native atmospheric particles: petals, autumn leaves, snow, embers, crystal sparkles & fireflies!
    const isNight = state.nightDarkness > 0.35;
    const count = state.weather === 'clear' ? 22 : 30;
    for (let i = 0; i < count; i++) {
      const speedX = state.weather === 'petals' || state.weather === 'leaves' ? 14 : 7;
      const fallY = state.weather === 'snow' ? 22 : state.weather === 'petals' || state.weather === 'leaves' ? 12 : 0;
      const rawX = (i * 73.1 + state.elapsed * (speedX + (i % 4) * 2)) % (halfW * 2);
      const rawY = (i * 49.7 + state.elapsed * fallY + Math.sin(state.elapsed * 0.9 + i) * 18) % (halfH * 2);
      const wx = state.cameraX + (rawX < 0 ? rawX + halfW * 2 : rawX) - halfW;
      const wy = state.cameraY + (rawY < 0 ? rawY + halfH * 2 : rawY) - halfH;
      const twinkle = 0.4 + Math.sin(state.elapsed * 3.1 + i * 1.7) * 0.35;

      if (state.weather === 'petals') {
        ctx.fillStyle = `rgba(255, 186, 214, ${0.78})`;
        ctx.beginPath();
        ctx.ellipse(wx, wy, 2.3, 1.3, state.elapsed + i, 0, Math.PI * 2);
        ctx.fill();
      } else if (state.weather === 'leaves') {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(232, 122, 46, 0.8)' : 'rgba(246, 186, 62, 0.8)';
        ctx.beginPath();
        ctx.ellipse(wx, wy, 2.6, 1.4, state.elapsed * 1.5 + i, 0, Math.PI * 2);
        ctx.fill();
      } else if (state.weather === 'snow') {
        ctx.fillStyle = 'rgba(245, 252, 255, 0.82)';
        ctx.beginPath();
        ctx.arc(wx, wy, 1.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (state.weather === 'ash') {
        ctx.fillStyle = `rgba(255, 134, 62, ${twinkle + 0.2})`;
        ctx.fillRect(wx, wy, 2, 2);
      } else if (state.weather === 'sparkles') {
        const isMushroom = state.biome === 'mushroom_forest';
        ctx.fillStyle = isMushroom
          ? i % 2 === 0
            ? `rgba(116, 255, 232, ${twinkle + 0.25})`
            : `rgba(216, 152, 255, ${twinkle + 0.25})`
          : `rgba(154, 242, 255, ${twinkle + 0.2})`;
        ctx.beginPath();
        ctx.arc(wx, wy, isMushroom ? 2.1 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        if (isNight) {
          // Warm twinkling night firefly halo
          ctx.fillStyle = `rgba(232, 255, 130, ${twinkle * 0.28})`;
          ctx.beginPath();
          ctx.arc(wx, wy, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 248, 168, ${Math.min(1, twinkle + 0.25)})`;
          ctx.beginPath();
          ctx.arc(wx, wy, 1.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 246, 198, ${twinkle * 0.78})`;
          ctx.beginPath();
          ctx.arc(wx, wy, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  private drawNightLighting(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    w: number,
    h: number
  ): void {
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const lctx = this.lightCtx;

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = `rgba(18, 24, 44, ${Math.min(0.76, state.nightDarkness * 0.76)})`;
    lctx.fillRect(0, 0, lw, lh);

    const toLight = (wx: number, wy: number) => ({
      x: ((wx - state.cameraX) * this.zoom + w * 0.5) * (lw / w),
      y: ((wy - state.cameraY) * this.zoom + h * 0.5) * (lh / h),
    });

    const punch = (wx: number, wy: number, worldRadius: number) => {
      const p = toLight(wx, wy);
      const r = worldRadius * this.zoom * (lw / w);
      const grad = lctx.createRadialGradient(p.x, p.y, r * 0.15, p.x, p.y, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.globalCompositeOperation = 'destination-out';
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      lctx.fill();
    };

    const hero = getHeroMichi(state.colony);
    punch(hero.x, hero.y, 135);
    punch(state.worldGen.campIsland.x + 10, state.worldGen.campIsland.y + 4, 110);
    for (const mine of state.worldGen.getMinesNear(state.cameraX, state.cameraY, 720)) {
      punch(mine.x, mine.y, 95);
    }
    for (const s of state.structures) {
      if (!s.built) continue;
      const def = getStructureDef(s.kind);
      if (def.lightRadius) punch(s.x, s.y, def.lightRadius);
    }

    ctx.drawImage(this.lightCanvas, 0, 0, w, h);
  }
}
