import React from 'react';
import { Hammer, Package, Play, RotateCcw, Save, X } from 'lucide-react';
import { getItemDef, RECIPES } from '../game/gameData';
import { HudSnapshot } from '../game/gameEngine';
import { hasItems } from '../game/gameRules';
import {
  KINGDOM_ERAS,
  KINGDOM_STRUCTURES,
  STRUCTURE_ORDER,
  StructureCategory,
  StructureKind,
} from '../game/michiData';

const STRUCTURE_CATEGORIES: Array<{ id: StructureCategory; label: string; accent: string }> = [
  { id: 'agricultura', label: 'Agricultura y Comida', accent: '#f2c94c' },
  { id: 'economia', label: 'Vivienda y Economía', accent: '#c9a86b' },
  { id: 'industria', label: 'Industria y Taller', accent: '#ff9f66' },
  { id: 'defensa', label: 'Defensa y Rutas', accent: '#9fc5e8' },
];

interface GameModalsProps {
  modal: 'build' | 'craft' | 'pause' | 'defeat' | null;
  hud: HudSnapshot;
  onClose: () => void;
  onSelectBlueprint: (kind: StructureKind) => void;
  onCraft: (recipeId: string) => void;
  onSave: () => void;
  onRestart: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  modal,
  hud,
  onClose,
  onSelectBlueprint,
  onCraft,
  onSave,
  onRestart,
}) => {
  if (!modal) return null;

  if (modal === 'build') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Planos del Reino"
      >
        <div className="w-full max-w-2xl overflow-hidden rounded-xl border-2 border-[#d4ae66]/75 bg-[#1b1814] text-[#f5eedc] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#3a3126] bg-[#15120f] px-5 py-3.5">
            <div>
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-[#ffe29e]">
                <Hammer className="h-5 w-5 text-[#ffd166]" />
                Planos del Reino
              </h2>
              <p className="text-xs text-[#cbbca1]">
                Elegí una estructura para colocar el plano: tus constructores correrán a levantarla solos.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Planos"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#443a2e] bg-[#241f19] text-[#efe5cf] hover:bg-[#332b22] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4 max-h-[72vh] overflow-y-auto space-y-4">
            {STRUCTURE_CATEGORIES.map((cat) => {
              const kinds = STRUCTURE_ORDER.filter(
                (k) => KINGDOM_STRUCTURES[k].category === cat.id
              );
              if (kinds.length === 0) return null;
              return (
                <div key={cat.id}>
                  <h3
                    className="mb-2 text-xs font-bold uppercase tracking-wider"
                    style={{ color: cat.accent }}
                  >
                    {cat.label}
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {kinds.map((kind) => {
                      const def = KINGDOM_STRUCTURES[kind];
                      const reqEra = def.minEra ?? 1;
                      const eraLocked = reqEra > hud.era;
                      const affordable = !eraLocked && hasItems(hud.inventory, def.cost);
                      return (
                        <div
                          key={kind}
                          className={`flex flex-col justify-between rounded-lg border p-3 ${
                            eraLocked
                              ? 'border-[#332c24] bg-[#1a1613]/85 opacity-85'
                              : 'border-[#3a3228] bg-[#221d18]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-bold text-[#fbf2dc]">{def.name}</h4>
                              <span className="text-[11px] font-semibold text-[#d4b885]">
                                {eraLocked
                                  ? `Requiere Era ${KINGDOM_ERAS[reqEra].roman}`
                                  : reqEra > 1
                                    ? `Era ${KINGDOM_ERAS[reqEra].roman}`
                                    : ''}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#cfc2ab]">{def.desc}</p>
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                            <span className="text-[11px] text-[#e0d2b8] tabular-nums">
                              {Object.entries(def.cost)
                                .map(([k, v]) => `${v} ${k}`)
                                .join(' · ')}
                            </span>
                            <button
                              type="button"
                              disabled={!affordable}
                              onClick={() => {
                                onSelectBlueprint(kind);
                                onClose();
                              }}
                              className={`rounded px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                                affordable
                                  ? 'border border-[#f1ca74] bg-[#a96e24] text-[#1a1106] hover:brightness-110 cursor-pointer'
                                  : 'border border-[#3a332a] bg-[#29231d] text-[#857a6b] cursor-not-allowed'
                              }`}
                            >
                              {eraLocked ? `Era ${KINGDOM_ERAS[reqEra].roman}` : 'Colocar'}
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
      </div>
    );
  }

  if (modal === 'craft') {
    const invEntries = Object.entries(hud.inventory).filter(([, qty]) => qty > 0);
    const hasBench = hud.buffs.hasCraftingBench;
    const storagePct = Math.min(100, Math.round((hud.storageUsed / Math.max(1, hud.storageCapacity)) * 100));

    const basicRecipes = RECIPES.filter((r) => r.group === 'basicos');
    const gearRecipes = RECIPES.filter((r) => r.group === 'herramientas');
    const armorRecipes = RECIPES.filter((r) => r.group === 'armaduras');
    const foodRecipes = RECIPES.filter((r) => r.group === 'comida' || !r.group);

    const renderRecipeGrid = (list: typeof RECIPES) => (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {list.map((r) => {
          const outItem = getItemDef(r.out);
          const benchLocked = Boolean(r.requiresBench && !hasBench);
          const canCraft = !benchLocked && hasItems(hud.inventory, r.cost);
          return (
            <div
              key={r.id}
              className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 ${
                benchLocked
                  ? 'border-[#332c24] bg-[#1a1613]/85 opacity-85'
                  : 'border-[#383026] bg-[#221d17]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#fbf2dc]">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: outItem?.color ?? '#d4c39e' }}
                  />
                  <span className="truncate">
                    {outItem?.name ?? r.out}
                    {r.amount > 1 ? ` x${r.amount}` : ''}
                  </span>
                  {outItem?.defense ? (
                    <span className="text-[10px] font-bold text-[#9bd9ff] whitespace-nowrap">
                      +{outItem.defense} DEF
                    </span>
                  ) : outItem?.power ? (
                    <span className="text-[10px] font-bold text-[#ffd166] whitespace-nowrap">
                      PWR {outItem.power}
                    </span>
                  ) : null}
                </div>
                <div className="text-[11px] text-[#c7b99f] tabular-nums">
                  {Object.entries(r.cost)
                    .map(([k, v]) => `${v} ${getItemDef(k)?.name ?? k}`)
                    .join(' · ')}
                </div>
              </div>
              <button
                type="button"
                disabled={!canCraft}
                onClick={() => onCraft(r.id)}
                className={`shrink-0 rounded px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                  canCraft
                    ? 'border border-[#f1ca74] bg-[#a96e24] text-[#1a1106] hover:brightness-110 cursor-pointer'
                    : 'border border-[#383129] bg-[#29231d] text-[#84796a] cursor-not-allowed'
                }`}
              >
                {benchLocked ? 'Mesa [B]' : 'Crear'}
              </button>
            </div>
          );
        })}
      </div>
    );

    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Almacén y Taller de Crafteo"
      >
        <div className="w-full max-w-2xl overflow-hidden rounded-xl border-2 border-[#c2a46c]/75 bg-[#1b1814] text-[#f5eedc] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#3a3126] bg-[#15120f] px-5 py-3.5">
            <div>
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-[#ffe29e]">
                <Package className="h-5 w-5 text-[#d9b672]" />
                Almacén y Taller del Reino
              </h2>
              <p className="text-xs text-[#cbbca1] tabular-nums">
                Capacidad: {hud.storageUsed}/{hud.storageCapacity} · Armadura: {hud.buffs.armorLabel} (+{hud.buffs.armorDefenseBonus} DEF) ·{' '}
                <span className={hasBench ? 'text-[#8ad876]' : 'text-[#f6d54a]'}>
                  {hasBench ? 'Mesa de Crafteo lista' : 'Construye Mesa de Crafteo [B] para Hierro y Armaduras'}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Taller"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#443a2e] bg-[#241f19] text-[#efe5cf] hover:bg-[#332b22] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4 max-h-[74vh] overflow-y-auto space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-[#c9b898]">
                  Almacenes y Suministros del Reino
                </span>
                <span className="font-mono text-[#e0d2b8] tabular-nums">
                  {hud.storageUsed} / {hud.storageCapacity} ({storagePct}%)
                </span>
              </div>
              <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#2c251d]">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${storagePct}%`,
                    backgroundColor: storagePct >= 90 ? '#ff7a6b' : '#d9b672',
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {invEntries.length === 0 ? (
                  <span className="text-xs text-[#9c8f7a]">Sin suministros todavía.</span>
                ) : (
                  invEntries.map(([id, qty]) => {
                    const item = getItemDef(id);
                    return (
                      <div
                        key={id}
                        className="flex items-center gap-1.5 rounded border border-[#3d342a] bg-[#241f19] px-2 py-1 text-xs font-semibold"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: item?.color ?? '#c8b896' }}
                        />
                        <span>{item?.name ?? id}</span>
                        <span className="font-mono text-[#ffd166]">x{qty}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#d9b672] mb-2">
                Paso 1 · Materiales Base y Semillas (Madera → Tablones → Palos → Acero)
              </h3>
              {renderRecipeGrid(basicRecipes)}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#ffd166] mb-2">
                Paso 2 · Herramientas y Armas (Madera → Piedra → Hierro → Cristal)
              </h3>
              {renderRecipeGrid(gearRecipes)}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#78e6ff] mb-2">
                Paso 3 · Armaduras del Reino (Protegen al Rey, Guardias y Michis Banana)
              </h3>
              {renderRecipeGrid(armorRecipes)}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8ad876] mb-2">
                Paso 4 · Comida, Vivero y Luz
              </h3>
              {renderRecipeGrid(foodRecipes)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal === 'pause') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-black/68 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Juego en Pausa"
      >
        <div className="w-full max-w-sm rounded-xl border-2 border-[#d4ae66]/75 bg-[#1b1814] p-6 text-center text-[#f5eedc] shadow-2xl">
          <h2 className="font-serif text-2xl font-bold text-[#ffe29e]">Pausa</h2>
          <p className="mt-1 text-xs text-[#cbbca1]">
            Día {hud.day} · {hud.unlockedIds.length}/{hud.totalMichis} Michis · Puntaje {hud.score}
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center gap-2 rounded-lg border border-[#f1ca74] bg-[#b87b2b] px-4 py-2.5 text-sm font-extrabold text-[#1a1106] hover:brightness-110 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Reanudar
            </button>
            <button
              type="button"
              onClick={() => {
                onSave();
                onClose();
              }}
              className="flex items-center justify-center gap-2 rounded-lg border border-[#5a4e3f] bg-[#27221b] px-4 py-2 text-sm font-bold text-[#f3e8ce] hover:bg-[#352e25] cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Guardar Reino
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 rounded-lg border border-[#6e3a34] bg-[#2d1a18] px-4 py-2 text-sm font-bold text-[#ffcdc7] hover:bg-[#3f2320] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Reiniciar Reino
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Reino Caído"
    >
      <div className="w-full max-w-sm rounded-xl border-2 border-[#d96c5a] bg-[#1e1514] p-6 text-center text-[#f7eae5] shadow-2xl">
        <h2 className="font-serif text-2xl font-bold text-[#ff9f8e]">¡El Reino cayó!</h2>
        <p className="mt-2 text-xs text-[#d6bdb5]">
          Resististe hasta el Día {hud.day} con {hud.unlockedIds.length} michis y {hud.score} puntos.
        </p>
        <button
          type="button"
          onClick={onRestart}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-[#f1ca74] bg-[#b87b2b] px-4 py-2.5 text-sm font-extrabold text-[#1a1106] hover:brightness-110 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Volver a Intentar
        </button>
      </div>
    </div>
  );
};
