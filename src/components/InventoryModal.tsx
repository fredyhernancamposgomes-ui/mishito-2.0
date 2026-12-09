import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  BookOpen,
  Check,
  Hammer,
  Heart,
  RotateCcw,
  Search,
  Shield,
  X,
} from 'lucide-react';
import { getItemDef, RecipeDef, RECIPES } from '../game/gameData';
import { HudSnapshot } from '../game/gameEngine';
import { hasItems, isHotbarConsumable } from '../game/gameRules';
import {
  buildAutoFillGrid,
  deductCraftFromGrid,
  GridCell,
  GridSize,
  matchCraftingGrid,
  PatternSlot,
  RECIPE_BY_OUT,
  RECIPE_PATTERN_BY_ID,
  sumGridCounts,
} from '../game/craftingGrid';
import {
  KINGDOM_ERAS,
  KINGDOM_STRUCTURES,
  STRUCTURE_ORDER,
  StructureCategory,
  StructureKind,
} from '../game/michiData';
import { getItemTierStyle, ItemIcon, StructureIcon } from './GameArtIcons';
import { MichiAvatar } from './MichiAvatar';

export type InventoryTab = 'mochila' | 'crafteo' | 'estructuras';
type RecipeFilter = 'todo' | 'basicos' | 'herramientas' | 'armaduras' | 'comida' | 'alquimia';

interface InventoryModalProps {
  hud: HudSnapshot;
  initialTab?: InventoryTab;
  onClose: () => void;
  onSelectHotbar: (itemId: string) => void;
  onEatFood: (itemId: string) => void;
  onCraft: (recipeId: string) => void;
  onCraftBulk: (recipeId: string, times: number) => void;
  onSelectBlueprint: (kind: StructureKind) => void;
}

const EDIBLE_INFO: Record<
  string,
  { hp: number; morale: number; verb?: 'Beber' | 'Comer'; extra?: string }
> = {
  pan: { hp: 28, morale: 8 },
  bayas: { hp: 12, morale: 4 },
  hongo: { hp: 10, morale: 2 },
  miel: { hp: 14, morale: 6 },
  pescado: { hp: 16, morale: 4 },
  queso: { hp: 20, morale: 6 },
  jugo_bayas: { hp: 18, morale: 8, verb: 'Beber' },
  sopa_hongos: { hp: 36, morale: 12 },
  pastel_miel: { hp: 48, morale: 18 },
  pocion_vida: { hp: 65, morale: 8, verb: 'Beber' },
  elixir_velocidad: { hp: 15, morale: 6, verb: 'Beber', extra: '+28% Vel (45s)' },
  tonico_fuerza: { hp: 15, morale: 6, verb: 'Beber', extra: '+35% Fuerza (45s)' },
};

const TIER_LABEL: Record<string, string> = {
  ninguna: 'Sin equipar',
  madera: 'Madera',
  piedra: 'Piedra',
  bronce: 'Bronce',
  lingote: 'Hierro',
  cristal: 'Cristal',
};

const STRUCTURE_CATS: Array<{ id: StructureCategory; label: string; accent: string }> = [
  { id: 'agricultura', label: 'Granjas, Colmenas y Cocina', accent: '#f2c94c' },
  { id: 'economia', label: 'Aldea, Mercado y Botica', accent: '#c9a86b' },
  { id: 'industria', label: 'Talleres, Alfarería e Industria', accent: '#ff9f66' },
  { id: 'defensa', label: 'Murallas, Portones y Defensa', accent: '#9fc5e8' },
];

const TOOL_DESCRIPTIONS: Record<string, string> = {
  martillo_constructor:
    'Herramienta de obra · Acelera planos y repara estructuras o tanques (+24 / +22 HP)',
  llave_inglesa:
    'Herramienta de ingeniería · Repara estructuras (+45 HP) y tanques (+48 HP) por golpe',
  ballesta: 'Arma a distancia · Dispara virotes rápidos con clic izquierdo',
  mosquete_chispa:
    'Arma de chispa · Dispara proyectiles explosivos de largo alcance con clic izquierdo',
  canon_mano: 'Artillería portátil · Dispara cañonazos explosivos con clic izquierdo',
};

function equippedIconId(
  kind: 'axe' | 'pickaxe' | 'hoe' | 'weapon' | 'armor',
  tier: string
): string {
  if (kind === 'armor') {
    if (tier === 'blindada') return 'armadura_blindada';
    if (tier === 'cristal') return 'armadura_cristal';
    if (tier === 'oro') return 'armadura_oro';
    if (tier === 'hierro') return 'armadura_hierro';
    if (tier === 'bronce') return 'armadura_bronce';
    return 'armadura_cuero';
  }
  const suffix =
    tier === 'cristal'
      ? 'cristal'
      : tier === 'lingote'
        ? 'lingote'
        : tier === 'bronce'
          ? 'bronce'
          : tier === 'piedra'
            ? 'piedra'
            : 'madera';
  if (kind === 'axe') return `hacha_${suffix}`;
  if (kind === 'pickaxe') return `pico_${suffix}`;
  if (kind === 'hoe') {
    const hoeSuffix = suffix === 'cristal' || suffix === 'bronce' ? 'lingote' : suffix;
    return `azada_${hoeSuffix}`;
  }
  return `espada_${suffix}`;
}

const MC_PANEL_FRAME =
  'border-2 border-[#6e665b] bg-[#2a2520] shadow-[0_24px_65px_rgba(0,0,0,0.84),inset_2px_2px_0_rgba(255,248,232,0.14),inset_-2px_-2px_0_rgba(10,8,6,0.75)]';

const MC_SLOT =
  'border border-[#15120f] bg-[#1e1b17] shadow-[inset_2px_2px_0_rgba(9,8,6,0.9),inset_-2px_-2px_0_rgba(136,126,112,0.34)]';

const MC_BTN =
  'border-2 border-[#5c5449] bg-[#363029] shadow-[inset_1px_1px_0_rgba(255,248,230,0.18),inset_-2px_-2px_0_rgba(14,12,10,0.75)] hover:border-[#dfd3b8] hover:bg-[#433b32]';

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  initialTab = 'mochila',
  onClose,
  onSelectHotbar,
  onEatFood,
  onCraft,
  onCraftBulk,
  onSelectBlueprint,
}) => {
  const [section, setSection] = useState<'inventario' | 'estructuras'>(
    initialTab === 'estructuras' ? 'estructuras' : 'inventario'
  );
  const [gridSize, setGridSize] = useState<GridSize>(
    initialTab === 'crafteo' || hud.buffs.hasCraftingBench ? 3 : 2
  );
  const [showRecipeBook, setShowRecipeBook] = useState<boolean>(initialTab === 'crafteo');
  const [gridCells, setGridCells] = useState<Array<GridCell | null>>(() =>
    Array((initialTab === 'crafteo' || hud.buffs.hasCraftingBench ? 3 : 2) ** 2).fill(null)
  );
  const [ghostCells, setGhostCells] = useState<Array<PatternSlot | null>>(() =>
    Array((initialTab === 'crafteo' || hud.buffs.hasCraftingBench ? 3 : 2) ** 2).fill(null)
  );
  const [held, setHeld] = useState<{ itemId: string; count: number } | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [bagPage, setBagPage] = useState(0);

  // Recipe book state
  const [recipeFilter, setRecipeFilter] = useState<RecipeFilter>('todo');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [onlyCraftable, setOnlyCraftable] = useState(false);
  const [activeBookRecipeId, setActiveBookRecipeId] = useState<string | null>(null);
  const [recipeHistory, setRecipeHistory] = useState<string[]>([]);
  const [justCraftedFlash, setJustCraftedFlash] = useState(false);

  // Blueprints tab state
  const [onlyBuildable, setOnlyBuildable] = useState(false);

  useEffect(() => {
    if (initialTab === 'estructuras') {
      setSection('estructuras');
    } else if (initialTab === 'crafteo') {
      setSection('inventario');
      setShowRecipeBook(true);
      if (gridSize !== 3) {
        setGridSize(3);
        setGridCells(Array(9).fill(null));
        setGhostCells(Array(9).fill(null));
      }
    } else {
      setSection('inventario');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  // Compute staged counts currently on the crafting grid + held cursor so backpack displays live remaining counts
  const stagedCounts = useMemo(() => {
    const totals = sumGridCounts(gridCells);
    if (held && held.count > 0) {
      totals[held.itemId] = (totals[held.itemId] ?? 0) + held.count;
    }
    return totals;
  }, [gridCells, held]);

  // Clamp staged grid cells if underlying inventory shrunk (e.g. colony villagers consumed an item)
  useEffect(() => {
    const usedSoFar: Record<string, number> = {};
    let changed = false;
    const nextCells = gridCells.map((cell) => {
      if (!cell) return null;
      const maxInv = hud.inventory[cell.itemId] ?? 0;
      const already = usedSoFar[cell.itemId] ?? 0;
      const avail = Math.max(0, maxInv - already);
      if (avail <= 0) {
        changed = true;
        return null;
      }
      const kept = Math.min(cell.count, avail);
      usedSoFar[cell.itemId] = already + kept;
      if (kept !== cell.count) {
        changed = true;
        return { itemId: cell.itemId, count: kept };
      }
      return cell;
    });
    if (changed) {
      setGridCells(nextCells);
    }
    if (held) {
      const maxInv = hud.inventory[held.itemId] ?? 0;
      const already = usedSoFar[held.itemId] ?? 0;
      const avail = Math.max(0, maxInv - already);
      if (avail <= 0) {
        setHeld(null);
      } else if (held.count > avail) {
        setHeld({ itemId: held.itemId, count: avail });
      }
    }
  }, [hud.inventory, gridCells, held]);

  const hasBench = hud.buffs.hasCraftingBench;
  const hasApothecary = hud.buffs.hasApothecary;

  // Live crafting match!
  const gridMatch = useMemo(
    () => matchCraftingGrid(gridCells, gridSize, hud.inventory, hasBench, hasApothecary),
    [gridCells, gridSize, hud.inventory, hasBench, hasApothecary]
  );

  const switchGridSize = (nextSize: GridSize) => {
    if (nextSize === gridSize) return;
    setHeld(null);
    setGridSize(nextSize);
    setGridCells(Array(nextSize * nextSize).fill(null));
    setGhostCells(Array(nextSize * nextSize).fill(null));
    setActiveBookRecipeId(null);
  };

  const clearCraftingGrid = () => {
    setHeld(null);
    setGridCells(Array(gridSize * gridSize).fill(null));
    setGhostCells(Array(gridSize * gridSize).fill(null));
    setActiveBookRecipeId(null);
  };

  // Fill grid from Recipe Book click (auto-upgrades 2x2 -> 3x3 if needed!)
  const applyRecipeFromBook = (recipe: RecipeDef, craftImmediately = false) => {
    const spec = RECIPE_PATTERN_BY_ID[recipe.id];
    const targetSize: GridSize = spec && spec.minGridSize === 3 ? 3 : gridSize;
    if (targetSize !== gridSize) {
      setGridSize(targetSize);
    }
    setHeld(null);
    const fill = buildAutoFillGrid(recipe.id, targetSize, hud.inventory);
    setGridCells(fill.cells);
    setGhostCells(fill.ghosts);
    setActiveBookRecipeId(recipe.id);
    setSelectedItemId(recipe.out);

    if (craftImmediately) {
      const benchLocked = Boolean(recipe.requiresBench && !hasBench);
      const apothLocked = Boolean(recipe.requiresApothecary && !hasApothecary);
      if (!benchLocked && !apothLocked && hasItems(hud.inventory, recipe.cost)) {
        onCraft(recipe.id);
        setGridCells(deductCraftFromGrid(fill.cells, recipe.cost, 1));
        setJustCraftedFlash(true);
        window.setTimeout(() => setJustCraftedFlash(false), 320);
      }
    }
  };

  const jumpToIngredientRecipe = (ingredientId: string, fromRecipeId: string) => {
    const target = RECIPE_BY_OUT[ingredientId];
    if (!target || target.id === fromRecipeId) return;
    setRecipeHistory((prev) => [...prev.slice(-5), fromRecipeId]);
    setRecipeFilter('todo');
    setRecipeSearch('');
    setOnlyCraftable(false);
    applyRecipeFromBook(target, false);
  };

  const popRecipeHistory = () => {
    setRecipeHistory((prev) => {
      if (prev.length === 0) return prev;
      const targetId = prev[prev.length - 1];
      const target = RECIPES.find((r) => r.id === targetId);
      if (target) applyRecipeFromBook(target, false);
      return prev.slice(0, -1);
    });
  };

  // Execute crafting from the Output Result Slot!
  const handleOutputCraft = (bulk = false) => {
    if (!gridMatch || !gridMatch.canCraftNow) return;
    const times = bulk ? Math.min(5, Math.max(1, gridMatch.maxBulk)) : 1;
    if (times > 1) {
      onCraftBulk(gridMatch.recipe.id, times);
    } else {
      onCraft(gridMatch.recipe.id);
    }
    const nextCells = deductCraftFromGrid(gridCells, gridMatch.recipe.cost, times);
    setGridCells(nextCells);
    setGhostCells(Array(gridSize * gridSize).fill(null));
    setJustCraftedFlash(true);
    window.setTimeout(() => setJustCraftedFlash(false), 320);
  };

  // Available backpack count (real inventory minus items staged on grid or held in cursor)
  const getBackpackAvailable = (itemId: string): number => {
    return Math.max(0, (hud.inventory[itemId] ?? 0) - (stagedCounts[itemId] ?? 0));
  };

  // Clicking a backpack slot (Left click: pick up / drop back; Shift+Click: quick-send 1 to grid; Right click: eat or equip)
  const handleBackpackSlotClick = (
    e: React.MouseEvent,
    itemId: string | null,
    isRightClick = false
  ) => {
    if (isRightClick) {
      e.preventDefault();
      if (held) {
        // Right-click in backpack returns 1 held item back to backpack
        setHeld(held.count > 1 ? { itemId: held.itemId, count: held.count - 1 } : null);
        return;
      }
      if (!itemId) return;
      if (EDIBLE_INFO[itemId] && (hud.inventory[itemId] ?? 0) > 0) {
        onEatFood(itemId);
        return;
      }
      const def = getItemDef(itemId);
      if (def && (def.type === 'tool' || def.type === 'weapon')) {
        onSelectHotbar(itemId);
      }
      return;
    }

    // Left click
    if (!itemId) {
      // Clicking an empty backpack slot drops held cursor back into backpack
      if (held) setHeld(null);
      return;
    }

    setSelectedItemId(itemId);
    const avail = getBackpackAvailable(itemId);

    // Shift+Click: quick-place 1 item straight into first empty crafting cell!
    if (e.shiftKey && !held && avail > 0) {
      const emptyIdx = gridCells.findIndex((c) => c === null);
      if (emptyIdx >= 0) {
        const next = [...gridCells];
        next[emptyIdx] = { itemId, count: 1 };
        setGridCells(next);
        setGhostCells(Array(gridSize * gridSize).fill(null));
        setActiveBookRecipeId(null);
        return;
      }
    }

    if (held) {
      if (held.itemId === itemId) {
        // Drop held stack back to backpack
        setHeld(null);
      } else if (avail > 0) {
        // Swap held stack with clicked backpack item
        setHeld({ itemId, count: avail });
      } else {
        setHeld(null);
      }
      return;
    }

    if (avail > 0) {
      setHeld({ itemId, count: avail });
    }
  };

  // Clicking a crafting grid cell (Left click: place stack / pick up; Right click: place 1 / remove 1!)
  const handleGridCellInteraction = (
    e: React.MouseEvent,
    cellIndex: number,
    isRightClick = false
  ) => {
    if (isRightClick) e.preventDefault();
    const current = gridCells[cellIndex];
    const next = [...gridCells];
    setGhostCells(Array(gridSize * gridSize).fill(null));
    setActiveBookRecipeId(null);

    if (isRightClick) {
      if (held) {
        // Place 1 single item into empty or same-item cell (classic Minecraft!)
        if (!current) {
          next[cellIndex] = { itemId: held.itemId, count: 1 };
          setGridCells(next);
          setHeld(held.count > 1 ? { itemId: held.itemId, count: held.count - 1 } : null);
        } else if (current.itemId === held.itemId) {
          next[cellIndex] = { itemId: current.itemId, count: current.count + 1 };
          setGridCells(next);
          setHeld(held.count > 1 ? { itemId: held.itemId, count: held.count - 1 } : null);
        }
      } else if (current) {
        // Empty hand right-click removes 1 back to backpack
        next[cellIndex] =
          current.count > 1 ? { itemId: current.itemId, count: current.count - 1 } : null;
        setGridCells(next);
      }
      return;
    }

    // Left click
    if (held) {
      if (!current) {
        next[cellIndex] = { itemId: held.itemId, count: held.count };
        setGridCells(next);
        setHeld(null);
      } else if (current.itemId === held.itemId) {
        next[cellIndex] = { itemId: current.itemId, count: current.count + held.count };
        setGridCells(next);
        setHeld(null);
      } else {
        // Swap
        next[cellIndex] = { itemId: held.itemId, count: held.count };
        setGridCells(next);
        setHeld({ itemId: current.itemId, count: current.count });
      }
    } else if (current) {
      // Pick up cell onto cursor (or Shift+Click returns straight to backpack)
      next[cellIndex] = null;
      setGridCells(next);
      if (!e.shiftKey) {
        setHeld({ itemId: current.itemId, count: current.count });
      }
    }
  };

  // Build 9x3 backpack slots (excluding items currently in hotbar? Like Minecraft, backpack holds all items; hotbar mirrors your 9 quick slots!)
  const backpackItems = useMemo(() => {
    const entries = Object.entries(hud.inventory)
      .filter(([id, qty]) => qty > 0 && getBackpackAvailable(id) >= 0)
      .sort((a, b) => {
        const da = getItemDef(a[0]);
        const db = getItemDef(b[0]);
        const rank = (t?: string) =>
          t === 'material' ? 0 : t === 'tool' || t === 'weapon' ? 1 : t === 'armor' ? 2 : 3;
        return rank(da?.type) - rank(db?.type) || b[1] - a[1];
      });
    return entries;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hud.inventory, stagedCounts]);

  const totalBagPages = Math.max(1, Math.ceil(backpackItems.length / 27));
  const safeBagPage = Math.min(bagPage, totalBagPages - 1);
  const pageEntries = backpackItems.slice(safeBagPage * 27, (safeBagPage + 1) * 27);
  const backpackSlots = Array.from({ length: 27 }, (_, idx) => {
    const entry = pageEntries[idx];
    return entry ? { itemId: entry[0], avail: getBackpackAvailable(entry[0]) } : null;
  });

  // Synchronized 9-slot hotbar (exact match to HUD!)
  const hotbarSlots: Array<string | null> = Array.from(
    { length: 9 },
    (_, i) => hud.hotbar[i] ?? null
  );

  // Recipe book filtered recipes
  const craftableCount = useMemo(
    () =>
      RECIPES.filter(
        (r) =>
          !(r.requiresBench && !hasBench) &&
          !(r.requiresApothecary && !hasApothecary) &&
          hasItems(hud.inventory, r.cost)
      ).length,
    [hud.inventory, hasBench, hasApothecary]
  );

  const visibleRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    return RECIPES.filter((r) => {
      const matchesCat =
        recipeFilter === 'todo'
          ? true
          : recipeFilter === 'comida'
            ? r.group === 'comida' || !r.group
            : r.group === recipeFilter;
      if (!matchesCat) return false;
      if (q) {
        const outName = (getItemDef(r.out)?.name ?? r.out).toLowerCase();
        if (!outName.includes(q) && !r.id.toLowerCase().includes(q)) return false;
      }
      if (onlyCraftable) {
        const benchLocked = Boolean(r.requiresBench && !hasBench);
        const apothLocked = Boolean(r.requiresApothecary && !hasApothecary);
        return !benchLocked && !apothLocked && hasItems(hud.inventory, r.cost);
      }
      return true;
    });
  }, [recipeFilter, recipeSearch, onlyCraftable, hud.inventory, hasBench, hasApothecary]);

  const activeBookRecipe = useMemo(
    () => (activeBookRecipeId ? RECIPES.find((r) => r.id === activeBookRecipeId) ?? null : null),
    [activeBookRecipeId]
  );

  const previousRecipe = useMemo(() => {
    if (recipeHistory.length === 0) return null;
    const id = recipeHistory[recipeHistory.length - 1];
    return RECIPES.find((r) => r.id === id) ?? null;
  }, [recipeHistory]);

  // Inspected item (hover takes visual priority, falls back to clicked selection)
  const inspectedId = hoveredItemId ?? selectedItemId;
  const inspectedDef = inspectedId ? getItemDef(inspectedId) : null;
  const inspectedQty = inspectedId ? hud.inventory[inspectedId] ?? 0 : 0;
  const inspectedEdible = inspectedId ? EDIBLE_INFO[inspectedId] : undefined;
  const inspectedTier = inspectedId ? getItemTierStyle(inspectedId) : null;

  const hasAnyGridItems = gridCells.some((c) => c !== null) || ghostCells.some((g) => g !== null);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-2 sm:p-4 backdrop-blur-[2px] select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Inventario y Crafteo estilo Minecraft"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden text-[#f3ead6] ${MC_PANEL_FRAME} ${
          section === 'inventario' && showRecipeBook ? 'max-w-[960px]' : 'max-w-[660px]'
        }`}
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Top Beveled Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#181512] bg-[#332e27] px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,248,230,0.12)]">
          <div className="flex items-center gap-2.5">
            <Backpack className="h-4 w-4 text-[#ffd166] shrink-0" />
            <h2 className="font-serif text-sm sm:text-base font-bold text-[#fff1cf] whitespace-nowrap">
              {section === 'estructuras'
                ? 'Planos del Reino'
                : gridSize === 3
                  ? 'Mesa de Crafteo e Inventario'
                  : 'Inventario del Rey'}
            </h2>
            <span className="hidden sm:inline text-[11px] text-[#b9ae98] tabular-nums whitespace-nowrap">
              · Almacén {hud.storageUsed}/{hud.storageCapacity}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSection('inventario')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'inventario'
                  ? 'border-2 border-[#f4e8c6] bg-[#524534] text-[#fff6dc]'
                  : `${MC_BTN} text-[#cfc3aa]`
              }`}
            >
              <Backpack className="h-3.5 w-3.5" />
              Inventario y Crafteo
            </button>

            <button
              type="button"
              onClick={() => setSection('estructuras')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'estructuras'
                  ? 'border-2 border-[#f4e8c6] bg-[#524534] text-[#fff6dc]'
                  : `${MC_BTN} text-[#cfc3aa]`
              }`}
            >
              <Hammer className="h-3.5 w-3.5" />
              Estructuras
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar inventario"
              className={`ml-1 flex h-7 w-7 items-center justify-center text-[#e5dac2] cursor-pointer ${MC_BTN}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* SECTION 1: AUTHENTIC MINECRAFT UNIFIED INVENTORY + RECIPE BOOK */}
        {section === 'inventario' && (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row overflow-hidden">
            {/* LEFT DRAWER: COLLAPSIBLE GREEN MINECRAFT RECIPE BOOK */}
            {showRecipeBook && (
              <aside className="flex max-h-[40vh] md:max-h-none md:w-[304px] shrink-0 flex-col border-b-2 md:border-b-0 md:border-r-2 border-[#181512] bg-[#231f1b] p-3 overflow-hidden">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#a9e87e]">
                    <BookOpen className="h-4 w-4 shrink-0" />
                    <span>Libro de Recetas</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlyCraftable((v) => !v)}
                    title="Mostrar solo recetas que puedes crear ahora"
                    className={`flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold transition cursor-pointer whitespace-nowrap ${
                      onlyCraftable
                        ? 'border-[#8be067] bg-[#2a4a1f] text-[#dcffcb]'
                        : 'border-[#544c42] bg-[#2e2923] text-[#c7bca5] hover:border-[#8be067]/70'
                    }`}
                  >
                    <Check className="h-3 w-3" />
                    Crafteables ({craftableCount})
                  </button>
                </div>

                {/* Search Input */}
                <div className="relative mb-2">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9a8f7b]" />
                  <input
                    type="text"
                    value={recipeSearch}
                    onChange={(e) => setRecipeSearch(e.target.value)}
                    placeholder="Buscar receta..."
                    className={`w-full py-1 pl-7 pr-2 text-xs text-[#f7eed8] placeholder:text-[#847a68] focus:outline-none focus:border-[#e6d6b0] ${MC_SLOT}`}
                  />
                </div>

                {/* Category Filter Tabs */}
                <div className="mb-2 flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'todo', label: 'Todo' },
                      { id: 'basicos', label: 'Mat.' },
                      { id: 'herramientas', label: 'Herram.' },
                      { id: 'armaduras', label: 'Armad.' },
                      { id: 'comida', label: 'Comida' },
                      { id: 'alquimia', label: 'Alq.' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setRecipeFilter(cat.id)}
                      className={`border px-1.5 py-0.5 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                        recipeFilter === cat.id
                          ? 'border-[#e8d9b4] bg-[#4a4033] text-[#fff6db]'
                          : 'border-[#3d362e] bg-[#2b2620] text-[#b9ae98] hover:border-[#786e5e]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Back button for ingredient chain jumps */}
                {previousRecipe && (
                  <button
                    type="button"
                    onClick={popRecipeHistory}
                    className="mb-2 flex items-center gap-1 border border-[#8f7245] bg-[#372a19] px-2 py-1 text-[10px] font-bold text-[#ffe5a3] hover:bg-[#49371f] cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="h-3 w-3 shrink-0" />
                    Volver a{' '}
                    {getItemDef(previousRecipe.out)?.short ??
                      getItemDef(previousRecipe.out)?.name ??
                      previousRecipe.out}
                  </button>
                )}

                {/* Square Minecraft Recipe Grid */}
                <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
                  {visibleRecipes.length === 0 ? (
                    <div className="p-4 text-center text-[11px] text-[#9a8f7b]">
                      Sin recetas en este filtro.
                    </div>
                  ) : (
                    <div className="grid grid-cols-5 gap-1">
                      {visibleRecipes.map((r) => {
                        const outDef = getItemDef(r.out);
                        const benchLocked = Boolean(r.requiresBench && !hasBench);
                        const apothLocked = Boolean(r.requiresApothecary && !hasApothecary);
                        const stationLocked = benchLocked || apothLocked;
                        const canCraft = !stationLocked && hasItems(hud.inventory, r.cost);
                        const isSelected = activeBookRecipeId === r.id;

                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => applyRecipeFromBook(r, false)}
                            onDoubleClick={() => applyRecipeFromBook(r, true)}
                            onMouseEnter={() => setHoveredItemId(r.out)}
                            onMouseLeave={() => setHoveredItemId(null)}
                            title={`${outDef?.name ?? r.out}${r.amount > 1 ? ` ×${r.amount}` : ''}${
                              stationLocked
                                ? apothLocked
                                  ? ' · Requiere Botica'
                                  : ' · Requiere Mesa de Crafteo'
                                : canCraft
                                  ? ' · Clic para colocar en grilla (doble clic crea)'
                                  : ' · Faltan materiales (clic para ver patrón)'
                            }`}
                            className={`relative flex h-11 w-full items-center justify-center border-2 transition cursor-pointer ${
                              isSelected
                                ? 'border-[#fff2cc] bg-[#4d412e] shadow-[0_0_8px_rgba(255,228,148,0.28)]'
                                : canCraft
                                  ? 'border-[#6b6257] bg-[#332e27] hover:border-[#f0e5c8] hover:bg-[#413a31]'
                                  : 'border-[#7a3730] bg-[#2c1b19] hover:border-[#c45c50]'
                            }`}
                          >
                            <ItemIcon itemId={r.out} size={26} />
                            {r.amount > 1 && (
                              <span
                                className="absolute right-[2px] bottom-[1px] text-[9px] font-extrabold text-white leading-none tabular-nums"
                                style={{ textShadow: '1px 1px 0 #12100e' }}
                              >
                                {r.amount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-2 border-t border-[#3b342c] pt-1.5 text-[10px] text-[#a89d88]">
                  Clic coloca el patrón · Doble clic craftea directo
                </div>
              </aside>
            )}

            {/* RIGHT MAIN PANEL: PLAYER PREVIEW + INTERACTIVE CRAFTING + 9x3 BACKPACK + 9-SLOT HOTBAR */}
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3.5">
              {/* TOP HALF: Classic Minecraft Equipment/Avatar (Left) + Interactive Crafting Grid (Right) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[216px_1fr] items-start">
                {/* Armor/Equipment Column + Animated King Michi Preview Box */}
                <div className="flex items-stretch gap-2">
                  {/* 4 Vertical Equipment Slots (like Minecraft Helmet/Chest/Legs/Boots) */}
                  <div className="flex flex-col gap-1">
                    {(
                      [
                        {
                          label: 'Armadura',
                          active: hud.buffs.armorTier !== 'ninguna',
                          iconId: equippedIconId('armor', hud.buffs.armorTier),
                          tierText: hud.buffs.armorLabel,
                        },
                        {
                          label: 'Arma',
                          active: hud.buffs.weaponMaterial !== 'ninguna',
                          iconId: equippedIconId('weapon', hud.buffs.weaponMaterial),
                          tierText: TIER_LABEL[hud.buffs.weaponMaterial],
                        },
                        {
                          label: 'Hacha',
                          active: hud.buffs.axeMaterial !== 'ninguna',
                          iconId: equippedIconId('axe', hud.buffs.axeMaterial),
                          tierText: TIER_LABEL[hud.buffs.axeMaterial],
                        },
                        {
                          label: 'Pico',
                          active: hud.buffs.pickaxeMaterial !== 'ninguna',
                          iconId: equippedIconId('pickaxe', hud.buffs.pickaxeMaterial),
                          tierText: TIER_LABEL[hud.buffs.pickaxeMaterial],
                        },
                      ] as const
                    ).map((eq) => (
                      <div
                        key={eq.label}
                        title={`${eq.label}: ${eq.tierText}`}
                        onMouseEnter={() => eq.active && setHoveredItemId(eq.iconId)}
                        onMouseLeave={() => setHoveredItemId(null)}
                        className={`flex h-9 w-9 items-center justify-center ${MC_SLOT}`}
                      >
                        <div className={eq.active ? '' : 'opacity-25 grayscale'}>
                          <ItemIcon itemId={eq.iconId} size={24} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Dark Minecraft Character Viewport Stage */}
                  <div
                    className={`flex flex-1 flex-col items-center justify-between p-2 ${MC_SLOT} bg-[#13110e]`}
                  >
                    <div className="text-[11px] font-bold text-[#ffe7a8] truncate max-w-full">
                      Rey {hud.heroName}
                    </div>
                    <div className="my-0.5 flex items-center justify-center">
                      <MichiAvatar defId={hud.heroDefId} size={80} animated />
                    </div>
                    <div className="flex w-full items-center justify-between border-t border-[#2c2721] pt-1 text-[10px] font-bold tabular-nums">
                      <span className="flex items-center gap-0.5 text-[#ff8787]">
                        <Heart className="h-3 w-3 fill-[#e63946] text-[#e63946]" />
                        {hud.health}/{hud.maxHealth}
                      </span>
                      <span className="flex items-center gap-0.5 text-[#a8d8ff]">
                        <Shield className="h-3 w-3 text-[#a8d8ff]" />+{hud.buffs.armorDefenseBonus}
                      </span>
                    </div>
                  </div>
                </div>

                {/* INTERACTIVE 2x2 / 3x3 CRAFTING BENCH */}
                <div className="flex flex-col gap-2">
                  {/* Crafting Header Row: Title, 2x2 / 3x3 Switch, Green Recipe Book Button, Clear */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowRecipeBook((v) => !v)}
                        title={
                          showRecipeBook
                            ? 'Ocultar Libro de Recetas'
                            : 'Abrir Libro de Recetas (estilo Minecraft)'
                        }
                        className={`flex items-center gap-1 border-2 px-2 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                          showRecipeBook
                            ? 'border-[#9cf26d] bg-[#2e5921] text-[#ecffdf]'
                            : 'border-[#4d8236] bg-[#233d1b] text-[#c7f5a8] hover:border-[#9cf26d]'
                        }`}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Recetas
                      </button>

                      <div className="flex items-center border border-[#4a433a] bg-[#1c1915] p-0.5">
                        <button
                          type="button"
                          onClick={() => switchGridSize(2)}
                          className={`px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                            gridSize === 2
                              ? 'bg-[#4f4436] text-[#fff3d1]'
                              : 'text-[#a89d89] hover:text-[#eee3c9]'
                          }`}
                        >
                          2×2
                        </button>
                        <button
                          type="button"
                          onClick={() => switchGridSize(3)}
                          className={`px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                            gridSize === 3
                              ? 'bg-[#4f4436] text-[#fff3d1]'
                              : 'text-[#a89d89] hover:text-[#eee3c9]'
                          }`}
                        >
                          Mesa 3×3
                        </button>
                      </div>
                    </div>

                    {hasAnyGridItems && (
                      <button
                        type="button"
                        onClick={clearCraftingGrid}
                        title="Devolver todos los objetos a la mochila"
                        className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-[#d9ccb3] cursor-pointer ${MC_BTN}`}
                      >
                        <RotateCcw className="h-3 w-3" />
                        Limpiar
                      </button>
                    )}
                  </div>

                  {/* Interactive Grid + Arrow + Output Result Slot */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      className="grid gap-1 bg-[#201c18] p-1.5 border border-[#494238]"
                      style={{
                        gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                      }}
                    >
                      {gridCells.map((cell, idx) => {
                        const ghost = ghostCells[idx];
                        const isMissingGhost = Boolean(ghost && (!cell || cell.count < ghost.count));
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={(e) => handleGridCellInteraction(e, idx, false)}
                            onContextMenu={(e) => handleGridCellInteraction(e, idx, true)}
                            onMouseEnter={() =>
                              setHoveredItemId(cell?.itemId ?? ghost?.itemId ?? null)
                            }
                            onMouseLeave={() => setHoveredItemId(null)}
                            title={
                              cell
                                ? `${getItemDef(cell.itemId)?.name ?? cell.itemId} ×${cell.count} · Clic izq. recoger · Clic der. quitar 1`
                                : ghost
                                  ? `Falta: ${getItemDef(ghost.itemId)?.name ?? ghost.itemId} ×${ghost.count}`
                                  : held
                                    ? `Clic izq. colocar todo · Clic der. poner 1 ${getItemDef(held.itemId)?.short ?? held.itemId}`
                                    : 'Casilla de fabricación vacía'
                            }
                            className={`relative flex h-11 w-11 items-center justify-center transition cursor-pointer ${
                              isMissingGhost
                                ? 'border border-[#b5483d] bg-[#3b1c19] shadow-[inset_2px_2px_0_rgba(24,8,6,0.8)]'
                                : `${MC_SLOT} hover:bg-[#312c25]`
                            }`}
                          >
                            {cell ? (
                              <>
                                <ItemIcon itemId={cell.itemId} size={28} />
                                {cell.count > 1 && (
                                  <span
                                    className="absolute right-[2px] bottom-[1px] text-[10px] font-extrabold text-white leading-none tabular-nums"
                                    style={{ textShadow: '1px 1px 0 #12100e' }}
                                  >
                                    {cell.count}
                                  </span>
                                )}
                              </>
                            ) : ghost ? (
                              <div className="relative flex items-center justify-center opacity-45">
                                <ItemIcon itemId={ghost.itemId} size={26} />
                                {ghost.count > 1 && (
                                  <span className="absolute -right-1.5 -bottom-1 text-[9px] font-bold text-[#ffb5a8] tabular-nums">
                                    {ghost.count}
                                  </span>
                                )}
                              </div>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    <ArrowRight className="h-5 w-5 shrink-0 text-[#c9bca2]" />

                    {/* Large Beveled Output Result Slot */}
                    <div className="flex flex-col items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!gridMatch?.canCraftNow}
                        onClick={(e) => handleOutputCraft(e.shiftKey)}
                        onMouseEnter={() =>
                          setHoveredItemId(
                            gridMatch?.recipe.out ?? activeBookRecipe?.out ?? null
                          )
                        }
                        onMouseLeave={() => setHoveredItemId(null)}
                        title={
                          gridMatch?.canCraftNow
                            ? `Clic para crear ${getItemDef(gridMatch.recipe.out)?.name ?? gridMatch.recipe.out} · Shift+Clic para crear en lote`
                            : gridMatch?.stationLocked === 'bench'
                              ? 'Requiere construir Mesa de Crafteo'
                              : gridMatch?.stationLocked === 'apothecary'
                                ? 'Requiere construir Botica Real'
                                : 'Coloca materiales o elige una receta del Libro'
                        }
                        className={`relative flex h-14 w-14 items-center justify-center border-2 transition ${
                          justCraftedFlash
                            ? 'border-[#fff7d6] bg-[#5a4722] scale-105'
                            : gridMatch?.canCraftNow
                              ? 'border-[#f5d57a] bg-[#3d3323] hover:bg-[#4e412c] cursor-pointer shadow-[0_0_14px_rgba(245,213,122,0.22)]'
                              : `${MC_SLOT} cursor-default`
                        }`}
                      >
                        {gridMatch ? (
                          <>
                            <ItemIcon itemId={gridMatch.recipe.out} size={36} />
                            {gridMatch.recipe.amount > 1 && (
                              <span
                                className="absolute right-[3px] bottom-[2px] text-[11px] font-extrabold text-white leading-none tabular-nums"
                                style={{ textShadow: '1px 1px 0 #12100e' }}
                              >
                                {gridMatch.recipe.amount}
                              </span>
                            )}
                          </>
                        ) : activeBookRecipe ? (
                          <div className="opacity-40">
                            <ItemIcon itemId={activeBookRecipe.out} size={34} />
                          </div>
                        ) : null}
                      </button>

                      {/* Direct Bulk x5 or Station Lock Hint */}
                      {gridMatch?.canCraftNow ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOutputCraft(false)}
                            className="border border-[#f1ca74] bg-[#a86f23] px-2.5 py-0.5 text-[10px] font-extrabold text-[#181005] hover:brightness-110 cursor-pointer"
                          >
                            Crear
                          </button>
                          {gridMatch.maxBulk >= 2 && (
                            <button
                              type="button"
                              onClick={() => handleOutputCraft(true)}
                              className="border border-[#a87e42] bg-[#3a2c1c] px-1.5 py-0.5 text-[10px] font-bold text-[#ffe5a3] hover:bg-[#4d3a24] cursor-pointer tabular-nums"
                            >
                              ×{Math.min(5, gridMatch.maxBulk)}
                            </button>
                          )}
                        </div>
                      ) : gridMatch?.stationLocked ? (
                        <span className="text-[10px] font-bold text-[#ffb19e] text-center leading-tight">
                          {gridMatch.stationLocked === 'apothecary'
                            ? 'Requiere Botica'
                            : 'Requiere Mesa'}
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#9b907d]">Resultado</span>
                      )}
                    </div>
                  </div>

                  {/* Missing Ingredients Helper (with 1-click sub-recipe jumps!) */}
                  {activeBookRecipe && !gridMatch?.canCraftNow && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="text-[#c9bca2] font-semibold">
                        {getItemDef(activeBookRecipe.out)?.name ?? activeBookRecipe.out}:
                      </span>
                      {Object.entries(activeBookRecipe.cost).map(([ingId, need]) => {
                        const have = hud.inventory[ingId] ?? 0;
                        const ok = have >= need;
                        const ingDef = getItemDef(ingId);
                        const hasSub = Boolean(
                          RECIPE_BY_OUT[ingId] && RECIPE_BY_OUT[ingId].id !== activeBookRecipe.id
                        );
                        if (hasSub) {
                          return (
                            <button
                              key={ingId}
                              type="button"
                              onClick={() => jumpToIngredientRecipe(ingId, activeBookRecipe.id)}
                              title={`Ir a craftear ${ingDef?.name ?? ingId}`}
                              className={`flex items-center gap-1 border px-1.5 py-0.5 font-bold cursor-pointer tabular-nums ${
                                ok
                                  ? 'border-[#4a5c3c] bg-[#1e2619] text-[#a8e68a]'
                                  : 'border-[#8f4c3f] bg-[#2e1815] text-[#ffb5a3] hover:border-[#ffd166]'
                              }`}
                            >
                              <ItemIcon itemId={ingId} size={13} />
                              <span>
                                {ingDef?.short ?? ingDef?.name ?? ingId} {have}/{need}
                              </span>
                              {!ok && <span className="text-[#ffd166]">→</span>}
                            </button>
                          );
                        }
                        return (
                          <span
                            key={ingId}
                            className={`flex items-center gap-1 border px-1.5 py-0.5 font-bold tabular-nums ${
                              ok
                                ? 'border-[#4a5c3c] bg-[#1e2619] text-[#a8e68a]'
                                : 'border-[#613831] bg-[#241614] text-[#ffa391]'
                            }`}
                          >
                            <ItemIcon itemId={ingId} size={13} />
                            <span>
                              {ingDef?.short ?? ingDef?.name ?? ingId} {have}/{need}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Active Cursor Held Indicator */}
                  {held && (
                    <div className="flex items-center justify-between border border-[#e8cf8e] bg-[#3b3121] px-2.5 py-1 text-[11px] text-[#fff4d4]">
                      <div className="flex items-center gap-1.5 font-bold">
                        <ItemIcon itemId={held.itemId} size={18} />
                        <span>
                          En mano: {getItemDef(held.itemId)?.name ?? held.itemId} ×{held.count}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#e0cfa6]">
                        Clic izq. colocar · Clic der. poner 1
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* BOTTOM HALF: EXACT MINECRAFT 9×3 BACKPACK GRID (27 SLOTS) */}
              <div className="border-t-2 border-[#181512] pt-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#d8ccb5]">
                    Inventario ({backpackItems.length})
                  </span>
                  <div className="flex items-center gap-2 text-[10px] text-[#a79c88]">
                    <span className="hidden sm:inline">
                      Clic: agarrar · Shift+Clic: mandar a grilla · Clic der.: comer/equipar
                    </span>
                    {totalBagPages > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={safeBagPage <= 0}
                          onClick={() => setBagPage((p) => Math.max(0, p - 1))}
                          className={`px-1.5 py-0.5 font-bold disabled:opacity-40 cursor-pointer ${MC_BTN}`}
                        >
                          ◀
                        </button>
                        <span className="tabular-nums">
                          {safeBagPage + 1}/{totalBagPages}
                        </span>
                        <button
                          type="button"
                          disabled={safeBagPage >= totalBagPages - 1}
                          onClick={() => setBagPage((p) => Math.min(totalBagPages - 1, p + 1))}
                          className={`px-1.5 py-0.5 font-bold disabled:opacity-40 cursor-pointer ${MC_BTN}`}
                        >
                          ▶
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* 9x3 Minecraft Recessed Slots */}
                <div className="grid grid-cols-9 gap-1 bg-[#201c18] p-1.5 border border-[#494238]">
                  {backpackSlots.map((slot, idx) => {
                    const isSelected = Boolean(slot && selectedItemId === slot.itemId);
                    const isHeldSource = Boolean(slot && held?.itemId === slot.itemId);
                    const def = slot ? getItemDef(slot.itemId) : null;
                    const tier = slot ? getItemTierStyle(slot.itemId) : null;

                    return (
                      <button
                        key={slot ? slot.itemId : `bag-empty-${idx}`}
                        type="button"
                        onClick={(e) => handleBackpackSlotClick(e, slot?.itemId ?? null, false)}
                        onContextMenu={(e) =>
                          handleBackpackSlotClick(e, slot?.itemId ?? null, true)
                        }
                        onMouseEnter={() => setHoveredItemId(slot?.itemId ?? null)}
                        onMouseLeave={() => setHoveredItemId(null)}
                        title={
                          slot
                            ? `${def?.name ?? slot.itemId} ×${slot.avail}`
                            : held
                              ? 'Clic para devolver objeto a la mochila'
                              : 'Ranura vacía'
                        }
                        className={`relative flex aspect-square w-full items-center justify-center transition cursor-pointer ${
                          isHeldSource
                            ? 'border-2 border-[#ffd166] bg-[#403421]'
                            : isSelected
                              ? 'border-2 border-[#efe3c6] bg-[#363028]'
                              : `${MC_SLOT} hover:bg-[#322d26]`
                        }`}
                      >
                        {slot && slot.avail > 0 && (
                          <>
                            {tier && (def?.type === 'tool' || def?.type === 'weapon' || def?.type === 'armor') && (
                              <span
                                className="absolute top-[2px] left-[2px] h-1.5 w-1.5 opacity-85"
                                style={{ backgroundColor: tier.corner }}
                              />
                            )}
                            <ItemIcon itemId={slot.itemId} size={26} />
                            <span
                              className="absolute right-[2px] bottom-[1px] text-[10px] font-extrabold text-white leading-none tabular-nums"
                              style={{ textShadow: '1px 1px 0 #12100e' }}
                            >
                              {slot.avail}
                            </span>
                          </>
                        )}
                        {slot && slot.avail === 0 && (
                          <div className="opacity-25">
                            <ItemIcon itemId={slot.itemId} size={24} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* SYNCHRONIZED 9-SLOT MINECRAFT HOTBAR (separated by classic Minecraft gap!) */}
                <div className="mt-2 grid grid-cols-9 gap-1 bg-[#201c18] p-1.5 border border-[#5c5347]">
                  {hotbarSlots.map((slotItem, idx) => {
                    const isEmpty = slotItem === null;
                    const itemId = slotItem ?? '';
                    const isEquipped = !isEmpty && hud.selectedItem === itemId;
                    const qty = itemId ? hud.inventory[itemId] ?? 0 : 0;
                    const def = itemId ? getItemDef(itemId) : null;
                    const showQty = Boolean(itemId && (isHotbarConsumable(itemId) || qty > 1));

                    return (
                      <button
                        key={`hb-${idx}`}
                        type="button"
                        onClick={() => {
                          if (!isEmpty) {
                            onSelectHotbar(itemId);
                            if (itemId) setSelectedItemId(itemId);
                          }
                        }}
                        onMouseEnter={() => setHoveredItemId(itemId || null)}
                        onMouseLeave={() => setHoveredItemId(null)}
                        title={
                          isEmpty
                            ? `Barra rápida ${idx + 1} vacía`
                            : `${def?.name ?? 'Mano Libre'} (${idx + 1})`
                        }
                        className={`relative flex aspect-square w-full items-center justify-center transition cursor-pointer ${
                          isEquipped
                            ? 'border-2 border-[#f8f3e3] bg-[#4a4136]'
                            : `${MC_SLOT} hover:bg-[#322d26]`
                        }`}
                      >
                        <span className="absolute top-[2px] left-[3px] text-[8px] font-mono font-bold text-[#948876] leading-none">
                          {idx + 1}
                        </span>
                        {!isEmpty && <ItemIcon itemId={itemId} size={24} />}
                        {showQty && (
                          <span
                            className="absolute right-[2px] bottom-[1px] text-[10px] font-extrabold text-white leading-none tabular-nums"
                            style={{ textShadow: '1px 1px 0 #12100e' }}
                          >
                            {qty}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Compact Minecraft-Style Tooltip & Quick Action Strip */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border border-[#443d34] bg-[#181512] px-3 py-2 min-h-[44px]">
                  {inspectedId ? (
                    <>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemIcon itemId={inspectedId} size={24} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#fff3d2]">
                            <span className="truncate">{inspectedDef?.name ?? inspectedId}</span>
                            {inspectedQty > 0 && (
                              <span className="font-mono text-[11px] text-[#ffd166] tabular-nums">
                                ×{inspectedQty}
                              </span>
                            )}
                            {inspectedTier && (
                              <span
                                className="text-[10px] font-bold"
                                style={{ color: inspectedTier.corner }}
                              >
                                · {inspectedTier.label}
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[10px] text-[#bfb39c]">
                            {TOOL_DESCRIPTIONS[inspectedId] ??
                              (inspectedDef?.defense
                                ? `Armadura del Reino · +${inspectedDef.defense} Defensa`
                                : inspectedDef?.power
                                  ? `Herramienta / Arma · Poder ${inspectedDef.power}`
                                  : inspectedEdible
                                    ? `+${inspectedEdible.hp} HP · +${inspectedEdible.morale} Moral${inspectedEdible.extra ? ` · ${inspectedEdible.extra}` : ''}`
                                    : 'Material de fabricación y construcción')}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {(inspectedDef?.type === 'tool' || inspectedDef?.type === 'weapon') &&
                          inspectedQty > 0 && (
                            <button
                              type="button"
                              onClick={() => onSelectHotbar(inspectedId)}
                              className="border border-[#f1ca74] bg-[#a86f23] px-2.5 py-1 text-[11px] font-extrabold text-[#181005] hover:brightness-110 cursor-pointer whitespace-nowrap"
                            >
                              {hud.selectedItem === inspectedId ? 'En mano ✓' : 'Equipar'}
                            </button>
                          )}
                        {inspectedEdible && inspectedQty > 0 && (
                          <button
                            type="button"
                            onClick={() => onEatFood(inspectedId)}
                            className="border border-[#8ad876] bg-[#2e5227] px-2.5 py-1 text-[11px] font-extrabold text-[#e5ffd9] hover:bg-[#3a6931] cursor-pointer whitespace-nowrap"
                          >
                            {inspectedEdible.verb ?? 'Comer'} (+{inspectedEdible.hp} HP)
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <span className="text-[11px] text-[#9b907d]">
                      Pasa el cursor o haz clic sobre un objeto para ver sus detalles · Abre el Libro de Recetas para autocompletar la grilla.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 2: ESTRUCTURAS / BLUEPRINTS (Matching Minecraft Beveled Stone GUI) */}
        {section === 'estructuras' && (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-3.5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#cbbda4]">
                Elige una estructura y haz clic en el mapa para colocar el plano.
              </span>
              <button
                type="button"
                onClick={() => setOnlyBuildable((v) => !v)}
                className={`flex items-center gap-1 border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                  onlyBuildable
                    ? 'border-[#8ad876] bg-[#243b1f] text-[#d9ffd0]'
                    : 'border-[#544c42] bg-[#2c2721] text-[#c7b89c] hover:border-[#8ad876]/60'
                }`}
              >
                <Check className="h-3 w-3" />
                Listas para construir
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
              {STRUCTURE_CATS.map((cat) => {
                const kinds = STRUCTURE_ORDER.filter((k) => {
                  const def = KINGDOM_STRUCTURES[k];
                  if (def.category !== cat.id) return false;
                  if (onlyBuildable) {
                    const reqEra = def.minEra ?? 1;
                    return reqEra <= hud.era && hasItems(hud.inventory, def.cost);
                  }
                  return true;
                });
                if (kinds.length === 0) return null;
                return (
                  <div key={cat.id}>
                    <h3
                      className="mb-2 text-xs font-bold tracking-wide"
                      style={{ color: cat.accent }}
                    >
                      {cat.label}
                    </h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {kinds.map((kind) => {
                        const def = KINGDOM_STRUCTURES[kind];
                        const reqEra = def.minEra ?? 1;
                        const eraLocked = reqEra > hud.era;
                        const affordable = !eraLocked && hasItems(hud.inventory, def.cost);
                        return (
                          <div
                            key={kind}
                            className={`flex flex-col justify-between border-2 p-2.5 ${
                              eraLocked
                                ? 'border-[#332d26] bg-[#1e1b17] opacity-80'
                                : affordable
                                  ? 'border-[#615648] bg-[#2c2721]'
                                  : 'border-[#403931] bg-[#24201b]'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <div
                                className={`flex h-12 w-12 shrink-0 items-center justify-center ${MC_SLOT}`}
                              >
                                <StructureIcon kind={kind} size={40} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="truncate text-xs font-bold text-[#fff2d4]">
                                    {def.name}
                                  </span>
                                  {reqEra > 1 && (
                                    <span className="text-[10px] font-bold text-[#d4b885] whitespace-nowrap">
                                      Era {KINGDOM_ERAS[reqEra].roman}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-[11px] leading-snug text-[#c6b79c]">
                                  {def.desc}
                                </p>
                              </div>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] tabular-nums">
                                {Object.entries(def.cost).map(([k, v]) => {
                                  const ok = (hud.inventory[k] ?? 0) >= v;
                                  return (
                                    <span
                                      key={k}
                                      title={`${getItemDef(k)?.name ?? k}: necesitas ${v}`}
                                      className={`flex items-center gap-0.5 font-bold ${
                                        ok ? 'text-[#9bd97e]' : 'text-[#ff9b85]'
                                      }`}
                                    >
                                      <ItemIcon itemId={k} size={15} />
                                      {v}
                                    </span>
                                  );
                                })}
                              </div>
                              <button
                                type="button"
                                disabled={!affordable}
                                onClick={() => {
                                  onSelectBlueprint(kind);
                                  onClose();
                                }}
                                className={`px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                                  affordable
                                    ? 'border border-[#f1ca74] bg-[#a86f23] text-[#181005] hover:brightness-110 cursor-pointer'
                                    : 'border border-[#3a332a] bg-[#29231d] text-[#857a6b] cursor-not-allowed'
                                }`}
                              >
                                {eraLocked ? `Era ${KINGDOM_ERAS[reqEra].roman}` : 'Construir'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
