import { getItemDef, getRecipeDef, getResourceDef, OBJECTIVES, ObjectiveDef } from './gameData';
import { MachineInstance } from './machineSim';

export const SAVE_VERSION = 2;
export const SAVE_STORAGE_KEY = 'taller_salvaje_save_v2';

export type HeroSkin = 'duck' | 'michi';

export interface SavePayload {
  version: number;
  seed: number;
  heroSkin: HeroSkin;
  playerPos: [number, number];
  inventory: Record<string, number>;
  removed: Record<string, boolean>;
  progress: Record<string, boolean>;
  machines: MachineInstance[];
  selected: string;
  health: number;
  maxHealth: number;
  day: number;
  time: number;
  score: number;
  enemiesDefeated: number;
}

export function hasItems(inventory: Record<string, number>, cost: Record<string, number>): boolean {
  for (const [id, need] of Object.entries(cost)) {
    if ((inventory[id] ?? 0) < need) return false;
  }
  return true;
}

export function addItemToInventory(
  inventory: Record<string, number>,
  id: string,
  amount: number
): Record<string, number> {
  if (!id || amount <= 0) return inventory;
  return {
    ...inventory,
    [id]: (inventory[id] ?? 0) + amount,
  };
}

export function spendItemsFromInventory(
  inventory: Record<string, number>,
  cost: Record<string, number>
): Record<string, number> | null {
  if (!hasItems(inventory, cost)) return null;
  const next = { ...inventory };
  for (const [id, need] of Object.entries(cost)) {
    const left = (next[id] ?? 0) - need;
    if (left <= 0) delete next[id];
    else next[id] = left;
  }
  return next;
}

export const HOTBAR_CONSUMABLES = new Set([
  'pan',
  'pastel_miel',
  'sopa_hongos',
  'pocion_vida',
  'elixir_velocidad',
  'tonico_fuerza',
  'jugo_bayas',
  'queso',
  'pescado',
  'miel',
  'bayas',
]);

export function isHotbarConsumable(itemId: string): boolean {
  return HOTBAR_CONSUMABLES.has(itemId);
}

export function getHotbarItems(inventory: Record<string, number>): string[] {
  const out: string[] = [''];
  // 1. Crafted tools & weapons first (axes, pickaxes, swords, hoes, ranged weapons)
  for (const [id, qty] of Object.entries(inventory)) {
    if (qty <= 0) continue;
    const def = getItemDef(id);
    if (def && (def.type === 'tool' || def.type === 'weapon')) {
      out.push(id);
    }
  }
  // 2. Consumable food & potions fill remaining slots up to 9 (Minecraft style!)
  for (const foodId of HOTBAR_CONSUMABLES) {
    if (out.length >= 9) break;
    if ((inventory[foodId] ?? 0) > 0 && !out.includes(foodId)) {
      out.push(foodId);
    }
  }
  return out.slice(0, 9);
}

export function getToolPowerFor(selectedId: string, resourceKind: string): number {
  const res = getResourceDef(resourceKind);
  const required = res?.tool ?? '';
  if (!selectedId) return 1;
  const item = getItemDef(selectedId);
  if (item && item.type === 'tool' && item.tool === required) {
    return item.power ?? 1;
  }
  return 1;
}

export function getAttackPower(selectedId: string): number {
  const item = getItemDef(selectedId);
  if (item && (item.type === 'tool' || item.type === 'weapon')) {
    return 3 + (item.power ?? 1);
  }
  return 3;
}

export function getPlayerLightRadius(inventory: Record<string, number>): number {
  if ((inventory.linterna ?? 0) > 0) return 260;
  if ((inventory.antorcha ?? 0) > 0) return 205;
  return 155;
}

export function craftRecipe(
  inventory: Record<string, number>,
  recipeId: string
): { ok: boolean; inventory: Record<string, number>; craftedId?: string; amount?: number } {
  const recipe = getRecipeDef(recipeId);
  if (!recipe) return { ok: false, inventory };
  const afterSpend = spendItemsFromInventory(inventory, recipe.cost);
  if (!afterSpend) return { ok: false, inventory };
  const next = addItemToInventory(afterSpend, recipe.out, recipe.amount);
  return { ok: true, inventory: next, craftedId: recipe.out, amount: recipe.amount };
}

export function getActiveObjective(
  progress: Record<string, boolean>
): { current: ObjectiveDef | null; index: number; total: number; allComplete: boolean } {
  const total = OBJECTIVES.length;
  for (let i = 0; i < total; i++) {
    if (!progress[OBJECTIVES[i].id]) {
      return { current: OBJECTIVES[i], index: i + 1, total, allComplete: false };
    }
  }
  return { current: null, index: total, total, allComplete: true };
}

export function isNightAt(time: number): boolean {
  const t = ((time % 1) + 1) % 1;
  return t < 0.27 || t >= 0.83;
}

export function formatClock(time: number): string {
  const t = ((time % 1) + 1) % 1;
  const totalMinutes = Math.floor(t * 24 * 60);
  const hh = Math.floor(totalMinutes / 60) % 24;
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

const DAY_NIGHT_KEYS: Array<[number, RGB]> = [
  [0.0, { r: 42, g: 51, b: 82 }],
  [0.2, { r: 61, g: 58, b: 92 }],
  [0.28, { r: 138, g: 111, b: 116 }],
  [0.34, { r: 232, g: 220, b: 200 }],
  [0.5, { r: 255, g: 255, b: 255 }],
  [0.68, { r: 255, g: 240, b: 208 }],
  [0.78, { r: 240, g: 168, b: 120 }],
  [0.86, { r: 138, g: 106, b: 138 }],
  [0.94, { r: 58, g: 58, b: 96 }],
  [1.0, { r: 42, g: 51, b: 82 }],
];

export function getDayNightTint(time: number): RGB {
  const t = ((time % 1) + 1) % 1;
  for (let i = 0; i < DAY_NIGHT_KEYS.length - 1; i++) {
    const [t0, c0] = DAY_NIGHT_KEYS[i];
    const [t1, c1] = DAY_NIGHT_KEYS[i + 1];
    if (t >= t0 && t <= t1) {
      const f = (t - t0) / Math.max(0.0001, t1 - t0);
      return {
        r: Math.round(c0.r + (c1.r - c0.r) * f),
        g: Math.round(c0.g + (c1.g - c0.g) * f),
        b: Math.round(c0.b + (c1.b - c0.b) * f),
      };
    }
  }
  return { r: 255, g: 255, b: 255 };
}

export function getNightDarkness(time: number): number {
  const t = ((time % 1) + 1) % 1;
  if (t >= 0.35 && t <= 0.72) return 0;
  if (t > 0.72 && t < 0.88) {
    return (t - 0.72) / 0.16;
  }
  if (t >= 0.88 || t <= 0.22) return 1;
  // Dawn 0.22 -> 0.35
  return Math.max(0, 1 - (t - 0.22) / 0.13);
}

export function serializeSave(payload: SavePayload): string {
  return JSON.stringify(payload);
}

export function deserializeSave(raw: string | null): SavePayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SavePayload>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.version !== 'number' || parsed.version < 1 || parsed.version > SAVE_VERSION) {
      return null;
    }
    return {
      version: SAVE_VERSION,
      seed: Number(parsed.seed) || 12345,
      heroSkin: parsed.heroSkin === 'michi' ? 'michi' : 'duck',
      playerPos: Array.isArray(parsed.playerPos) && parsed.playerPos.length === 2
        ? [Number(parsed.playerPos[0]) || 0, Number(parsed.playerPos[1]) || 0]
        : [0, 0],
      inventory: parsed.inventory && typeof parsed.inventory === 'object' ? { ...parsed.inventory } : {},
      removed: parsed.removed && typeof parsed.removed === 'object' ? { ...parsed.removed } : {},
      progress: parsed.progress && typeof parsed.progress === 'object' ? { ...parsed.progress } : {},
      machines: Array.isArray(parsed.machines) ? parsed.machines : [],
      selected: typeof parsed.selected === 'string' ? parsed.selected : '',
      health: Math.max(0, Number(parsed.health) || 100),
      maxHealth: Math.max(1, Number(parsed.maxHealth) || 100),
      day: Math.max(1, Number(parsed.day) || 1),
      time: typeof parsed.time === 'number' ? parsed.time : 0.34,
      score: Math.max(0, Number(parsed.score) || 0),
      enemiesDefeated: Math.max(0, Number(parsed.enemiesDefeated) || 0),
    };
  } catch {
    return null;
  }
}
