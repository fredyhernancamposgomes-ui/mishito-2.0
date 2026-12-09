import { RECIPES, RecipeDef } from './gameData';
import { hasItems } from './gameRules';

export type GridSize = 2 | 3;

export interface GridCell {
  itemId: string;
  count: number;
}

export interface PatternSlot {
  itemId: string;
  count: number;
}

export interface RecipePatternSpec {
  recipe: RecipeDef;
  minGridSize: GridSize;
  /** Canonical 3x3 or 2x2 pattern of required itemId + minimum count per cell */
  pattern2x2: Array<PatternSlot | null> | null;
  pattern3x3: Array<PatternSlot | null>;
}

export interface GridMatchResult {
  recipe: RecipeDef;
  stationLocked: 'bench' | 'apothecary' | null;
  canCraftNow: boolean;
  maxBulk: number;
}

/**
 * Helper to distribute a recipe's exact item counts across a visual 2x2 or 3x3 layout
 * so that summing all cell counts ALWAYS equals `recipe.cost`!
 */
function buildCellsFromTemplate(
  size: GridSize,
  template: Array<string | null>,
  cost: Record<string, number>
): Array<PatternSlot | null> {
  const totalSlots = size * size;
  const cells: Array<PatternSlot | null> = Array(totalSlots).fill(null);

  // Count how many cells in template use each itemId
  const indicesByItem: Record<string, number[]> = {};
  for (let i = 0; i < totalSlots; i++) {
    const id = template[i];
    if (!id) continue;
    if (!indicesByItem[id]) indicesByItem[id] = [];
    indicesByItem[id].push(i);
  }

  // Distribute exact cost amounts across matching template slots
  for (const [itemId, need] of Object.entries(cost)) {
    if (need <= 0) continue;
    const indices = indicesByItem[itemId];
    if (indices && indices.length > 0) {
      const usable = indices.slice(0, Math.min(indices.length, need));
      const base = Math.floor(need / usable.length);
      let rem = need % usable.length;
      for (const idx of usable) {
        const amt = base + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        cells[idx] = { itemId, count: amt };
      }
    } else {
      // Fallback: place in first empty cell
      const emptyIdx = cells.findIndex((c) => c === null);
      if (emptyIdx >= 0) {
        cells[emptyIdx] = { itemId, count: need };
      }
    }
  }
  return cells;
}

/**
 * Determine whether a recipe naturally fits in the player's 2x2 survival inventory grid
 * (basic materials, planks, sticks, torches, simple food) vs requiring the 3x3 Crafting Table.
 */
export function recipeFitsIn2x2(recipe: RecipeDef): boolean {
  if (recipe.requiresBench || recipe.requiresApothecary) return false;
  if (recipe.group === 'herramientas' || recipe.group === 'armaduras') return false;
  const distinctKeys = Object.keys(recipe.cost).length;
  return distinctKeys <= 4;
}

function getCanonical2x2Template(recipe: RecipeDef): Array<string | null> {
  const out = recipe.out;
  const entries = Object.entries(recipe.cost);
  if (out === 'tablones') return ['madera', null, null, null];
  if (out === 'palos') return ['tablones', null, 'tablones', null];
  if (out === 'antorcha') return ['fibra', null, 'palos', null];
  if (out === 'cuerda') return ['fibra', 'fibra', null, null];
  if (out === 'cuero') return ['fibra', 'fibra', 'fibra', 'fibra'];
  if (out === 'harina') return ['trigo', 'trigo', null, null];
  if (out === 'queso') return ['leche', 'leche', null, null];
  if (out === 'pan' && recipe.cost.harina) return ['harina', 'harina', 'madera', null];
  if (out === 'pan' && recipe.cost.pescado) return ['pescado', 'pescado', 'madera', null];
  if (out === 'semilla_trigo' && recipe.cost.trigo) return ['trigo', null, null, null];
  if (out === 'semilla_trigo' && recipe.cost.fibra) return ['fibra', 'fibra', null, null];
  if (out === 'combustible') return ['madera', 'madera', 'madera', null];
  if (out === 'brote') return ['fibra', 'fibra', 'madera', null];
  if (out === 'ladrillo') return ['arcilla', 'arcilla', 'combustible', null];
  if (out === 'vidrio') return ['piedra', 'piedra', 'combustible', null];
  if (out === 'tela') return ['fibra', 'fibra', 'fibra', 'cuerda'];
  if (out === 'esencia_floral') return ['petalos', 'petalos', 'miel', null];
  if (out === 'polvo_cristal') return ['cristal', 'esencia_floral', null, null];
  if (out === 'polvora') return ['combustible', 'mineral', 'combustible', null];
  if (out === 'lingote_cobre') return ['cobre', 'cobre', 'combustible', null];

  // Generic neat 2x2 distribution
  const tpl: Array<string | null> = [null, null, null, null];
  let cursor = 0;
  for (const [id, qty] of entries) {
    const repeats = entries.length === 1 ? Math.min(qty, 4) : entries.length === 2 ? Math.min(qty, 2) : 1;
    for (let i = 0; i < repeats && cursor < 4; i++) {
      tpl[cursor++] = id;
    }
  }
  return tpl;
}

function getCanonical3x3Template(recipe: RecipeDef): Array<string | null> {
  const keys = Object.keys(recipe.cost);
  const out = recipe.out;
  const stick = recipe.cost.palos ? 'palos' : recipe.cost.tablones ? 'tablones' : keys[1] ?? keys[0];
  const primary = keys.find((k) => k !== 'palos' && k !== 'cuerda') ?? keys[0];
  const secondary = keys.find((k) => k !== primary && k !== 'palos') ?? primary;

  if (out === 'tablones') return [null, null, null, null, 'madera', null, null, null, null];
  if (out === 'palos') return [null, 'tablones', null, null, 'tablones', null, null, null, null];
  if (out === 'martillo_constructor') {
    return ['piedra', 'piedra', 'piedra', 'cuerda', 'palos', null, null, 'palos', null];
  }
  if (out === 'llave_inglesa') {
    return ['lingote', null, 'lingote', null, 'lingote', null, null, 'palos', 'cuerda'];
  }
  if (out === 'ballesta') {
    return ['tablones', 'lingote_bronce', 'tablones', 'cuerda', 'tablones', 'cuerda', null, 'cuerda', null];
  }
  if (out === 'mosquete_chispa') {
    return [null, 'lingote', 'cristal', 'tablones', 'engranaje', 'lingote', 'tablones', null, null];
  }
  if (out === 'polvora') {
    return ['combustible', 'mineral', 'combustible', null, null, null, null, null, null];
  }
  if (out === 'municion_tanque') {
    return [null, 'lingote', null, 'polvora', null, 'polvora', null, 'lingote', null];
  }
  if (out === 'orugas') {
    return ['placa_acero', 'engranaje', 'placa_acero', 'cuerda', null, 'cuerda', null, 'engranaje', null];
  }
  if (out === 'chasis_tanque') {
    return ['placa_acero', 'ladrillo', 'placa_acero', 'placa_acero', 'ladrillo', 'placa_acero', null, null, null];
  }
  if (out === 'motor_vapor') {
    return ['lingote_bronce', 'combustible', 'lingote_bronce', 'engranaje', 'combustible', 'engranaje', 'engranaje', 'combustible', 'engranaje'];
  }
  if (out === 'torreta_canon') {
    return [null, 'placa_acero', 'placa_acero', 'polvora', 'cristal', 'placa_acero', null, 'polvora', null];
  }
  if (out === 'canon_mano') {
    return [null, 'lingote', 'lingote', 'engranaje', 'lingote', 'engranaje', 'combustible', 'lingote', 'combustible'];
  }
  if (out.startsWith('hacha_')) {
    if (out === 'hacha_piedra') {
      return ['piedra', 'piedra', null, 'fibra', 'madera', null, null, 'madera', null];
    }
    return [primary, primary, null, primary, stick, null, null, stick, null];
  }
  if (out.startsWith('pico_')) {
    return [primary, primary, primary, null, stick, null, null, stick, null];
  }
  if (out.startsWith('azada_')) {
    if (recipe.cost.cuerda) {
      return [primary, primary, null, 'cuerda', stick, null, null, stick, null];
    }
    return [primary, primary, null, null, stick, null, null, stick, null];
  }
  if (out.startsWith('pala_')) {
    return [null, primary, null, null, stick, null, null, stick, null];
  }
  if (out.startsWith('espada_')) {
    if (recipe.cost.cuerda) {
      return [null, primary, null, 'cuerda', primary, null, null, stick, null];
    }
    if (recipe.cost.cuero) {
      return [null, primary, null, null, primary, null, 'cuero', stick, null];
    }
    if (recipe.cost.lingote_oro) {
      return [null, 'obsidiana', null, 'lingote_oro', 'obsidiana', 'lingote_oro', null, 'palos', null];
    }
    return [null, primary, null, null, primary, null, null, stick, null];
  }
  if (out.startsWith('armadura_') || out === 'casco_banana') {
    return [primary, null, primary, primary, secondary, primary, primary, secondary, primary];
  }
  if (out === 'antorcha') {
    return [null, 'fibra', null, null, 'palos', null, null, null, null];
  }
  if (out === 'linterna') {
    return [null, 'cuerda', null, 'tablones', 'cristal', 'tablones', null, 'cristal', null];
  }
  if (out === 'pocion_vida' || out === 'elixir_velocidad' || out === 'tonico_fuerza') {
    const vial = recipe.cost.vidrio ? 'vidrio' : primary;
    const herb = keys.find((k) => k !== vial) ?? primary;
    const cat = keys.find((k) => k !== vial && k !== herb) ?? herb;
    return [null, herb, null, cat, vial, cat, null, null, null];
  }

  // Generic neat 3x3 layout for other recipes
  const expanded: string[] = [];
  for (const [id, count] of Object.entries(recipe.cost)) {
    const cap = Math.min(count, keys.length === 1 ? 4 : 3);
    for (let i = 0; i < cap && expanded.length < 9; i++) {
      expanded.push(id);
    }
  }
  const grid: Array<string | null> = Array(9).fill(null);
  const placementOrder: Record<number, number[]> = {
    1: [4],
    2: [3, 5],
    3: [3, 4, 5],
    4: [1, 3, 5, 7],
    5: [1, 3, 4, 5, 7],
    6: [0, 1, 2, 3, 4, 5],
    7: [0, 1, 2, 3, 4, 5, 7],
    8: [0, 1, 2, 3, 5, 6, 7, 8],
    9: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  };
  const slots = placementOrder[Math.max(1, Math.min(9, expanded.length))];
  for (let i = 0; i < expanded.length && i < slots.length; i++) {
    grid[slots[i]] = expanded[i];
  }
  return grid;
}

export const RECIPE_PATTERNS: RecipePatternSpec[] = RECIPES.map((recipe) => {
  const fits2 = recipeFitsIn2x2(recipe);
  const pattern2x2 = fits2
    ? buildCellsFromTemplate(2, getCanonical2x2Template(recipe), recipe.cost)
    : null;
  const pattern3x3 = buildCellsFromTemplate(3, getCanonical3x3Template(recipe), recipe.cost);
  return {
    recipe,
    minGridSize: fits2 ? 2 : 3,
    pattern2x2,
    pattern3x3,
  };
});

export const RECIPE_PATTERN_BY_ID: Record<string, RecipePatternSpec> = Object.fromEntries(
  RECIPE_PATTERNS.map((spec) => [spec.recipe.id, spec])
);

export const RECIPE_BY_OUT: Record<string, RecipeDef> = {};
for (const recipe of RECIPES) {
  if (!RECIPE_BY_OUT[recipe.out]) {
    RECIPE_BY_OUT[recipe.out] = recipe;
  }
}

/**
 * Trim an N×N grid of itemIds into its minimal bounding box string signature
 * (supports translation & horizontal mirroring, just like real Minecraft!).
 */
function trimSignature(
  cells: Array<{ itemId: string } | null>,
  size: GridSize,
  mirrorX = false
): string {
  let minR: number = size;
  let maxR = -1;
  let minC: number = size;
  let maxC = -1;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const col = mirrorX ? size - 1 - c : c;
      if (cells[r * size + col]) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }
  if (maxR < minR) return '';
  const rows: string[] = [];
  for (let r = minR; r <= maxR; r++) {
    const row: string[] = [];
    for (let c = minC; c <= maxC; c++) {
      const col = mirrorX ? size - 1 - c : c;
      row.push(cells[r * size + col]?.itemId ?? '_');
    }
    rows.push(row.join(','));
  }
  return rows.join('|');
}

/**
 * Sum all item counts currently placed in the crafting grid.
 */
export function sumGridCounts(cells: Array<GridCell | null>): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const cell of cells) {
    if (!cell || cell.count <= 0) continue;
    totals[cell.itemId] = (totals[cell.itemId] ?? 0) + cell.count;
  }
  return totals;
}

/**
 * Compute how many times a recipe can be crafted from the staged grid items (at least 1 if matched).
 */
function computeMaxBulkFromTotals(
  totals: Record<string, number>,
  cost: Record<string, number>
): number {
  let maxTimes = Infinity;
  for (const [id, need] of Object.entries(cost)) {
    if (need <= 0) continue;
    const have = totals[id] ?? 0;
    if (have < need) return 0;
    maxTimes = Math.min(maxTimes, Math.floor(have / need));
  }
  return Number.isFinite(maxTimes) ? maxTimes : 0;
}

/**
 * Match the player's current 2x2 or 3x3 interactive crafting grid to a valid recipe!
 * Priority:
 *  1. Exact shaped match (with translation + horizontal mirror) whose staged totals cover `recipe.cost`
 *  2. Shapeless ingredient-set match (same distinct item keys, staged totals cover `recipe.cost`)
 */
export function matchCraftingGrid(
  cells: Array<GridCell | null>,
  gridSize: GridSize,
  inventory: Record<string, number>,
  hasBench: boolean,
  hasApothecary: boolean
): GridMatchResult | null {
  const totals = sumGridCounts(cells);
  const gridKeys = Object.keys(totals);
  if (gridKeys.length === 0) return null;

  const sig = trimSignature(cells, gridSize, false);
  const sigMirror = trimSignature(cells, gridSize, true);

  const evaluateCandidate = (spec: RecipePatternSpec): GridMatchResult | null => {
    const r = spec.recipe;
    if (gridSize === 2 && spec.minGridSize === 3) return null;
    const costKeys = Object.keys(r.cost);
    if (costKeys.length !== gridKeys.length) return null;
    for (const k of costKeys) {
      if ((totals[k] ?? 0) < r.cost[k]) return null;
    }
    const stationLocked: 'bench' | 'apothecary' | null =
      r.requiresApothecary && !hasApothecary
        ? 'apothecary'
        : r.requiresBench && !hasBench
          ? 'bench'
          : null;
    const invCanCraft = hasItems(inventory, r.cost);
    const maxBulk = Math.min(
      computeMaxBulkFromTotals(totals, r.cost),
      computeMaxBulkFromTotals(inventory, r.cost)
    );
    return {
      recipe: r,
      stationLocked,
      canCraftNow: !stationLocked && invCanCraft && maxBulk >= 1,
      maxBulk,
    };
  };

  // Pass 1: Exact shaped match (translated or mirrored)
  for (const spec of RECIPE_PATTERNS) {
    if (gridSize === 2 && !spec.pattern2x2) continue;
    const targetPattern = gridSize === 2 ? spec.pattern2x2! : spec.pattern3x3;
    const targetSig = trimSignature(targetPattern, gridSize, false);
    if (sig === targetSig || sigMirror === targetSig) {
      const res = evaluateCandidate(spec);
      if (res) return res;
    }
  }

  // Pass 2: Flexible shapeless match (exact same distinct ingredient keys + sufficient counts)
  // Pick the recipe with highest total ingredient specificity so players crafting manually never get stuck.
  let bestShapeless: GridMatchResult | null = null;
  let bestWeight = -1;
  for (const spec of RECIPE_PATTERNS) {
    const res = evaluateCandidate(spec);
    if (!res) continue;
    const weight = Object.values(spec.recipe.cost).reduce((a, b) => a + b, 0);
    if (weight > bestWeight) {
      bestWeight = weight;
      bestShapeless = res;
    }
  }
  return bestShapeless;
}

/**
 * Fill an interactive crafting grid from a Recipe Book click!
 * Returns the real staged cells (using available backpack items) + ghost overlay cells for missing items.
 */
export function buildAutoFillGrid(
  recipeId: string,
  gridSize: GridSize,
  inventory: Record<string, number>
): {
  cells: Array<GridCell | null>;
  ghosts: Array<PatternSlot | null>;
  complete: boolean;
} {
  const totalSlots = gridSize * gridSize;
  const empty = {
    cells: Array<GridCell | null>(totalSlots).fill(null),
    ghosts: Array<PatternSlot | null>(totalSlots).fill(null),
    complete: false,
  };
  const spec = RECIPE_PATTERN_BY_ID[recipeId];
  if (!spec) return empty;

  const pattern =
    gridSize === 2 && spec.pattern2x2 ? spec.pattern2x2 : gridSize === 3 ? spec.pattern3x3 : null;
  if (!pattern) return empty;

  const remaining: Record<string, number> = { ...inventory };
  const cells: Array<GridCell | null> = Array(totalSlots).fill(null);
  const ghosts: Array<PatternSlot | null> = Array(totalSlots).fill(null);
  let complete = true;

  for (let i = 0; i < totalSlots; i++) {
    const slot = pattern[i];
    if (!slot) continue;
    const avail = remaining[slot.itemId] ?? 0;
    if (avail >= slot.count) {
      cells[i] = { itemId: slot.itemId, count: slot.count };
      remaining[slot.itemId] = avail - slot.count;
    } else if (avail > 0) {
      cells[i] = { itemId: slot.itemId, count: avail };
      ghosts[i] = { itemId: slot.itemId, count: slot.count };
      remaining[slot.itemId] = 0;
      complete = false;
    } else {
      ghosts[i] = { itemId: slot.itemId, count: slot.count };
      complete = false;
    }
  }

  return { cells, ghosts, complete };
}

/**
 * After crafting `times` units from the grid, deduct `times * recipe.cost` cleanly from staged cells.
 */
export function deductCraftFromGrid(
  cells: Array<GridCell | null>,
  cost: Record<string, number>,
  times = 1
): Array<GridCell | null> {
  const toDeduct: Record<string, number> = {};
  for (const [id, need] of Object.entries(cost)) {
    toDeduct[id] = need * times;
  }
  return cells.map((cell) => {
    if (!cell) return null;
    const rem = toDeduct[cell.itemId] ?? 0;
    if (rem <= 0) return { ...cell };
    const take = Math.min(cell.count, rem);
    toDeduct[cell.itemId] = rem - take;
    const left = cell.count - take;
    return left > 0 ? { itemId: cell.itemId, count: left } : null;
  });
}
