import React, { useEffect, useState } from 'react';
import {
  Check,
  Crown,
  Hammer,
  Landmark,
  Lock,
  Megaphone,
  Package,
  Shield,
  Sparkles,
  Sprout,
  Swords,
  Trees,
  Utensils,
  Wheat,
  Wrench,
  X,
} from 'lucide-react';
import { ToolTier } from '../game/colonySim';
import { HudSnapshot } from '../game/gameEngine';
import { hasItems } from '../game/gameRules';
import {
  BANANA_RECRUIT_COST,
  BANANA_SOLDIER_DEF_ID,
  KINGDOM_ERA_ORDER,
  KINGDOM_ERAS,
  KingdomEra,
  MICHI_JOB_ORDER,
  MICHI_JOBS,
  MichiJob,
  MichiOrderKind,
} from '../game/michiData';
import { MichiAvatar } from './MichiAvatar';

export type KingPanelTab = 'oficios' | 'ejercito' | 'eras';

interface KingPanelModalProps {
  hud: HudSnapshot;
  initialTab?: KingPanelTab;
  onClose: () => void;
  onAssignJob: (instanceId: string, job: MichiJob) => void;
  onSwitchHero: (instanceId: string) => void;
  onHostFeast: () => void;
  onSoundHorn: () => void;
  onRecruitBanana: (count?: number) => void;
  onCommandBananaArmy: (order: MichiOrderKind) => void;
  onAdvanceEra: () => void;
  onOpenBuild: () => void;
  onOpenCraft: () => void;
  onOpenSanctuary: () => void;
}

const TIER_LABEL: Record<ToolTier, string> = {
  piedra: 'Piedra (Nv.1)',
  lingote: 'Lingote (Nv.2)',
  cristal: 'Cristal (Nv.3)',
};

const TIER_COLOR: Record<ToolTier, string> = {
  piedra: '#c8bfb0',
  lingote: '#ffd166',
  cristal: '#8cf0ff',
};

export const KingPanelModal: React.FC<KingPanelModalProps> = ({
  hud,
  initialTab = 'oficios',
  onClose,
  onAssignJob,
  onSwitchHero,
  onHostFeast,
  onSoundHorn,
  onRecruitBanana,
  onCommandBananaArmy,
  onAdvanceEra,
  onOpenBuild,
  onOpenCraft,
  onOpenSanctuary,
}) => {
  const [tab, setTab] = useState<KingPanelTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const workers = hud.michis.filter((m) => !m.isHero);
  const bananaSoldiers = hud.michis.filter((m) => m.defId === BANANA_SOLDIER_DEF_ID);
  const jobCounts = MICHI_JOB_ORDER.reduce<Record<MichiJob, number>>(
    (acc, job) => {
      acc[job] = workers.filter((m) => m.job === job).length;
      return acc;
    },
    {
      lenador: 0,
      reforestador: 0,
      minero: 0,
      granjero: 0,
      constructor: 0,
      guardia: 0,
    }
  );

  const feastFoodCount =
    (hud.inventory.pan ?? 0) +
    (hud.inventory.hierba_gatera ?? 0) +
    (hud.inventory.bayas ?? 0);

  const moraleColor =
    hud.morale >= 75 ? '#86efac' : hud.morale >= 45 ? '#fcd34d' : '#fca5a5';
  const workBonusPct = Math.round((hud.buffs.moraleWorkMultiplier - 1) * 100);
  const combatBonusPct = Math.round((hud.buffs.moraleCombatMultiplier - 1) * 100);

  const canRecruitOne =
    hud.michis.length < hud.colonyCapacity && hasItems(hud.inventory, BANANA_RECRUIT_COST);
  const canRecruitThree =
    hud.michis.length + 3 <= hud.colonyCapacity &&
    hasItems(hud.inventory, {
      madera: (BANANA_RECRUIT_COST.madera ?? 0) * 3,
      pan: (BANANA_RECRUIT_COST.pan ?? 0) * 3,
    });

  const nextEraNum = hud.era < 4 ? ((hud.era + 1) as KingdomEra) : null;
  const nextEraDef = nextEraNum ? KINGDOM_ERAS[nextEraNum] : null;
  const canAdvanceEra = nextEraDef ? hasItems(hud.inventory, nextEraDef.upgradeCost) : false;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Consejo del Rey"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-2 border-[#e0b85c]/80 bg-[#1b1713] text-[#f5eedc] shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3f3324] bg-[#14110e] px-5 py-3.5">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-[#ffe294]">
              <Crown className="h-5 w-5 text-[#ffd166]" />
              Consejo del Rey — Era {hud.eraRoman}
            </h2>
            <p className="text-xs text-[#cbbca1]">
              {hud.castleName} · {hud.eraName} · Población {hud.michis.length}/{hud.colonyCapacity}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSanctuary}
              className="flex items-center gap-1.5 rounded-lg border border-[#6fd8ff]/65 bg-[#162229] px-3 py-1.5 text-xs font-bold text-[#dff7ff] hover:bg-[#1f323d] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#7ce6ff]" />
              Santuario ({hud.unlockedIds.length}/{hud.totalMichis})
            </button>
            <button
              type="button"
              onClick={() => {
                onSoundHorn();
                onClose();
              }}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                hud.hornRallied
                  ? 'border-[#ffe082] bg-[#594018] text-[#fff6d6]'
                  : 'border-[#c99b52] bg-[#2a2218] text-[#f6e4bc] hover:bg-[#3a2f21]'
              }`}
            >
              <Megaphone className="h-3.5 w-3.5 text-[#ffd166]" />
              {hud.hornRallied ? 'Soltar Manada (R)' : 'Reunir Manada (R)'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Consejo del Rey"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#443a2e] bg-[#241f19] text-[#efe5cf] hover:bg-[#332b22] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Clean 3-Tab Segmented Switcher */}
        <div className="flex items-center gap-2 border-b border-[#342b20] bg-[#161310] px-5 py-2.5">
          {(
            [
              { id: 'oficios', label: 'Oficios y Reino', icon: Trees },
              {
                id: 'ejercito',
                label: `Ejército Banana (${hud.bananaSoldiersCount})`,
                icon: Swords,
              },
              {
                id: 'eras',
                label: `Eras y Castillo (Era ${hud.eraRoman}/IV)`,
                icon: Landmark,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#f1ca74] bg-[#362916] text-[#fff3d1]'
                    : 'border-transparent bg-[#211c17] text-[#c7b99f] hover:border-[#4b3e2e] hover:text-[#f5eedc]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'oficios' && (
            <>
              {/* 3-Column Kingdom Status Strip */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {/* Morale & Feast Card */}
                <div className="flex flex-col justify-between rounded-lg border border-[#3f3428] bg-[#231e18] p-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#d9c8a9]">Moral del Reino</span>
                      <span
                        className="text-xs font-extrabold tabular-nums"
                        style={{ color: moraleColor }}
                      >
                        {hud.morale}% · {hud.buffs.moraleLabel}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#13100d] border border-[#3a3126]">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${Math.max(0, Math.min(100, hud.morale))}%`,
                          backgroundColor: moraleColor,
                        }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-[#cfc2ab] tabular-nums">
                      Trabajo {workBonusPct >= 0 ? `+${workBonusPct}%` : `${workBonusPct}%`} · Combate{' '}
                      {combatBonusPct >= 0 ? `+${combatBonusPct}%` : `${combatBonusPct}%`}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#b4a58d] tabular-nums">
                      Pan {hud.inventory.pan ?? 0} · Hierba gatera {hud.inventory.hierba_gatera ?? 0} · Bayas{' '}
                      {hud.inventory.bayas ?? 0}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={feastFoodCount <= 0}
                    onClick={onHostFeast}
                    className={`mt-3 flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                      feastFoodCount > 0
                        ? 'border border-[#f1ca74] bg-[#a96e24] text-[#1a1106] hover:brightness-110 cursor-pointer'
                        : 'border border-[#3a332a] bg-[#2b241d] text-[#857a6b] cursor-not-allowed'
                    }`}
                  >
                    <Utensils className="h-3.5 w-3.5" />
                    Servir Festín Real ({feastFoodCount})
                  </button>
                </div>

                {/* Colony Tool Tiers Card */}
                <div className="flex flex-col justify-between rounded-lg border border-[#3f3428] bg-[#231e18] p-3">
                  <div>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#d9c8a9]">
                      <Wrench className="h-3.5 w-3.5 text-[#ffd166]" />
                      Equipo del Reino
                    </span>
                    <div className="mt-2 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#c9bba2]">Hachas (Leña)</span>
                        <span className="font-bold" style={{ color: TIER_COLOR[hud.buffs.axeTier] }}>
                          {TIER_LABEL[hud.buffs.axeTier]}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#c9bba2]">Picos (Minería)</span>
                        <span
                          className="font-bold"
                          style={{ color: TIER_COLOR[hud.buffs.pickaxeTier] }}
                        >
                          {TIER_LABEL[hud.buffs.pickaxeTier]}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#c9bba2]">Armas (Guardia)</span>
                        <span
                          className="font-bold"
                          style={{ color: TIER_COLOR[hud.buffs.weaponTier] }}
                        >
                          {(hud.inventory.canon_mano ?? 0) > 0
                            ? 'Cañón Chispa'
                            : TIER_LABEL[hud.buffs.weaponTier]}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#c9bba2]">Azada Agrícola</span>
                        <span
                          className={`font-bold ${hud.buffs.hasHoe ? 'text-[#86efac]' : 'text-[#9b8e78]'}`}
                        >
                          {hud.buffs.hasHoe ? 'Activa (+25%)' : 'Sin forjar'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCraft}
                    className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-[#5a4e3f] bg-[#2d261e] px-3 py-1.5 text-xs font-bold text-[#f3e8ce] hover:bg-[#3b3227] cursor-pointer"
                  >
                    <Package className="h-3.5 w-3.5 text-[#d9b672]" />
                    Abrir Taller (C)
                  </button>
                </div>

                {/* Ecosystem & Food Chain Card */}
                <div className="flex flex-col justify-between rounded-lg border border-[#3f3428] bg-[#231e18] p-3">
                  <div>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#d9c8a9]">
                      <Wheat className="h-3.5 w-3.5 text-[#f2c94c]" />
                      Ecosistema e Industria
                    </span>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs tabular-nums">
                      <div className="rounded border border-[#362e24] bg-[#1a1612] px-2 py-1">
                        <span className="text-[#b8a88e]">Parcelas</span>
                        <div className="font-bold text-[#f2c94c]">{hud.farmPlotsCount}</div>
                      </div>
                      <div className="rounded border border-[#362e24] bg-[#1a1612] px-2 py-1">
                        <span className="text-[#b8a88e]">Molinos / Pan</span>
                        <div className="font-bold text-[#f5a962]">
                          {hud.windmillsCount} / {hud.bakeriesCount}
                        </div>
                      </div>
                      <div className="rounded border border-[#362e24] bg-[#1a1612] px-2 py-1">
                        <span className="text-[#b8a88e]">Brotes vivos</span>
                        <div className="font-bold text-[#79d96b]">{hud.saplingsCount}</div>
                      </div>
                      <div className="rounded border border-[#362e24] bg-[#1a1612] px-2 py-1">
                        <span className="text-[#b8a88e]">Cuarteles</span>
                        <div className="font-bold text-[#f6d54a]">{hud.barracksCount}</div>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenBuild}
                    className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-[#5a4e3f] bg-[#2d261e] px-3 py-1.5 text-xs font-bold text-[#f3e8ce] hover:bg-[#3b3227] cursor-pointer"
                  >
                    <Hammer className="h-3.5 w-3.5 text-[#ffd166]" />
                    Abrir Planos (B)
                  </button>
                </div>
              </div>

              {/* Job Balance Counters */}
              <div className="rounded-lg border border-[#393025] bg-[#161310] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#d9c8a9]">
                    Distribución de Oficios · {workers.length} súbditos activos
                  </h3>
                  <span className="text-[11px] text-[#b4a58d] tabular-nums">
                    Trigo {hud.inventory.trigo ?? 0} · Harina {hud.inventory.harina ?? 0} · Brotes{' '}
                    {hud.inventory.brote ?? 0} · Engranajes {hud.inventory.engranaje ?? 0}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
                  {MICHI_JOB_ORDER.map((job) => {
                    const meta = MICHI_JOBS[job];
                    return (
                      <div
                        key={job}
                        title={meta.desc}
                        className="flex items-center justify-between rounded border border-[#322a21] bg-[#211c17] px-2.5 py-1.5"
                      >
                        <span className="truncate text-xs font-semibold" style={{ color: meta.color }}>
                          {meta.label}
                        </span>
                        <span className="ml-1 font-mono text-xs font-bold text-[#ffe29e] tabular-nums">
                          {jobCounts[job]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Michi Roster with 1-Click Job Assignment */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-[#d9c8a9] tabular-nums">
                  Ciudadanos del Reino ({hud.michis.length}/{hud.colonyCapacity})
                </h3>
                <div className="grid grid-cols-1 gap-2.5">
                  {hud.michis.map((m) => {
                    const jobMeta = MICHI_JOBS[m.job];
                    return (
                      <div
                        key={m.instanceId}
                        className={`flex flex-col gap-2.5 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${
                          m.isHero
                            ? 'border-[#ffd166]/80 bg-[#2a2216]'
                            : 'border-[#3a3126] bg-[#211c17]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#4a3e30] bg-[#161310]">
                            <MichiAvatar defId={m.defId} size={42} />
                            {m.isHero && (
                              <Crown className="absolute -top-1.5 -right-1.5 h-4 w-4 text-[#ffd166] drop-shadow" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-sm">
                              <span className="font-bold text-[#fbf2dc]">{m.name}</span>
                              <span className="text-xs text-[#b8a88e]">“{m.nickname}”</span>
                              <span aria-hidden="true" className="text-[#665b4c]">
                                ·
                              </span>
                              <span
                                className="text-xs font-bold"
                                style={{ color: m.isHero ? '#ffd166' : jobMeta.color }}
                              >
                                {m.isHero ? 'Rey Actual' : jobMeta.label}
                              </span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#cbbca1] tabular-nums">
                              <span>
                                HP {Math.ceil(m.hp)}/{m.maxHp}
                              </span>
                              <span>·</span>
                              <span className="flex items-center gap-1">
                                <Sprout className="h-3 w-3 text-[#8ad876]" />
                                {m.taskLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        {m.isHero ? (
                          <div className="text-xs text-[#e5cfa0]">
                            Usá WASD, Clic, E, Q y Trompeta (R) para liderar.
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {MICHI_JOB_ORDER.map((job) => {
                              const meta = MICHI_JOBS[job];
                              const active = m.job === job;
                              return (
                                <button
                                  key={job}
                                  type="button"
                                  title={meta.desc}
                                  onClick={() => onAssignJob(m.instanceId, job)}
                                  className={`rounded border px-2 py-1 text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                                    active
                                      ? 'bg-[#362c1e] text-[#fff6dc]'
                                      : 'border-[#453a2d] bg-[#181411] text-[#c7b99f] hover:border-[#b99b6b]'
                                  }`}
                                  style={
                                    active
                                      ? { borderColor: meta.color, color: meta.color }
                                      : undefined
                                  }
                                >
                                  {meta.label}
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => {
                                onSwitchHero(m.instanceId);
                                onClose();
                              }}
                              title="Transferir la Corona y controlar a este Michi"
                              className="ml-1 flex items-center gap-1 rounded border border-[#ffd166]/65 bg-[#362915] px-2 py-1 text-[11px] font-bold text-[#ffe6a3] hover:bg-[#4a381d] cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Crown className="h-3 w-3" />
                              Coronar
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'ejercito' && (
            <div className="space-y-4">
              {/* Heroic Banana Army Recruitment Banner */}
              <div className="flex flex-col gap-4 rounded-xl border border-[#e0b85c]/60 bg-[#231d14] p-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-[#f6d54a]/60 bg-[#17130d]">
                    <MichiAvatar defId={BANANA_SOLDIER_DEF_ID} size={68} animated />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-[#ffe57f]">
                      Ejército Mayoritario: Michi Banana
                    </h3>
                    <p className="mt-0.5 text-xs text-[#d6c8ad]">
                      Reclutá todos los soldados Michi Banana que permita tu población. Con 3 o más en pie activan{' '}
                      <strong className="text-[#ffe57f]">Formación Banana (+25% daño)</strong>.
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#e5d8be] tabular-nums">
                      <span>Soldados activos: {hud.bananaSoldiersCount}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Formación: {hud.buffs.bananaFormationActive ? 'Activa (+25% ATK)' : 'Faltan ' + Math.max(0, 3 - hud.bananaSoldiersCount)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Armadura Banana: {hud.buffs.hasBananaArmor ? 'Equipada (+35 HP, +4 ATK)' : 'Forjar en Taller (C)'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!canRecruitOne}
                    onClick={() => onRecruitBanana(1)}
                    className={`rounded-lg px-4 py-2 text-xs font-extrabold transition whitespace-nowrap ${
                      canRecruitOne
                        ? 'border border-[#ffe27a] bg-[#c9921e] text-[#1a1106] hover:brightness-110 cursor-pointer'
                        : 'border border-[#3d342a] bg-[#2a231c] text-[#857a6b] cursor-not-allowed'
                    }`}
                  >
                    Reclutar 1 Michi Banana (4 madera · 1 pan)
                  </button>
                  <button
                    type="button"
                    disabled={!canRecruitThree}
                    onClick={() => onRecruitBanana(3)}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition whitespace-nowrap ${
                      canRecruitThree
                        ? 'border border-[#d4ae66] bg-[#362916] text-[#fff1c7] hover:bg-[#49371d] cursor-pointer'
                        : 'border border-[#3d342a] bg-[#241e18] text-[#7c7163] cursor-not-allowed'
                    }`}
                  >
                    Reclutar Pelotón x3 (12 madera · 3 pan)
                  </button>
                </div>
              </div>

              {/* Tactical Banana Army Commands */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#3a3126] bg-[#17130f] px-4 py-3">
                <span className="text-xs font-bold text-[#e5d8be]">
                  Órdenes rápidas al Batallón Banana
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onCommandBananaArmy('follow');
                      onClose();
                    }}
                    className="rounded-lg border border-[#74dcff]/65 bg-[#19303b] px-3 py-1.5 text-xs font-bold text-[#e6f9ff] hover:bg-[#224352] cursor-pointer whitespace-nowrap"
                  >
                    Seguir al Rey
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCommandBananaArmy('defend');
                      onClose();
                    }}
                    className="rounded-lg border border-[#ff927a]/65 bg-[#3b1f1b] px-3 py-1.5 text-xs font-bold text-[#ffe5df] hover:bg-[#4e2923] cursor-pointer whitespace-nowrap"
                  >
                    Defender Frontera
                  </button>
                  <button
                    type="button"
                    onClick={onOpenBuild}
                    className="rounded-lg border border-[#5a4e3f] bg-[#2a231b] px-3 py-1.5 text-xs font-bold text-[#f3e8ce] hover:bg-[#382f24] cursor-pointer whitespace-nowrap"
                  >
                    Construir Cuartel (+4 cap.)
                  </button>
                </div>
              </div>

              {/* Banana Soldiers Roster */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-[#d9c8a9] tabular-nums">
                  Filas del Batallón Banana ({bananaSoldiers.length})
                </h4>
                {bananaSoldiers.length === 0 ? (
                  <p className="rounded-lg border border-[#342c22] bg-[#1c1814] p-4 text-xs text-[#b4a58d]">
                    Aún no hay Michis Banana activos. Reclutá el primero arriba o presioná E junto al Cuartel Banana.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {bananaSoldiers.map((b) => (
                      <div
                        key={b.instanceId}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#3e3424] bg-[#221d16] p-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MichiAvatar defId={b.defId} size={38} />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[#fff1bf]">
                              {b.nickname}
                            </div>
                            <div className="text-[11px] text-[#cbbca1] tabular-nums">
                              HP {b.hp}/{b.maxHp} · {b.taskLabel}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSwitchHero(b.instanceId);
                            onClose();
                          }}
                          className="flex items-center gap-1 rounded border border-[#f6d54a]/60 bg-[#362b14] px-2 py-1 text-[11px] font-bold text-[#ffe999] hover:bg-[#493a1b] cursor-pointer shrink-0"
                        >
                          <Crown className="h-3 w-3" />
                          Controlar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'eras' && (
            <div className="space-y-4">
              {/* Next Era Upgrade Focal Card */}
              <div className="rounded-xl border border-[#e0b85c]/70 bg-[#231d15] p-4">
                {nextEraDef ? (
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="text-xs font-bold text-[#e5cfa0]">
                        Siguiente Evolución del Castillo Real
                      </div>
                      <h3 className="mt-0.5 font-serif text-xl font-bold" style={{ color: nextEraDef.color }}>
                        Era {nextEraDef.roman}: {nextEraDef.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#d6c8ad]">{nextEraDef.tagline}</p>

                      {/* Resource requirement checklist */}
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs tabular-nums">
                        {Object.entries(nextEraDef.upgradeCost).map(([itemId, req]) => {
                          const have = hud.inventory[itemId] ?? 0;
                          const met = have >= req;
                          return (
                            <span
                              key={itemId}
                              className={`font-semibold ${met ? 'text-[#86efac]' : 'text-[#fca5a5]'}`}
                            >
                              {itemId}: {have}/{req}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAdvanceEra}
                      onClick={onAdvanceEra}
                      className={`flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-xs font-extrabold transition whitespace-nowrap shrink-0 ${
                        canAdvanceEra
                          ? 'border border-[#ffe28a] bg-[#c98d24] text-[#1a1106] hover:brightness-110 cursor-pointer'
                          : 'border border-[#3d342a] bg-[#2a231c] text-[#857a6b] cursor-not-allowed'
                      }`}
                    >
                      <Landmark className="h-4 w-4" />
                      Ascender a Era {nextEraDef.roman}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-xl font-bold text-[#78e6ff]">
                        ¡Era IV Imperial Alcanzada — Fortaleza Blindada!
                      </h3>
                      <p className="mt-1 text-xs text-[#cfe8ee]">
                        Tu Castillo dispara defensas automáticas y tu Fábrica de Tanques ya está lista para desplegar tanques Michi en la Fase 3.
                      </p>
                    </div>
                    <Shield className="h-8 w-8 text-[#78e6ff] shrink-0" />
                  </div>
                )}
              </div>

              {/* 4-Era Tech Roadmap Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {KINGDOM_ERA_ORDER.map((eraNum) => {
                  const def = KINGDOM_ERAS[eraNum];
                  const unlocked = hud.era >= eraNum;
                  const isCurrent = hud.era === eraNum;
                  return (
                    <div
                      key={eraNum}
                      className={`rounded-lg border p-3.5 ${
                        isCurrent
                          ? 'border-[#f1ca74] bg-[#292116]'
                          : unlocked
                            ? 'border-[#4a5a44] bg-[#1e221b]'
                            : 'border-[#332c24] bg-[#191613]/85'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-serif text-base font-bold"
                            style={{ color: unlocked ? def.color : '#8b8070' }}
                          >
                            Era {def.roman}
                          </span>
                          <span className="text-sm font-bold text-[#fbf2dc]">{def.name}</span>
                        </div>
                        {unlocked ? (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-[#86efac]">
                            <Check className="h-3.5 w-3.5" />
                            {isCurrent ? 'Actual' : 'Superada'}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[11px] font-semibold text-[#9a8e7c]">
                            <Lock className="h-3 w-3" />
                            Bloqueada
                          </span>
                        )}
                      </div>

                      <div className="mt-1 text-xs text-[#cbbca1]">
                        Castillo: <strong className="text-[#f5e7c4]">{def.castleName}</strong>
                        {def.popBonus > 0 && ` · +${def.popBonus} población`}
                        {def.armyDamageBonusPct > 0 && ` · +${def.armyDamageBonusPct}% daño`}
                      </div>

                      <ul className="mt-2.5 space-y-1 border-t border-white/10 pt-2 text-xs text-[#dcd0b8]">
                        {def.unlocks.map((u) => (
                          <li key={u}>• {u}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
