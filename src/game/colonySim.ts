import {
  BANANA_CALLSIGNS,
  BANANA_RECRUIT_COST,
  BANANA_SOLDIER_DEF_ID,
  getMichiDef,
  KINGDOM_ERAS,
  KingdomEra,
  KingdomStructureInstance,
  MICHI_JOBS,
  MICHIS_LIST,
  MichiInstance,
  MichiJob,
  MichiOrderKind,
  MichiSquad,
  PERSONAL_NICKNAMES,
} from './michiData';
import { hasItems, spendItemsFromInventory } from './gameRules';
import { ResourceInstance } from './worldGen';
import { isOreOrRockKind, isTreeKind } from './worldArt';

export type CommandTarget =
  | { scope: 'all' }
  | { scope: 'squad'; squad: MichiSquad }
  | { scope: 'single'; instanceId: string };

export interface ColonyEnemyRef {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
  stunTimer: number;
  confusedTimer: number;
  terrifiedTimer: number;
  hesitateTimer: number;
  vx: number;
  vy: number;
}

export interface ColonyState {
  michis: MichiInstance[];
  unlockedIds: string[];
  heroInstanceId: string;
  selectedTarget: CommandTarget;
  nextInstanceNum: number;
  globalOrderMarker: { kind: MichiOrderKind; x: number; y: number; timer: number } | null;
}

export type ToolTier = 'piedra' | 'lingote' | 'cristal';
export type EquippedToolTier = 'ninguna' | 'madera' | 'piedra' | 'bronce' | 'lingote' | 'cristal';
export type ArmorTier = 'ninguna' | 'cuero' | 'bronce' | 'hierro' | 'oro' | 'cristal' | 'blindada';
export type HoeTier = 'ninguna' | 'madera' | 'piedra' | 'lingote';

export interface KingdomBuffs {
  gatherMultiplier: number;
  furnaceMultiplier: number;
  machineSpeedMultiplier: number;
  visionBonus: number;
  enemyAccuracyPenalty: number;
  musicianComboActive: boolean;
  axeTier: ToolTier;
  pickaxeTier: ToolTier;
  weaponTier: ToolTier;
  axeMaterial: EquippedToolTier;
  pickaxeMaterial: EquippedToolTier;
  weaponMaterial: EquippedToolTier;
  hasAxe: boolean;
  hasPickaxe: boolean;
  hasWeapon: boolean;
  hoeTier: HoeTier;
  hasHoe: boolean;
  armorTier: ArmorTier;
  armorDefenseBonus: number;
  armorLabel: string;
  hasCraftingBench: boolean;
  hasGranary: boolean;
  hasWarehouse: boolean;
  hasArmory: boolean;
  hasApothecary: boolean;
  hasSmithy: boolean;
  axePowerBonus: number;
  pickaxePowerBonus: number;
  weaponDamageBonus: number;
  moraleWorkMultiplier: number;
  moraleCombatMultiplier: number;
  moraleLabel: string;
  era: KingdomEra;
  eraGatherMultiplier: number;
  eraArmyDamageMultiplier: number;
  bananaSoldiersCount: number;
  bananaFormationActive: boolean;
  hasBananaArmor: boolean;
  hasTankFactory: boolean;
}

export interface ColonyEvent {
  type:
    | 'gather_loot'
    | 'deposit_loot'
    | 'structure_built'
    | 'repair_structure'
    | 'plant_sapling'
    | 'plant_crop'
    | 'harvest_crop'
    | 'enemy_hit'
    | 'heal_ally'
    | 'ability_fx'
    | 'secret_unlocked'
    | 'quarterly_bonus'
    | 'pet_heart';
  x: number;
  y: number;
  michiId: string;
  item?: string;
  amount?: number;
  bonusItem?: string;
  bonusAmount?: number;
  carried?: boolean;
  structureId?: string;
  text?: string;
  color?: string;
  radius?: number;
  enemyId?: number;
  damage?: number;
}

export interface ColonyWorldContext {
  heroX: number;
  heroY: number;
  campfireX: number;
  campfireY: number;
  resources: ResourceInstance[];
  structures: KingdomStructureInstance[];
  enemies: ColonyEnemyRef[];
  getResourceLoot: (kind: string) => { item: string; amount: number } | undefined;
  isWalkable: (x: number, y: number, allowWaterBridge?: boolean) => boolean;
  inventory?: Record<string, number>;
  morale?: number;
  saplingsCount?: number;
  era?: KingdomEra;
}

export function createMichiInstance(
  defId: string,
  instanceNum: number,
  x: number,
  y: number
): MichiInstance {
  const def = getMichiDef(defId) ?? MICHIS_LIST[0];
  const nickname = PERSONAL_NICKNAMES[(instanceNum - 1) % PERSONAL_NICKNAMES.length];
  return {
    instanceId: `michi_${instanceNum}`,
    defId: def.id,
    nickname,
    squad: def.defaultSquad,
    job: def.defaultJob,
    x,
    y,
    vx: 0,
    vy: 0,
    facingX: 0,
    facingY: 1,
    hp: def.hp,
    maxHp: def.hp,
    defenseBonus: 0,
    order: { kind: 'auto' },
    taskLabel: 'Autónomo',
    state: 'idle',
    abilityCd: 1.5,
    abilityActiveTimer: 0,
    attackCd: 0,
    quirkTimer: 7 + ((instanceNum * 3.7) % 8),
    quirkDuration: 0,
    bubbleText: '',
    bubbleTimer: 0,
    petCount: 0,
    snacksGiven: 0,
    tasksCompleted: 0,
    flyStraightTimer: 0,
    giantTimer: 0,
    floppaModeTimer: 0,
    breadLostTimer: 0,
    secretUnlocked: false,
    hitFlash: 0,
    animPhase: instanceNum * 1.1,
  };
}

export function createStarterColony(campfireX = 0, campfireY = -28): ColonyState {
  // 6 photorealistic 2D cutout meme starters framed cleanly around the kingdom clearing!
  const hero = createMichiInstance('giro', 1, campfireX, campfireY + 46);
  const tank = createMichiInstance('refunfunio', 2, campfireX - 78, campfireY + 12);
  const office = createMichiInstance('licenciado_miau', 3, campfireX - 42, campfireY + 56);
  const baker = createMichiInstance('panadero', 4, campfireX + 74, campfireY - 12);
  const nerd = createMichiInstance('eh', 5, campfireX + 46, campfireY + 50);
  const screamer = createMichiInstance('chillido', 6, campfireX + 18, campfireY - 26);

  // Hero starts with Oiiaiooo ability ready immediately!
  hero.abilityCd = 0;

  // Balanced squads & specialized starter jobs across the 6 starters
  office.squad = 'recolectores';
  office.job = 'lenador';
  baker.squad = 'recolectores';
  baker.job = 'granjero';
  nerd.squad = 'constructores';
  nerd.job = 'constructor';
  screamer.squad = 'constructores';
  screamer.job = 'reforestador';
  tank.squad = 'guardia';
  tank.job = 'guardia';

  // Staggered opening meme lines so bubbles never pile up on top of each other
  office.bubbleText = '☕ reunión a las 5';
  office.bubbleTimer = 3.8;
  screamer.bubbleText = '¡MIAAAAUUU!!';
  screamer.bubbleTimer = 3.2;

  tank.quirkTimer = 3.5;
  nerd.quirkTimer = 6.2;
  baker.quirkTimer = 9.0;
  office.quirkTimer = 11.5;
  screamer.quirkTimer = 14.0;

  return {
    michis: [hero, tank, baker, office, nerd, screamer],
    unlockedIds: ['giro', 'refunfunio', 'panadero', 'licenciado_miau', 'eh', 'chillido'],
    heroInstanceId: hero.instanceId,
    selectedTarget: { scope: 'all' },
    nextInstanceNum: 7,
    globalOrderMarker: null,
  };
}

export function getHeroMichi(colony: ColonyState): MichiInstance {
  return (
    colony.michis.find((m) => m.instanceId === colony.heroInstanceId) ?? colony.michis[0]
  );
}

export function setHeroMichi(colony: ColonyState, instanceId: string): boolean {
  const found = colony.michis.find((m) => m.instanceId === instanceId);
  if (!found) return false;
  colony.heroInstanceId = found.instanceId;
  found.order = { kind: 'auto' };
  found.taskLabel = 'Rey Michi';
  found.state = 'idle';
  return true;
}

export function assignMichiJob(colony: ColonyState, instanceId: string, job: MichiJob): boolean {
  const found = colony.michis.find((m) => m.instanceId === instanceId);
  if (!found) return false;
  const meta = MICHI_JOBS[job];
  found.job = job;
  found.squad = meta.squad;
  found.order = { kind: 'auto' };
  found.taskLabel = meta.label;
  found.quirkDuration = 0;
  if (found.state === 'sleep') found.state = 'idle';
  found.bubbleText = `¡Oficio: ${meta.label}!`;
  found.bubbleTimer = 2.2;
  return true;
}

export function getColonyCapacity(
  structures: KingdomStructureInstance[],
  era: KingdomEra = 1
): number {
  let cap = 6 + KINGDOM_ERAS[era].popBonus; // Base kingdom capacity + Era bonus
  for (const s of structures) {
    if (!s.built) continue;
    if (s.kind === 'cabana') cap += 3;
    if (s.kind === 'comedor') cap += 1;
    if (s.kind === 'mercado') cap += 2;
    if (s.kind === 'santuario') cap += 2;
    if (s.kind === 'cuartel') cap += 4;
    if (s.kind === 'fabrica_tanques') cap += 4;
  }
  return Math.min(36, cap);
}

export function getStorageCapacity(
  structures: KingdomStructureInstance[],
  era: KingdomEra = 1
): number {
  let cap = 120 + (era - 1) * 80;
  for (const s of structures) {
    if (!s.built) continue;
    if (s.kind === 'castillo') cap += 120;
    else if (s.kind === 'almacen') cap += 150;
    else if (s.kind === 'granero') cap += 120;
    else if (s.kind === 'armeria') cap += 100;
    else if (s.kind === 'mercado') cap += 60;
    else if (s.kind === 'cofre') cap += 60;
  }
  return cap;
}

export function getStoredItemCount(inventory: Record<string, number>): number {
  let total = 0;
  for (const qty of Object.values(inventory)) {
    if (qty > 0) total += qty;
  }
  return total;
}

export function recruitBananaSoldier(
  colony: ColonyState,
  inventory: Record<string, number>,
  spawnX: number,
  spawnY: number,
  maxCapacity = 36,
  hasBananaArmor = false,
  freeStarter = false
): {
  ok: boolean;
  reason?: string;
  inventory: Record<string, number>;
  michi?: MichiInstance;
} {
  if (!freeStarter && colony.michis.length >= maxCapacity) {
    return {
      ok: false,
      reason: 'Construye un Cuartel Banana o Cabaña (o avanza de Era) para más soldados.',
      inventory,
    };
  }

  let nextInv = inventory;
  if (!freeStarter) {
    if (!hasItems(inventory, BANANA_RECRUIT_COST)) {
      return {
        ok: false,
        reason: 'Necesitás 4 madera y 1 pan para reclutar un Michi Banana.',
        inventory,
      };
    }
    const spent = spendItemsFromInventory(inventory, BANANA_RECRUIT_COST);
    if (!spent) {
      return { ok: false, reason: 'Faltan suministros para reclutar.', inventory };
    }
    nextInv = spent;
  }

  const existingBananas = colony.michis.filter((m) => m.defId === BANANA_SOLDIER_DEF_ID).length;
  const angle = ((existingBananas + 1) * 1.37) % (Math.PI * 2);
  const x = spawnX + Math.cos(angle) * 32;
  const y = spawnY + Math.sin(angle) * 26 + 14;
  const inst = createMichiInstance(BANANA_SOLDIER_DEF_ID, colony.nextInstanceNum++, x, y);
  inst.nickname = `${BANANA_CALLSIGNS[existingBananas % BANANA_CALLSIGNS.length]} #${existingBananas + 1}`;
  inst.job = 'guardia';
  inst.squad = 'guardia';
  inst.taskLabel = 'Guardia';
  if (hasBananaArmor) {
    inst.maxHp += 35;
    inst.hp = inst.maxHp;
    inst.defenseBonus += 3;
  }
  inst.bubbleText = '¡HAPI HAPI! 🍌';
  inst.bubbleTimer = 3.2;

  colony.michis.push(inst);
  if (!colony.unlockedIds.includes(BANANA_SOLDIER_DEF_ID)) {
    colony.unlockedIds.push(BANANA_SOLDIER_DEF_ID);
  }

  return { ok: true, inventory: nextInv, michi: inst };
}

export function summonMichiAtSanctuary(
  colony: ColonyState,
  inventory: Record<string, number>,
  sanctuaryX: number,
  sanctuaryY: number,
  specificDefId?: string,
  maxCapacity = 36
): {
  ok: boolean;
  reason?: string;
  inventory: Record<string, number>;
  michi?: MichiInstance;
} {
  if (specificDefId === BANANA_SOLDIER_DEF_ID) {
    return recruitBananaSoldier(
      colony,
      inventory,
      sanctuaryX,
      sanctuaryY,
      maxCapacity,
      (inventory.casco_banana ?? 0) > 0,
      false
    );
  }

  if (colony.michis.length >= maxCapacity) {
    return {
      ok: false,
      reason: 'Construye otra Cabaña Michi o Cuartel Banana para ampliar la colonia.',
      inventory,
    };
  }

  let def = specificDefId ? getMichiDef(specificDefId) : undefined;
  if (def && colony.unlockedIds.includes(def.id)) {
    return { ok: false, reason: `${def.name} ya forma parte del reino.`, inventory };
  }
  if (!def) {
    const locked = MICHIS_LIST.filter(
      (m) => m.id !== BANANA_SOLDIER_DEF_ID && !colony.unlockedIds.includes(m.id)
    );
    if (locked.length === 0) {
      return { ok: false, reason: '¡Ya invocaste a todos los michis únicos del reino!', inventory };
    }
    def = locked[0];
  }

  if (!hasItems(inventory, def.summonCost)) {
    return { ok: false, reason: 'Faltan suministros para invocar este michi.', inventory };
  }

  const nextInv = spendItemsFromInventory(inventory, def.summonCost);
  if (!nextInv) {
    return { ok: false, reason: 'Faltan suministros.', inventory };
  }

  const angle = (colony.nextInstanceNum * 2.1) % (Math.PI * 2);
  const spawnX = sanctuaryX + Math.cos(angle) * 34;
  const spawnY = sanctuaryY + Math.sin(angle) * 28 + 18;
  const inst = createMichiInstance(def.id, colony.nextInstanceNum++, spawnX, spawnY);
  inst.bubbleText = def.quirkLines[0] ?? '¡Miau!';
  inst.bubbleTimer = 3.5;

  colony.michis.push(inst);
  if (!colony.unlockedIds.includes(def.id)) {
    colony.unlockedIds.push(def.id);
  }

  return { ok: true, inventory: nextInv, michi: inst };
}

export function matchesCommandTarget(
  michi: MichiInstance,
  target: CommandTarget,
  heroInstanceId: string
): boolean {
  if (michi.instanceId === heroInstanceId) return false;
  if (target.scope === 'all') return true;
  if (target.scope === 'squad') return michi.squad === target.squad;
  return michi.instanceId === target.instanceId;
}

export function issueColonyCommand(
  colony: ColonyState,
  orderKind: MichiOrderKind,
  worldX?: number,
  worldY?: number,
  targetId?: string,
  overrideTarget?: CommandTarget
): number {
  const target = overrideTarget ?? colony.selectedTarget;
  let affected = 0;

  const labels: Record<MichiOrderKind, string> = {
    auto: 'Autónomo',
    gather: 'Recolectar',
    build: 'Construir',
    defend: 'Defender',
    follow: '¡Conmigo!',
  };

  for (const m of colony.michis) {
    if (!matchesCommandTarget(m, target, colony.heroInstanceId)) continue;
    m.order = { kind: orderKind, x: worldX, y: worldY, targetId };
    m.taskLabel = labels[orderKind];
    m.quirkDuration = 0;
    if (m.state === 'sleep') m.state = 'idle';
    m.bubbleText =
      orderKind === 'gather'
        ? '¡A recolectar!'
        : orderKind === 'build'
          ? '¡Obra michi!'
          : orderKind === 'defend'
            ? '¡A defender!'
            : orderKind === 'follow'
              ? '¡Te sigo!'
              : 'Modo libre';
    m.bubbleTimer = 2.0;
    affected++;
  }

  if (affected > 0 && worldX !== undefined && worldY !== undefined && orderKind !== 'auto') {
    colony.globalOrderMarker = { kind: orderKind, x: worldX, y: worldY, timer: 4.5 };
  }

  return affected;
}

export function petMichi(michi: MichiInstance): ColonyEvent[] {
  const events: ColonyEvent[] = [];
  michi.petCount += 1;
  michi.state = michi.state === 'sleep' ? 'idle' : michi.state;
  michi.bubbleText = michi.defId === 'refunfunio' ? 'mrrp... bueno, un poco' : '♥ purrrr~ ♥';
  michi.bubbleTimer = 2.2;

  events.push({
    type: 'pet_heart',
    x: michi.x,
    y: michi.y - 16,
    michiId: michi.instanceId,
    text: '♥',
    color: '#ff8fb8',
  });

  // Don Refunfuño secret: pet 3 times -> permanent defense boost!
  if (michi.defId === 'refunfunio' && michi.petCount >= 3 && !michi.secretUnlocked) {
    michi.secretUnlocked = true;
    michi.defenseBonus += 6;
    michi.bubbleText = '¡Secreto! Defensa +6 😾';
    michi.bubbleTimer = 3.5;
    events.push({
      type: 'secret_unlocked',
      x: michi.x,
      y: michi.y - 24,
      michiId: michi.instanceId,
      text: 'Secreto de Don Refunfuño: ¡Defensa permanente!',
      color: '#ffd166',
    });
  }

  return events;
}

export function computeKingdomBuffs(
  colony: ColonyState,
  inventory: Record<string, number> = {},
  morale = 75,
  era: KingdomEra = 1,
  structures: KingdomStructureInstance[] = []
): KingdomBuffs {
  const eraDef = KINGDOM_ERAS[era];
  const eraGatherMultiplier = 1 + eraDef.gatherBonusPct / 100;
  const eraArmyDamageMultiplier = 1 + eraDef.armyDamageBonusPct / 100;

  let gatherMultiplier = eraGatherMultiplier;
  let furnaceMultiplier = 1;
  let machineSpeedMultiplier = 1;
  let visionBonus = 0;
  let enemyAccuracyPenalty = 0;
  let musicians = 0;
  let bananaSoldiersCount = 0;

  for (const m of colony.michis) {
    if (m.hp <= 0) continue;
    if (m.defId === 'licenciado_miau') gatherMultiplier += 0.15;
    if (m.defId === 'panadero') furnaceMultiplier += 0.25;
    if (m.defId === 'bongo') {
      machineSpeedMultiplier += 0.1;
      musicians += 1;
    }
    if (m.defId === 'teclitas') musicians += 1;
    if (m.defId === 'chillido') musicians += 1;
    if (m.defId === 'del_techo') visionBonus += 120;
    if (m.defId === 'bingus') enemyAccuracyPenalty = Math.max(enemyAccuracyPenalty, 0.15);
    if (m.defId === BANANA_SOLDIER_DEF_ID) bananaSoldiersCount += 1;
  }

  // Bongó secret: 3 musical michis together boost the whole kingdom!
  const musicianComboActive = musicians >= 3;
  if (musicianComboActive) {
    machineSpeedMultiplier += 0.25;
    gatherMultiplier += 0.15;
  }

  const bananaFormationActive = bananaSoldiersCount >= 3;
  const hasBananaArmor = (inventory.casco_banana ?? 0) > 0;
  const hasTankFactory = structures.some((s) => s.built && s.kind === 'fabrica_tanques');
  const hasCraftingBench = structures.some((s) => s.built && s.kind === 'mesa_crafteo');
  const hasGranary = structures.some((s) => s.built && s.kind === 'granero');
  const hasWarehouse = structures.some((s) => s.built && s.kind === 'almacen');
  const hasArmory = structures.some((s) => s.built && s.kind === 'armeria');
  const hasApothecary = structures.some((s) => s.built && s.kind === 'botica');
  const hasSmithy = structures.some((s) => s.built && s.kind === 'herreria');

  // Colony-wide tool tiers unlocked by crafting in the Workshop
  const axeMaterial: EquippedToolTier =
    (inventory.hacha_cristal ?? 0) > 0
      ? 'cristal'
      : (inventory.hacha_lingote ?? 0) > 0
        ? 'lingote'
        : (inventory.hacha_bronce ?? 0) > 0
          ? 'bronce'
          : (inventory.hacha_piedra ?? 0) > 0
            ? 'piedra'
            : (inventory.hacha_madera ?? 0) > 0
              ? 'madera'
              : 'ninguna';
  const pickaxeMaterial: EquippedToolTier =
    (inventory.pico_cristal ?? 0) > 0
      ? 'cristal'
      : (inventory.pico_lingote ?? 0) > 0
        ? 'lingote'
        : (inventory.pico_bronce ?? 0) > 0
          ? 'bronce'
          : (inventory.pico_piedra ?? 0) > 0
            ? 'piedra'
            : (inventory.pico_madera ?? 0) > 0
              ? 'madera'
              : 'ninguna';
  const weaponMaterial: EquippedToolTier =
    (inventory.espada_obsidiana ?? 0) > 0 ||
    (inventory.espada_cristal ?? 0) > 0 ||
    (inventory.canon_mano ?? 0) > 0 ||
    (inventory.mosquete_chispa ?? 0) > 0
      ? 'cristal'
      : (inventory.espada_lingote ?? 0) > 0 || (inventory.ballesta ?? 0) > 0
        ? 'lingote'
        : (inventory.espada_bronce ?? 0) > 0
          ? 'bronce'
          : (inventory.espada_piedra ?? 0) > 0
            ? 'piedra'
            : (inventory.espada_madera ?? 0) > 0
              ? 'madera'
              : 'ninguna';
  const hasAxe = axeMaterial !== 'ninguna';
  const hasPickaxe = pickaxeMaterial !== 'ninguna';
  const hasWeapon = weaponMaterial !== 'ninguna';

  const axeTier: ToolTier =
    axeMaterial === 'cristal'
      ? 'cristal'
      : axeMaterial === 'lingote' || axeMaterial === 'bronce'
        ? 'lingote'
        : 'piedra';
  const pickaxeTier: ToolTier =
    pickaxeMaterial === 'cristal'
      ? 'cristal'
      : pickaxeMaterial === 'lingote' || pickaxeMaterial === 'bronce'
        ? 'lingote'
        : 'piedra';
  const weaponTier: ToolTier =
    weaponMaterial === 'cristal'
      ? 'cristal'
      : weaponMaterial === 'lingote' || weaponMaterial === 'bronce'
        ? 'lingote'
        : 'piedra';
  const hoeTier: HoeTier =
    (inventory.azada_lingote ?? 0) > 0
      ? 'lingote'
      : (inventory.azada_piedra ?? 0) > 0
        ? 'piedra'
        : (inventory.azada_madera ?? 0) > 0
          ? 'madera'
          : 'ninguna';
  const hasHoe = hoeTier !== 'ninguna';

  const armorTier: ArmorTier =
    (inventory.armadura_blindada ?? 0) > 0
      ? 'blindada'
      : (inventory.armadura_cristal ?? 0) > 0
        ? 'cristal'
        : (inventory.armadura_oro ?? 0) > 0
          ? 'oro'
          : (inventory.armadura_hierro ?? 0) > 0
            ? 'hierro'
            : (inventory.armadura_bronce ?? 0) > 0
              ? 'bronce'
              : (inventory.armadura_cuero ?? 0) > 0
                ? 'cuero'
                : 'ninguna';
  const baseArmorDef =
    armorTier === 'blindada'
      ? 15
      : armorTier === 'cristal'
        ? 10
        : armorTier === 'oro'
          ? 8
          : armorTier === 'hierro'
            ? 6
            : armorTier === 'bronce'
              ? 5
              : armorTier === 'cuero'
                ? 3
                : 0;
  const armorDefenseBonus = baseArmorDef + (hasArmory ? 3 : 0);
  const armorLabel =
    armorTier === 'blindada'
      ? 'Blindada'
      : armorTier === 'cristal'
        ? 'Cristal'
        : armorTier === 'oro'
          ? 'Oro'
          : armorTier === 'hierro'
            ? 'Hierro'
            : armorTier === 'bronce'
              ? 'Bronce'
              : armorTier === 'cuero'
                ? 'Cuero'
                : 'Sin armadura';

  const axePowerBonus =
    axeMaterial === 'cristal'
      ? 3
      : axeMaterial === 'lingote'
        ? 1.5
        : axeMaterial === 'bronce'
          ? 1.0
          : axeMaterial === 'piedra'
            ? 0.5
            : axeMaterial === 'madera'
              ? 0.2
              : 0;
  const pickaxePowerBonus =
    pickaxeMaterial === 'cristal'
      ? 3
      : pickaxeMaterial === 'lingote'
        ? 1.5
        : pickaxeMaterial === 'bronce'
          ? 1.0
          : pickaxeMaterial === 'piedra'
            ? 0.5
            : pickaxeMaterial === 'madera'
              ? 0.2
              : 0;
  const weaponDamageBonus =
    ((inventory.canon_mano ?? 0) > 0
      ? 9
      : (inventory.mosquete_chispa ?? 0) > 0
        ? 8.5
        : (inventory.espada_obsidiana ?? 0) > 0
          ? 7.5
          : weaponMaterial === 'cristal'
            ? 6
            : (inventory.ballesta ?? 0) > 0
              ? 4
              : weaponMaterial === 'lingote'
                ? 3
                : weaponMaterial === 'bronce'
                  ? 2
                  : weaponMaterial === 'piedra'
                    ? 1
                    : weaponMaterial === 'madera'
                      ? 0.5
                      : 0) + (hasSmithy ? 2 : 0);

  // Morale & Food bonus (well-fed kingdom works faster & hits harder)
  const moraleWorkMultiplier = morale >= 75 ? 1.25 : morale >= 35 ? 1.0 : 0.78;
  const moraleCombatMultiplier = morale >= 75 ? 1.2 : morale >= 35 ? 1.0 : 0.9;
  const moraleLabel = morale >= 75 ? '¡Bien alimentados!' : morale >= 35 ? 'Estable' : 'Con hambre';

  return {
    gatherMultiplier,
    furnaceMultiplier,
    machineSpeedMultiplier,
    visionBonus,
    enemyAccuracyPenalty,
    musicianComboActive,
    axeTier,
    pickaxeTier,
    weaponTier,
    axeMaterial,
    pickaxeMaterial,
    weaponMaterial,
    hasAxe,
    hasPickaxe,
    hasWeapon,
    hoeTier,
    hasHoe,
    armorTier,
    armorDefenseBonus,
    armorLabel,
    hasCraftingBench,
    hasGranary,
    hasWarehouse,
    hasArmory,
    hasApothecary,
    hasSmithy,
    axePowerBonus,
    pickaxePowerBonus,
    weaponDamageBonus,
    moraleWorkMultiplier,
    moraleCombatMultiplier,
    moraleLabel,
    era,
    eraGatherMultiplier,
    eraArmyDamageMultiplier,
    bananaSoldiersCount,
    bananaFormationActive,
    hasBananaArmor,
    hasTankFactory,
  };
}

export function triggerMichiAbility(
  michi: MichiInstance,
  colony: ColonyState,
  enemies: ColonyEnemyRef[]
): ColonyEvent[] {
  const def = getMichiDef(michi.defId);
  if (!def || michi.abilityCd > 0) return [];

  const events: ColonyEvent[] = [];
  michi.abilityCd = def.abilityCooldown;
  const powerScale = michi.floppaModeTimer > 0 ? 2 : michi.breadLostTimer > 0 ? 2 : 1;

  switch (def.id) {
    case 'giro': {
      // Giro infinito: 3s AoE tornado
      michi.abilityActiveTimer = 3.0;
      michi.bubbleText = '¡OIIAIOOO! 🌀';
      michi.bubbleTimer = 2.4;
      events.push({
        type: 'ability_fx',
        x: michi.x,
        y: michi.y,
        michiId: michi.instanceId,
        text: 'Giro infinito',
        color: '#ffe082',
        radius: 68,
      });
      for (const e of enemies) {
        if (Math.hypot(e.x - michi.x, e.y - michi.y) <= 72) {
          events.push({
            type: 'enemy_hit',
            x: e.x,
            y: e.y,
            michiId: michi.instanceId,
            enemyId: e.id,
            damage: Math.round(def.damage * 1.4 * powerScale),
          });
        }
      }
      break;
    }
    case 'floppa': {
      // Floppa slam: heavy AoE crush
      michi.abilityActiveTimer = 0.8;
      michi.bubbleText = '¡FLOPPA SLAM!';
      michi.bubbleTimer = 2.2;
      events.push({
        type: 'ability_fx',
        x: michi.x,
        y: michi.y,
        michiId: michi.instanceId,
        text: 'Floppa Slam',
        color: '#ff9e44',
        radius: 86,
      });
      for (const e of enemies) {
        if (Math.hypot(e.x - michi.x, e.y - michi.y) <= 88) {
          e.stunTimer = Math.max(e.stunTimer, 1.2);
          events.push({
            type: 'enemy_hit',
            x: e.x,
            y: e.y,
            michiId: michi.instanceId,
            enemyId: e.id,
            damage: Math.round(def.damage * 1.8 * powerScale),
          });
        }
      }
      break;
    }
    case 'pusheencito': {
      // Snack: heal 25% to most injured ally + giant Pusheen after 5 snacks
      let target = michi;
      let lowestRatio = michi.hp / michi.maxHp;
      for (const ally of colony.michis) {
        if (ally.hp <= 0) continue;
        const ratio = ally.hp / ally.maxHp;
        if (Math.hypot(ally.x - michi.x, ally.y - michi.y) <= 140 && ratio < lowestRatio) {
          lowestRatio = ratio;
          target = ally;
        }
      }
      const healAmt = Math.max(12, Math.round(target.maxHp * 0.25));
      target.hp = Math.min(target.maxHp, target.hp + healAmt);
      michi.snacksGiven += 1;
      michi.bubbleText = '¡Snack curativo! 🍪';
      michi.bubbleTimer = 2.0;
      events.push({
        type: 'heal_ally',
        x: target.x,
        y: target.y - 12,
        michiId: michi.instanceId,
        amount: healAmt,
        text: `+${healAmt} HP`,
        color: '#7ee787',
      });
      if (michi.snacksGiven >= 5) {
        michi.snacksGiven = 0;
        michi.giantTimer = 10.0;
        if (!michi.secretUnlocked) {
          michi.secretUnlocked = true;
          events.push({
            type: 'secret_unlocked',
            x: michi.x,
            y: michi.y - 22,
            michiId: michi.instanceId,
            text: '¡Secreto: Pusheen Gigante!',
            color: '#ffd166',
          });
        }
      }
      break;
    }
    case 'teclitas': {
      // Solo de teclado: +20% attack speed 4s & wakes sleeping michis
      michi.abilityActiveTimer = 4.0;
      michi.bubbleText = '♪ Solo de teclado ♪';
      michi.bubbleTimer = 2.4;
      for (const ally of colony.michis) {
        if (ally.state === 'sleep') {
          ally.state = 'idle';
          ally.bubbleText = '¡Despierto!';
          ally.bubbleTimer = 1.6;
          if (!michi.secretUnlocked) {
            michi.secretUnlocked = true;
            events.push({
              type: 'secret_unlocked',
              x: michi.x,
              y: michi.y - 20,
              michiId: michi.instanceId,
              text: 'Secreto de Teclitas: ¡Despertó a la colonia!',
              color: '#ffd166',
            });
          }
        }
      }
      events.push({
        type: 'ability_fx',
        x: michi.x,
        y: michi.y,
        michiId: michi.instanceId,
        text: 'Solo de Teclado',
        color: '#ffd166',
        radius: 120,
      });
      break;
    }
    case 'pop': {
      // Pop sonic wave: knockback + 1s stun
      michi.abilityActiveTimer = 0.6;
      michi.bubbleText = '¡POP! 😮';
      michi.bubbleTimer = 1.8;
      events.push({
        type: 'ability_fx',
        x: michi.x,
        y: michi.y,
        michiId: michi.instanceId,
        text: 'POP!',
        color: '#9ee7ff',
        radius: 95,
      });
      for (const e of enemies) {
        const dist = Math.hypot(e.x - michi.x, e.y - michi.y);
        if (dist <= 98) {
          e.stunTimer = Math.max(e.stunTimer, 1.1);
          const nx = (e.x - michi.x) / Math.max(1, dist);
          const ny = (e.y - michi.y) / Math.max(1, dist);
          e.vx += nx * 190;
          e.vy += ny * 190;
          events.push({
            type: 'enemy_hit',
            x: e.x,
            y: e.y,
            michiId: michi.instanceId,
            enemyId: e.id,
            damage: Math.round(def.damage * 1.3),
          });
        }
      }
      break;
    }
    case 'ensaladita': {
      // Grito de mesa: confuse enemies 2.5s
      michi.abilityActiveTimer = 1.0;
      michi.bubbleText = '¡SIN ENSALADA! 😾';
      michi.bubbleTimer = 2.2;
      events.push({
        type: 'ability_fx',
        x: michi.x,
        y: michi.y,
        michiId: michi.instanceId,
        text: 'Grito de mesa',
        color: '#a3f78b',
        radius: 105,
      });
      for (const e of enemies) {
        if (Math.hypot(e.x - michi.x, e.y - michi.y) <= 108) {
          e.confusedTimer = Math.max(e.confusedTimer, 2.5);
        }
      }
      break;
    }
    case 'chillido': {
      // Grito: terrify enemies (-30% damage 3s) & wake sleeping michis
      michi.abilityActiveTimer = 1.2;
      michi.bubbleText = '¡MIAAAAUUU!!';
      michi.bubbleTimer = 2.2;
      events.push({
        type: 'ability_fx',
        x: michi.x,
        y: michi.y,
        michiId: michi.instanceId,
        text: '¡Chillido!',
        color: '#ff90b3',
        radius: 118,
      });
      for (const e of enemies) {
        if (Math.hypot(e.x - michi.x, e.y - michi.y) <= 120) {
          e.terrifiedTimer = Math.max(e.terrifiedTimer, 3.2);
        }
      }
      for (const ally of colony.michis) {
        if (ally.state === 'sleep') ally.state = 'idle';
      }
      break;
    }
    case 'estiron': {
      // Estirar: 3s long body barrier blocking & knocking enemies
      michi.abilityActiveTimer = 3.0;
      michi.bubbleText = '¡ESTIRÓÓÓN!';
      michi.bubbleTimer = 2.2;
      events.push({
        type: 'ability_fx',
        x: michi.x,
        y: michi.y,
        michiId: michi.instanceId,
        text: 'Estirar',
        color: '#f2f0e8',
        radius: 76,
      });
      for (const e of enemies) {
        const dist = Math.hypot(e.x - michi.x, e.y - michi.y);
        if (dist <= 78) {
          e.stunTimer = Math.max(e.stunTimer, 0.9);
          e.vx += ((e.x - michi.x) / Math.max(1, dist)) * 160;
          e.vy += ((e.y - michi.y) / Math.max(1, dist)) * 160;
        }
      }
      break;
    }
    case 'michi_banana': {
      // Carga Banana: AoE strike + banana morale boost!
      michi.abilityActiveTimer = 1.6;
      michi.bubbleText = '¡HAPI HAPI CARGA! 🍌';
      michi.bubbleTimer = 2.2;
      events.push({
        type: 'ability_fx',
        x: michi.x,
        y: michi.y,
        michiId: michi.instanceId,
        text: 'Carga Banana',
        color: '#f6d54a',
        radius: 82,
      });
      for (const e of enemies) {
        if (Math.hypot(e.x - michi.x, e.y - michi.y) <= 84) {
          e.stunTimer = Math.max(e.stunTimer, 0.8);
          events.push({
            type: 'enemy_hit',
            x: e.x,
            y: e.y,
            michiId: michi.instanceId,
            enemyId: e.id,
            damage: Math.round(def.damage * 1.55 * powerScale),
          });
        }
      }
      // Heal nearby Banana comrades slightly
      for (const ally of colony.michis) {
        if (
          ally.defId === BANANA_SOLDIER_DEF_ID &&
          ally.hp > 0 &&
          ally.hp < ally.maxHp &&
          Math.hypot(ally.x - michi.x, ally.y - michi.y) <= 120
        ) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 10);
        }
      }
      break;
    }
    default: {
      // Passive/utility michis get an active pulse boost when controlled or triggered
      michi.abilityActiveTimer = 2.5;
      michi.bubbleText = `¡${def.ability.name}!`;
      michi.bubbleTimer = 2.0;
      events.push({
        type: 'ability_fx',
        x: michi.x,
        y: michi.y,
        michiId: michi.instanceId,
        text: def.ability.name,
        color: def.color,
        radius: 75,
      });
      if (def.id === 'refunfunio') {
        for (const e of enemies) {
          if (Math.hypot(e.x - michi.x, e.y - michi.y) <= 85) {
            e.hesitateTimer = Math.max(e.hesitateTimer, 1.4);
          }
        }
      }
      break;
    }
  }

  return events;
}

function moveToward(
  m: MichiInstance,
  tx: number,
  ty: number,
  speed: number,
  dt: number,
  isWalkable: (x: number, y: number, allowWaterBridge?: boolean) => boolean
): number {
  const dx = tx - m.x;
  const dy = ty - m.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) {
    m.vx = 0;
    m.vy = 0;
    return 0;
  }
  const nx = dx / dist;
  const ny = dy / dist;
  m.facingX = nx;
  m.facingY = ny;
  const step = Math.min(dist, speed * dt);
  const canBridge = m.defId === 'nyam' || m.defId === 'estiron';
  const nextX = m.x + nx * step;
  const nextY = m.y + ny * step;
  if (isWalkable(nextX, m.y, canBridge)) m.x = nextX;
  if (isWalkable(m.x, nextY, canBridge)) m.y = nextY;
  m.vx = nx * speed;
  m.vy = ny * speed;
  return dist;
}

export function stepColonyAI(
  colony: ColonyState,
  ctx: ColonyWorldContext,
  dt: number
): ColonyEvent[] {
  const events: ColonyEvent[] = [];
  const inv = ctx.inventory ?? {};
  const morale = ctx.morale ?? 75;
  const era = ctx.era ?? 1;
  const buffs = computeKingdomBuffs(colony, inv, morale, era, ctx.structures);
  let plantedThisStep = 0;

  if (colony.globalOrderMarker) {
    colony.globalOrderMarker.timer -= dt;
    if (colony.globalOrderMarker.timer <= 0) {
      colony.globalOrderMarker = null;
    }
  }

  // Check if Teclitas solo haste aura is active
  const teclitasAura = colony.michis.find(
    (m) => m.defId === 'teclitas' && m.abilityActiveTimer > 0 && m.hp > 0
  );

  for (const m of colony.michis) {
    const def = getMichiDef(m.defId);
    if (!def) continue;
    if (!m.job) m.job = def.defaultJob;

    m.animPhase += dt * (m.state === 'move' ? 4.2 : 1.8);
    if (m.abilityCd > 0) m.abilityCd = Math.max(0, m.abilityCd - dt);
    if (m.abilityActiveTimer > 0) m.abilityActiveTimer = Math.max(0, m.abilityActiveTimer - dt);
    if (m.attackCd > 0) m.attackCd = Math.max(0, m.attackCd - dt);
    if (m.bubbleTimer > 0) m.bubbleTimer = Math.max(0, m.bubbleTimer - dt);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
    if (m.giantTimer > 0) m.giantTimer = Math.max(0, m.giantTimer - dt);
    if (m.floppaModeTimer > 0) m.floppaModeTimer = Math.max(0, m.floppaModeTimer - dt);
    if (m.breadLostTimer > 0) m.breadLostTimer = Math.max(0, m.breadLostTimer - dt);

    // Passive Giro spin tick damage while active
    if (m.defId === 'giro' && m.abilityActiveTimer > 0 && m.attackCd <= 0) {
      m.attackCd = 0.45;
      for (const e of ctx.enemies) {
        if (Math.hypot(e.x - m.x, e.y - m.y) <= 58) {
          events.push({
            type: 'enemy_hit',
            x: e.x,
            y: e.y,
            michiId: m.instanceId,
            enemyId: e.id,
            damage: Math.round(def.damage * 0.9),
          });
        }
      }
    }

    // Floppa secret: below 40% HP activates Modo Floppa!
    if (m.defId === 'floppa' && m.hp > 0 && m.hp < m.maxHp * 0.4 && m.floppaModeTimer <= 0) {
      m.floppaModeTimer = 8.0;
      m.bubbleText = '¡MODO FLOPPA x2!';
      m.bubbleTimer = 3.0;
      if (!m.secretUnlocked) {
        m.secretUnlocked = true;
        events.push({
          type: 'secret_unlocked',
          x: m.x,
          y: m.y - 24,
          michiId: m.instanceId,
          text: '¡Secreto: Modo Floppa activado!',
          color: '#ffd166',
        });
      }
    }

    // Gentle campfire healing for all michis
    if (m.hp < m.maxHp && Math.hypot(m.x - ctx.campfireX, m.y - ctx.campfireY) < 95) {
      m.hp = Math.min(m.maxHp, m.hp + 2.5 * dt);
    }

    // Hero is directly controlled by player (El Rey Michi)
    if (m.instanceId === colony.heroInstanceId) {
      m.taskLabel = 'Rey Michi';
      continue;
    }

    // Respawn fainted colony michis gently at campfire
    if (m.hp <= 0) {
      m.hp = Math.round(m.maxHp * 0.5);
      m.x = ctx.campfireX + (Math.random() - 0.5) * 32;
      m.y = ctx.campfireY + 28;
      m.bubbleText = 'recuperándome...';
      m.bubbleTimer = 2.5;
      continue;
    }

    // Periodic meme quirk personality moments (never blocks urgent combat)
    const nearbyEnemy = findNearestEnemy(m.x, m.y, ctx.enemies, 145);
    m.quirkTimer -= dt;
    if (m.quirkDuration > 0 && !nearbyEnemy) {
      m.quirkDuration -= dt;
      m.vx = 0;
      m.vy = 0;
      continue;
    }
    if (m.quirkTimer <= 0 && !nearbyEnemy) {
      m.quirkTimer = 11 + Math.random() * 11;
      if (morale < 35 && Math.random() < 0.55) {
        m.bubbleText = Math.random() < 0.5 ? '¿y el pan? 😿' : 'tengo hambre... 🍞';
        m.bubbleTimer = 2.8;
      } else {
        const lines = def.quirkLines;
        m.bubbleText = lines[Math.floor(Math.random() * lines.length)] ?? 'miau!';
        m.bubbleTimer = 2.6;
        if (m.order.kind === 'auto') {
          m.quirkDuration = 1.6;
          m.state = def.id === 'estiron' ? 'sleep' : 'quirk';
          continue;
        }
      }
    }

    const moveSpeed = def.speed * 0.72 * buffs.moraleWorkMultiplier * (m.giantTimer > 0 ? 1.15 : 1);
    const haste =
      (teclitasAura && Math.hypot(m.x - teclitasAura.x, m.y - teclitasAura.y) < 150 ? 1.25 : 1) *
      buffs.moraleWorkMultiplier;

    // Healer auto-ability when anyone nearby is hurt
    if (def.id === 'pusheencito' && m.abilityCd <= 0) {
      const hurtAlly = colony.michis.find(
        (a) => a.hp > 0 && a.hp < a.maxHp * 0.8 && Math.hypot(a.x - m.x, a.y - m.y) < 135
      );
      if (hurtAlly) {
        events.push(...triggerMichiAbility(m, colony, ctx.enemies));
      }
    }

    // Determine effective intent (manual order OR specialized MichiJob)
    const effectiveJob: MichiJob = m.job;
    const isManualOrder = m.order.kind !== 'auto';
    const orderKind: MichiOrderKind = isManualOrder
      ? m.order.kind
      : effectiveJob === 'constructor'
        ? 'build'
        : effectiveJob === 'guardia'
          ? 'defend'
          : 'gather';

    // Urgent combat response for guards or anyone attacked closely
    const threatRadius = orderKind === 'defend' || orderKind === 'follow' ? 165 : 82;
    const combatEnemy = findNearestEnemy(m.x, m.y, ctx.enemies, threatRadius);
    if (combatEnemy && orderKind !== 'build') {
      m.state = 'fight';
      m.taskLabel = 'Peleando';
      const dist = moveToward(m, combatEnemy.x, combatEnemy.y, moveSpeed * 1.45, dt, ctx.isWalkable);
      const atkRange = def.role === 'tirador' ? 92 : 30;
      if (dist <= atkRange && m.attackCd <= 0) {
        m.attackCd = Math.max(0.65, 1.35 / haste);
        const isBanana = m.defId === BANANA_SOLDIER_DEF_ID;
        const bananaBonus = isBanana && buffs.hasBananaArmor ? 4 : 0;
        const bananaFormMult = isBanana && buffs.bananaFormationActive ? 1.25 : 1;
        const tankFactoryMult = buffs.hasTankFactory ? 1.3 : 1;
        const armoryMult = buffs.hasArmory ? 1.15 : 1;
        const dmg = Math.round(
          (def.damage + buffs.weaponDamageBonus + bananaBonus) *
            buffs.moraleCombatMultiplier *
            buffs.eraArmyDamageMultiplier *
            bananaFormMult *
            tankFactoryMult *
            armoryMult *
            (m.floppaModeTimer > 0 ? 2 : 1) *
            (m.breadLostTimer > 0 ? 2 : 1) *
            (m.giantTimer > 0 ? 1.4 : 1)
        );
        events.push({
          type: 'enemy_hit',
          x: combatEnemy.x,
          y: combatEnemy.y,
          michiId: m.instanceId,
          enemyId: combatEnemy.id,
          damage: dmg,
        });
        if (m.abilityCd <= 0 && def.ability.type === 'activa') {
          events.push(...triggerMichiAbility(m, colony, ctx.enemies));
        }
      }
      continue;
    }

    // Execute primary order: Follow King
    if (orderKind === 'follow') {
      m.taskLabel = 'Siguiendo';
      const angle = (parseInt(m.instanceId.split('_')[1] || '1', 10) * 1.45) % (Math.PI * 2);
      const fx = ctx.heroX + Math.cos(angle) * 42;
      const fy = ctx.heroY + Math.sin(angle) * 34;
      const dist = moveToward(m, fx, fy, moveSpeed * 1.5, dt, ctx.isWalkable);
      m.state = dist > 10 ? 'move' : 'idle';
      continue;
    }

    // Orderly Logistics: if Michi is carrying gathered resources, deliver to matching Almacén / Granero / Cofre!
    if (m.carryingItem && (m.carryingAmount ?? 0) > 0) {
      const storage = findBestStorage(m.x, m.y, m.carryingItem, ctx.structures);
      if (storage) {
        m.taskLabel = storage.kind === 'granero' ? 'Al Granero' : 'Al Almacén';
        const dist = moveToward(m, storage.x, storage.y + 8, moveSpeed * 0.85, dt, ctx.isWalkable);
        if (dist <= 28) {
          const item = m.carryingItem;
          const amount = m.carryingAmount ?? 1;
          m.carryingItem = undefined;
          m.carryingAmount = 0;
          m.state = 'idle';
          if (m.order.kind === 'auto') {
            m.quirkDuration = 1.2;
          }
          m.bubbleText = storage.kind === 'granero' ? '🌾 ¡Al Granero!' : '📦 ¡Al Almacén!';
          m.bubbleTimer = 1.6;
          events.push({
            type: 'deposit_loot',
            x: storage.x,
            y: storage.y - 12,
            michiId: m.instanceId,
            structureId: storage.id,
            item,
            amount,
            text: `+${amount} ${item} 📦`,
            color: storage.kind === 'granero' ? '#ffd166' : '#a3f78b',
          });
        } else {
          m.state = 'move';
        }
        continue;
      } else {
        // Fallback when no storage exists (e.g. isolated simulation tests)
        const item = m.carryingItem;
        const amount = m.carryingAmount ?? 1;
        m.carryingItem = undefined;
        m.carryingAmount = 0;
        events.push({
          type: 'deposit_loot',
          x: m.x,
          y: m.y - 10,
          michiId: m.instanceId,
          item,
          amount,
          text: `+${amount} ${item}`,
          color: '#a3f78b',
        });
      }
    }

    // Execute Constructor job / manual Build order (builds blueprints + repairs damaged buildings!)
    if (orderKind === 'build') {
      const blueprint = findNearestBlueprint(m.x, m.y, ctx.structures);
      if (blueprint) {
        m.taskLabel = 'Construyendo';
        const dist = moveToward(m, blueprint.x, blueprint.y + 12, moveSpeed, dt, ctx.isWalkable);
        if (dist <= 30) {
          m.state = 'build';
          blueprint.buildProgress += dt * 0.52 * haste;
          if (blueprint.buildProgress >= blueprint.buildWork) {
            blueprint.built = true;
            blueprint.buildProgress = blueprint.buildWork;
            blueprint.hp = blueprint.maxHp;
            m.tasksCompleted += 1;
            m.bubbleText =
              m.defId === 'licenciado_miau'
                ? '¡Aprobado por RRHH! ☕'
                : m.defId === 'eh'
                  ? 'beleza 👍 🤓'
                  : m.defId === 'chillido'
                    ? '¡OBRA TERMINADAAA!!'
                    : '¡Beleza 👍!';
            m.bubbleTimer = 2.4;
            events.push({
              type: 'structure_built',
              x: blueprint.x,
              y: blueprint.y,
              michiId: m.instanceId,
              structureId: blueprint.id,
              text: '¡Construido!',
              color: '#ffe082',
            });
          }
        } else {
          m.state = 'move';
        }
        continue;
      }

      // Repair any damaged built structures
      const damaged = findDamagedStructure(m.x, m.y, ctx.structures);
      if (damaged) {
        m.taskLabel = 'Reparando';
        const dist = moveToward(m, damaged.x, damaged.y + 12, moveSpeed, dt, ctx.isWalkable);
        if (dist <= 32) {
          m.state = 'build';
          damaged.hp = Math.min(damaged.maxHp, damaged.hp + dt * 14 * haste);
          if (m.attackCd <= 0) {
            m.attackCd = 1.2;
            events.push({
              type: 'repair_structure',
              x: damaged.x,
              y: damaged.y - 12,
              michiId: m.instanceId,
              structureId: damaged.id,
              text: '+Reparado',
              color: '#8ef0ff',
            });
          }
        } else {
          m.state = 'move';
        }
        continue;
      }
      // Fallback to gather if no pending blueprints or repairs
    }

    // Specialized Job: REFORESTADOR (plants tree saplings in walkable clearings around the kingdom!)
    if (!isManualOrder && effectiveJob === 'reforestador') {
      const saplingsExisting = (ctx.saplingsCount ?? 0) + plantedThisStep;
      const nearbyTrees = ctx.resources.filter(
        (r) => r.hp > 0 && isTreeKind(r.kind) && Math.hypot(r.x - ctx.campfireX, r.y - ctx.campfireY) < 280
      ).length;
      const canPlantMore = saplingsExisting < 14 && nearbyTrees < 26;
      if (canPlantMore) {
        const spot = findSaplingSpot(
          ctx.campfireX,
          ctx.campfireY,
          m.tasksCompleted + parseInt(m.instanceId.split('_')[1] || '1', 10) * 7,
          ctx.structures,
          ctx.resources,
          ctx.isWalkable
        );
        if (spot) {
          m.taskLabel = 'Plantando';
          const dist = moveToward(m, spot.x, spot.y, moveSpeed, dt, ctx.isWalkable);
          if (dist <= 18) {
            m.state = 'gather';
            if (m.attackCd <= 0) {
              m.attackCd = Math.max(11, 15 / haste);
              m.tasksCompleted += 1;
              plantedThisStep += 1;
              m.bubbleText = '🌱 ¡Árbol nuevo!';
              m.bubbleTimer = 2.0;
              events.push({
                type: 'plant_sapling',
                x: spot.x,
                y: spot.y,
                michiId: m.instanceId,
                text: '🌱 Brote plantado',
                color: '#7ee787',
              });
            }
          } else {
            m.state = 'move';
          }
          continue;
        }
      }
      // If forest is already full, help gather bushes/fibers
    }

    // Specialized Job: GRANJERO (sows seeds with Hoe, tends crops, harvests & carries to Granero!)
    if (!isManualOrder && effectiveJob === 'granjero') {
      const plot = findBestFarmPlot(m.x, m.y, ctx.structures);
      const hasSeeds = ctx.inventory === undefined || (ctx.inventory.semilla_trigo ?? 0) > 0;
      if (plot) {
        const isPlanted = plot.planted !== undefined ? plot.planted : true;
        if (!isPlanted && !hasSeeds) {
          // Need seeds first — fall through to forage bushes/ferns for semilla_trigo!
          m.taskLabel = 'Buscando semillas';
        } else {
          const ready = isPlanted && (plot.cropProgress ?? 0) >= 1;
          m.taskLabel = !isPlanted
            ? buffs.hasHoe || ctx.inventory === undefined
              ? 'Sembrando'
              : 'Sin Azada'
            : ready
              ? 'Cosechando'
              : 'Cultivando';
          const dist = moveToward(m, plot.x, plot.y + 4, moveSpeed, dt, ctx.isWalkable);
          if (dist <= 26) {
            m.state = 'gather';
            if (!isPlanted) {
              if (m.attackCd <= 0) {
                const noHoePenalty = ctx.inventory !== undefined && !buffs.hasHoe ? 1.8 : 1.0;
                m.attackCd = Math.max(2.6, (3.8 * noHoePenalty) / haste);
                plot.planted = true;
                plot.cropProgress = 0.05;
                plot.cropKind = (m.tasksCompleted + 1) % 4 === 0 ? 'hierba_gatera' : 'trigo';
                m.bubbleText =
                  ctx.inventory !== undefined && !buffs.hasHoe
                    ? '🌾 ¡Falta Azada!'
                    : '🌱 ¡Sembrando trigo!';
                m.bubbleTimer = 2.0;
                events.push({
                  type: 'plant_crop',
                  x: plot.x,
                  y: plot.y,
                  michiId: m.instanceId,
                  structureId: plot.id,
                  item: 'semilla_trigo',
                  amount: 1,
                  text: '🌱 Sembrado',
                  color: '#9bd95a',
                });
              }
            } else {
              const hoeBoost =
                buffs.hoeTier === 'lingote'
                  ? 1.75
                  : buffs.hoeTier === 'piedra'
                    ? 1.35
                    : buffs.hoeTier === 'madera'
                      ? 1.05
                      : 0.45;
              const farmerSpeed = m.defId === 'panadero' ? 1.25 : 1.0;
              if ((plot.cropProgress ?? 0) < 1) {
                plot.cropProgress = Math.min(1, (plot.cropProgress ?? 0) + dt * 0.032 * haste * hoeBoost * farmerSpeed);
              }
              if ((plot.cropProgress ?? 0) >= 1 && m.attackCd <= 0) {
                m.attackCd = Math.max(2.6, 3.6 / haste);
                const cropKind = plot.cropKind ?? 'trigo';
                const baseAmt = cropKind === 'hierba_gatera' ? 2 : 3;
                const granaryMult = buffs.hasGranary ? 1.25 : 1.0;
                const yieldAmt = Math.max(1, Math.round(baseAmt * buffs.gatherMultiplier * granaryMult));
                plot.cropProgress = 0;
                plot.planted = false;
                plot.cropKind = (m.tasksCompleted + 1) % 4 === 0 ? 'hierba_gatera' : 'trigo';
                m.tasksCompleted += 1;
                const hasStorage = Boolean(findBestStorage(m.x, m.y, cropKind, ctx.structures));
                if (hasStorage) {
                  m.carryingItem = cropKind;
                  m.carryingAmount = yieldAmt;
                }
                m.bubbleText = cropKind === 'hierba_gatera' ? '🌿 ¡Hierba gatera!' : '🌾 ¡Trigo al Granero!';
                m.bubbleTimer = 2.0;
                events.push({
                  type: 'harvest_crop',
                  x: plot.x,
                  y: plot.y,
                  michiId: m.instanceId,
                  structureId: plot.id,
                  item: cropKind,
                  amount: yieldAmt,
                  bonusItem: 'semilla_trigo',
                  bonusAmount: 1,
                  carried: hasStorage,
                  text: hasStorage
                    ? `🌾 Cargó ${yieldAmt} ${cropKind === 'hierba_gatera' ? 'hierba' : 'trigo'}`
                    : `+${yieldAmt} ${cropKind === 'hierba_gatera' ? 'hierba gatera' : 'trigo'}`,
                  color: cropKind === 'hierba_gatera' ? '#5ad68d' : '#ffd166',
                });
              }
            }
          } else {
            m.state = 'move';
          }
          continue;
        }
      }
      // If no built farm plots exist yet (or need seeds), fall through to gather bushes/ferns for seeds & fiber
    }

    if (orderKind === 'gather' || orderKind === 'build') {
      const anchorX = m.order.x ?? ctx.campfireX;
      const anchorY = m.order.y ?? ctx.campfireY;
      // Filter resources by specialized job when autonomous!
      const jobFilter = !isManualOrder
        ? effectiveJob === 'lenador'
          ? (r: ResourceInstance) => isTreeKind(r.kind)
          : effectiveJob === 'minero'
            ? (r: ResourceInstance) => isOreOrRockKind(r.kind)
            : effectiveJob === 'granjero'
              ? (r: ResourceInstance) =>
                  r.kind === 'bush' ||
                  r.kind === 'berry_bush' ||
                  r.kind === 'fern' ||
                  r.kind === 'reed' ||
                  r.kind === 'mushroom' ||
                  r.kind === 'wildflower'
              : undefined
        : undefined;

      const res =
        (jobFilter ? findNearestResource(anchorX, anchorY, ctx.resources, 340, jobFilter) : null) ??
        findNearestResource(anchorX, anchorY, ctx.resources, 280, (r) => r.kind !== 'sapling');

      if (res) {
        const enforcesTools = ctx.inventory !== undefined;
        const isTree = isTreeKind(res.kind);
        const isOre = isOreOrRockKind(res.kind);
        const isHardOre = res.kind === 'veta_hierro' || res.kind === 'veta_oro' || res.kind === 'veta_cobre';
        const isCrystalOre = res.kind === 'crystal' || res.kind === 'veta_cristal' || res.kind === 'obsidiana';

        const missingAxe = enforcesTools && isTree && !buffs.hasAxe;
        const missingPick = enforcesTools && isOre && !buffs.hasPickaxe;
        const weakPick =
          enforcesTools &&
          isOre &&
          buffs.hasPickaxe &&
          ((isHardOre && buffs.pickaxeMaterial === 'madera') ||
            (isCrystalOre && (buffs.pickaxeMaterial === 'madera' || buffs.pickaxeMaterial === 'piedra')));

        m.taskLabel = missingAxe
          ? 'Sin Hacha'
          : missingPick
            ? 'Sin Pico'
            : weakPick
              ? 'Pico débil'
              : !isManualOrder && effectiveJob === 'lenador'
                ? 'Talando'
                : !isManualOrder && effectiveJob === 'minero'
                  ? 'Minando'
                  : !isManualOrder && effectiveJob === 'granjero'
                    ? 'Semillas'
                    : 'Recolectando';
        const dist = moveToward(m, res.x, res.y, moveSpeed, dt, ctx.isWalkable);
        if (dist <= 28) {
          m.state = 'gather';
          if (m.attackCd <= 0) {
            // Calm, deliberate Minecraft-style chop/mine rhythm!
            m.attackCd = Math.max(1.85, 2.75 / haste);
            if (missingPick || weakPick) {
              m.bubbleText = missingPick ? '⛏️ ¡Necesito Pico!' : '⛏️ ¡Pico muy débil!';
              m.bubbleTimer = 2.4;
              res.shakeTimer = 0.08;
              continue;
            }
            if (missingAxe) {
              m.bubbleText = '🪓 ¡Necesito Hacha!';
              m.bubbleTimer = 2.4;
            }
            const toolPower = isTree
              ? missingAxe
                ? 0.35
                : 1.05 + buffs.axePowerBonus
              : isOre
                ? 1.05 + buffs.pickaxePowerBonus
                : 1.15;
            res.hp -= toolPower;
            res.hitFlash = 0.16;
            res.shakeTimer = 0.14;
            if (res.hp <= 0) {
              const loot = ctx.getResourceLoot(res.kind);
              if (loot) {
                const yieldAmt = Math.max(
                  1,
                  Math.round(loot.amount * buffs.gatherMultiplier)
                );
                m.tasksCompleted += 1;
                const bonusItem = isTreeKind(res.kind)
                  ? 'brote'
                  : res.kind === 'bush' || res.kind === 'fern' || res.kind === 'reed'
                    ? 'semilla_trigo'
                    : res.kind === 'berry_bush'
                      ? 'bayas'
                      : undefined;
                const bonusAmount = bonusItem ? (bonusItem === 'semilla_trigo' ? 2 : 1) : undefined;
                const hasStorage = Boolean(findBestStorage(m.x, m.y, loot.item, ctx.structures));
                if (hasStorage) {
                  m.carryingItem = loot.item;
                  m.carryingAmount = yieldAmt;
                }
                events.push({
                  type: 'gather_loot',
                  x: res.x,
                  y: res.y,
                  michiId: m.instanceId,
                  item: loot.item,
                  amount: yieldAmt,
                  bonusItem,
                  bonusAmount,
                  carried: hasStorage,
                  text: hasStorage
                    ? bonusItem
                      ? `Cargó ${yieldAmt} ${loot.item} · +${bonusAmount} ${bonusItem}`
                      : `Cargó ${yieldAmt} ${loot.item}`
                    : bonusItem
                      ? `+${yieldAmt} ${loot.item} · +${bonusAmount} ${bonusItem}`
                      : `+${yieldAmt} ${loot.item}`,
                  color: '#a3f78b',
                });
                // Licenciado Miau secret: quarterly bonus every 10 tasks!
                if (m.defId === 'licenciado_miau' && m.tasksCompleted % 10 === 0) {
                  m.secretUnlocked = true;
                  m.bubbleText = '¡Cierre trimestral! 💼';
                  m.bubbleTimer = 3.0;
                  events.push({
                    type: 'quarterly_bonus',
                    x: m.x,
                    y: m.y - 20,
                    michiId: m.instanceId,
                    item: 'mineral',
                    amount: 4,
                    text: '¡Cierre trimestral +4 mineral!',
                    color: '#ffd166',
                  });
                }
              }
            }
          }
        } else {
          m.state = 'move';
        }
        continue;
      }
    }

    // Defend / patrol around anchor or campfire
    m.taskLabel = m.order.kind === 'defend' || effectiveJob === 'guardia' ? 'Guardia' : 'Patrullando';
    const baseX = m.order.x ?? ctx.campfireX;
    const baseY = m.order.y ?? ctx.campfireY;
    const orbitIdx = parseInt(m.instanceId.split('_')[1] || '1', 10);
    const orbitAngle = orbitIdx * 1.7 + m.animPhase * 0.024;
    const patrolX = baseX + Math.cos(orbitAngle) * 62;
    const patrolY = baseY + Math.sin(orbitAngle) * 48;
    const dist = moveToward(m, patrolX, patrolY, moveSpeed * 0.48, dt, ctx.isWalkable);
    m.state = dist > 8 ? 'move' : 'idle';
  }

  // Soft separation so colony michis never stack on top of each other
  for (let i = 0; i < colony.michis.length; i++) {
    for (let j = i + 1; j < colony.michis.length; j++) {
      const a = colony.michis[i];
      const b = colony.michis[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.01 && dist < 20) {
        const push = (20 - dist) * 0.25;
        const nx = dx / dist;
        const ny = dy / dist;
        if (a.instanceId !== colony.heroInstanceId) {
          a.x -= nx * push;
          a.y -= ny * push;
        }
        if (b.instanceId !== colony.heroInstanceId) {
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
  }

  return events;
}

function findNearestEnemy(
  x: number,
  y: number,
  enemies: ColonyEnemyRef[],
  maxDist: number
): ColonyEnemyRef | null {
  let best: ColonyEnemyRef | null = null;
  let bestD = maxDist;
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

function findNearestBlueprint(
  x: number,
  y: number,
  structures: KingdomStructureInstance[]
): KingdomStructureInstance | null {
  let best: KingdomStructureInstance | null = null;
  let bestD = Infinity;
  for (const s of structures) {
    if (s.built) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function findDamagedStructure(
  x: number,
  y: number,
  structures: KingdomStructureInstance[]
): KingdomStructureInstance | null {
  let best: KingdomStructureInstance | null = null;
  let bestD = Infinity;
  for (const s of structures) {
    if (!s.built || s.hp >= s.maxHp) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function findBestFarmPlot(
  x: number,
  y: number,
  structures: KingdomStructureInstance[]
): KingdomStructureInstance | null {
  let bestReady: KingdomStructureInstance | null = null;
  let bestReadyD = Infinity;
  let bestGrowing: KingdomStructureInstance | null = null;
  let bestGrowingD = Infinity;
  for (const s of structures) {
    if (!s.built || s.kind !== 'parcela') continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if ((s.cropProgress ?? 0) >= 1) {
      if (d < bestReadyD) {
        bestReadyD = d;
        bestReady = s;
      }
    } else if (d < bestGrowingD) {
      bestGrowingD = d;
      bestGrowing = s;
    }
  }
  return bestReady ?? bestGrowing;
}

function findSaplingSpot(
  campfireX: number,
  campfireY: number,
  seedIdx: number,
  structures: KingdomStructureInstance[],
  resources: ResourceInstance[],
  isWalkable: (x: number, y: number, allowWaterBridge?: boolean) => boolean
): { x: number; y: number } | null {
  for (let i = 0; i < 12; i++) {
    const angle = ((seedIdx + i * 2.39996) % (Math.PI * 2));
    const radius = 128 + ((seedIdx * 23 + i * 37) % 105);
    const sx = Math.round(campfireX + Math.cos(angle) * radius);
    const sy = Math.round(campfireY + Math.sin(angle) * radius);
    if (!isWalkable(sx, sy, false)) continue;
    const tooCloseStruct = structures.some((s) => Math.hypot(s.x - sx, s.y - sy) < 58);
    if (tooCloseStruct) continue;
    const tooCloseRes = resources.some((r) => r.hp > 0 && Math.hypot(r.x - sx, r.y - sy) < 42);
    if (tooCloseRes) continue;
    return { x: sx, y: sy };
  }
  return null;
}

function findNearestResource(
  x: number,
  y: number,
  resources: ResourceInstance[],
  maxDist: number,
  predicate?: (r: ResourceInstance) => boolean
): ResourceInstance | null {
  let best: ResourceInstance | null = null;
  let bestD = maxDist;
  for (const r of resources) {
    if (r.hp <= 0) continue;
    if (predicate && !predicate(r)) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

const AGRI_ITEMS = new Set(['trigo', 'semilla_trigo', 'harina', 'pan', 'bayas', 'hierba_gatera', 'hongo']);

function findBestStorage(
  x: number,
  y: number,
  item: string,
  structures: KingdomStructureInstance[]
): KingdomStructureInstance | null {
  const isAgri = AGRI_ITEMS.has(item);
  const preferredOrder = isAgri
    ? (['granero', 'cofre', 'almacen', 'castillo'] as const)
    : (['almacen', 'cofre', 'castillo', 'granero'] as const);

  for (const kind of preferredOrder) {
    let best: KingdomStructureInstance | null = null;
    let bestD = Infinity;
    for (const s of structures) {
      if (!s.built || s.kind !== kind) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    if (best) return best;
  }
  return null;
}
