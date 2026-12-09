import React from 'react';
import { Shield, Sparkles, Wrench, X } from 'lucide-react';
import { getItemDef } from '../game/gameData';
import { HudSnapshot } from '../game/gameEngine';
import { hasItems } from '../game/gameRules';
import { TANK_BLUEPRINT_ORDER, TANK_BLUEPRINTS, TankKind } from '../game/michiData';
import { getItemTierStyle, ItemIcon } from './GameArtIcons';

interface TankHangarModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onAssemble: (kind: TankKind) => void;
  onOpenCraft: () => void;
}

const TankIllustration: React.FC<{ kind: TankKind }> = ({ kind }) => {
  const isHeavy = kind === 'michi_tanque';
  const hull = isHeavy ? '#5d7388' : '#f2c744';
  const hullLight = isHeavy ? '#86a0b8' : '#ffe37a';
  const hullDark = isHeavy ? '#394857' : '#b88b1c';
  const accent = isHeavy ? '#78e6ff' : '#ff9f43';

  return (
    <svg width="88" height="64" viewBox="0 0 88 64" fill="none" aria-hidden="true">
      {/* Treads */}
      <rect x="10" y="10" width="60" height="10" rx="4" fill="#2e333a" stroke="#141619" strokeWidth="2" />
      <rect x="10" y="44" width="60" height="10" rx="4" fill="#2e333a" stroke="#141619" strokeWidth="2" />
      {[16, 26, 36, 46, 56].map((x) => (
        <g key={x}>
          <rect x={x} y="12" width="4" height="6" rx="1" fill="#525b66" />
          <rect x={x} y="46" width="4" height="6" rx="1" fill="#525b66" />
        </g>
      ))}
      {/* Armored Hull */}
      <rect x="14" y="17" width="52" height="30" rx="5" fill={hull} stroke="#191f26" strokeWidth="2" />
      <rect x="18" y="21" width="44" height="7" rx="2" fill={hullLight} opacity="0.65" />
      <rect x="16" y="40" width="48" height="5" rx="2" fill={hullDark} opacity="0.7" />
      {/* Cannon Barrel */}
      <rect x="48" y="28" width="34" height="8" rx="3" fill="#3a434d" stroke="#141619" strokeWidth="2" />
      <rect x="76" y="26.5" width="7" height="11" rx="2" fill="#262c33" stroke="#141619" strokeWidth="1.6" />
      {/* Rotating Turret */}
      <rect x="26" y="21" width="26" height="22" rx="6" fill={hullLight} stroke="#191f26" strokeWidth="2" />
      {/* Cute Michi Commander Ears on Hatch */}
      <circle cx="38" cy="32" r="6" fill="#2d343d" stroke="#141619" strokeWidth="1.5" />
      <polygon points="34,29 36,24 38,28" fill={accent} stroke="#141619" strokeWidth="1.1" />
      <polygon points="42,29 40,24 38,28" fill={accent} stroke="#141619" strokeWidth="1.1" />
      {/* Headlight glow */}
      <circle cx="64" cy="23" r="2.2" fill="#fff2a6" />
      <circle cx="64" cy="41" r="2.2" fill="#fff2a6" />
    </svg>
  );
};

export const TankHangarModal: React.FC<TankHangarModalProps> = ({
  hud,
  onClose,
  onAssemble,
  onOpenCraft,
}) => {
  const ammoCount = hud.inventory.municion_tanque ?? 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Hangar de Tanques Michi"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-[#78c6e0] bg-[#171d24] text-[#eef4fa] shadow-[0_24px_65px_rgba(0,0,0,0.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#324354] bg-gradient-to-r from-[#1f2a36] via-[#1a232d] to-[#151b22] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#78e6ff]/60 bg-[#213545] text-[#78e6ff]">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold text-[#dff6ff]">
                Hangar de Tanques Michi
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#a9c2d6] tabular-nums">
                <span>Tanques activos: {hud.tanksCount}</span>
                <span aria-hidden="true">·</span>
                <span>Proyectiles recargados: {ammoCount}</span>
                <span aria-hidden="true">·</span>
                <span>Pulsa E junto a un tanque para manejarlo</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCraft}
              className="flex items-center gap-1.5 rounded-lg border border-[#b98c4e] bg-[#362717] px-3 py-1.5 text-xs font-bold text-[#ffe5a3] hover:bg-[#49341d] cursor-pointer whitespace-nowrap"
            >
              <Wrench className="h-3.5 w-3.5" />
              Fabricar Piezas
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Hangar"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3a4b5c] bg-[#1e2730] text-[#b8cbd9] hover:border-[#78e6ff] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: 2 Tank Assembly Cards */}
        <div className="grid grid-cols-1 gap-4 overflow-y-auto p-4 sm:grid-cols-2">
          {TANK_BLUEPRINT_ORDER.map((kind) => {
            const bp = TANK_BLUEPRINTS[kind];
            const canBuild = hasItems(hud.inventory, bp.cost);
            const partsEntries = Object.entries(bp.cost);
            const readyParts = partsEntries.filter(([id, need]) => (hud.inventory[id] ?? 0) >= need).length;

            return (
              <div
                key={kind}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#374a5e] bg-[#1d2630] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-base font-bold" style={{ color: bp.accent }}>
                      {bp.name}
                    </h3>
                    <span className="text-[11px] font-bold text-[#9bb8cc] tabular-nums">
                      {readyParts}/{partsEntries.length} piezas
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-snug text-[#bdd0de]">{bp.tagline}</p>

                  {/* Visual Tank Preview */}
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-[#2d3d4d] bg-[#141b22] px-3 py-2.5">
                    <TankIllustration kind={kind} />
                    <div className="space-y-1 text-right text-[11px] tabular-nums">
                      <div className="font-bold text-[#8ef0a8]">Blindaje {bp.maxHp} HP</div>
                      <div className="font-bold text-[#ffd166]">Cañón {bp.cannonDamage} DMG</div>
                      <div className="font-bold text-[#ff9f66]">Embiste {bp.ramDamage} DMG</div>
                      <div className="text-[#9bb8cc]">Vel {bp.speed}</div>
                    </div>
                  </div>

                  {/* 4-Part Assembly Checklist */}
                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    {partsEntries.map(([itemId, need]) => {
                      const have = hud.inventory[itemId] ?? 0;
                      const ok = have >= need;
                      const def = getItemDef(itemId);
                      const tier = getItemTierStyle(itemId);
                      return (
                        <div
                          key={itemId}
                          style={{ borderColor: ok ? '#4a7a48' : tier.border }}
                          className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${
                            ok ? 'bg-[#19291a]' : 'bg-[#151c24]'
                          }`}
                        >
                          <ItemIcon itemId={itemId} size={22} />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11px] font-bold text-[#eef4fa]">
                              {def?.short ?? def?.name ?? itemId}
                            </div>
                            <div
                              className={`text-[10px] font-extrabold tabular-nums ${
                                ok ? 'text-[#9ee88e]' : 'text-[#ffa391]'
                              }`}
                            >
                              {have}/{need}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canBuild}
                  onClick={() => {
                    onAssemble(kind);
                    onClose();
                  }}
                  className={`mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition whitespace-nowrap ${
                    canBuild
                      ? 'border border-[#ffe28a] bg-gradient-to-r from-[#d4922a] to-[#e6b345] text-[#1a1106] hover:brightness-110 cursor-pointer'
                      : 'border border-[#334252] bg-[#242e38] text-[#7c92a6] cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  {canBuild ? `Ensamblar y Desplegar ${bp.name}` : 'Faltan piezas del taller'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer tip */}
        <div className="border-t border-[#2b3b4a] bg-[#13181e] px-4 py-2 text-[11px] text-[#9eb6c9]">
          Controles del Tanque: <strong className="text-[#eef4fa]">WASD</strong> conduce ·{' '}
          <strong className="text-[#eef4fa]">Clic izquierdo</strong> dispara cañón (+35% daño con Proyectiles) ·{' '}
          <strong className="text-[#eef4fa]">Q</strong> Embestida Blindada ·{' '}
          <strong className="text-[#eef4fa]">E</strong> subir/bajar · Repara con Llave Inglesa o Taller Mecánico.
        </div>
      </div>
    </div>
  );
};
