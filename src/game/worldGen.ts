export type BiomeId =
  | 'meadow'
  | 'forest'
  | 'redwood'
  | 'jungle'
  | 'sunflower'
  | 'mushroom_forest'
  | 'autumn'
  | 'cherry'
  | 'swamp'
  | 'desert'
  | 'snow'
  | 'highland'
  | 'crystal'
  | 'ember'
  | 'beach'
  | 'water'
  | 'deep_water';

export type WeatherMode =
  | 'clear'
  | 'rain'
  | 'storm'
  | 'snow'
  | 'fog'
  | 'petals'
  | 'leaves'
  | 'fireflies'
  | 'dust'
  | 'ash'
  | 'sparkles';

export interface BiomeInfo {
  id: BiomeId;
  name: string;
  base: string;
  alt: string;
  dark: string;
  accent: string;
  deco: string;
  attempts: number;
  spawns: Array<[string, number]>;
}

export interface TileSample {
  biome: BiomeId;
  water: boolean;
  elevation: number;
  temperature: number;
  humidity: number;
  detail: number;
  magic: number;
  height: number;
}

export interface ResourceInstance {
  id: string;
  kind: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  scale: number;
  hitFlash: number;
  shakeTimer: number;
  solid: boolean;
  radius: number;
}

export interface WorldMine {
  id: string;
  name: string;
  tier: 'hierro' | 'cobre' | 'oro' | 'cristal' | 'obsidiana';
  x: number;
  y: number;
  loot: Record<string, number>;
  cooldown: number;
}

export type WorldLandmarkKind =
  | 'torre_mago'
  | 'templo_banana'
  | 'bastion_bandidos'
  | 'circulo_hongos'
  | 'ruina_glacial'
  | 'ciudadela_obsidiana'
  | 'cabana_abandonada'
  | 'estatua_michi'
  | 'oasis_curativo';

export interface WorldLandmark {
  id: string;
  kind: WorldLandmarkKind;
  name: string;
  subtitle: string;
  biome: BiomeId;
  x: number;
  y: number;
  peaceful: boolean;
  accent: string;
  chestTier?: 'arcano' | 'reliquia' | 'guerra' | 'alquimico' | 'glacial' | 'legendario' | 'suministros';
  chestLoot?: Record<string, number>;
  guardians: Array<{ type: string; dx: number; dy: number }>;
}

export const TILE_SIZE = 24;
export const CHUNK_TILES = 16;
export const CHUNK_PX = TILE_SIZE * CHUNK_TILES;
export const REGION_TILES = 48;
export const REGION_PX = TILE_SIZE * REGION_TILES;

/**
 * Parses any Minecraft-style seed text or number (e.g. "MICHI777", "BANANA", "42069")
 * into a deterministic positive 31-bit integer seed.
 */
export function parseWorldSeed(input: string): number {
  const trimmed = input.trim();
  if (!trimmed) return 12345;
  if (/^-?\d+$/.test(trimmed)) {
    const num = Math.abs(parseInt(trimmed, 10)) % 2147483647;
    return num === 0 ? 12345 : num;
  }
  let h = 2166136261;
  const upper = trimmed.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    h ^= upper.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const res = (h >>> 0) % 2147483647;
  return res === 0 ? 12345 : res;
}

const SEED_WORDS = ['MICHI', 'BANANA', 'TANQUE', 'BOSQUE', 'CORONA', 'NUBE', 'ESTRELLAS', 'SELVA'];
export function randomSeedText(): string {
  const w = SEED_WORDS[Math.floor(Math.random() * SEED_WORDS.length)];
  const n = 100 + Math.floor(Math.random() * 900);
  return `${w}-${n}`;
}

export const BIOME_PALETTE: Record<BiomeId, BiomeInfo> = {
  meadow: {
    id: 'meadow',
    name: 'Pradera Miau',
    base: '#628a39',
    alt: '#78a247',
    dark: '#4c702c',
    accent: '#f0dc7a',
    deco: 'flowers',
    attempts: 28,
    spawns: [
      ['oak', 24],
      ['birch', 15],
      ['ancient_oak', 7],
      ['cypress', 6],
      ['berry_bush', 13],
      ['bush', 7],
      ['sunflower', 7],
      ['lavender', 6],
      ['wildflower', 6],
      ['rock', 5],
      ['veta_cobre', 4],
    ],
  },
  forest: {
    id: 'forest',
    name: 'Bosque Profundo',
    base: '#3f6b35',
    alt: '#528243',
    dark: '#2c4f26',
    accent: '#a7d162',
    deco: 'ferns',
    attempts: 44,
    spawns: [
      ['pine', 24],
      ['oak', 18],
      ['ancient_oak', 12],
      ['giant_pine', 11],
      ['sequoia', 6],
      ['cypress', 5],
      ['fern', 9],
      ['moss_log', 6],
      ['mushroom', 4],
      ['berry_bush', 3],
      ['veta_hierro', 2],
    ],
  },
  redwood: {
    id: 'redwood',
    name: 'Bosque de Secuoyas',
    base: '#385732',
    alt: '#496d3d',
    dark: '#263e22',
    accent: '#c87246',
    deco: 'ferns',
    attempts: 46,
    spawns: [
      ['sequoia', 28],
      ['giant_pine', 18],
      ['pine', 15],
      ['cypress', 8],
      ['fern', 12],
      ['moss_log', 8],
      ['mushroom', 5],
      ['berry_bush', 3],
      ['veta_hierro', 3],
    ],
  },
  jungle: {
    id: 'jungle',
    name: 'Jungla Banana',
    base: '#2e7844',
    alt: '#3e9251',
    dark: '#1f5932',
    accent: '#ffd84a',
    deco: 'tropical',
    attempts: 44,
    spawns: [
      ['banana_tree', 24],
      ['palm', 16],
      ['bamboo', 16],
      ['ancient_oak', 10],
      ['tropical_flower', 12],
      ['fern', 10],
      ['berry_bush', 6],
      ['moss_log', 3],
      ['veta_oro', 3],
    ],
  },
  sunflower: {
    id: 'sunflower',
    name: 'Pradera Dorada',
    base: '#6f993b',
    alt: '#86b34a',
    dark: '#557b2b',
    accent: '#ffd43b',
    deco: 'sunflowers',
    attempts: 34,
    spawns: [
      ['sunflower', 28],
      ['lavender', 18],
      ['oak', 14],
      ['birch', 12],
      ['ancient_oak', 8],
      ['wildflower', 9],
      ['berry_bush', 7],
      ['rock', 4],
    ],
  },
  mushroom_forest: {
    id: 'mushroom_forest',
    name: 'Bosque Luminoso',
    base: '#2e4d54',
    alt: '#3e666b',
    dark: '#1f363d',
    accent: '#7bf7d4',
    deco: 'glow_mushrooms',
    attempts: 38,
    spawns: [
      ['giant_mushroom', 30],
      ['willow', 16],
      ['mushroom', 20],
      ['fern', 12],
      ['crystal', 10],
      ['veta_cristal', 6],
      ['moss_log', 6],
    ],
  },
  autumn: {
    id: 'autumn',
    name: 'Bosque Otoñal',
    base: '#756b3a',
    alt: '#947e45',
    dark: '#574d2a',
    accent: '#e38036',
    deco: 'leaves',
    attempts: 36,
    spawns: [
      ['autumn_tree', 38],
      ['ancient_oak', 12],
      ['birch', 12],
      ['cypress', 8],
      ['berry_bush', 10],
      ['mushroom', 7],
      ['sunflower', 5],
      ['veta_cobre', 5],
      ['rock', 3],
    ],
  },
  cherry: {
    id: 'cherry',
    name: 'Valle de Cerezos',
    base: '#5c8c58',
    alt: '#72a368',
    dark: '#456d44',
    accent: '#f7adc9',
    deco: 'petals',
    attempts: 36,
    spawns: [
      ['cherry_tree', 32],
      ['imperial_cherry', 16],
      ['bamboo', 18],
      ['lavender', 10],
      ['wildflower', 10],
      ['berry_bush', 8],
      ['rock', 6],
    ],
  },
  swamp: {
    id: 'swamp',
    name: 'Pantano Místico',
    base: '#3b5949',
    alt: '#4b6e57',
    dark: '#2a4236',
    accent: '#8cd17e',
    deco: 'mushrooms',
    attempts: 32,
    spawns: [
      ['willow', 26],
      ['giant_mushroom', 14],
      ['cypress', 12],
      ['mushroom', 18],
      ['reed', 12],
      ['fern', 10],
      ['dead_tree', 8],
    ],
  },
  desert: {
    id: 'desert',
    name: 'Desierto Dorado',
    base: '#cfa968',
    alt: '#e0c284',
    dark: '#b08b4d',
    accent: '#f2e4b0',
    deco: 'ripples',
    attempts: 18,
    spawns: [
      ['cactus', 32],
      ['baobab', 18],
      ['palm', 16],
      ['rock', 16],
      ['veta_oro', 10],
      ['veta_cobre', 8],
    ],
  },
  snow: {
    id: 'snow',
    name: 'Tundra Nevada',
    base: '#d8e4e8',
    alt: '#edf4f2',
    dark: '#b5c7d0',
    accent: '#ffffff',
    deco: 'snow',
    attempts: 26,
    spawns: [
      ['snow_pine', 40],
      ['giant_pine', 22],
      ['rock', 18],
      ['veta_hierro', 12],
      ['crystal', 8],
    ],
  },
  highland: {
    id: 'highland',
    name: 'Cumbres Rocosas',
    base: '#6d7369',
    alt: '#82887a',
    dark: '#53584e',
    accent: '#adb09b',
    deco: 'stones',
    attempts: 24,
    spawns: [
      ['pine', 22],
      ['giant_pine', 14],
      ['cypress', 8],
      ['rock', 24],
      ['veta_hierro', 16],
      ['veta_oro', 10],
      ['berry_bush', 6],
    ],
  },
  crystal: {
    id: 'crystal',
    name: 'Gruta de Cristales',
    base: '#483e6e',
    alt: '#5c5087',
    dark: '#352c54',
    accent: '#91ebf2',
    deco: 'crystals',
    attempts: 22,
    spawns: [
      ['crystal', 32],
      ['veta_cristal', 22],
      ['giant_mushroom', 16],
      ['mushroom', 16],
      ['rock', 14],
    ],
  },
  ember: {
    id: 'ember',
    name: 'Tierras Volcánicas',
    base: '#3b2b2b',
    alt: '#4d3631',
    dark: '#2a1d1d',
    accent: '#ff7a3a',
    deco: 'embers',
    attempts: 20,
    spawns: [
      ['dead_tree', 32],
      ['obsidiana', 30],
      ['veta_oro', 18],
      ['rock', 20],
    ],
  },
  beach: {
    id: 'beach',
    name: 'Costa Arenosa',
    base: '#d9c48c',
    alt: '#e6d6a6',
    dark: '#bfa872',
    accent: '#f2e8c4',
    deco: 'shells',
    attempts: 11,
    spawns: [
      ['palm', 38],
      ['banana_tree', 14],
      ['reed', 20],
      ['rock', 16],
      ['berry_bush', 12],
    ],
  },
  water: {
    id: 'water',
    name: 'Lago Esmeralda',
    base: '#448287',
    alt: '#56979b',
    dark: '#34686d',
    accent: '#a4ded9',
    deco: 'waves',
    attempts: 0,
    spawns: [],
  },
  deep_water: {
    id: 'deep_water',
    name: 'Aguas Profundas',
    base: '#2e5d6b',
    alt: '#3a6f7d',
    dark: '#214754',
    accent: '#76b5bf',
    deco: 'waves',
    attempts: 0,
    spawns: [],
  },
};

export function hash2D(ix: number, iy: number, seed: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);

  const v00 = hash2D(x0, y0, seed) * 2 - 1;
  const v10 = hash2D(x0 + 1, y0, seed) * 2 - 1;
  const v01 = hash2D(x0, y0 + 1, seed) * 2 - 1;
  const v11 = hash2D(x0 + 1, y0 + 1, seed) * 2 - 1;

  return lerp(lerp(v00, v10, fx), lerp(v01, v11, fx), fy);
}

function fbm2D(
  x: number,
  y: number,
  seed: number,
  frequency: number,
  octaves: number,
  lacunarity = 2.0,
  gain = 0.5
): number {
  let sum = 0;
  let amp = 1;
  let maxAmp = 0;
  let freq = frequency;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(x * freq, y * freq, seed + i * 1013) * amp;
    maxAmp += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return maxAmp > 0 ? sum / maxAmp : 0;
}

export class WorldGen {
  public readonly seed: number;
  // Guaranteed abandoned mine placed clearly near spawn (northeast of meadow clearing)
  public readonly mineEntrance: { x: number; y: number };
  public readonly mines: WorldMine[];
  public readonly landmarks: WorldLandmark[];
  public readonly ruinCenter: { x: number; y: number };
  public readonly treasureIsland: { x: number; y: number };
  public readonly campIsland: { x: number; y: number };
  public readonly rowboatPos: { x: number; y: number };
  public readonly steppingStones: Array<{ x: number; y: number; r: number }>;
  private tileCache = new Map<string, TileSample>();
  private regionLandmarkCache = new Map<string, WorldLandmark | null>();
  private regionMineCache = new Map<string, WorldMine | null>();
  public readonly mineCooldowns = new Map<string, number>();

  constructor(seed = 12345) {
    this.seed = seed | 0;
    this.mineEntrance = { x: 9.5 * TILE_SIZE, y: -5.5 * TILE_SIZE };
    this.ruinCenter = { x: -16.5 * TILE_SIZE, y: 12.5 * TILE_SIZE };

    // Scenic Lago Esmeralda to the far NW — NEVER blocks north/east/south/west open exploration!
    this.treasureIsland = { x: -12.5 * TILE_SIZE, y: -11.5 * TILE_SIZE };
    this.campIsland = { x: 1.5 * TILE_SIZE, y: -13.5 * TILE_SIZE };
    this.rowboatPos = { x: -9.6 * TILE_SIZE, y: -10.8 * TILE_SIZE };
    this.steppingStones = [
      { x: 1.5 * TILE_SIZE, y: -8.6 * TILE_SIZE, r: 15 },
      { x: 1.8 * TILE_SIZE, y: -10.1 * TILE_SIZE, r: 15 },
      { x: -9.8 * TILE_SIZE, y: -9.2 * TILE_SIZE, r: 14 },
      { x: -10.9 * TILE_SIZE, y: -10.4 * TILE_SIZE, r: 14 },
    ];

    // 5 Discoverable 2.5D Mines spread across the vast expanded continent!
    this.mines = [
      {
        id: 'mine_kingdom',
        name: 'Mina del Reino',
        tier: 'hierro',
        x: this.mineEntrance.x,
        y: this.mineEntrance.y,
        loot: { piedra: 6, mineral: 5 },
        cooldown: 0,
      },
      {
        id: 'mine_copper_se',
        name: 'Mina de Cobre',
        tier: 'cobre',
        x: 52 * TILE_SIZE,
        y: 34 * TILE_SIZE,
        loot: { piedra: 5, mineral: 6, cobre: 4 },
        cooldown: 0,
      },
      {
        id: 'mine_gold_ne',
        name: 'Mina de Oro Alto',
        tier: 'oro',
        x: 68 * TILE_SIZE,
        y: -54 * TILE_SIZE,
        loot: { mineral: 8, oro: 5, piedra: 4 },
        cooldown: 0,
      },
      {
        id: 'mine_crystal_nw',
        name: 'Gruta de Amatista',
        tier: 'cristal',
        x: -72 * TILE_SIZE,
        y: -46 * TILE_SIZE,
        loot: { cristal: 6, mineral: 6 },
        cooldown: 0,
      },
      {
        id: 'mine_obsidian_sw',
        name: 'Fosa Volcánica',
        tier: 'obsidiana',
        x: -64 * TILE_SIZE,
        y: 66 * TILE_SIZE,
        loot: { obsidiana: 5, oro: 4, mineral: 8 },
        cooldown: 0,
      },
    ];

    // 9 Discoverable World Landmarks: 6 guarded dungeons with unique mobs & sealed chests + 3 peaceful discoveries!
    this.landmarks = [
      {
        id: 'lm_torre_mago',
        kind: 'torre_mago',
        name: 'Torre del Mago',
        subtitle: 'Custodiada por Ents Musgosos y Búhos Arcanos',
        biome: 'redwood',
        x: -26 * TILE_SIZE,
        y: -14 * TILE_SIZE,
        peaceful: false,
        accent: '#9b7bff',
        chestTier: 'arcano',
        chestLoot: { cristal: 6, vidrio: 4, pocion_vida: 2, esencia_floral: 4, nucleo: 1 },
        guardians: [
          { type: 'buho_arcano', dx: -44, dy: 26 },
          { type: 'buho_arcano', dx: 44, dy: 24 },
          { type: 'ent_musgoso', dx: 0, dy: 42 },
        ],
      },
      {
        id: 'lm_templo_banana',
        kind: 'templo_banana',
        name: 'Templo Dorado Banana',
        subtitle: 'Custodiado por Monos Saqueadores y el Guardián Tiki',
        biome: 'jungle',
        x: 26 * TILE_SIZE,
        y: 44 * TILE_SIZE,
        peaceful: false,
        accent: '#ffd447',
        chestTier: 'reliquia',
        chestLoot: { oro: 6, miel: 5, engranaje: 3, cristal: 4, elixir_velocidad: 2 },
        guardians: [
          { type: 'mono_saqueador', dx: -46, dy: 28 },
          { type: 'mono_saqueador', dx: 46, dy: 26 },
          { type: 'mono_saqueador', dx: 0, dy: -36 },
          { type: 'guardian_tiki', dx: 0, dy: 44 },
        ],
      },
      {
        id: 'lm_bastion_bandidos',
        kind: 'bastion_bandidos',
        name: 'Bastión Chatarra',
        subtitle: 'Fortaleza de Perros Bandidos y el Capitán Chatarra',
        biome: 'desert',
        x: 58 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        peaceful: false,
        accent: '#ff964f',
        chestTier: 'guerra',
        chestLoot: { polvora: 8, placa_acero: 3, municion_tanque: 6, orugas: 1, lingote: 6 },
        guardians: [
          { type: 'perro_bandido', dx: -52, dy: 24 },
          { type: 'perro_bandido', dx: 52, dy: 24 },
          { type: 'artillero_chatarra', dx: -34, dy: -28 },
          { type: 'artillero_chatarra', dx: 34, dy: -28 },
          { type: 'capitan_chatarra', dx: 0, dy: 42 },
        ],
      },
      {
        id: 'lm_circulo_hongos',
        kind: 'circulo_hongos',
        name: 'Círculo de Hongos',
        subtitle: 'Custodiado por Esporas Saltarinas y el Coloso Fúngico',
        biome: 'mushroom_forest',
        x: -48 * TILE_SIZE,
        y: -24 * TILE_SIZE,
        peaceful: false,
        accent: '#68f2d4',
        chestTier: 'alquimico',
        chestLoot: { esencia_floral: 6, hongo: 8, pocion_vida: 2, tonico_fuerza: 2, nucleo: 2 },
        guardians: [
          { type: 'espora_saltarina', dx: -44, dy: 24 },
          { type: 'espora_saltarina', dx: 44, dy: 24 },
          { type: 'espora_saltarina', dx: 0, dy: -38 },
          { type: 'coloso_fungico', dx: 0, dy: 40 },
        ],
      },
      {
        id: 'lm_ruina_glacial',
        kind: 'ruina_glacial',
        name: 'Ruina Glacial',
        subtitle: 'Custodiada por Lobos de Escarcha y el Gólem de Hielo',
        biome: 'snow',
        x: -18 * TILE_SIZE,
        y: -62 * TILE_SIZE,
        peaceful: false,
        accent: '#8ee6ff',
        chestTier: 'glacial',
        chestLoot: { cristal: 10, oro: 5, lingote: 8, placa_acero: 2 },
        guardians: [
          { type: 'lobo_escarcha', dx: -46, dy: 26 },
          { type: 'lobo_escarcha', dx: 46, dy: 26 },
          { type: 'lobo_escarcha', dx: 0, dy: -34 },
          { type: 'golem_hielo', dx: 0, dy: 44 },
        ],
      },
      {
        id: 'lm_ciudadela_obsidiana',
        kind: 'ciudadela_obsidiana',
        name: 'Ciudadela de Obsidiana',
        subtitle: 'Reto final para Michi-Tanques: el Titán de Obsidiana',
        biome: 'ember',
        x: -52 * TILE_SIZE,
        y: 54 * TILE_SIZE,
        peaceful: false,
        accent: '#ff6442',
        chestTier: 'legendario',
        chestLoot: { obsidiana: 10, placa_acero: 5, municion_tanque: 10, motor_vapor: 1, torreta_canon: 1 },
        guardians: [
          { type: 'diablillo_brasa', dx: -52, dy: 24 },
          { type: 'diablillo_brasa', dx: 52, dy: 24 },
          { type: 'diablillo_brasa', dx: 0, dy: -40 },
          { type: 'titan_obsidiana', dx: 0, dy: 46 },
        ],
      },
      {
        id: 'lm_cabana_abandonada',
        kind: 'cabana_abandonada',
        name: 'Cabaña Abandonada',
        subtitle: 'Refugio olvidado con suministros útiles',
        biome: 'autumn',
        x: 24 * TILE_SIZE,
        y: -18 * TILE_SIZE,
        peaceful: true,
        accent: '#e8c47a',
        chestTier: 'suministros',
        chestLoot: { tablones: 12, cuerda: 6, lingote: 4, pan: 5 },
        guardians: [],
      },
      {
        id: 'lm_estatua_michi',
        kind: 'estatua_michi',
        name: 'Estatua Ancestral Michi',
        subtitle: 'Bendice y cura al Rey Michi y eleva la moral',
        biome: 'forest',
        x: -20 * TILE_SIZE,
        y: 24 * TILE_SIZE,
        peaceful: true,
        accent: '#9cf29b',
        guardians: [],
      },
      {
        id: 'lm_oasis_curativo',
        kind: 'oasis_curativo',
        name: 'Oasis de Aguas Claras',
        subtitle: 'Manantial cristalino que sana Michis y repara tanques',
        biome: 'desert',
        x: 62 * TILE_SIZE,
        y: 44 * TILE_SIZE,
        peaceful: true,
        accent: '#6ae0ff',
        guardians: [],
      },
    ];
  }

  public isOnSteppingStone(wx: number, wy: number): boolean {
    for (const s of this.steppingStones) {
      if (Math.hypot(wx - s.x, wy - s.y) <= s.r + 6) return true;
    }
    return false;
  }

  public isOnOpenRoad(gx: number, gy: number): boolean {
    // 4 endless scenic dirt/meadow highways radiating N, S, E, W across the infinite world!
    const dist = Math.hypot(gx, gy);
    if (dist < 8.5) return false;
    const waveN = Math.sin(gy * 0.085) * 3.0;
    const waveE = Math.sin(gx * 0.085) * 3.0;
    const onNorthSouth = Math.abs(gx - waveN) < 1.9;
    const onEastWest = Math.abs(gy - waveE) < 1.9;
    return onNorthSouth || onEastWest;
  }

  /** Lightweight natural biome lookup used by macro-region placement (zero recursion!). */
  private sampleNaturalBiome(gx: number, gy: number): BiomeId {
    const e = fbm2D(gx, gy, this.seed + 11, 0.0072, 4, 2.0, 0.5);
    const t = fbm2D(gx, gy, this.seed + 23, 0.0068, 3, 2.0, 0.5);
    const h = fbm2D(gx, gy, this.seed + 37, 0.0080, 3, 2.0, 0.5);
    const m = fbm2D(gx, gy, this.seed + 71, 0.0086, 2, 2.0, 0.55);

    if (m > 0.34 && e > 0.05) return 'crystal';
    if (m > 0.16 && h > 0.18 && t > -0.15) return 'mushroom_forest';
    if (t > 0.36 && e > 0.12 && h < -0.12) return 'ember';
    if (t < -0.26) return 'snow';
    if (t > 0.22 && h > 0.20) return 'jungle';
    if (t > 0.26 && h < -0.06) return 'desert';
    if (e > 0.32) return 'highland';
    if (h > 0.30 && e < 0.08) return 'swamp';
    if (h > 0.18 && t > -0.18 && t < 0.16 && e > 0.02) return 'redwood';
    if (m > 0.14 && h > -0.06 && t > -0.12) return 'cherry';
    if (t > 0.06 && t < 0.26 && h > -0.16 && h < 0.12) return 'sunflower';
    if (h < -0.06 && t > -0.12) return 'autumn';
    if (h > 0.05) return 'forest';
    return 'meadow';
  }

  /** Deterministic procedural landmark for any 48x48-tile infinite macro-region outside starter valley. */
  public getRegionLandmark(rx: number, ry: number): WorldLandmark | null {
    const key = `${rx},${ry}`;
    if (this.regionLandmarkCache.has(key)) {
      return this.regionLandmarkCache.get(key) ?? null;
    }

    // Keep starter continent curated (handled by this.landmarks)
    const centerGx = (rx + 0.5) * REGION_TILES;
    const centerGy = (ry + 0.5) * REGION_TILES;
    if (Math.hypot(centerGx, centerGy) < 84) {
      this.regionLandmarkCache.set(key, null);
      return null;
    }

    const roll = hash2D(rx, ry, this.seed + 8801);
    if (roll > 0.72) {
      this.regionLandmarkCache.set(key, null);
      return null;
    }

    // Keep landmark >= 9 tiles inside region borders so tile sampling only ever checks 1 region!
    const lx = rx * REGION_TILES + 10 + hash2D(rx + 17, ry - 9, this.seed + 8821) * (REGION_TILES - 20);
    const ly = ry * REGION_TILES + 10 + hash2D(rx - 13, ry + 23, this.seed + 8849) * (REGION_TILES - 20);
    if (this.isOnOpenRoad(lx, ly)) {
      this.regionLandmarkCache.set(key, null);
      return null;
    }

    const biome = this.sampleNaturalBiome(lx, ly);
    const variant = hash2D(rx * 3, ry * 5, this.seed + 8893);

    let kind: WorldLandmarkKind;
    if (biome === 'redwood' || biome === 'forest') {
      kind = variant < 0.28 ? 'estatua_michi' : 'torre_mago';
    } else if (biome === 'jungle') {
      kind = 'templo_banana';
    } else if (biome === 'desert') {
      kind = variant < 0.34 ? 'oasis_curativo' : 'bastion_bandidos';
    } else if (biome === 'mushroom_forest' || biome === 'swamp') {
      kind = 'circulo_hongos';
    } else if (biome === 'snow' || biome === 'crystal') {
      kind = 'ruina_glacial';
    } else if (biome === 'ember' || biome === 'highland') {
      kind = 'ciudadela_obsidiana';
    } else {
      kind = variant < 0.42 ? 'cabana_abandonada' : variant < 0.72 ? 'estatua_michi' : 'bastion_bandidos';
    }

    const template = this.landmarks.find((l) => l.kind === kind) ?? this.landmarks[0];
    const lm: WorldLandmark = {
      ...template,
      id: `lm_reg_${rx}_${ry}`,
      biome,
      x: lx * TILE_SIZE,
      y: ly * TILE_SIZE,
      chestLoot: template.chestLoot ? { ...template.chestLoot } : undefined,
      guardians: template.guardians.map((g) => ({ ...g })),
    };

    if (this.regionLandmarkCache.size > 512) this.regionLandmarkCache.clear();
    this.regionLandmarkCache.set(key, lm);
    return lm;
  }

  /** Deterministic procedural mine for any 48x48-tile infinite macro-region outside starter valley. */
  public getRegionMine(rx: number, ry: number): WorldMine | null {
    const key = `${rx},${ry}`;
    if (this.regionMineCache.has(key)) {
      return this.regionMineCache.get(key) ?? null;
    }

    const centerGx = (rx + 0.5) * REGION_TILES;
    const centerGy = (ry + 0.5) * REGION_TILES;
    if (Math.hypot(centerGx, centerGy) < 84) {
      this.regionMineCache.set(key, null);
      return null;
    }

    const roll = hash2D(rx, ry, this.seed + 9907);
    if (roll > 0.52) {
      this.regionMineCache.set(key, null);
      return null;
    }

    const mx = rx * REGION_TILES + 9 + hash2D(rx - 29, ry + 11, this.seed + 9931) * (REGION_TILES - 18);
    const my = ry * REGION_TILES + 9 + hash2D(rx + 31, ry - 19, this.seed + 9967) * (REGION_TILES - 18);
    if (this.isOnOpenRoad(mx, my)) {
      this.regionMineCache.set(key, null);
      return null;
    }

    // Avoid overlapping with the region's landmark
    const regLm = this.getRegionLandmark(rx, ry);
    if (regLm && Math.hypot(mx * TILE_SIZE - regLm.x, my * TILE_SIZE - regLm.y) < 12 * TILE_SIZE) {
      this.regionMineCache.set(key, null);
      return null;
    }

    const biome = this.sampleNaturalBiome(mx, my);
    const id = `mine_reg_${rx}_${ry}`;
    const tier: WorldMine['tier'] =
      biome === 'ember'
        ? 'obsidiana'
        : biome === 'crystal' || biome === 'mushroom_forest'
          ? 'cristal'
          : biome === 'highland' || biome === 'desert' || biome === 'snow'
            ? 'oro'
            : biome === 'autumn' || biome === 'jungle'
              ? 'cobre'
              : 'hierro';

    const names: Record<WorldMine['tier'], string> = {
      hierro: 'Mina Fronteriza',
      cobre: 'Mina de Cobre Salvaje',
      oro: 'Veta de Oro Lejana',
      cristal: 'Gruta de Cristal',
      obsidiana: 'Fosa Volcánica',
    };
    const loots: Record<WorldMine['tier'], Record<string, number>> = {
      hierro: { piedra: 6, mineral: 6 },
      cobre: { piedra: 5, mineral: 6, cobre: 5 },
      oro: { mineral: 8, oro: 6, piedra: 4 },
      cristal: { cristal: 7, mineral: 6 },
      obsidiana: { obsidiana: 6, oro: 5, mineral: 8 },
    };

    const mine: WorldMine = {
      id,
      name: names[tier],
      tier,
      x: mx * TILE_SIZE,
      y: my * TILE_SIZE,
      loot: loots[tier],
      cooldown: this.mineCooldowns.get(id) ?? 0,
    };

    if (this.regionMineCache.size > 512) this.regionMineCache.clear();
    this.regionMineCache.set(key, mine);
    return mine;
  }

  /** Returns all starter + infinite procedural landmarks within radiusPx of (wx, wy). */
  public getLandmarksNear(wx: number, wy: number, radiusPx: number): WorldLandmark[] {
    const out: WorldLandmark[] = [];
    for (const lm of this.landmarks) {
      if (Math.abs(lm.x - wx) <= radiusPx && Math.abs(lm.y - wy) <= radiusPx) {
        out.push(lm);
      }
    }
    const minRx = Math.floor((wx - radiusPx) / REGION_PX);
    const maxRx = Math.floor((wx + radiusPx) / REGION_PX);
    const minRy = Math.floor((wy - radiusPx) / REGION_PX);
    const maxRy = Math.floor((wy + radiusPx) / REGION_PX);
    for (let ry = minRy; ry <= maxRy; ry++) {
      for (let rx = minRx; rx <= maxRx; rx++) {
        const lm = this.getRegionLandmark(rx, ry);
        if (lm && Math.abs(lm.x - wx) <= radiusPx && Math.abs(lm.y - wy) <= radiusPx) {
          out.push(lm);
        }
      }
    }
    return out;
  }

  /** Returns all starter + infinite procedural mines within radiusPx of (wx, wy). */
  public getMinesNear(wx: number, wy: number, radiusPx: number): WorldMine[] {
    const out: WorldMine[] = [];
    for (const m of this.mines) {
      if (Math.abs(m.x - wx) <= radiusPx && Math.abs(m.y - wy) <= radiusPx) {
        out.push(m);
      }
    }
    const minRx = Math.floor((wx - radiusPx) / REGION_PX);
    const maxRx = Math.floor((wx + radiusPx) / REGION_PX);
    const minRy = Math.floor((wy - radiusPx) / REGION_PX);
    const maxRy = Math.floor((wy + radiusPx) / REGION_PX);
    for (let ry = minRy; ry <= maxRy; ry++) {
      for (let rx = minRx; rx <= maxRx; rx++) {
        const m = this.getRegionMine(rx, ry);
        if (m && Math.abs(m.x - wx) <= radiusPx && Math.abs(m.y - wy) <= radiusPx) {
          m.cooldown = this.mineCooldowns.get(m.id) ?? 0;
          out.push(m);
        }
      }
    }
    return out;
  }

  /** O(1) lookup for either starter landmarks or infinite regional landmarks ("lm_reg_rx_ry"). */
  public getLandmarkById(id: string): WorldLandmark | null {
    const starter = this.landmarks.find((l) => l.id === id);
    if (starter) return starter;
    if (id.startsWith('lm_reg_')) {
      const parts = id.split('_');
      if (parts.length === 4) {
        const rx = Number(parts[2]);
        const ry = Number(parts[3]);
        if (Number.isInteger(rx) && Number.isInteger(ry)) {
          return this.getRegionLandmark(rx, ry);
        }
      }
    }
    return null;
  }

  public sample(gx: number, gy: number): TileSample {
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    const isInt = gx === ix && gy === iy;
    if (isInt) {
      const key = `${ix},${iy}`;
      const cached = this.tileCache.get(key);
      if (cached) return cached;
      const computed = this.computeSample(ix, iy);
      if (this.tileCache.size > 64000) {
        this.tileCache.clear();
      }
      this.tileCache.set(key, computed);
      return computed;
    }
    return this.computeSample(gx, gy);
  }

  private computeSample(gx: number, gy: number): TileSample {
    const distOrigin = Math.hypot(gx, gy);
    const distMine = Math.hypot(gx - 9.5, gy + 5.5);

    // Sweeping giant continental scale (~2x larger regions) so redwood groves, banana jungles & valleys feel vast!
    const e = fbm2D(gx, gy, this.seed + 11, 0.0072, 4, 2.0, 0.5);
    const t = fbm2D(gx, gy, this.seed + 23, 0.0068, 3, 2.0, 0.5);
    const h = fbm2D(gx, gy, this.seed + 37, 0.0080, 3, 2.0, 0.5);
    const d = fbm2D(gx, gy, this.seed + 53, 0.14, 2, 2.0, 0.5);
    const m = fbm2D(gx, gy, this.seed + 71, 0.0086, 2, 2.0, 0.55);
    const r = Math.abs(fbm2D(gx, gy, this.seed + 97, 0.0076, 2, 2.0, 0.5));

    // Safe spawn clearing + starter cottage/sanctuary valley + guaranteed mine clearing: always lush walkable meadow
    if (distOrigin < 8.6 || distMine < 4.5 || Math.hypot(gx - 7.0, gy + 0.5) < 3.6) {
      return {
        biome: 'meadow',
        water: false,
        elevation: 0.2,
        temperature: t,
        humidity: h,
        detail: d,
        magic: m,
        height: 0,
      };
    }

    // Keep all world mine clearings dry & approachable!
    for (const mine of this.mines) {
      const mgx = mine.x / TILE_SIZE;
      const mgy = mine.y / TILE_SIZE;
      if (Math.hypot(gx - mgx, gy - mgy) < 4.2) {
        const b: BiomeId =
          mine.tier === 'oro'
            ? 'highland'
            : mine.tier === 'cristal'
              ? 'crystal'
              : mine.tier === 'obsidiana'
                ? 'ember'
                : mine.tier === 'cobre'
                  ? 'autumn'
                  : 'meadow';
        return {
          biome: b,
          water: false,
          elevation: 0.25,
          temperature: t,
          humidity: h,
          detail: d,
          magic: m,
          height: 0,
        };
      }
    }

    // Keep all 9 starter landmark clearings dry, flat & biome-authentic!
    for (const lm of this.landmarks) {
      const lgx = lm.x / TILE_SIZE;
      const lgy = lm.y / TILE_SIZE;
      if (Math.hypot(gx - lgx, gy - lgy) < 5.6) {
        return {
          biome: lm.biome,
          water: false,
          elevation: 0.22,
          temperature: t,
          humidity: h,
          detail: d,
          magic: m,
          height: 0,
        };
      }
    }

    // O(1) infinite macro-region landmark & mine dry clearings anywhere across the infinite world!
    if (distOrigin >= 76) {
      const regX = Math.floor(gx / REGION_TILES);
      const regY = Math.floor(gy / REGION_TILES);
      const regLm = this.getRegionLandmark(regX, regY);
      if (regLm && Math.hypot(gx - regLm.x / TILE_SIZE, gy - regLm.y / TILE_SIZE) < 5.6) {
        return {
          biome: regLm.biome,
          water: false,
          elevation: 0.22,
          temperature: t,
          humidity: h,
          detail: d,
          magic: m,
          height: 0,
        };
      }
      const regMine = this.getRegionMine(regX, regY);
      if (regMine && Math.hypot(gx - regMine.x / TILE_SIZE, gy - regMine.y / TILE_SIZE) < 4.2) {
        return {
          biome: this.sampleNaturalBiome(gx, gy),
          water: false,
          elevation: 0.24,
          temperature: t,
          humidity: h,
          detail: d,
          magic: m,
          height: 0,
        };
      }
    }

    // Scenic NW Lake & Islands (shifted out so you have wide open land around the entire kingdom!)
    const distTreasureIslet = Math.hypot((gx + 12.5) / 1.9, (gy + 11.5) / 1.7);
    const distCampIsland = Math.hypot((gx - 1.5) / 3.4, (gy + 13.5) / 2.2);
    if (distTreasureIslet < 1.05 || distCampIsland < 1.05) {
      return {
        biome: 'meadow',
        water: false,
        elevation: 0.18,
        temperature: t,
        humidity: h,
        detail: d,
        magic: m,
        height: 0,
      };
    }

    // Pretty open Lago Esmeralda to the NW (rounded natural lake, NOT a blocking moat!)
    const distEmeraldLake = Math.hypot((gx + 12.2) / 5.4, (gy + 11.2) / 4.2);
    const distNorthPond = Math.hypot((gx - 1.5) / 5.2, (gy + 13.0) / 3.5);
    const onRoad = this.isOnOpenRoad(gx, gy);

    if (!onRoad && (distEmeraldLake < 1.0 || distNorthPond < 1.0)) {
      const deep = distEmeraldLake < 0.45 && distTreasureIslet > 1.3;
      return {
        biome: deep ? 'deep_water' : 'water',
        water: true,
        elevation: deep ? -0.45 : -0.32,
        temperature: t,
        humidity: h,
        detail: d,
        magic: m,
        height: 0,
      };
    }

    // Natural meandering rivers & lakes across the vast open world (never cut off the 4 cardinal roads!)
    const isWater = !onRoad && (e < -0.28 || (r < 0.036 && e < 0.22));
    if (isWater) {
      const deep = e < -0.46 || r < 0.011;
      return {
        biome: deep ? 'deep_water' : 'water',
        water: true,
        elevation: e,
        temperature: t,
        humidity: h,
        detail: d,
        magic: m,
        height: 0,
      };
    }

    if (!onRoad && e < -0.20) {
      return {
        biome: 'beach',
        water: false,
        elevation: e,
        temperature: t,
        humidity: h,
        detail: d,
        magic: m,
        height: 0,
      };
    }

    // Sweeping continental biomes: inner storybook kingdom valley surrounded by giant redwood forests,
    // golden sunflower meadows, tropical banana jungles, glowing mushroom forests, deserts, snow & volcanic lands!
    const cold = t - e * 0.18 - Math.max(0, -gy - 36) * 0.0055;
    const warmBias = Math.max(0, gy - 32) * 0.0055;
    const magicBoost = m + (gx < -32 && gy < -22 ? 0.28 : 0);
    const emberBias = m - (gx < -32 && gy > 32 ? 0.32 : 0);

    let biome: BiomeId = 'meadow';
    if (distOrigin < 28) {
      // Inner lush storybook valley with rich immediate variety: meadows, sunflowers, deep forests, redwoods, sakura & autumn
      if (gx > 12 && gy > 3) {
        biome = h > 0.04 ? 'cherry' : 'sunflower';
      } else if (gx > 12 && gy < -6) {
        biome = 'autumn';
      } else if (gx < -14 && gy > -8 && gy < 18) {
        biome = 'redwood';
      } else if (gy > 15 && gx > -10 && gx <= 12) {
        biome = 'sunflower';
      } else if (gx < -9 || gy > 10 || h > 0.03) {
        biome = 'forest';
      } else {
        biome = 'meadow';
      }
    } else if (cold < -0.26) {
      biome = 'snow';
    } else if (e > 0.34 || (gx > 42 && gy < -28 && e > 0.10)) {
      biome = 'highland';
    } else if (distOrigin > 34 && magicBoost > 0.34 && h > -0.08) {
      biome = 'crystal';
    } else if (distOrigin > 30 && magicBoost > 0.18 && h > 0.08) {
      biome = 'mushroom_forest';
    } else if (distOrigin > 28 && cold + warmBias > 0.16 && h > 0.06) {
      biome = 'jungle';
    } else if (distOrigin > 32 && cold + warmBias > 0.24 && h <= 0.06) {
      biome = 'desert';
    } else if (h > 0.28 && cold > -0.18) {
      biome = 'swamp';
    } else if (h > 0.12 && cold < 0.06) {
      biome = 'redwood';
    } else if (magicBoost > 0.14 && h > -0.08) {
      biome = 'cherry';
    } else if (cold + warmBias > 0.10 && h > -0.14 && h <= 0.04) {
      biome = 'sunflower';
    } else if (cold + warmBias > 0.04 && h > -0.08) {
      biome = 'autumn';
    } else if (h > -0.02 || (gx < -16 && gy > -20 && gy < 26)) {
      biome = 'forest';
    }
    if (distOrigin > 42 && emberBias < -0.38 && e > -0.05) {
      biome = 'ember';
    }

    let height = 0;
    const mnt = fbm2D(gx, gy, this.seed + 131, 0.016, 3, 2.0, 0.5);
    if (mnt > 0.16) height = 1;
    if (mnt > 0.28) height = 2;
    if (mnt > 0.4) height = 3;
    if (biome === 'highland') {
      height = Math.max(height, 1);
      if (e > 0.5) height = Math.max(height, 2);
      if (e > 0.62) height = Math.max(height, 3);
    } else if (biome === 'snow') {
      height = Math.max(height, 1);
    }

    return {
      biome,
      water: false,
      elevation: e,
      temperature: t,
      humidity: h,
      detail: d,
      magic: m,
      height,
    };
  }

  public heightAt(gx: number, gy: number): number {
    return this.sample(gx, gy).height;
  }

  public isRampAt(gx: number, gy: number): boolean {
    const h = this.heightAt(gx, gy);
    if (h <= 0) return false;
    const s = fbm2D(gx, gy, this.seed + 149, 0.035, 2, 2.0, 0.5);
    if (s < 0.08) return false;
    const dirs: Array<[number, number]> = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ];
    for (const [dx, dy] of dirs) {
      if (this.heightAt(gx + dx, gy + dy) < h) return true;
    }
    return false;
  }

  public isWaterAt(gx: number, gy: number): boolean {
    return this.sample(gx, gy).water;
  }

  public isDeepWaterAt(gx: number, gy: number): boolean {
    return this.sample(gx, gy).biome === 'deep_water';
  }

  public biomeAt(gx: number, gy: number): BiomeId {
    return this.sample(gx, gy).biome;
  }

  public displayName(biome: BiomeId): string {
    return BIOME_PALETTE[biome]?.name ?? biome;
  }

  public weatherForBiome(biome: BiomeId, isNight: boolean): WeatherMode {
    if (
      isNight &&
      (biome === 'meadow' ||
        biome === 'forest' ||
        biome === 'redwood' ||
        biome === 'jungle' ||
        biome === 'sunflower' ||
        biome === 'swamp')
    ) {
      return 'fireflies';
    }
    switch (biome) {
      case 'cherry':
        return 'petals';
      case 'sunflower':
        return 'petals';
      case 'autumn':
      case 'redwood':
        return 'leaves';
      case 'snow':
        return 'snow';
      case 'swamp':
        return 'fog';
      case 'desert':
        return 'dust';
      case 'ember':
        return 'ash';
      case 'crystal':
      case 'mushroom_forest':
        return 'sparkles';
      default:
        return 'clear';
    }
  }

  public generateChunkResources(
    cx: number,
    cy: number,
    removedIds: Record<string, boolean>,
    getResourceHp: (kind: string) => number
  ): ResourceInstance[] {
    const resources: ResourceInstance[] = [];
    const baseTx = cx * CHUNK_TILES;
    const baseTy = cy * CHUNK_TILES;

    // Guaranteed lush starter perimeter showcase (oak, ancient oak, birch, cherry, sunflowers, lavender, copper & stone!)
    if (cx === 0 && cy === 0) {
      const starterSpots: Array<{ id: string; kind: string; tx: number; ty: number }> = [
        { id: 'starter_oak_1', kind: 'oak', tx: 5.2, ty: -3.4 },
        { id: 'starter_ancient_oak_1', kind: 'ancient_oak', tx: 10.6, ty: 8.4 },
        { id: 'starter_birch_1', kind: 'birch', tx: 8.6, ty: 2.8 },
        { id: 'starter_oak_2', kind: 'oak', tx: 6.4, ty: 5.2 },
        { id: 'starter_cherry_1', kind: 'imperial_cherry', tx: 13.0, ty: 4.5 },
        { id: 'starter_cypress_1', kind: 'cypress', tx: 4.2, ty: 8.4 },
        { id: 'starter_rock_1', kind: 'rock', tx: 2.4, ty: 5.0 },
        { id: 'starter_copper_1', kind: 'veta_cobre', tx: 6.0, ty: 5.4 },
        { id: 'starter_bush_1', kind: 'bush', tx: 3.1, ty: -2.8 },
        { id: 'starter_berry_2', kind: 'berry_bush', tx: 8.8, ty: 1.4 },
        { id: 'starter_sunflower_1', kind: 'sunflower', tx: 3.2, ty: 6.6 },
        { id: 'starter_lavender_1', kind: 'lavender', tx: 9.8, ty: 4.2 },
        { id: 'starter_flower_1', kind: 'wildflower', tx: 2.2, ty: 2.3 },
        { id: 'starter_fern_1', kind: 'fern', tx: 10.6, ty: -1.8 },
      ];
      for (const s of starterSpots) {
        if (removedIds[s.id]) continue;
        const hp = getResourceHp(s.kind);
        const nonSolid =
          s.kind === 'bush' ||
          s.kind === 'berry_bush' ||
          s.kind === 'mushroom' ||
          s.kind === 'reed' ||
          s.kind === 'fern' ||
          s.kind === 'wildflower' ||
          s.kind === 'sunflower' ||
          s.kind === 'lavender' ||
          s.kind === 'tropical_flower';
        const isColossal =
          s.kind === 'sequoia' ||
          s.kind === 'ancient_oak' ||
          s.kind === 'giant_pine' ||
          s.kind === 'imperial_cherry' ||
          s.kind === 'baobab' ||
          s.kind === 'giant_mushroom';
        resources.push({
          id: s.id,
          kind: s.kind,
          x: s.tx * TILE_SIZE,
          y: s.ty * TILE_SIZE,
          hp,
          maxHp: hp,
          scale: 1.0,
          hitFlash: 0,
          shakeTimer: 0,
          solid: !nonSolid,
          radius: nonSolid
            ? 7
            : isColossal
              ? 17
              : s.kind === 'rock' || s.kind.startsWith('veta_')
                ? 11
                : 12,
        });
      }
    }

    if (cx === -1 && cy === -1) {
      const nwSpots: Array<{ id: string; kind: string; tx: number; ty: number }> = [
        { id: 'starter_pine_nw', kind: 'pine', tx: -5.4, ty: -3.6 },
        { id: 'starter_sequoia_nw', kind: 'sequoia', tx: -11.4, ty: -4.2 },
        { id: 'starter_rock_nw', kind: 'rock', tx: -3.2, ty: -4.4 },
        { id: 'starter_oak_nw', kind: 'oak', tx: -6.8, ty: -1.6 },
        { id: 'starter_flower_nw', kind: 'wildflower', tx: -4.4, ty: -1.4 },
        { id: 'starter_iron_nw', kind: 'veta_hierro', tx: -7.5, ty: -5.2 },
      ];
      for (const s of nwSpots) {
        if (removedIds[s.id]) continue;
        const hp = getResourceHp(s.kind);
        const nonSolid = s.kind === 'wildflower';
        const isColossal = s.kind === 'sequoia';
        resources.push({
          id: s.id,
          kind: s.kind,
          x: s.tx * TILE_SIZE,
          y: s.ty * TILE_SIZE,
          hp,
          maxHp: hp,
          scale: 1.0,
          hitFlash: 0,
          shakeTimer: 0,
          solid: !nonSolid,
          radius: nonSolid ? 7 : isColossal ? 17 : 11,
        });
      }
    }

    const centerSample = this.sample(baseTx + CHUNK_TILES * 0.5, baseTy + CHUNK_TILES * 0.5);
    const biomeInfo = BIOME_PALETTE[centerSample.biome];
    const attempts = biomeInfo.attempts;

    const isColossalKind = (k: string) =>
      k === 'sequoia' ||
      k === 'ancient_oak' ||
      k === 'giant_pine' ||
      k === 'imperial_cherry' ||
      k === 'baobab' ||
      k === 'giant_mushroom';

    const isNonSolidKind = (k: string) =>
      k === 'bush' ||
      k === 'berry_bush' ||
      k === 'mushroom' ||
      k === 'reed' ||
      k === 'fern' ||
      k === 'wildflower' ||
      k === 'sunflower' ||
      k === 'lavender' ||
      k === 'tropical_flower';

    const chunkCenterWx = (baseTx + CHUNK_TILES * 0.5) * TILE_SIZE;
    const chunkCenterWy = (baseTy + CHUNK_TILES * 0.5) * TILE_SIZE;
    const nearbyMines = this.getMinesNear(chunkCenterWx, chunkCenterWy, CHUNK_PX + 120);
    const nearbyLandmarks = this.getLandmarksNear(chunkCenterWx, chunkCenterWy, CHUNK_PX + 140);

    for (let i = 0; i < attempts; i++) {
      const rx = hash2D(cx * 31 + i, cy * 17 + 3, this.seed + 503);
      const ry = hash2D(cx * 19 + 7, cy * 29 + i, this.seed + 719);
      const gx = baseTx + rx * CHUNK_TILES;
      const gy = baseTy + ry * CHUNK_TILES;
      const wx = gx * TILE_SIZE;
      const wy = gy * TILE_SIZE;

      // Keep spawn center, Runic Sanctuary, starter Cottage, open roads, and mine portals clear!
      if (Math.hypot(gx, gy) < 4.5) continue;
      if (Math.hypot(wx - 92, wy - 36) < 60) continue;
      if (Math.hypot(wx - 164, wy + 14) < 66) continue;
      if (this.isOnOpenRoad(gx, gy)) continue;

      let nearMine = false;
      for (const mine of nearbyMines) {
        if (Math.hypot(wx - mine.x, wy - mine.y) < 76) {
          nearMine = true;
          break;
        }
      }
      if (nearMine) continue;

      let nearLandmark = false;
      for (const lm of nearbyLandmarks) {
        if (Math.hypot(wx - lm.x, wy - lm.y) < 92) {
          nearLandmark = true;
          break;
        }
      }
      if (nearLandmark) continue;

      const tile = this.sample(gx, gy);
      if (tile.water) continue;

      const info = BIOME_PALETTE[tile.biome];
      if (!info || info.spawns.length === 0) continue;

      const roll = hash2D(cx * 41 + i, cy * 43 + i, this.seed + 911) * 100;
      let acc = 0;
      let kind = info.spawns[0][0];
      for (const [k, weight] of info.spawns) {
        acc += weight;
        if (roll <= acc) {
          kind = k;
          break;
        }
      }

      const id = `r_${cx}_${cy}_${i}`;
      if (removedIds[id]) continue;

      const colossal = isColossalKind(kind);
      const nonSolid = isNonSolidKind(kind);

      // Layered forest spacing: colossal trees keep broad breathing room, small flora nestles closer!
      let overlaps = false;
      for (const existing of resources) {
        const minDist =
          colossal || isColossalKind(existing.kind)
            ? 42
            : nonSolid && !existing.solid
              ? 18
              : 25;
        if (Math.hypot(existing.x - wx, existing.y - wy) < minDist) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      const hp = getResourceHp(kind);
      const scale = colossal
        ? 0.94 + hash2D(i * 13, cx + cy * 7, this.seed + 1009) * 0.24
        : 0.84 + hash2D(i * 13, cx + cy * 7, this.seed + 1009) * 0.36;

      resources.push({
        id,
        kind,
        x: wx,
        y: wy,
        hp,
        maxHp: hp,
        scale,
        hitFlash: 0,
        shakeTimer: 0,
        solid: !nonSolid,
        radius: nonSolid
          ? 7
          : colossal
            ? 17
            : kind === 'rock' || kind === 'crystal' || kind.startsWith('veta_') || kind === 'obsidiana'
              ? 11
              : 12,
      });
    }

    return resources;
  }
}
