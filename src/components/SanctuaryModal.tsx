import React, { useState } from 'react';
import { Crown, Lock, Sparkles, Star, X } from 'lucide-react';
import { HudSnapshot } from '../game/gameEngine';
import {
  BANANA_RECRUIT_COST,
  BANANA_SOLDIER_DEF_ID,
  MICHI_JOB_ORDER,
  MICHI_JOBS,
  MICHIS_LIST,
  MichiJob,
  MichiRarity,
  RARITY_LABELS,
  ROLE_LABELS,
} from '../game/michiData';
import { hasItems } from '../game/gameRules';
import { MichiAvatar } from './MichiAvatar';
import { isPhotoCutoutMichi, PHOTO_MICHI_IDS } from '../game/michiCutouts';

interface SanctuaryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSummon: (defId?: string) => void;
  onSwitchHero: (instanceId: string) => void;
  onAssignJob: (instanceId: string, job: MichiJob) => void;
  onTargetSingle: (instanceId: string) => void;
}

export const SanctuaryModal: React.FC<SanctuaryModalProps> = ({
  hud,
  onClose,
  onSummon,
  onSwitchHero,
  onAssignJob,
  onTargetSingle,
}) => {
  const [filter, setFilter] = useState<'all' | 'photo' | MichiRarity>('all');
  const [animateAll, setAnimateAll] = useState(false);

  const filtered = (
    filter === 'all'
      ? [...MICHIS_LIST].sort((a, b) => Number(isPhotoCutoutMichi(b.id)) - Number(isPhotoCutoutMichi(a.id)))
      : filter === 'photo'
        ? MICHIS_LIST.filter((m) => isPhotoCutoutMichi(m.id))
        : MICHIS_LIST.filter((m) => m.rarity === filter)
  );

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/68 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Santuario Rúnico de los 16 Michis"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-[#6fd8ff]/70 bg-[#171c1e] text-[#f5eedc] shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#34484f] bg-[#13191b] px-5 py-3.5">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-[#9befff]">
              <Sparkles className="h-5 w-5 text-[#63d8ff]" />
              Santuario Rúnico — Los {hud.totalMichis} Michis
            </h2>
            <p className="text-xs text-[#b8cbd0]">
              Desbloqueados: {hud.unlockedIds.length}/{hud.totalMichis} · Pack Foto 2D ({PHOTO_MICHI_IDS.length}/{hud.totalMichis}) · Población activa:{' '}
              {hud.michis.length}/{hud.colonyCapacity}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAnimateAll((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                animateAll
                  ? 'border-[#ffe082] bg-[#3b2f19] text-[#fff2c6]'
                  : 'border-[#4a5c62] bg-[#1c2427] text-[#d6e4e8] hover:bg-[#273338]'
              }`}
            >
              {animateAll ? 'Pausar poses' : 'Animar memes'}
            </button>
            <button
              type="button"
              onClick={() => onSummon()}
              className="flex items-center gap-1.5 rounded-lg border border-[#7ce6ff] bg-[#1c4b5e] px-3.5 py-1.5 text-xs font-bold text-[#eafaff] hover:bg-[#25627a] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Invocar Siguiente
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Santuario"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3d4d52] bg-[#1d2528] text-[#d9e5e8] hover:bg-[#2a363b] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Rarity filter strip + resources */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#273439] bg-[#151b1d] px-5 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'photo', 'comun', 'raro', 'epico', 'legendario', 'mitico'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setFilter(r)}
                className={`rounded px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === r
                    ? 'bg-[#2a5464] text-[#ffffff] border border-[#7ce6ff]'
                    : 'bg-[#1e2629] text-[#b9c8cc] border border-transparent hover:border-[#4b6269]'
                }`}
              >
                {r === 'all'
                  ? `Todos (${hud.totalMichis})`
                  : r === 'photo'
                    ? `Foto 2D (${PHOTO_MICHI_IDS.length})`
                    : RARITY_LABELS[r].label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold text-[#e6dcc4] tabular-nums">
            <span>Madera: {hud.inventory.madera ?? 0}</span>
            <span>Piedra: {hud.inventory.piedra ?? 0}</span>
            <span>Fibra: {hud.inventory.fibra ?? 0}</span>
            <span>Mineral: {hud.inventory.mineral ?? 0}</span>
            <span>Gel: {hud.inventory.gel ?? 0}</span>
          </div>
        </div>

        {/* 16-Michi Grid */}
        <div className="grid grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2">
          {filtered.map((def) => {
            const inst = hud.michis.find((m) => m.defId === def.id);
            const unlocked = Boolean(inst);
            const rarityStyle = RARITY_LABELS[def.rarity];
            const canAfford = hasItems(hud.inventory, def.summonCost);
            const hasRoom = hud.michis.length < hud.colonyCapacity;
            const isPhoto = isPhotoCutoutMichi(def.id);

            return (
              <div
                key={def.id}
                className={`flex flex-col justify-between rounded-lg border p-3 transition ${
                  unlocked
                    ? inst?.isHero
                      ? 'border-[#74dcff] bg-[#1b282e]'
                      : 'border-[#3d4d46] bg-[#1d2321]'
                    : 'border-[#2c3335] bg-[#161a1b]/85'
                }`}
              >
                <div className="flex gap-3">
                  <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-lg border border-[#495b60] bg-gradient-to-b from-[#232f2c] to-[#131918]">
                    <MichiAvatar
                      defId={def.id}
                      size={70}
                      animated={animateAll}
                      className={unlocked ? '' : 'opacity-90'}
                    />
                    {!unlocked && (
                      <Lock className="absolute bottom-1 right-1 h-3.5 w-3.5 text-[#a9b8bc]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-bold text-[#fbf3de]">
                        {def.name}
                        {inst && (
                          <span className="ml-1.5 text-xs font-normal text-[#9ec4cc]">
                            “{inst.nickname}”
                          </span>
                        )}
                      </h3>
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: rarityStyle.color }}
                      >
                        {rarityStyle.label}
                      </span>
                      <span aria-hidden="true" className="text-[#6d7c78]">·</span>
                      <span className="text-[11px] font-semibold text-[#a9b7b0]">
                        {ROLE_LABELS[def.role]}
                      </span>
                      {isPhoto && (
                        <>
                          <span aria-hidden="true" className="text-[#6d7c78]">·</span>
                          <span className="text-[11px] font-semibold text-[#ffd166]">
                            Foto 2D
                          </span>
                        </>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-[#dce6e0]">
                      <strong className="text-[#ffd166]">{def.ability.name}</strong> ({def.ability.type}):{' '}
                      {def.ability.desc}
                    </p>
                    <p className="mt-0.5 text-[11px] italic text-[#aebfb9]">
                      Manía: {def.quirk}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#e6c97a]">
                      <Star className="h-3 w-3 shrink-0" />
                      {inst?.secretUnlocked ? `Secreto: ${def.secret}` : 'Secreto por descubrir en partida'}
                    </p>
                  </div>
                </div>

                {/* Actions footer */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                  <div className="text-[11px] font-mono text-[#b7c4be]">
                    HP {def.hp} · ATK {def.damage} · VEL {def.speed}
                  </div>

                  {unlocked && inst ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!inst.isHero && (
                        <>
                          <select
                            aria-label={`Oficio de ${def.name}`}
                            value={inst.job}
                            onChange={(e) =>
                              onAssignJob(inst.instanceId, e.target.value as MichiJob)
                            }
                            className="rounded border border-[#4a5a56] bg-[#141918] px-1.5 py-1 text-[11px] text-[#efe6d0]"
                          >
                            {MICHI_JOB_ORDER.map((job) => (
                              <option key={job} value={job}>
                                {MICHI_JOBS[job].label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              onTargetSingle(inst.instanceId);
                              onClose();
                            }}
                            className="rounded border border-[#d6b36a] bg-[#2f2618] px-2 py-1 text-[11px] font-bold text-[#ffebc2] hover:bg-[#423522] cursor-pointer"
                          >
                            Mandar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSwitchHero(inst.instanceId);
                              onClose();
                            }}
                            className="flex items-center gap-1 rounded border border-[#74dcff] bg-[#193b47] px-2 py-1 text-[11px] font-bold text-[#e6faff] hover:bg-[#235263] cursor-pointer"
                          >
                            <Crown className="h-3 w-3" />
                            Controlar
                          </button>
                          {def.id === BANANA_SOLDIER_DEF_ID && (
                            <button
                              type="button"
                              disabled={!hasRoom || !hasItems(hud.inventory, BANANA_RECRUIT_COST)}
                              onClick={() => onSummon(BANANA_SOLDIER_DEF_ID)}
                              className={`rounded px-2 py-1 text-[11px] font-bold ${
                                hasRoom && hasItems(hud.inventory, BANANA_RECRUIT_COST)
                                  ? 'border border-[#ffe27a] bg-[#9c7118] text-[#1a1106] hover:brightness-110 cursor-pointer'
                                  : 'border border-[#3a4245] bg-[#202628] text-[#7c8a8e] cursor-not-allowed'
                              }`}
                            >
                              +1 Banana
                            </button>
                          )}
                        </>
                      )}
                      {inst.isHero && (
                        <span className="flex items-center gap-1 text-xs font-bold text-[#7ce6ff]">
                          <Crown className="h-3.5 w-3.5" /> Héroe actual
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#d6cbb2]">
                        {Object.entries(def.summonCost)
                          .map(([k, v]) => `${v} ${k}`)
                          .join(' · ')}
                      </span>
                      <button
                        type="button"
                        disabled={!canAfford || !hasRoom}
                        onClick={() => onSummon(def.id)}
                        className={`rounded px-2.5 py-1 text-xs font-bold transition ${
                          canAfford && hasRoom
                            ? 'border border-[#7ce6ff] bg-[#1c5166] text-white hover:bg-[#266b87] cursor-pointer'
                            : 'border border-[#3a4245] bg-[#202628] text-[#7c8a8e] cursor-not-allowed'
                        }`}
                      >
                        {!hasRoom ? 'Sin espacio' : 'Invocar'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
