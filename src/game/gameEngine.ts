import { WildlifeManager } from './wildlife';
import {
  getEnemyDef,
  getItemDef,
  getMachineDef,
  getRecipeDef,
  getResourceDef,
  RESOURCE_BONUS_DROPS,
} from './gameData';
import {
  addItemToInventory,
  craftRecipe,
  formatClock,
  getAttackPower,
  getHotbarItems,
  getNightDarkness,
  getToolPowerFor,
  hasItems,
  isHotbarConsumable,
  isNightAt,
  spendItemsFromInventory,
} from './gameRules';
import {
  assignMichiJob as assignJobInColony,
  ColonyEnemyRef,
  ColonyState,
  CommandTarget,
  computeKingdomBuffs,
  createStarterColony,
  getColonyCapacity,
  getHeroMichi,
  getStorageCapacity,
  getStoredItemCount,
  issueColonyCommand,
  KingdomBuffs,
  petMichi,
  recruitBananaSoldier,
  setHeroMichi,
  stepColonyAI,
  summonMichiAtSanctuary,
  triggerMichiAbility,
} from './colonySim';
import {
  BANANA_SOLDIER_DEF_ID,
  DRAG_PLACE_KINDS,
  getMichiDef,
  getStructureDef,
  KINGDOM_ERAS,
  KingdomEra,
  KingdomStructureInstance,
  MICHI_JOBS,
  MICHIS_LIST,
  MichiInstance,
  MichiJob,
  MichiOrderKind,
  MichiSquad,
  snapStructureCoords,
  StructureKind,
  TANK_BLUEPRINTS,
  TankEntity,
  TankKind,
  WALL_STRUCTURE_KINDS,
} from './michiData';
import { MachineSim } from './machineSim';
import { SoundFx } from './soundFx';
import {
  BiomeId,
  CHUNK_PX,
  CHUNK_TILES,
  parseWorldSeed,
  ResourceInstance,
  TILE_SIZE,
  WorldGen,
} from './worldGen';
import { CanvasRenderer, FloatingText, Particle, Projectile, SaplingEntity, TreasureChest } from './canvasRenderer';

export type GameModeState = 'title' | 'playing' | 'paused' | 'defeat';

export interface EnemyEntity extends ColonyEnemyRef {
  type: string;
  radius: number;
  speed: number;
  rate: number;
  color: string;
  boss: boolean;
  homeX?: number;
  homeY?: number;
  landmarkId?: string;
  attackCd: number;
  telegraphTimer: number;
  telegraphDirX: number;
  telegraphDirY: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  animPhase: number;
  drop: { item: string; amount: number };
  score: number;
}

export interface HudMichiSummary {
  instanceId: string;
  defId: string;
  name: string;
  nickname: string;
  role: string;
  rarity: string;
  squad: MichiSquad;
  job: MichiJob;
  hp: number;
  maxHp: number;
  taskLabel: string;
  state: MichiInstance['state'];
  orderKind: MichiOrderKind;
  isHero: boolean;
  secretUnlocked: boolean;
  abilityCd: number;
  abilityMaxCd: number;
  abilityName: string;
  abilityActive: boolean;
}

export interface HudStorageView {
  id: string;
  kind: StructureKind;
  name: string;
  items: Record<string, number>;
  used: number;
  capacity: number;
}

export interface HudSnapshot {
  mode: GameModeState;
  heroName: string;
  heroDefId: string;
  heroAbilityName: string;
  heroAbilityDesc: string;
  heroAbilityCd: number;
  heroAbilityMaxCd: number;
  heroAbilityActive: boolean;
  health: number;
  maxHealth: number;
  day: number;
  clock: string;
  isNight: boolean;
  biome: BiomeId;
  biomeName: string;
  waveActive: boolean;
  waveNumber: number;
  enemiesAlive: number;
  score: number;
  morale: number;
  era: KingdomEra;
  eraName: string;
  eraRoman: string;
  castleName: string;
  bananaSoldiersCount: number;
  barracksCount: number;
  foundriesCount: number;
  tankFactoriesCount: number;
  tanksCount: number;
  activeTankKind: TankKind | null;
  activeTankName: string | null;
  activeTankHp: number;
  activeTankMaxHp: number;
  activeTankRamCd: number;
  saplingsCount: number;
  farmPlotsCount: number;
  windmillsCount: number;
  bakeriesCount: number;
  hornRallied: boolean;
  inventory: Record<string, number>;
  hotbar: string[];
  selectedItem: string;
  selectedTarget: CommandTarget;
  pendingOrder: MichiOrderKind | null;
  buildMode: boolean;
  buildKind: StructureKind;
  michis: HudMichiSummary[];
  unlockedIds: string[];
  totalMichis: number;
  colonyCapacity: number;
  storageUsed: number;
  storageCapacity: number;
  openStorage: HudStorageView | null;
  buffs: KingdomBuffs;
  speedBuffTimer: number;
  attackBuffTimer: number;
  contextHint: string;
  toast: string;
  muted: boolean;
  hasSave: boolean;
  structuresBuilt: number;
  blueprintsPending: number;
  heroX: number;
  heroY: number;
  heroFacingX: number;
  heroFacingY: number;
  michiPositions: Array<{ x: number; y: number; isHero: boolean }>;
  structurePositions: Array<{ x: number; y: number; kind: string }>;
  exploredKeys: string[];
  discoveredLandmarks: string[];
  clearedLandmarks: string[];
  seed: number;
  seedText: string;
}

const SAVE_KEY = 'michi_mundo_save_v1';

interface SavedKingdom {
  version: number;
  seed: number;
  seedText?: string;
  day: number;
  time: number;
  score: number;
  waveNumber: number;
  era?: KingdomEra;
  morale?: number;
  saplings?: SaplingEntity[];
  tanks?: TankEntity[];
  discoveredLandmarks?: Record<string, boolean>;
  clearedLandmarks?: Record<string, boolean>;
  inventory: Record<string, number>;
  removed: Record<string, boolean>;
  openedChests: Record<string, boolean>;
  colony: ColonyState;
  structures: KingdomStructureInstance[];
}

export class GameEngine {
  public mode: GameModeState = 'title';
  public seed = 12345;
  public seedText = '12345';
  public worldGen = new WorldGen(12345);
  public machineSim = new MachineSim();
  public sound = new SoundFx();
  public renderer: CanvasRenderer;

  public colony: ColonyState = createStarterColony(0, -34);
  public structures: KingdomStructureInstance[] = [];
  public tanks: TankEntity[] = [];
  public activeTankId: string | null = null;
  public saplings: SaplingEntity[] = [];
  public chests: TreasureChest[] = [];
  public openedChests: Record<string, boolean> = {};
  public discoveredLandmarks: Record<string, boolean> = {};
  public clearedLandmarks: Record<string, boolean> = {};
  private spawnedLandmarks = new Set<string>();
  private landmarkCooldowns: Record<string, number> = {};
  public wildlife = new WildlifeManager();
  public enemies: EnemyEntity[] = [];
  public projectiles: Projectile[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public abilityRings: Array<{ x: number; y: number; radius: number; maxRadius: number; color: string; life: number; maxLife: number }> = [];
  public rainbowTrail: Array<{ x: number; y: number; life: number }> = [];

  public inventory: Record<string, number> = {};
  public removed: Record<string, boolean> = {};
  public selectedItem = '';
  public buildMode = false;
  public buildKind: StructureKind = 'parcela';
  public pendingOrder: MichiOrderKind | null = null;
  public era: KingdomEra = 1;
  public morale = 84;
  public hornRallied = false;

  public day = 1;
  public time = 0.44;
  public waveNumber = 0;
  public waveActive = false;
  public waveSpawnQueue: string[] = [];
  public waveSpawnTimer = 0;
  public score = 0;

  public cameraX = 0;
  public cameraY = -66;
  public shakeTrauma = 0;
  public hitstopTimer = 0;
  public elapsed = 0;
  public heroAttackSwing = 0;
  public heroAttackCd = 0;
  public heroStepTimer = 0;
  public heroHurtCd = 0;
  public speedBuffTimer = 0;
  public attackBuffTimer = 0;

  public chunks = new Map<string, ResourceInstance[]>();
  private keys = new Set<string>();
  private isDraggingBuild = false;
  private lastDragCell = '';
  private pointerScreenX = 0;
  private pointerScreenY = 0;
  private pointerWorldX = 0;
  private pointerWorldY = 0;
  private canvas: HTMLCanvasElement;
  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private lastTs = 0;
  private hudAccum = 0;
  private saveAccum = 0;
  private foodAccum = 0;
  private nextEnemyId = 1;
  private nextStructureId = 10;
  private nextSaplingId = 1;
  private nextTankId = 1;
  private toastText = '';
  private toastTimer = 0;
  private exploredRegions = new Set<string>();
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onOpenModal: (modal: 'sanctuary' | 'build' | 'craft' | 'inventory' | 'pause' | 'map' | 'king' | 'era' | 'storage' | 'hangar' | null) => void;
  private openStorageId: string | null = null;
  private modalOpen = false;
  private destroyed = false;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onOpenModal: (modal: 'sanctuary' | 'build' | 'craft' | 'inventory' | 'pause' | 'map' | 'king' | 'era' | 'storage' | 'hangar' | null) => void
  ) {
    this.canvas = canvas;
    this.onHudUpdate = onHudUpdate;
    this.onOpenModal = onOpenModal;
    this.renderer = new CanvasRenderer(canvas);

    this.initNewKingdom(false);
    this.bindEvents();
    this.startLoop();
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) this.keys.clear();
  }

  public hasSavedGame(): boolean {
    try {
      return Boolean(window.localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  private getCampfirePos(): { x: number; y: number } {
    const camp = this.structures.find((s) => s.kind === 'fogata');
    return camp ? { x: camp.x, y: camp.y } : { x: 0, y: -34 };
  }

  private getSanctuaryPos(): { x: number; y: number } {
    const s = this.structures.find((st) => st.kind === 'santuario');
    return s ? { x: s.x, y: s.y } : { x: 88, y: 36 };
  }

  public initNewKingdom(enterPlaying: boolean, seedInput?: string): void {
    const prevSeed = this.seed;
    const trimmed = (seedInput ?? '').trim();
    this.seed = trimmed ? parseWorldSeed(trimmed) : 12345;
    this.seedText = trimmed || String(this.seed);
    if (prevSeed !== this.seed) {
      this.worldGen = new WorldGen(this.seed);
      this.renderer.resetWorldCache();
    }
    this.worldGen.mineCooldowns.clear();
    this.machineSim = new MachineSim();
    this.chunks.clear();
    this.removed = {};
    this.openedChests = {};
    this.wildlife.reset();
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.abilityRings = [];
    this.rainbowTrail = [];
    this.day = 1;
    this.time = 0.44;
    this.waveNumber = 0;
    this.waveActive = false;
    this.waveSpawnQueue = [];
    this.score = 0;
    this.era = 1;
    this.morale = 84;
    this.speedBuffTimer = 0;
    this.attackBuffTimer = 0;
    this.foodAccum = 0;
    this.hornRallied = false;
    this.saplings = [];
    this.tanks = [];
    this.activeTankId = null;
    this.buildMode = false;
    this.pendingOrder = null;
    this.openStorageId = null;
    this.exploredRegions.clear();
    this.markExploredAround(0, 0);
    for (const m of this.worldGen.mines) m.cooldown = 0;

    // Starter kingdom supplies including planks, sticks, seeds, wheat, bread & starter tools
    this.inventory = {
      madera: 20,
      tablones: 8,
      palos: 4,
      piedra: 16,
      fibra: 10,
      semilla_trigo: 6,
      mineral: 6,
      lingote: 2,
      gel: 2,
      brote: 3,
      trigo: 4,
      pan: 5,
      hacha_piedra: 1,
      pico_piedra: 1,
    };
    this.selectedItem = 'hacha_piedra';

    this.structures = [
      {
        id: 'st_castillo',
        kind: 'castillo',
        x: 0,
        y: -102,
        hp: 600,
        maxHp: 600,
        built: true,
        buildProgress: 8,
        buildWork: 8,
        fireCooldown: 0,
        hitFlash: 0,
      },
      {
        id: 'st_fogata',
        kind: 'fogata',
        x: 0,
        y: -34,
        hp: 140,
        maxHp: 140,
        built: true,
        buildProgress: 3,
        buildWork: 3,
        fireCooldown: 0,
        hitFlash: 0,
      },
      {
        id: 'st_santuario',
        kind: 'santuario',
        x: 92,
        y: 36,
        hp: 260,
        maxHp: 260,
        built: true,
        buildProgress: 6,
        buildWork: 6,
        fireCooldown: 0,
        hitFlash: 0,
      },
      {
        id: 'st_cabana',
        kind: 'cabana',
        x: 164,
        y: -14,
        hp: 160,
        maxHp: 160,
        built: true,
        buildProgress: 4.5,
        buildWork: 4.5,
        fireCooldown: 0,
        hitFlash: 0,
      },
      {
        id: 'st_cuartel_1',
        kind: 'cuartel',
        x: 112,
        y: -76,
        hp: 220,
        maxHp: 220,
        built: true,
        buildProgress: 4.2,
        buildWork: 4.2,
        fireCooldown: 0,
        hitFlash: 0,
      },
      {
        id: 'st_cofre',
        kind: 'cofre',
        x: -74,
        y: 26,
        hp: 110,
        maxHp: 110,
        built: true,
        buildProgress: 2.5,
        buildWork: 2.5,
        fireCooldown: 0,
        hitFlash: 0,
        storedItems: {
          madera: 6,
          piedra: 4,
          semilla_trigo: 3,
          pan: 2,
        },
      },
      {
        id: 'st_parcela_1',
        kind: 'parcela',
        x: -116,
        y: -34,
        hp: 90,
        maxHp: 90,
        built: true,
        buildProgress: 2.2,
        buildWork: 2.2,
        fireCooldown: 0,
        hitFlash: 0,
        cropProgress: 0.72,
        cropKind: 'trigo',
        planted: true,
      },
    ];
    this.syncMachineSim();

    this.colony = createStarterColony(0, -34);
    // Deploy 2 loyal starter Michi Banana soldiers outside the Cuartel Banana!
    recruitBananaSoldier(this.colony, this.inventory, 112, -52, 36, false, true);
    recruitBananaSoldier(this.colony, this.inventory, 88, -68, 36, false, true);

    // Reset landmark exploration state & build all island + landmark chests!
    this.discoveredLandmarks = {};
    this.clearedLandmarks = {};
    this.spawnedLandmarks.clear();
    this.landmarkCooldowns = {};
    this.chests = this.buildWorldChests();

    // Spawn cozy island goblin/bug camp across the north river
    this.spawnCampEnemies();

    const hero = getHeroMichi(this.colony);
    this.cameraX = enterPlaying ? hero.x : 0;
    this.cameraY = enterPlaying ? hero.y - 24 : -78;

    this.ensureChunksAround(0, 0);
    this.setMode(enterPlaying ? 'playing' : 'title');
    if (enterPlaying) {
      this.showToast('¡Bienvenido a Michi Mundo! Usa 1-4 para comandar o E en el Santuario.');
    }
    this.emitHud();
  }

  private buildWorldChests(): TreasureChest[] {
    const list: TreasureChest[] = [
      {
        id: 'chest_islet_nw',
        x: this.worldGen.treasureIsland.x,
        y: this.worldGen.treasureIsland.y,
        opened: Boolean(this.openedChests.chest_islet_nw),
        loot: { madera: 8, piedra: 6, mineral: 5, gel: 3 },
      },
      {
        id: 'chest_camp_n',
        x: this.worldGen.campIsland.x + 34,
        y: this.worldGen.campIsland.y - 10,
        opened: Boolean(this.openedChests.chest_camp_n),
        loot: { madera: 10, piedra: 8, mineral: 6, gel: 4 },
      },
      {
        id: 'chest_ruins_sw',
        x: this.worldGen.ruinCenter.x,
        y: this.worldGen.ruinCenter.y,
        opened: Boolean(this.openedChests.chest_ruins_sw),
        loot: { madera: 12, piedra: 10, mineral: 8, gel: 5 },
      },
    ];
    for (const lm of this.worldGen.landmarks) {
      if (!lm.chestLoot) continue;
      const cid = `chest_${lm.id}`;
      list.push({
        id: cid,
        x: lm.x,
        y: lm.y + 22,
        opened: Boolean(this.openedChests[cid]),
        loot: { ...lm.chestLoot },
        landmarkId: lm.id,
        tier: lm.chestTier,
        sealed: !lm.peaceful && !this.clearedLandmarks[lm.id],
        label: lm.name,
      });
    }
    return list;
  }

  private spawnCampEnemies(): void {
    const camp = this.worldGen.campIsland;
    const spots: Array<[string, number, number]> = [
      ['limo', camp.x - 36, camp.y + 4],
      ['escarabajo', camp.x + 26, camp.y + 8],
      ['limo', camp.x + 6, camp.y - 22],
    ];
    for (const [type, x, y] of spots) {
      this.spawnEnemyAt(type, x, y, camp.x, camp.y);
    }
  }

  public loadSavedKingdom(): boolean {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw) as SavedKingdom;
      if (!saved || saved.version !== 1 || !saved.colony || !Array.isArray(saved.structures)) {
        return false;
      }
      this.seed = saved.seed || 12345;
      this.seedText = saved.seedText || String(this.seed);
      this.worldGen = new WorldGen(this.seed);
      this.renderer.resetWorldCache();
      this.chunks.clear();
      this.day = saved.day || 1;
      this.time = typeof saved.time === 'number' ? saved.time : 0.44;
      this.score = saved.score || 0;
      this.waveNumber = saved.waveNumber || 0;
      this.era = (saved.era === 2 || saved.era === 3 || saved.era === 4 ? saved.era : 1);
      this.morale = typeof saved.morale === 'number' ? saved.morale : 82;
      this.saplings = Array.isArray(saved.saplings) ? saved.saplings : [];
      this.inventory = { ...saved.inventory };
      this.removed = { ...saved.removed };
      this.openedChests = { ...saved.openedChests };
      this.discoveredLandmarks = { ...(saved.discoveredLandmarks ?? {}) };
      this.clearedLandmarks = { ...(saved.clearedLandmarks ?? {}) };
      this.spawnedLandmarks.clear();
      this.landmarkCooldowns = {};
      this.wildlife.reset();
      this.colony = saved.colony;
      for (const m of this.colony.michis) {
        if (!m.job) {
          const def = getMichiDef(m.defId);
          m.job = def?.defaultJob ?? 'guardia';
        }
      }
      this.structures = saved.structures;
      this.tanks = Array.isArray(saved.tanks) ? saved.tanks.filter((t) => t && t.hp > 0) : [];
      this.activeTankId = null;
      this.nextTankId = this.tanks.length + 1;
      if (!this.structures.some((s) => s.kind === 'castillo')) {
        this.structures.unshift({
          id: 'st_castillo',
          kind: 'castillo',
          x: 0,
          y: -102,
          hp: 600 + (this.era - 1) * 250,
          maxHp: 600 + (this.era - 1) * 250,
          built: true,
          buildProgress: 8,
          buildWork: 8,
          fireCooldown: 0,
          hitFlash: 0,
        });
      }
      this.enemies = [];
      this.projectiles = [];
      this.chests = this.buildWorldChests();
      this.spawnCampEnemies();
      this.syncMachineSim();
      const hero = getHeroMichi(this.colony);
      this.cameraX = hero.x;
      this.cameraY = hero.y - 18;
      this.ensureChunksAround(hero.x, hero.y);
      this.setMode('playing');
      this.showToast('Reino cargado correctamente.');
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  public saveKingdom(): void {
    try {
      const payload: SavedKingdom = {
        version: 1,
        seed: this.seed,
        seedText: this.seedText,
        day: this.day,
        time: this.time,
        score: this.score,
        waveNumber: this.waveNumber,
        era: this.era,
        morale: this.morale,
        saplings: this.saplings,
        tanks: this.tanks,
        discoveredLandmarks: this.discoveredLandmarks,
        clearedLandmarks: this.clearedLandmarks,
        inventory: this.inventory,
        removed: this.removed,
        openedChests: this.openedChests,
        colony: this.colony,
        structures: this.structures,
      };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  public setMode(next: GameModeState): void {
    this.mode = next;
    document.body.dataset.state = next;
    this.emitHud();
  }

  public startGame(continueSave = false, seedInput?: string): void {
    if (continueSave && this.loadSavedKingdom()) return;
    this.initNewKingdom(true, seedInput);
  }

  public toggleMute(): void {
    this.sound.muted = !this.sound.muted;
    this.emitHud();
  }

  public selectCommandTarget(target: CommandTarget): void {
    this.colony.selectedTarget = target;
    this.sound.play('command');
    this.emitHud();
  }

  public cycleCommandScope(): void {
    const cur = this.colony.selectedTarget;
    if (cur.scope === 'all') {
      this.colony.selectedTarget = { scope: 'squad', squad: 'recolectores' };
    } else if (cur.scope === 'squad' && cur.squad === 'recolectores') {
      this.colony.selectedTarget = { scope: 'squad', squad: 'constructores' };
    } else if (cur.scope === 'squad' && cur.squad === 'constructores') {
      this.colony.selectedTarget = { scope: 'squad', squad: 'guardia' };
    } else {
      this.colony.selectedTarget = { scope: 'all' };
    }
    this.sound.play('command');
    this.emitHud();
  }

  public assignMichiSquad(instanceId: string, squad: MichiSquad): void {
    const m = this.colony.michis.find((x) => x.instanceId === instanceId);
    if (!m) return;
    m.squad = squad;
    this.sound.play('command');
    this.emitHud();
  }

  public assignMichiJob(instanceId: string, job: MichiJob): void {
    if (assignJobInColony(this.colony, instanceId, job)) {
      const meta = MICHI_JOBS[job];
      const m = this.colony.michis.find((x) => x.instanceId === instanceId);
      const def = m ? getMichiDef(m.defId) : undefined;
      this.sound.play('command');
      this.showToast(`${def?.name ?? 'Michi'} ahora trabaja como ${meta.label}.`);
      this.saveKingdom();
      this.emitHud();
    }
  }

  public selectHotbarItem(itemId: string): void {
    // Clicking an already-selected food/potion slot consumes it directly!
    if (itemId && this.selectedItem === itemId && isHotbarConsumable(itemId)) {
      this.eatFood(itemId);
      if ((this.inventory[itemId] ?? 0) <= 0) {
        this.selectedItem = '';
        this.emitHud();
      }
      return;
    }
    this.selectedItem = itemId;
    this.sound.play('command');
    this.emitHud();
  }

  public selectHotbarIndex(index: number): void {
    const items = getHotbarItems(this.inventory).slice(0, 9);
    if (index < 0 || index >= 9) return;
    const target = items[index] ?? '';
    this.selectedItem = target;
    this.sound.play('command');
    this.emitHud();
  }

  public hostKingdomFeast(): boolean {
    const useCatnip = (this.inventory.hierba_gatera ?? 0) > 0;
    const useBread = (this.inventory.pan ?? 0) > 0;
    const useBerries = (this.inventory.bayas ?? 0) >= 2;
    if (!useCatnip && !useBread && !useBerries) {
      this.showToast('Necesitas Pan Michi, Hierba Gatera o 2 Bayas para el festín.');
      return false;
    }
    const cost: Record<string, number> = useCatnip
      ? { hierba_gatera: 1 }
      : useBread
        ? { pan: 1 }
        : { bayas: 2 };
    const next = spendItemsFromInventory(this.inventory, cost);
    if (!next) return false;
    this.inventory = next;
    this.morale = Math.min(100, this.morale + (useCatnip ? 40 : useBread ? 30 : 18));
    for (const m of this.colony.michis) {
      if (m.hp > 0) {
        m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.25));
        m.bubbleText = useCatnip ? '🌿 ¡Miau turbo!' : '🍞 ¡Qué rico pan!';
        m.bubbleTimer = 2.6;
        this.spawnBurst(m.x, m.y - 8, useCatnip ? '#5ad68d' : '#ffd166', 6);
      }
    }
    this.sound.play('summon');
    this.showToast(
      useCatnip
        ? '¡Festín de Hierba Gatera! Moral y energía al máximo.'
        : '¡Festín Real servido! Tus michis recuperan vida y moral.'
    );
    this.saveKingdom();
    this.emitHud();
    return true;
  }

  public soundKingHorn(): void {
    if (this.mode !== 'playing') return;
    const hero = getHeroMichi(this.colony);
    this.hornRallied = !this.hornRallied;
    const order: MichiOrderKind = this.hornRallied ? 'follow' : 'auto';
    const count = issueColonyCommand(this.colony, order, hero.x, hero.y, undefined, { scope: 'all' });
    this.sound.play('nightHorn');
    this.abilityRings.push({
      x: hero.x,
      y: hero.y,
      radius: 12,
      maxRadius: 110,
      color: '#ffd166',
      life: 0.55,
      maxLife: 0.55,
    });
    this.showToast(
      this.hornRallied
        ? `🎺 ¡Trompeta del Rey! ${count} michis se reúnen contigo.`
        : `🎺 ¡A sus puestos! ${count} michis vuelven a sus oficios.`
    );
    this.emitHud();
  }

  public switchHeroTo(instanceId: string): void {
    if (setHeroMichi(this.colony, instanceId)) {
      const hero = getHeroMichi(this.colony);
      const def = getMichiDef(hero.defId);
      this.sound.play('summon');
      this.showToast(`Ahora controlás a ${def?.name ?? hero.nickname} (${hero.nickname})`);
      this.spawnBurst(hero.x, hero.y, def?.color ?? '#ffe082', 12);
      this.emitHud();
    }
  }

  public summonMichi(specificDefId?: string): { ok: boolean; reason?: string } {
    const sanctuary = this.getSanctuaryPos();
    const cap = getColonyCapacity(this.structures, this.era);
    const res = summonMichiAtSanctuary(
      this.colony,
      this.inventory,
      sanctuary.x,
      sanctuary.y,
      specificDefId,
      cap
    );
    if (!res.ok || !res.michi) {
      if (res.reason) this.showToast(res.reason);
      return { ok: false, reason: res.reason };
    }
    this.inventory = res.inventory;
    const def = getMichiDef(res.michi.defId);
    this.sound.play('summon');
    this.abilityRings.push({
      x: sanctuary.x,
      y: sanctuary.y,
      radius: 10,
      maxRadius: 96,
      color: '#63d8ff',
      life: 0.65,
      maxLife: 0.65,
    });
    this.spawnBurst(res.michi.x, res.michi.y, def?.color ?? '#63d8ff', 18);
    this.showToast(`¡${def?.name ?? 'Michi'} ("${res.michi.nickname}") se unió al reino!`);
    this.score += 50;
    this.saveKingdom();
    this.emitHud();
    return { ok: true };
  }

  public recruitBanana(count = 1): { ok: boolean; recruited: number; reason?: string } {
    const cap = getColonyCapacity(this.structures, this.era);
    const hasArmor = (this.inventory.casco_banana ?? 0) > 0;
    const barracks =
      this.structures.find((s) => s.built && s.kind === 'cuartel') ??
      this.structures.find((s) => s.built && s.kind === 'castillo');
    const origin = barracks ? { x: barracks.x, y: barracks.y + 18 } : this.getCampfirePos();

    let recruited = 0;
    let lastReason: string | undefined;
    for (let i = 0; i < count; i++) {
      const res = recruitBananaSoldier(
        this.colony,
        this.inventory,
        origin.x,
        origin.y,
        cap,
        hasArmor,
        false
      );
      if (!res.ok || !res.michi) {
        lastReason = res.reason;
        break;
      }
      this.inventory = res.inventory;
      recruited += 1;
      this.spawnBurst(res.michi.x, res.michi.y, '#f6d54a', 12);
      this.addFloatingText(res.michi.x, res.michi.y - 16, '¡HAPI HAPI! 🍌', '#ffe875');
    }

    if (recruited === 0) {
      if (lastReason) this.showToast(lastReason);
      return { ok: false, recruited: 0, reason: lastReason };
    }

    this.sound.play('summon');
    this.abilityRings.push({
      x: origin.x,
      y: origin.y,
      radius: 10,
      maxRadius: 88,
      color: '#f6d54a',
      life: 0.55,
      maxLife: 0.55,
    });
    this.score += 30 * recruited;
    this.showToast(
      recruited === 1
        ? '🍌 ¡Nuevo Soldado Michi Banana reclutado para el ejército!'
        : `🍌 ¡Escuadrón de ${recruited} Michis Banana listo para la guerra!`
    );
    this.saveKingdom();
    this.emitHud();
    return { ok: true, recruited };
  }

  public commandBananaArmy(order: MichiOrderKind): void {
    const hero = getHeroMichi(this.colony);
    let count = 0;
    for (const m of this.colony.michis) {
      if (m.instanceId === this.colony.heroInstanceId) continue;
      if (m.defId !== BANANA_SOLDIER_DEF_ID) continue;
      m.order = { kind: order, x: hero.x, y: hero.y };
      m.taskLabel =
        order === 'follow' ? '¡Con el Rey!' : order === 'defend' ? 'Guardia Banana' : 'Patrulla';
      m.bubbleText = order === 'follow' ? '¡A SUS ÓRDENES! 🍌' : '¡CARGA BANANA! ⚔️';
      m.bubbleTimer = 2.4;
      count++;
    }
    this.sound.play('command');
    this.showToast(
      count > 0
        ? `🍌 Orden enviada a ${count} Michi${count > 1 ? 's' : ''} Banana.`
        : 'Todavía no tenés soldados Michi Banana disponibles.'
    );
    this.emitHud();
  }

  public advanceKingdomEra(): { ok: boolean; reason?: string } {
    if (this.era >= 4) {
      this.showToast('¡Tu Reino ya alcanzó la Era IV Imperial!');
      return { ok: false, reason: 'Era máxima alcanzada.' };
    }
    const nextEra = (this.era + 1) as KingdomEra;
    const def = KINGDOM_ERAS[nextEra];
    if (!hasItems(this.inventory, def.upgradeCost)) {
      this.showToast(`Faltan suministros para ascender a Era ${def.roman} (${def.name}).`);
      return { ok: false, reason: 'Faltan suministros.' };
    }
    const nextInv = spendItemsFromInventory(this.inventory, def.upgradeCost);
    if (!nextInv) return { ok: false, reason: 'Faltan suministros.' };
    this.inventory = nextInv;
    this.era = nextEra;
    this.score += 250 * nextEra;

    const castle = this.structures.find((s) => s.kind === 'castillo');
    if (castle) {
      castle.maxHp = 600 + (this.era - 1) * 250;
      castle.hp = castle.maxHp;
      this.abilityRings.push({
        x: castle.x,
        y: castle.y,
        radius: 18,
        maxRadius: 180,
        color: def.color,
        life: 0.9,
        maxLife: 0.9,
      });
      this.spawnBurst(castle.x, castle.y - 16, def.color, 34);
      this.addFloatingText(castle.x, castle.y - 42, `👑 ¡ERA ${def.roman}: ${def.castleName.toUpperCase()}!`, def.color);
    }

    for (const m of this.colony.michis) {
      if (m.hp > 0) {
        m.hp = m.maxHp;
        m.bubbleText = `¡ERA ${def.roman}! 🎉`;
        m.bubbleTimer = 3.0;
      }
    }

    this.morale = Math.min(100, this.morale + 15);
    this.sound.play('nightHorn');
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.45);
    this.showToast(`👑 ¡El Reino ascendió a Era ${def.roman}: ${def.name}!`);
    this.saveKingdom();
    this.emitHud();
    return { ok: true };
  }

  public triggerOrderShortcut(kind: MichiOrderKind): void {
    this.buildMode = false;
    const hero = getHeroMichi(this.colony);

    if (kind === 'auto' || kind === 'follow' || kind === 'build') {
      this.pendingOrder = null;
      const count = issueColonyCommand(this.colony, kind, hero.x, hero.y);
      this.sound.play('command');
      const label =
        kind === 'build'
          ? 'Construir planos'
          : kind === 'follow'
            ? '¡Seguir al Héroe!'
            : 'Modo Autónomo';
      this.showToast(
        count > 0
          ? `Orden "${label}" enviada a ${count} michi${count > 1 ? 's' : ''}.`
          : 'No hay michis en el grupo seleccionado.'
      );
      this.emitHud();
      return;
    }

    // For gather / defend: immediately order around hero AND allow clicking anywhere on map to pinpoint!
    const count = issueColonyCommand(this.colony, kind, hero.x, hero.y);
    this.pendingOrder = kind;
    this.sound.play('command');
    this.showToast(
      count > 0
        ? `Orden "${kind === 'gather' ? 'Recolectar' : 'Defender'}" activa (${count}). Clic en el mapa para marcar punto.`
        : 'Seleccioná un michi o escuadrón primero.'
    );
    this.emitHud();
  }

  public toggleBuildMode(kind?: StructureKind): void {
    if (kind) {
      this.buildKind = kind;
      this.buildMode = true;
      this.pendingOrder = null;
    } else {
      this.buildMode = !this.buildMode;
      if (this.buildMode) this.pendingOrder = null;
    }
    this.emitHud();
  }

  public placeBlueprintAt(wx: number, wy: number, silentOnBusy = false): boolean {
    const def = getStructureDef(this.buildKind);
    if (!def) return false;
    const minEra = def.minEra ?? 1;
    if (minEra > this.era) {
      const req = KINGDOM_ERAS[minEra];
      this.showToast(`${def.name} requiere Era ${req.roman} (${req.name}).`);
      return false;
    }

    const snapped = snapStructureCoords(def.id, wx, wy);
    const px = snapped.x;
    const py = snapped.y;

    const gx = Math.floor(px / TILE_SIZE);
    const gy = Math.floor(py / TILE_SIZE);
    const tile = this.worldGen.sample(gx, gy);

    if (def.id === 'puente') {
      if (!tile.water) {
        if (!silentOnBusy) this.showToast('El Puente de Madera se coloca sobre el agua.');
        return false;
      }
    } else if (tile.water) {
      if (!silentOnBusy) this.showToast('Esa estructura debe ir en tierra firme.');
      return false;
    }

    const isDragKind = DRAG_PLACE_KINDS.has(def.id);
    for (const s of this.structures) {
      const bothGrid = isDragKind && DRAG_PLACE_KINDS.has(s.kind);
      const compact =
        s.kind === 'puente' ||
        DRAG_PLACE_KINDS.has(s.kind) ||
        isDragKind;
      const minGap = bothGrid ? 24 : compact ? 22 : 34;
      if (Math.hypot(s.x - px, s.y - py) < minGap) {
        if (!silentOnBusy) this.showToast('Ya hay una estructura muy cerca.');
        return false;
      }
    }

    if (!hasItems(this.inventory, def.cost)) {
      if (!silentOnBusy) this.showToast(`Faltan materiales para ${def.name}.`);
      this.buildMode = false;
      this.isDraggingBuild = false;
      this.emitHud();
      return false;
    }

    const nextInv = spendItemsFromInventory(this.inventory, def.cost);
    if (!nextInv) return false;
    this.inventory = nextInv;

    const inst: KingdomStructureInstance = {
      id: `st_${this.nextStructureId++}`,
      kind: def.id,
      x: px,
      y: py,
      hp: Math.round(def.maxHp * 0.35),
      maxHp: def.maxHp,
      built: false,
      buildProgress: 0,
      buildWork: def.buildWork,
      fireCooldown: 0,
      hitFlash: 0,
      cropProgress: def.id === 'parcela' ? 0 : undefined,
      cropKind: def.id === 'parcela' ? 'trigo' : undefined,
      planted: def.id === 'parcela' ? false : undefined,
      workTimer: 0,
      gateOpen: def.id === 'porton' ? false : undefined,
      trapCooldown: def.id === 'trampa_estacas' ? 0 : undefined,
    };
    this.structures.push(inst);
    this.sound.play('place');
    this.spawnBurst(px, py, '#ffe082', 10);

    // Automatically call free/constructor michis to build!
    issueColonyCommand(this.colony, 'build', px, py, inst.id, {
      scope: 'squad',
      squad: 'constructores',
    });
    if (isDragKind && hasItems(this.inventory, def.cost)) {
      if (!silentOnBusy) {
        this.showToast(`${def.name} colocada. Arrastra o haz clic para seguir (Clic der. / Esc sale).`);
      }
    } else {
      this.showToast(`Plano de ${def.name} colocado. ¡Tus michis van a construirlo!`);
      this.buildMode = false;
      this.isDraggingBuild = false;
    }
    this.saveKingdom();
    this.emitHud();
    return true;
  }

  public craft(recipeId: string): boolean {
    const recipe = getRecipeDef(recipeId);
    const hasBench = this.structures.some((s) => s.built && s.kind === 'mesa_crafteo');
    if (recipe?.requiresBench && !hasBench) {
      this.showToast('Necesitas construir una Mesa de Crafteo para esta receta.');
      return false;
    }
    const hasApothecary = this.structures.some((s) => s.built && s.kind === 'botica');
    if (recipe?.requiresApothecary && !hasApothecary) {
      this.showToast('Necesitas construir una Botica Michi para destilar esta poción.');
      return false;
    }
    const res = craftRecipe(this.inventory, recipeId);
    if (!res.ok) {
      this.showToast('Faltan materiales para esa receta.');
      return false;
    }
    this.inventory = res.inventory;
    if (res.craftedId && getHotbarItems(this.inventory).includes(res.craftedId)) {
      this.selectedItem = res.craftedId;
    }
    this.sound.play('craft');
    if (res.craftedId === 'casco_banana') {
      for (const m of this.colony.michis) {
        if (m.defId === BANANA_SOLDIER_DEF_ID) {
          m.maxHp += 35;
          m.hp = Math.min(m.maxHp, m.hp + 35);
          m.defenseBonus += 3;
          m.bubbleText = '🛡️ ¡Armadura Banana!';
          m.bubbleTimer = 2.6;
        }
      }
      this.showToast('🍌 ¡Armadura Banana forjada! Todos tus Michis Banana son más resistentes.');
    } else if (
      res.craftedId === 'armadura_cuero' ||
      res.craftedId === 'armadura_bronce' ||
      res.craftedId === 'armadura_hierro' ||
      res.craftedId === 'armadura_oro' ||
      res.craftedId === 'armadura_cristal' ||
      res.craftedId === 'armadura_blindada'
    ) {
      const hpBoost =
        res.craftedId === 'armadura_blindada'
          ? 45
          : res.craftedId === 'armadura_cristal'
            ? 30
            : res.craftedId === 'armadura_oro'
              ? 26
              : res.craftedId === 'armadura_hierro'
                ? 20
                : res.craftedId === 'armadura_bronce'
                  ? 16
                  : 12;
      for (const m of this.colony.michis) {
        m.maxHp += hpBoost;
        m.hp = Math.min(m.maxHp, m.hp + hpBoost);
        if (m.job === 'guardia' || m.instanceId === this.colony.heroInstanceId) {
          m.bubbleText = '🛡️ ¡Blindado!';
          m.bubbleTimer = 2.2;
        }
        this.spawnBurst(m.x, m.y - 8, '#ffd166', 6);
      }
      this.showToast('🛡️ ¡Armadura forjada! El Rey y toda la colonia ganan defensa y vida.');
    } else {
      const craftedName = getItemDef(res.craftedId ?? '')?.name ?? res.craftedId;
      this.showToast(`¡Crafteado: ${craftedName}!`);
    }
    this.saveKingdom();
    this.emitHud();
    return true;
  }

  public craftBulk(recipeId: string, times = 5): number {
    const recipe = getRecipeDef(recipeId);
    const hasBench = this.structures.some((s) => s.built && s.kind === 'mesa_crafteo');
    if (recipe?.requiresBench && !hasBench) {
      this.showToast('Necesitas construir una Mesa de Crafteo para esta receta.');
      return 0;
    }
    const hasApothecary = this.structures.some((s) => s.built && s.kind === 'botica');
    if (recipe?.requiresApothecary && !hasApothecary) {
      this.showToast('Necesitas construir una Botica Michi para destilar esta poción.');
      return 0;
    }
    let crafted = 0;
    for (let i = 0; i < times; i++) {
      const res = craftRecipe(this.inventory, recipeId);
      if (!res.ok) break;
      this.inventory = res.inventory;
      crafted += 1;
    }
    if (crafted > 0) {
      this.sound.play('craft');
      this.score += 12 * crafted;
      this.showToast(`Crafteado x${crafted}: ${getItemDef(recipe?.out ?? '')?.name ?? recipeId}`);
      this.saveKingdom();
      this.emitHud();
    } else {
      this.showToast('Faltan materiales para esa receta.');
    }
    return crafted;
  }

  public eatFood(itemId: string): boolean {
    const heals: Record<
      string,
      { hp: number; morale: number; label: string; color?: string; speedSec?: number; atkSec?: number }
    > = {
      pan: { hp: 28, morale: 8, label: 'Pan recién horneado' },
      bayas: { hp: 12, morale: 4, label: 'Bayas Silvestres' },
      hongo: { hp: 10, morale: 2, label: 'Hongo del Bosque' },
      miel: { hp: 14, morale: 6, label: 'Miel Dorada', color: '#f5b841' },
      pescado: { hp: 16, morale: 4, label: 'Pescado Fresco', color: '#78c9e8' },
      queso: { hp: 20, morale: 6, label: 'Queso Artesanal', color: '#ffd97d' },
      jugo_bayas: { hp: 18, morale: 8, label: 'Jugo de Bayas', color: '#e85d75' },
      sopa_hongos: { hp: 36, morale: 12, label: 'Sopa de Hongos', color: '#e09f5a' },
      pastel_miel: { hp: 48, morale: 18, label: 'Pastel de Miel', color: '#ffc857' },
      pocion_vida: { hp: 65, morale: 8, label: 'Poción de Vida', color: '#ff6b9d' },
      elixir_velocidad: {
        hp: 15,
        morale: 6,
        label: 'Elixir de Velocidad',
        color: '#5be4ff',
        speedSec: 45,
      },
      tonico_fuerza: {
        hp: 15,
        morale: 6,
        label: 'Tónico de Fuerza',
        color: '#ff9f43',
        atkSec: 45,
      },
    };
    const info = heals[itemId];
    if (!info || (this.inventory[itemId] ?? 0) <= 0) return false;
    const next = spendItemsFromInventory(this.inventory, { [itemId]: 1 });
    if (!next) return false;
    this.inventory = next;
    const hero = getHeroMichi(this.colony);
    hero.hp = Math.min(hero.maxHp, hero.hp + info.hp);
    this.morale = Math.min(100, this.morale + info.morale);
    if (info.speedSec) {
      this.speedBuffTimer = Math.max(this.speedBuffTimer, info.speedSec);
    }
    if (info.atkSec) {
      this.attackBuffTimer = Math.max(this.attackBuffTimer, info.atkSec);
    }
    this.sound.play('pickup');
    const burstColor = info.color ?? '#8ad876';
    this.spawnBurst(hero.x, hero.y - 10, burstColor, 12);
    const buffTag = info.speedSec
      ? ' · +28% Vel (45s)'
      : info.atkSec
        ? ' · +35% Fuerza (45s)'
        : '';
    this.addFloatingText(hero.x, hero.y - 20, `+${info.hp} HP · +${info.morale} Moral${buffTag}`, burstColor);
    this.showToast(`Consumiste ${info.label} (+${info.hp} vida${buffTag}).`);
    this.saveKingdom();
    this.emitHud();
    return true;
  }

  public getActiveTank(): TankEntity | null {
    if (!this.activeTankId) return null;
    const tank = this.tanks.find((t) => t.id === this.activeTankId && t.hp > 0);
    if (!tank) {
      this.activeTankId = null;
      return null;
    }
    return tank;
  }

  public assembleTank(kind: TankKind): boolean {
    const factory = this.structures.find((s) => s.built && s.kind === 'fabrica_tanques');
    if (!factory) {
      this.showToast('Construye primero una Fábrica de Tanques (Era IV).');
      return false;
    }
    const bp = TANK_BLUEPRINTS[kind];
    if (!hasItems(this.inventory, bp.cost)) {
      this.showToast(`Faltan piezas para ensamblar ${bp.name}.`);
      return false;
    }
    const nextInv = spendItemsFromInventory(this.inventory, bp.cost);
    if (!nextInv) return false;
    this.inventory = nextInv;

    const slotOffset = ((this.tanks.length % 3) - 1) * 44;
    const tank: TankEntity = {
      id: `tank_${this.nextTankId++}`,
      kind,
      x: factory.x + slotOffset,
      y: factory.y + 46,
      hullAngle: Math.PI / 2,
      turretAngle: Math.PI / 2,
      hp: bp.maxHp,
      maxHp: bp.maxHp,
      fireCd: 0,
      ramCd: 0,
      recoil: 0,
      hitFlash: 0,
      treadPhase: 0,
    };
    this.tanks.push(tank);
    this.score += kind === 'michi_tanque' ? 350 : 200;
    this.sound.play('victory');
    this.spawnBurst(tank.x, tank.y, bp.accent, 22);
    this.addFloatingText(tank.x, tank.y - 24, `¡${bp.name} listo!`, bp.accent);
    this.showToast(`¡${bp.name} desplegado! Acércate y pulsa E para manejarlo.`);
    this.saveKingdom();
    this.emitHud();
    return true;
  }

  public toggleMountTank(): boolean {
    const hero = getHeroMichi(this.colony);
    const active = this.getActiveTank();
    if (active) {
      this.activeTankId = null;
      hero.x = active.x + 28;
      hero.y = active.y + 6;
      this.sound.play('command');
      this.showToast(`Bajaste de ${TANK_BLUEPRINTS[active.kind].name}.`);
      this.emitHud();
      return true;
    }
    const nearest = this.tanks.find((t) => t.hp > 0 && Math.hypot(t.x - hero.x, t.y - hero.y) <= 64);
    if (!nearest) return false;
    this.activeTankId = nearest.id;
    hero.x = nearest.x;
    hero.y = nearest.y;
    const bp = TANK_BLUEPRINTS[nearest.kind];
    this.sound.play('command');
    this.spawnBurst(nearest.x, nearest.y - 6, bp.accent, 10);
    this.showToast(`¡Piloteando ${bp.name}! WASD conduce · Clic dispara · Q embiste · E baja.`);
    this.emitHud();
    return true;
  }

  public triggerHeroAbility(): void {
    if (this.mode !== 'playing') return;
    const activeTank = this.getActiveTank();
    if (activeTank) {
      const bp = TANK_BLUEPRINTS[activeTank.kind];
      if (activeTank.ramCd > 0) {
        this.showToast(`Embestida recargando (${activeTank.ramCd.toFixed(1)}s)`);
        return;
      }
      activeTank.ramCd = 5.0;
      const dirX = Math.cos(activeTank.hullAngle);
      const dirY = Math.sin(activeTank.hullAngle);
      const hero = getHeroMichi(this.colony);
      for (let step = 1; step <= 4; step++) {
        const nx = activeTank.x + dirX * 15;
        const ny = activeTank.y + dirY * 15;
        if (this.isWalkable(nx, ny, true)) {
          activeTank.x = nx;
          activeTank.y = ny;
        }
      }
      hero.x = activeTank.x;
      hero.y = activeTank.y;
      this.sound.play('ability');
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.48);
      this.spawnBurst(activeTank.x, activeTank.y, bp.accent, 20);
      this.abilityRings.push({
        x: activeTank.x,
        y: activeTank.y,
        radius: 16,
        maxRadius: 88,
        color: bp.accent,
        life: 0.42,
        maxLife: 0.42,
      });
      this.addFloatingText(
        activeTank.x,
        activeTank.y - 26,
        activeTank.kind === 'michi_tanque' ? '¡EMBESTIDA BLINDADA!' : '¡TURBO EMBISTE!',
        bp.accent
      );
      for (const e of this.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - activeTank.x, e.y - activeTank.y) <= 92) {
          const dx = e.x - activeTank.x;
          const dy = e.y - activeTank.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          e.stunTimer = Math.max(e.stunTimer, 0.9);
          this.damageEnemy(e, bp.ramDamage, (dx / d) * 2.2, (dy / d) * 2.2);
        }
      }
      this.emitHud();
      return;
    }

    const hero = getHeroMichi(this.colony);
    const events = triggerMichiAbility(hero, this.colony, this.enemies);
    if (events.length === 0) {
      this.showToast(`Habilidad recargando (${hero.abilityCd.toFixed(1)}s)`);
      return;
    }
    this.sound.play('ability');
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.35);
    this.applyColonyEvents(events);
    this.emitHud();
  }

  public triggerContextInteract(): void {
    if (this.mode !== 'playing') return;
    const hero = getHeroMichi(this.colony);

    // 00. Dismount current tank or mount a nearby parked tank!
    if (this.toggleMountTank()) return;

    // 0a. Near Fábrica de Tanques -> open Tank Hangar Modal!
    const tankFactory = this.structures.find(
      (s) => s.built && s.kind === 'fabrica_tanques' && Math.hypot(hero.x - s.x, hero.y - s.y) < 74
    );
    if (tankFactory) {
      this.sound.play('command');
      this.onOpenModal('hangar');
      return;
    }

    // 0. Near Royal Castle -> open Era & Castle Progression!
    const castle = this.structures.find((s) => s.built && s.kind === 'castillo');
    if (castle && Math.hypot(hero.x - castle.x, hero.y - castle.y) < 68) {
      this.sound.play('command');
      this.onOpenModal('era');
      return;
    }

    // 0b. Near Cuartel Banana -> quick recruit a Banana Soldier!
    const barracks = this.structures.find(
      (s) => s.built && s.kind === 'cuartel' && Math.hypot(hero.x - s.x, hero.y - s.y) < 58
    );
    if (barracks) {
      this.recruitBanana(1);
      return;
    }

    // 0c. Near Chest / Almacén / Granero / Armería -> open physical Storage Modal!
    const storage = this.structures.find(
      (s) =>
        s.built &&
        this.isStorageKind(s.kind) &&
        Math.hypot(hero.x - s.x, hero.y - s.y) < 62
    );
    if (storage) {
      this.openStorage(storage.id);
      return;
    }

    // 0d. Near Mesa de Crafteo -> open Workshop!
    const workshop = this.structures.find(
      (s) =>
        s.built &&
        s.kind === 'mesa_crafteo' &&
        Math.hypot(hero.x - s.x, hero.y - s.y) < 58
    );
    if (workshop) {
      this.sound.play('command');
      this.onOpenModal('craft');
      return;
    }

    // 1. Near Runic Sanctuary -> open Michi Sanctuary modal!
    const sanc = this.getSanctuaryPos();
    if (Math.hypot(hero.x - sanc.x, hero.y - sanc.y) < 72) {
      this.sound.play('command');
      this.onOpenModal('sanctuary');
      return;
    }

    // 2. Near any World Mine (starter or infinite procedural!) -> extract rich ore vein!
    for (const mine of this.worldGen.getMinesNear(hero.x, hero.y, 120)) {
      if (Math.hypot(hero.x - mine.x, hero.y - mine.y) < 76) {
        const curCd = this.worldGen.mineCooldowns.get(mine.id) ?? mine.cooldown;
        if (curCd > 0) {
          this.showToast(`${mine.name}: vetas regenerándose (${Math.ceil(curCd)}s)`);
          return;
        }
        mine.cooldown = 18;
        this.worldGen.mineCooldowns.set(mine.id, 18);
        const lootLabels: string[] = [];
        for (const [item, amt] of Object.entries(mine.loot)) {
          this.inventory = addItemToInventory(this.inventory, item, amt);
          lootLabels.push(`+${amt} ${item}`);
        }
        this.score += 65;
        this.sound.play('mine');
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.22);
        this.spawnBurst(mine.x, mine.y - 6, '#ffd24c', 16);
        this.addFloatingText(mine.x, mine.y - 24, lootLabels.slice(0, 2).join(' · '), '#ffe082');
        this.showToast(`¡Extracción en ${mine.name}: ${lootLabels.join(', ')}!`);
        this.saveKingdom();
        this.emitHud();
        return;
      }
    }

    // 3. Near unopened Treasure Chest -> check seal or open it!
    for (const c of this.chests) {
      if (!c.opened && Math.hypot(hero.x - c.x, hero.y - c.y) < 56) {
        if (c.sealed) {
          const remaining = this.enemies.filter(
            (en) => en.hp > 0 && en.landmarkId === c.landmarkId
          ).length;
          this.sound.play('hit');
          this.spawnBurst(c.x, c.y - 4, '#9b7bff', 10);
          this.showToast(
            remaining > 0
              ? `Cofre sellado — derrota a los ${remaining} guardianes de ${c.label ?? 'esta estructura'}.`
              : `Cofre sellado — derrota a los guardianes de ${c.label ?? 'esta estructura'}.`
          );
          return;
        }
        c.opened = true;
        this.openedChests[c.id] = true;
        const lootLabels: string[] = [];
        for (const [item, amt] of Object.entries(c.loot)) {
          this.inventory = addItemToInventory(this.inventory, item, amt);
          lootLabels.push(`+${amt} ${getItemDef(item)?.short ?? getItemDef(item)?.name ?? item}`);
        }
        this.score += c.landmarkId ? 160 : 80;
        this.sound.play('chest');
        this.spawnBurst(c.x, c.y, '#ffd166', 22);
        this.addFloatingText(
          c.x,
          c.y - 18,
          lootLabels.slice(0, 3).join(' · '),
          '#ffe082'
        );
        this.showToast(
          c.label
            ? `¡Tesoro de ${c.label}: ${lootLabels.join(', ')}!`
            : `¡Cofre del Tesoro: ${lootLabels.join(', ')}!`
        );
        this.saveKingdom();
        this.emitHud();
        return;
      }
    }

    // 3b. Near Peaceful Discoverable Sanctuary (starter or infinite!) -> heal & bless!
    for (const lm of this.worldGen.getLandmarksNear(hero.x, hero.y, 120)) {
      if (!lm.peaceful || lm.chestLoot) continue;
      if (Math.hypot(hero.x - lm.x, hero.y - lm.y) < 76) {
        const cd = this.landmarkCooldowns[lm.id] ?? 0;
        if (cd > 0) {
          this.showToast(`${lm.name}: recargando bendición (${Math.ceil(cd)}s).`);
          return;
        }
        this.landmarkCooldowns[lm.id] = 45;
        this.discoveredLandmarks[lm.id] = true;
        this.clearedLandmarks[lm.id] = true;
        for (const m of this.colony.michis) {
          if (Math.hypot(m.x - lm.x, m.y - lm.y) < 220 || m.instanceId === hero.instanceId) {
            m.hp = m.maxHp;
          }
        }
        if (lm.kind === 'estatua_michi') {
          this.morale = Math.min(100, this.morale + 14);
          this.speedBuffTimer = Math.max(this.speedBuffTimer, 25);
          this.abilityRings.push({
            x: lm.x,
            y: lm.y,
            radius: 12,
            maxRadius: 96,
            color: '#9cf29b',
            life: 0.7,
            maxLife: 0.7,
          });
          this.sound.play('victory');
          this.spawnBurst(lm.x, lm.y - 12, '#9cf29b', 22);
          this.addFloatingText(lm.x, lm.y - 26, '¡Bendición Michi! Salud 100%', '#b5ffaa');
          this.showToast('¡Estatua Ancestral Michi: salud restaurada, +14 moral y velocidad!');
        } else if (lm.kind === 'oasis_curativo') {
          for (const t of this.tanks) {
            if (Math.hypot(t.x - lm.x, t.y - lm.y) < 220) {
              t.hp = Math.min(t.maxHp, t.hp + 140);
            }
          }
          this.abilityRings.push({
            x: lm.x,
            y: lm.y,
            radius: 14,
            maxRadius: 105,
            color: '#6ae0ff',
            life: 0.7,
            maxLife: 0.7,
          });
          this.sound.play('victory');
          this.spawnBurst(lm.x, lm.y - 8, '#6ae0ff', 22);
          this.addFloatingText(lm.x, lm.y - 24, '¡Oasis Curativo!', '#9beeff');
          this.showToast('¡Oasis de Aguas Claras: Michis curados y tanques reparados!');
        }
        this.saveKingdom();
        this.emitHud();
        return;
      }
    }

    // 4. Near another Michi -> PET them! (triggers Don Refunfuño secret at 3 pets!)
    let nearestMichi: MichiInstance | null = null;
    let bestD = 58;
    for (const m of this.colony.michis) {
      if (m.instanceId === hero.instanceId) continue;
      const d = Math.hypot(m.x - hero.x, m.y - hero.y);
      if (d < bestD) {
        bestD = d;
        nearestMichi = m;
      }
    }
    if (nearestMichi) {
      const evs = petMichi(nearestMichi);
      this.sound.play('pet');
      this.applyColonyEvents(evs);
      this.emitHud();
      return;
    }

    // 4. Near Farm Plot -> King sows seeds (if unplanted) or harvests directly!
    for (const s of this.structures) {
      if (s.built && s.kind === 'parcela' && Math.hypot(hero.x - s.x, hero.y - s.y) < 52) {
        if (s.planted === false) {
          if ((this.inventory.semilla_trigo ?? 0) > 0) {
            const next = spendItemsFromInventory(this.inventory, { semilla_trigo: 1 });
            if (next) this.inventory = next;
            s.planted = true;
            s.cropProgress = 0.08;
            s.cropKind = 'trigo';
            this.sound.play('place');
            this.spawnBurst(s.x, s.y, '#9bd95a', 8);
            this.addFloatingText(s.x, s.y - 16, '🌱 ¡Sembrado!', '#9bd95a');
            this.emitHud();
          } else {
            this.showToast('Necesitas Semillas de Trigo (recoge arbustos o craftea con fibra).');
          }
          return;
        }
        if ((s.cropProgress ?? 0) >= 1) {
          const cropKind = s.cropKind ?? 'trigo';
          const amt = cropKind === 'hierba_gatera' ? 2 : 3;
          s.cropProgress = 0;
          s.planted = false;
          s.cropKind = Math.random() < 0.25 ? 'hierba_gatera' : 'trigo';
          this.inventory = addItemToInventory(this.inventory, cropKind, amt);
          this.inventory = addItemToInventory(this.inventory, 'semilla_trigo', 1);
          this.score += 18;
          this.sound.play('pickup');
          this.spawnBurst(s.x, s.y, cropKind === 'hierba_gatera' ? '#5ad68d' : '#ffd166', 10);
          this.addFloatingText(s.x, s.y - 16, `+${amt} ${cropKind === 'hierba_gatera' ? 'hierba' : 'trigo'} · +1 semilla`, '#ffd166');
          this.emitHud();
          return;
        }
      }
    }

    // 5. Near unfinished blueprint -> hero helps hammer!
    for (const s of this.structures) {
      if (!s.built && Math.hypot(hero.x - s.x, hero.y - s.y) < 58) {
        s.buildProgress += 1.5;
        this.sound.play('place');
        this.spawnBurst(s.x, s.y, '#ffe082', 6);
        if (s.buildProgress >= s.buildWork) {
          s.built = true;
          s.hp = s.maxHp;
          this.syncMachineSim();
          this.addFloatingText(s.x, s.y - 16, '¡Construido!', '#ffe082');
        }
        this.emitHud();
        return;
      }
    }

    // 6. Fallback -> hero performs quick attack/harvest
    this.performHeroAttack(hero.x + hero.facingX * 26, hero.y + hero.facingY * 26);
  }

  public summonNightWaveNow(): void {
    if (this.mode !== 'playing') return;
    if (this.waveActive) {
      this.showToast('¡Ya hay una oleada en curso!');
      return;
    }
    this.startWave();
  }

  private startWave(): void {
    this.waveNumber += 1;
    this.waveActive = true;
    const count = 4 + this.waveNumber * 2;
    this.waveSpawnQueue = [];
    for (let i = 0; i < count; i++) {
      const r = i % 3;
      this.waveSpawnQueue.push(r === 0 ? 'limo' : r === 1 ? 'escarabajo' : 'avispa');
    }
    if (this.waveNumber % 2 === 0) {
      this.waveSpawnQueue.push('jefe_escarabajo');
    }
    this.waveSpawnTimer = 0.5;
    this.sound.play('nightHorn');
    this.showToast(`¡Oleada ${this.waveNumber}! ¡A defender Michi Mundo!`);
    this.emitHud();
  }

  private spawnEnemyAt(
    type: string,
    x: number,
    y: number,
    homeX?: number,
    homeY?: number,
    landmarkId?: string
  ): void {
    const def = getEnemyDef(type) ?? getEnemyDef('limo');
    if (!def) return;
    this.enemies.push({
      id: this.nextEnemyId++,
      type: def.id,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: def.hp,
      maxHp: def.hp,
      damage: def.damage,
      radius: def.radius,
      speed: def.speed,
      rate: def.rate,
      color: def.color,
      boss: Boolean(def.boss),
      homeX,
      homeY,
      landmarkId,
      attackCd: 0.6,
      telegraphTimer: 0,
      telegraphDirX: 0,
      telegraphDirY: 0,
      stunTimer: 0,
      confusedTimer: 0,
      terrifiedTimer: 0,
      hesitateTimer: 0,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      animPhase: Math.random() * 6,
      drop: def.drop,
      score: def.score,
    });
  }

  private syncMachineSim(): void {
    const builtMachines = this.structures
      .filter((s) => s.built && (s.kind === 'taladro' || s.kind === 'horno' || s.kind === 'cofre'))
      .map((s) => ({
        id: s.id,
        type: s.kind,
        x: s.x,
        y: s.y,
        progress: 0,
        working: false,
        bufferIn: {} as Record<string, number>,
        bufferOut: {} as Record<string, number>,
      }));
    // Preserve existing machine inventories where IDs match
    const existing = new Map(this.machineSim.machines.map((m) => [m.id, m]));
    this.machineSim.machines = builtMachines.map((m) => existing.get(m.id) ?? m);
  }

  public isWalkable(wx: number, wy: number, allowWaterBridge = false): boolean {
    const gx = Math.floor(wx / TILE_SIZE);
    const gy = Math.floor(wy / TILE_SIZE);
    const tile = this.worldGen.sample(gx, gy);
    // Free open-world exploration: shallow water can be waded through smoothly; only deep water needs a bridge or flight!
    if (!tile.water || tile.biome === 'water') return true;
    if (allowWaterBridge) return true;
    if (this.worldGen.isOnSteppingStone(wx, wy)) return true;
    for (const s of this.structures) {
      if (s.built && s.kind === 'puente' && Math.hypot(s.x - wx, s.y - wy) <= 30) {
        return true;
      }
    }
    return false;
  }

  private markExploredAround(wx: number, wy: number): void {
    const rx = Math.floor(wx / (TILE_SIZE * 8));
    const ry = Math.floor(wy / (TILE_SIZE * 8));
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        this.exploredRegions.add(`${rx + dx},${ry + dy}`);
      }
    }
  }

  private performHeroAttack(tx: number, ty: number): void {
    const activeTank = this.getActiveTank();
    if (activeTank) {
      if (activeTank.fireCd > 0) return;
      const bp = TANK_BLUEPRINTS[activeTank.kind];
      const angle = Math.atan2(ty - activeTank.y, tx - activeTank.x);
      activeTank.turretAngle = angle;
      activeTank.fireCd = bp.cannonCooldown;
      activeTank.recoil = 1;

      const hasAmmo = (this.inventory.municion_tanque ?? 0) >= 1;
      if (hasAmmo) {
        const nextInv = spendItemsFromInventory(this.inventory, { municion_tanque: 1 });
        if (nextInv) this.inventory = nextInv;
      }
      const shellDmg = Math.round(bp.cannonDamage * (hasAmmo ? 1.35 : 1));
      const muzzleX = activeTank.x + Math.cos(angle) * 26;
      const muzzleY = activeTank.y - 4 + Math.sin(angle) * 22;
      const spd = 360;
      this.projectiles.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        damage: shellDmg,
        color: hasAmmo ? '#ffd166' : '#ff8a47',
        life: 1.25,
        radius: activeTank.kind === 'michi_tanque' ? 6 : 5,
        splashRadius: bp.splashRadius,
      });
      this.sound.play('ability');
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.24);
      this.spawnBurst(muzzleX, muzzleY, hasAmmo ? '#ffe066' : '#ff9f43', 10);
      this.emitHud();
      return;
    }

    if (this.heroAttackCd > 0) return;
    const hero = getHeroMichi(this.colony);
    const def = getMichiDef(hero.defId);
    const dx = tx - hero.x;
    const dy = ty - hero.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 1) {
      hero.facingX = dx / dist;
      hero.facingY = dy / dist;
    }
    this.heroAttackSwing = 0.22;
    this.heroAttackCd = 0.34;
    this.sound.play('swing');

    const hasSmithy = this.structures.some((s) => s.built && s.kind === 'herreria');
    const nearBrazier = this.structures.some(
      (s) => s.built && s.kind === 'brasero' && Math.hypot(s.x - hero.x, s.y - hero.y) <= 135
    );
    const atkPower =
      (Math.max(getAttackPower(this.selectedItem), def?.damage ?? 6) + (hasSmithy ? 2 : 0)) *
      (hero.floppaModeTimer > 0 ? 2 : 1) *
      (this.attackBuffTimer > 0 ? 1.35 : 1) *
      (nearBrazier ? 1.2 : 1);

    // Engineering tools: Martillo Constructor (fast build + repair) & Llave Inglesa (heavy repair + tank repair)
    if (this.selectedItem === 'martillo_constructor' || this.selectedItem === 'llave_inglesa') {
      const isWrench = this.selectedItem === 'llave_inglesa';
      const damagedTank = this.tanks.find(
        (t) => t.hp > 0 && t.hp < t.maxHp && Math.hypot(t.x - hero.x, t.y - hero.y) <= 86
      );
      if (damagedTank) {
        const heal = Math.min(damagedTank.maxHp - damagedTank.hp, isWrench ? 55 : 30);
        damagedTank.hp += heal;
        this.sound.play('craft');
        this.spawnBurst(damagedTank.x, damagedTank.y - 8, '#78e6ff', 10);
        this.addFloatingText(damagedTank.x, damagedTank.y - 20, `+${Math.round(heal)} Blindaje`, '#78e6ff');
        this.emitHud();
        return;
      }
      const damaged = this.structures.find(
        (s) => s.built && s.hp < s.maxHp && Math.hypot(s.x - hero.x, s.y - hero.y) <= 86
      );
      const blueprint = this.structures.find(
        (s) => !s.built && Math.hypot(s.x - hero.x, s.y - hero.y) <= 86
      );

      if (isWrench && damaged) {
        const heal = Math.min(damaged.maxHp - damaged.hp, 45);
        damaged.hp += heal;
        this.sound.play('craft');
        this.spawnBurst(damaged.x, damaged.y - 8, '#8ef0ff', 9);
        this.addFloatingText(damaged.x, damaged.y - 18, `+${Math.round(heal)} HP`, '#8ef0ff');
        this.emitHud();
        return;
      }

      if (blueprint) {
        const step = isWrench ? 1.1 : 1.85;
        blueprint.buildProgress += step;
        if (blueprint.buildProgress >= blueprint.buildWork) {
          blueprint.built = true;
          blueprint.buildProgress = blueprint.buildWork;
          blueprint.hp = blueprint.maxHp;
          this.syncMachineSim();
          this.sound.play('craft');
          this.score += 45;
          this.spawnBurst(blueprint.x, blueprint.y - 8, '#ffe082', 14);
          this.addFloatingText(blueprint.x, blueprint.y - 18, '¡Construido!', '#ffe082');
          this.saveKingdom();
          this.emitHud();
        } else {
          const pct = Math.min(99, Math.round((blueprint.buildProgress / Math.max(0.1, blueprint.buildWork)) * 100));
          this.sound.play('place');
          this.spawnBurst(blueprint.x, blueprint.y - 6, '#e8c18b', 6);
          this.addFloatingText(blueprint.x, blueprint.y - 16, `Obra ${pct}%`, '#ffe0a3');
        }
        return;
      }

      if (damaged) {
        const heal = Math.min(damaged.maxHp - damaged.hp, 24);
        damaged.hp += heal;
        this.sound.play('place');
        this.spawnBurst(damaged.x, damaged.y - 8, '#9be8ff', 7);
        this.addFloatingText(damaged.x, damaged.y - 18, `+${Math.round(heal)} HP`, '#9be8ff');
        this.emitHud();
        return;
      }
    }

    // Ranged weapons: Ballesta Michi, Mosquete de Chispa, and Cañón de Chispa
    if (
      this.selectedItem === 'ballesta' ||
      this.selectedItem === 'mosquete_chispa' ||
      this.selectedItem === 'canon_mano'
    ) {
      const isCannon = this.selectedItem === 'canon_mano';
      const isMusket = this.selectedItem === 'mosquete_chispa';
      this.heroAttackCd = isCannon ? 0.68 : isMusket ? 0.54 : 0.4;
      const fx = hero.facingX || 1;
      const fy = hero.facingY || 0;
      const speed = isMusket ? 355 : isCannon ? 275 : 305;
      const damage = isCannon ? atkPower * 1.25 : isMusket ? atkPower * 1.15 : atkPower;
      this.projectiles.push({
        x: hero.x + fx * 14,
        y: hero.y - 8 + fy * 14,
        vx: fx * speed,
        vy: fy * speed,
        damage,
        color: isCannon ? '#ff7f3f' : isMusket ? '#ffbe4f' : '#f3d27a',
        life: 0.95,
        radius: isCannon ? 5.2 : isMusket ? 4.2 : 3.4,
        splashRadius: isCannon ? 52 : isMusket ? 34 : 0,
      });
      this.spawnBurst(
        hero.x + fx * 14,
        hero.y - 8 + fy * 14,
        isCannon || isMusket ? '#ffd166' : '#e8c18b',
        isCannon ? 9 : isMusket ? 6 : 4
      );
      if (isCannon || isMusket) {
        this.shakeTrauma = Math.min(1, this.shakeTrauma + (isCannon ? 0.22 : 0.12));
      }
      return;
    }

    // Hit enemies in arc
    let hitAny = false;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - hero.x, e.y - hero.y);
      if (d <= 62) {
        this.damageEnemy(e, atkPower, hero.facingX, hero.facingY);
        hitAny = true;
      }
    }
    if (hitAny) return;

    // Otherwise chop/mine nearest resource in reach
    const resources = this.getNearbyResources(hero.x, hero.y);
    let bestRes: ResourceInstance | null = null;
    let bestD = 58;
    for (const r of resources) {
      if (r.hp <= 0) continue;
      const d = Math.hypot(r.x - hero.x, r.y - hero.y);
      if (d < bestD) {
        bestD = d;
        bestRes = r;
      }
    }
    if (bestRes) {
      const power = getToolPowerFor(this.selectedItem, bestRes.kind) + 1;
      bestRes.hp -= power;
      bestRes.hitFlash = 0.16;
      bestRes.shakeTimer = 0.16;
      this.sound.play(bestRes.kind === 'rock' || bestRes.kind === 'crystal' ? 'mine' : 'chop');
      this.spawnBurst(bestRes.x, bestRes.y, '#d6c89a', 6);
      if (bestRes.hp <= 0) {
        this.collectResource(bestRes);
      }
    }
  }

  private collectResource(res: ResourceInstance): void {
    this.removed[res.id] = true;
    const def = getResourceDef(res.kind);
    if (!def) return;
    const buffs = computeKingdomBuffs(this.colony);
    const amount = Math.max(1, Math.round(def.loot.amount * buffs.gatherMultiplier));
    this.inventory = addItemToInventory(this.inventory, def.loot.item, amount);
    const bonus = RESOURCE_BONUS_DROPS[res.kind];
    let label = `+${amount} ${def.loot.item}`;
    if (bonus) {
      this.inventory = addItemToInventory(this.inventory, bonus.item, bonus.amount);
      label += ` · +${bonus.amount} ${bonus.item.replace('madera_', '')}`;
    }
    this.score += 10;
    this.sound.play('pickup');
    this.addFloatingText(res.x, res.y - 12, label, '#a3f78b');
    this.emitHud();
  }

  private damageEnemy(e: EnemyEntity, dmg: number, dirX: number, dirY: number): void {
    e.hp -= dmg;
    e.hitFlash = 0.16;
    e.knockVx += dirX * 130;
    e.knockVy += dirY * 130;
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.18);
    this.sound.play('hit');
    this.addFloatingText(e.x, e.y - 14, `-${dmg}`, '#ff8f70');
    this.spawnBurst(e.x, e.y, e.color, 7);

    if (e.hp <= 0) {
      this.score += e.score;
      this.inventory = addItemToInventory(this.inventory, e.drop.item, e.drop.amount);
      this.sound.play('enemyKo');
      this.spawnBurst(e.x, e.y, '#ffe082', 14);
      this.addFloatingText(e.x, e.y - 22, `+${e.drop.amount} ${e.drop.item}`, '#ffe082');

      // Check if this was the last guardian of a discoverable World Landmark -> UNSEAL ITS CHEST!
      if (e.landmarkId && !this.clearedLandmarks[e.landmarkId]) {
        const alivePeers = this.enemies.some(
          (other) => other.id !== e.id && other.hp > 0 && other.landmarkId === e.landmarkId
        );
        if (!alivePeers) {
          this.clearedLandmarks[e.landmarkId] = true;
          this.discoveredLandmarks[e.landmarkId] = true;
          const lm = this.worldGen.getLandmarkById(e.landmarkId);
          const chest = this.chests.find((c) => c.landmarkId === e.landmarkId);
          if (chest) {
            chest.sealed = false;
            this.abilityRings.push({
              x: chest.x,
              y: chest.y,
              radius: 10,
              maxRadius: 90,
              color: lm?.accent ?? '#ffd166',
              life: 0.75,
              maxLife: 0.75,
            });
            this.spawnBurst(chest.x, chest.y - 6, '#ffe082', 24);
          }
          this.sound.play('victory');
          this.showToast(
            `¡Sello roto en ${lm?.name ?? 'la estructura'}! Abre el cofre especial con [E].`
          );
          this.saveKingdom();
        }
      }
    }
  }

  private applyColonyEvents(events: ReturnType<typeof stepColonyAI>): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'gather_loot':
        case 'quarterly_bonus':
          if (ev.item && ev.amount) {
            if (!ev.carried) {
              this.inventory = addItemToInventory(this.inventory, ev.item, ev.amount);
            }
            if (ev.bonusItem && ev.bonusAmount) {
              this.inventory = addItemToInventory(this.inventory, ev.bonusItem, ev.bonusAmount);
            }
            this.score += ev.type === 'quarterly_bonus' ? 40 : 8;
            this.addFloatingText(ev.x, ev.y - 12, ev.text ?? `+${ev.amount}`, ev.color ?? '#a3f78b');
          }
          break;
        case 'deposit_loot':
          if (ev.item && ev.amount) {
            const cap = getStorageCapacity(this.structures, this.era);
            const used = this.getAllStoredItemsCount();
            if (used < cap) {
              const room = Math.max(1, Math.min(ev.amount, cap - used));
              const targetStorage =
                (ev.structureId
                  ? this.structures.find((s) => s.id === ev.structureId && s.built && this.isStorageKind(s.kind))
                  : undefined) ??
                this.structures.find((s) => s.built && this.isStorageKind(s.kind));
              if (targetStorage) {
                if (!targetStorage.storedItems) targetStorage.storedItems = {};
                targetStorage.storedItems[ev.item] = (targetStorage.storedItems[ev.item] ?? 0) + room;
              } else {
                this.inventory = addItemToInventory(this.inventory, ev.item, room);
              }
              this.sound.play('pickup');
              this.spawnBurst(ev.x, ev.y, ev.color ?? '#ffd166', 6);
              this.addFloatingText(ev.x, ev.y - 10, ev.text ?? `+${room} ${ev.item} 📦`, ev.color ?? '#a3f78b');
            } else {
              this.addFloatingText(ev.x, ev.y - 10, '¡Almacén lleno!', '#ff9f66');
              this.showToast('¡Almacenes llenos! Construye un Almacén Real o Granero [B].');
            }
          }
          break;
        case 'plant_crop': {
          if ((this.inventory.semilla_trigo ?? 0) > 0) {
            const next = spendItemsFromInventory(this.inventory, { semilla_trigo: 1 });
            if (next) this.inventory = next;
          }
          this.sound.play('place');
          this.spawnBurst(ev.x, ev.y, '#9bd95a', 7);
          this.addFloatingText(ev.x, ev.y - 12, ev.text ?? '🌱 Sembrado', '#9bd95a');
          break;
        }
        case 'plant_sapling': {
          if ((this.inventory.brote ?? 0) > 0) {
            const next = spendItemsFromInventory(this.inventory, { brote: 1 });
            if (next) this.inventory = next;
          }
          const gx = Math.floor(ev.x / TILE_SIZE);
          const gy = Math.floor(ev.y / TILE_SIZE);
          const biome = this.worldGen.biomeAt(gx, gy);
          const treeKind =
            biome === 'cherry'
              ? 'cherry_tree'
              : biome === 'snow'
                ? 'snow_pine'
                : biome === 'autumn'
                  ? 'autumn_tree'
                  : Math.random() < 0.45
                    ? 'pine'
                    : 'oak';
          this.saplings.push({
            id: `sap_${this.nextSaplingId++}`,
            x: ev.x,
            y: ev.y,
            progress: 0,
            treeKind,
          });
          this.score += 12;
          this.sound.play('place');
          this.spawnBurst(ev.x, ev.y, '#79d96b', 8);
          this.addFloatingText(ev.x, ev.y - 12, ev.text ?? '🌱 Brote', '#79d96b');
          break;
        }
        case 'harvest_crop':
          if (ev.item && ev.amount) {
            if (!ev.carried) {
              this.inventory = addItemToInventory(this.inventory, ev.item, ev.amount);
            }
            if (ev.bonusItem && ev.bonusAmount) {
              this.inventory = addItemToInventory(this.inventory, ev.bonusItem, ev.bonusAmount);
            }
            this.score += 15;
            this.sound.play('pickup');
            this.spawnBurst(ev.x, ev.y, ev.color ?? '#ffd166', 9);
            this.addFloatingText(ev.x, ev.y - 14, ev.text ?? `+${ev.amount}`, ev.color ?? '#ffd166');
          }
          break;
        case 'repair_structure':
          this.spawnBurst(ev.x, ev.y, '#8ef0ff', 6);
          this.addFloatingText(ev.x, ev.y - 12, ev.text ?? '+Reparado', '#8ef0ff');
          break;
        case 'structure_built':
          this.syncMachineSim();
          this.sound.play('craft');
          this.score += 45;
          this.spawnBurst(ev.x, ev.y, '#ffe082', 14);
          this.addFloatingText(ev.x, ev.y - 18, '¡Construido!', '#ffe082');
          break;
        case 'enemy_hit': {
          const enemy = this.enemies.find((e) => e.id === ev.enemyId && e.hp > 0);
          if (enemy && ev.damage) {
            const m = this.colony.michis.find((x) => x.instanceId === ev.michiId);
            const dx = m ? enemy.x - m.x : 1;
            const dy = m ? enemy.y - m.y : 0;
            const len = Math.max(1, Math.hypot(dx, dy));
            this.damageEnemy(enemy, ev.damage, dx / len, dy / len);
          }
          break;
        }
        case 'heal_ally':
          this.sound.play('pet');
          this.spawnBurst(ev.x, ev.y, '#7ee787', 8);
          this.addFloatingText(ev.x, ev.y - 12, ev.text ?? '+HP', '#7ee787');
          break;
        case 'ability_fx':
          this.abilityRings.push({
            x: ev.x,
            y: ev.y,
            radius: 10,
            maxRadius: ev.radius ?? 76,
            color: ev.color ?? '#ffe082',
            life: 0.45,
            maxLife: 0.45,
          });
          this.spawnBurst(ev.x, ev.y, ev.color ?? '#ffe082', 12);
          break;
        case 'secret_unlocked':
          this.sound.play('summon');
          this.showToast(ev.text ?? '¡Secreto descubierto!');
          this.addFloatingText(ev.x, ev.y - 20, '★ ¡SECRETO! ★', '#ffd166');
          break;
        case 'pet_heart':
          this.addFloatingText(ev.x, ev.y - 12, '♥', '#ff8fb8');
          break;
      }
    }
  }

  private getNearbyResources(wx: number, wy: number): ResourceInstance[] {
    const cx = Math.floor(wx / CHUNK_PX);
    const cy = Math.floor(wy / CHUNK_PX);
    const list: ResourceInstance[] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const chunk = this.chunks.get(`${cx + dx},${cy + dy}`);
        if (chunk) list.push(...chunk);
      }
    }
    return list;
  }

  private ensureChunksAround(wx: number, wy: number): void {
    const cx = Math.floor(wx / CHUNK_PX);
    const cy = Math.floor(wy / CHUNK_PX);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const key = `${cx + dx},${cy + dy}`;
        if (!this.chunks.has(key)) {
          const items = this.worldGen.generateChunkResources(
            cx + dx,
            cy + dy,
            this.removed,
            (kind) => getResourceDef(kind)?.hp ?? 5
          );
          this.chunks.set(key, items);
        }
      }
    }

    // True Minecraft-style chunk unloading: keep memory tiny even after traveling 100,000+ tiles!
    if (this.chunks.size > 40) {
      for (const key of this.chunks.keys()) {
        const comma = key.indexOf(',');
        const kx = Number(key.slice(0, comma));
        const ky = Number(key.slice(comma + 1));
        if (Math.abs(kx - cx) > 5 || Math.abs(ky - cy) > 5) {
          this.chunks.delete(key);
        }
      }
    }

    // Materialize dynamic chests for infinite procedural regional landmarks entering range
    const nearLandmarks = this.worldGen.getLandmarksNear(wx, wy, 720);
    for (const lm of nearLandmarks) {
      if (!lm.chestLoot || !lm.id.startsWith('lm_reg_')) continue;
      const cid = `chest_${lm.id}`;
      if (!this.chests.some((c) => c.id === cid)) {
        this.chests.push({
          id: cid,
          x: lm.x,
          y: lm.y + 22,
          opened: Boolean(this.openedChests[cid]),
          loot: { ...lm.chestLoot },
          landmarkId: lm.id,
          tier: lm.chestTier,
          sealed: !lm.peaceful && !this.clearedLandmarks[lm.id],
          label: lm.name,
        });
      }
    }

    // Prune very distant dynamic regional chests (they re-materialize deterministically when revisited!)
    if (this.chests.length > 24) {
      this.chests = this.chests.filter(
        (c) => !c.landmarkId?.startsWith('lm_reg_') || Math.hypot(c.x - wx, c.y - wy) < 1600
      );
    }
  }

  private update(dt: number): void {
    this.elapsed += dt;
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer === 0) this.toastText = '';
    }
    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.2);
    }

    // Even on title screen, keep the HD-2D diorama kingdom gently alive!
    if (this.mode === 'title') {
      const camp = this.getCampfirePos();
      this.cameraX = Math.sin(this.elapsed * 0.2) * 18;
      this.cameraY = -72 + Math.cos(this.elapsed * 0.16) * 8;
      const nearbyRes = this.getNearbyResources(0, 0);
      stepColonyAI(
        this.colony,
        {
          heroX: camp.x,
          heroY: camp.y + 42,
          campfireX: camp.x,
          campfireY: camp.y,
          resources: nearbyRes,
          structures: this.structures,
          enemies: [],
          getResourceLoot: (k) => getResourceDef(k)?.loot,
          isWalkable: (x, y, b) => this.isWalkable(x, y, b),
        },
        dt
      );
      this.wildlife.update(dt, camp.x, camp.y + 30, camp.x, camp.y + 30, this.worldGen, getNightDarkness(this.time));
      this.updateParticles(dt);
      return;
    }

    if (this.mode !== 'playing' || this.modalOpen) return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Day / Night cycle (calm cozy full day = 360s)
    const wasNight = isNightAt(this.time);
    this.time += dt / 360;
    if (this.time >= 1) {
      this.time -= 1;
      this.day += 1;
    }
    const nowNight = isNightAt(this.time);
    if (!wasNight && nowNight && !this.waveActive) {
      this.startWave();
    }

    // Hero movement
    const hero = getHeroMichi(this.colony);
    const heroDef = getMichiDef(hero.defId);
    if (this.heroAttackSwing > 0) this.heroAttackSwing = Math.max(0, this.heroAttackSwing - dt);
    if (this.heroAttackCd > 0) this.heroAttackCd = Math.max(0, this.heroAttackCd - dt);
    if (this.heroHurtCd > 0) this.heroHurtCd = Math.max(0, this.heroHurtCd - dt);
    if (this.speedBuffTimer > 0) this.speedBuffTimer = Math.max(0, this.speedBuffTimer - dt);
    if (this.attackBuffTimer > 0) this.attackBuffTimer = Math.max(0, this.attackBuffTimer - dt);

    let mx = 0;
    let my = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;

    // Mine vein & peaceful landmark cooldowns tick (starter + infinite regional mines!)
    for (const mine of this.worldGen.mines) {
      if (mine.cooldown > 0) mine.cooldown = Math.max(0, mine.cooldown - dt);
    }
    for (const [mid, cd] of this.worldGen.mineCooldowns.entries()) {
      const nextCd = cd - dt;
      if (nextCd <= 0) this.worldGen.mineCooldowns.delete(mid);
      else this.worldGen.mineCooldowns.set(mid, nextCd);
    }
    for (const key of Object.keys(this.landmarkCooldowns)) {
      if (this.landmarkCooldowns[key] > 0) {
        this.landmarkCooldowns[key] = Math.max(0, this.landmarkCooldowns[key] - dt);
      }
    }

    // Discoverable World Landmarks (starter + infinite procedural regions!): auto-discovery & lazy guardian spawning!
    for (const lm of this.worldGen.getLandmarksNear(hero.x, hero.y, 520)) {
      const distLm = Math.hypot(hero.x - lm.x, hero.y - lm.y);
      if (distLm < 220 && !this.discoveredLandmarks[lm.id]) {
        this.discoveredLandmarks[lm.id] = true;
        this.sound.play('command');
        this.showToast(`¡Descubriste ${lm.name}! ${lm.subtitle}`);
        this.saveKingdom();
      }
      if (
        !lm.peaceful &&
        !this.clearedLandmarks[lm.id] &&
        !this.spawnedLandmarks.has(lm.id) &&
        distLm < 460
      ) {
        this.spawnedLandmarks.add(lm.id);
        for (const g of lm.guardians) {
          this.spawnEnemyAt(g.type, lm.x + g.dx, lm.y + g.dy, lm.x, lm.y, lm.id);
        }
      }
    }

    // Tick tank timers & turret tracking
    for (const tank of this.tanks) {
      if (tank.fireCd > 0) tank.fireCd = Math.max(0, tank.fireCd - dt);
      if (tank.ramCd > 0) tank.ramCd = Math.max(0, tank.ramCd - dt);
      if (tank.recoil > 0) tank.recoil = Math.max(0, tank.recoil - dt * 4.5);
      if (tank.hitFlash > 0) tank.hitFlash = Math.max(0, tank.hitFlash - dt);
    }

    const activeTank = this.getActiveTank();
    if (activeTank) {
      const bp = TANK_BLUEPRINTS[activeTank.kind];
      // Aim tank turret smoothly toward mouse cursor
      activeTank.turretAngle = Math.atan2(
        this.pointerWorldY - activeTank.y,
        this.pointerWorldX - activeTank.x
      );
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        mx /= len;
        my /= len;
        const targetAngle = Math.atan2(my, mx);
        let diff = targetAngle - activeTank.hullAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        activeTank.hullAngle += diff * Math.min(1, dt * 8.5);

        const onRoad = this.structures.some(
          (s) => s.built && s.kind === 'camino' && Math.hypot(s.x - activeTank.x, s.y - activeTank.y) <= 26
        );
        const speed = bp.speed * (onRoad ? 1.18 : 1);
        const nx = activeTank.x + mx * speed * dt;
        const ny = activeTank.y + my * speed * dt;
        if (this.isWalkable(nx, activeTank.y, true)) activeTank.x = nx;
        if (this.isWalkable(activeTank.x, ny, true)) activeTank.y = ny;
        activeTank.treadPhase += dt * 12;

        // Subtle tread dust puff
        if (Math.random() < dt * 14) {
          this.particles.push({
            x: activeTank.x - mx * 16 + (Math.random() - 0.5) * 8,
            y: activeTank.y - my * 12 + 6,
            vx: -mx * 16,
            vy: -my * 12 - 4,
            size: 2.5,
            color: '#cfc4ae',
            life: 0.35,
            maxLife: 0.35,
          });
        }
        this.markExploredAround(activeTank.x, activeTank.y);
      }
      hero.x = activeTank.x;
      hero.y = activeTank.y;
      hero.facingX = Math.cos(activeTank.turretAngle);
      hero.facingY = Math.sin(activeTank.turretAngle);
      hero.state = mx !== 0 || my !== 0 ? 'move' : 'idle';
    } else if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
      hero.facingX = mx;
      hero.facingY = my;
      const baseSpeed = 88 + (heroDef?.speed ?? 50) * 0.52;
      const nyamBonus = hero.defId === 'nyam' ? 1.25 : 1;
      const onWater = this.worldGen.isWaterAt(Math.floor(hero.x / TILE_SIZE), Math.floor(hero.y / TILE_SIZE));
      const onRoad = this.structures.some(
        (s) => s.built && s.kind === 'camino' && Math.hypot(s.x - hero.x, s.y - hero.y) <= 24
      );
      const wadeMult = onWater && hero.defId !== 'nyam' ? 0.74 : onRoad ? 1.22 : 1;
      const potionMult = this.speedBuffTimer > 0 ? 1.28 : 1;
      const speed = baseSpeed * nyamBonus * wadeMult * potionMult;
      const allowBridge = hero.defId === 'nyam' || hero.defId === 'estiron';
      const nx = hero.x + mx * speed * dt;
      const ny = hero.y + my * speed * dt;
      if (this.isWalkable(nx, hero.y, allowBridge)) hero.x = nx;
      if (this.isWalkable(hero.x, ny, allowBridge)) hero.y = ny;
      hero.state = 'move';
      this.markExploredAround(hero.x, hero.y);
      this.heroStepTimer -= dt;
      if (this.heroStepTimer <= 0) {
        this.heroStepTimer = 0.36;
        this.sound.play('step');
      }
      if (hero.defId === 'nyam') {
        hero.flyStraightTimer += dt;
        this.rainbowTrail.push({ x: hero.x, y: hero.y, life: 1.4 });
        if (this.rainbowTrail.length > 42) this.rainbowTrail.shift();
      }
    } else {
      hero.state = 'idle';
      hero.flyStraightTimer = 0;
    }

    // Smooth camera follow
    this.cameraX += (hero.x - this.cameraX) * Math.min(1, dt * 8);
    this.cameraY += (hero.y - 14 - this.cameraY) * Math.min(1, dt * 8);
    this.ensureChunksAround(hero.x, hero.y);

    // Update colony autonomous AI & abilities
    const camp = this.getCampfirePos();
    const nearbyResources = this.getNearbyResources(hero.x, hero.y);
    const colonyEvents = stepColonyAI(
      this.colony,
      {
        heroX: hero.x,
        heroY: hero.y,
        campfireX: camp.x,
        campfireY: camp.y,
        resources: nearbyResources,
        structures: this.structures,
        enemies: this.enemies,
        getResourceLoot: (k) => getResourceDef(k)?.loot,
        isWalkable: (x, y, b) => this.isWalkable(x, y, b),
        inventory: this.inventory,
        morale: this.morale,
        saplingsCount: this.saplings.length,
        era: this.era,
      },
      dt
    );
    this.applyColonyEvents(colonyEvents);

    // Peaceful ambient biome wildlife (deer, rabbits, foxes, frogs, birds & butterflies!)
    const activeTankObj = this.activeTankId
      ? this.tanks.find((t) => t.id === this.activeTankId) ?? null
      : null;
    const heroNow = getHeroMichi(this.colony);
    this.wildlife.update(
      dt,
      heroNow.x,
      heroNow.y,
      activeTankObj ? activeTankObj.x : heroNow.x,
      activeTankObj ? activeTankObj.y : heroNow.y,
      this.worldGen,
      getNightDarkness(this.time)
    );

    // Clean removed resources from chunks
    for (const [key, list] of this.chunks.entries()) {
      let dirty = false;
      for (const r of list) {
        if (r.hitFlash > 0) r.hitFlash = Math.max(0, r.hitFlash - dt);
        if (r.shakeTimer > 0) r.shakeTimer = Math.max(0, r.shakeTimer - dt);
        if (r.hp <= 0) {
          this.removed[r.id] = true;
          dirty = true;
        }
      }
      if (dirty) {
        this.chunks.set(
          key,
          list.filter((r) => r.hp > 0)
        );
      }
    }

    // Grow planted tree saplings into harvestable adult trees!
    if (this.saplings.length > 0) {
      const remainingSaplings: SaplingEntity[] = [];
      for (const sap of this.saplings) {
        sap.progress += dt / 95;
        if (sap.progress >= 1) {
          const cx = Math.floor(sap.x / CHUNK_PX);
          const cy = Math.floor(sap.y / CHUNK_PX);
          const key = `${cx},${cy}`;
          const chunkList = this.chunks.get(key) ?? [];
          const hp = getResourceDef(sap.treeKind)?.hp ?? 7;
          chunkList.push({
            id: `grown_${sap.id}`,
            kind: sap.treeKind,
            x: sap.x,
            y: sap.y,
            hp,
            maxHp: hp,
            solid: true,
            radius: 13,
            scale: 0.95,
            hitFlash: 0,
            shakeTimer: 0,
          });
          this.chunks.set(key, chunkList);
          this.spawnBurst(sap.x, sap.y - 8, '#79d96b', 10);
          this.addFloatingText(sap.x, sap.y - 16, '🌳 ¡Árbol creció!', '#a3f78b');
        } else {
          remainingSaplings.push(sap);
        }
      }
      this.saplings = remainingSaplings;
    }

    // 10 Hz MachineSim + Agricultural & Industrial Chain (Parcela -> Molino -> Panadería + Fundición a Vapor)
    const buffs = computeKingdomBuffs(this.colony, this.inventory, this.morale, this.era, this.structures);
    this.machineSim.advance(dt * buffs.machineSpeedMultiplier * 0.65);
    for (const s of this.structures) {
      if (!s.built) continue;
      if (s.kind === 'parcela') {
        if (s.planted !== false) {
          const nearWell = this.structures.some(
            (w) => w.built && w.kind === 'pozo' && Math.hypot(w.x - s.x, w.y - s.y) <= 165
          );
          const nearHive = this.structures.some(
            (h) => h.built && h.kind === 'colmena' && Math.hypot(h.x - s.x, h.y - s.y) <= 165
          );
          const growthMult = (nearWell ? 1.65 : 1.0) * (nearHive ? 1.35 : 1.0);
          s.cropProgress = Math.min(1, (s.cropProgress ?? 0) + (dt * growthMult) / 120);
        }
        if (!s.cropKind) s.cropKind = 'trigo';
      } else if (s.kind === 'huerto') {
        const nearHive = this.structures.some(
          (h) => h.built && h.kind === 'colmena' && Math.hypot(h.x - s.x, h.y - s.y) <= 165
        );
        s.workTimer = (s.workTimer ?? 0) + dt * (nearHive ? 1.35 : 1.0);
        if (s.workTimer >= 18.0) {
          s.workTimer = 0;
          const granary =
            this.structures.find((st) => st.built && st.kind === 'granero') ??
            this.structures.find((st) => st.built && st.kind === 'cofre');
          if (granary) {
            if (!granary.storedItems) granary.storedItems = {};
            granary.storedItems.bayas = (granary.storedItems.bayas ?? 0) + 2;
          } else {
            this.inventory = addItemToInventory(this.inventory, 'bayas', 2);
          }
          this.addFloatingText(s.x, s.y - 18, '+2 bayas', '#ff8fa3');
        }
      } else if (s.kind === 'colmena') {
        s.workTimer = (s.workTimer ?? 0) + dt;
        if (s.workTimer >= 18.0) {
          s.workTimer = 0;
          const granary =
            this.structures.find((st) => st.built && st.kind === 'granero') ??
            this.structures.find((st) => st.built && st.kind === 'cofre');
          if (granary) {
            if (!granary.storedItems) granary.storedItems = {};
            granary.storedItems.miel = (granary.storedItems.miel ?? 0) + 2;
          } else {
            this.inventory = addItemToInventory(this.inventory, 'miel', 2);
          }
          this.addFloatingText(s.x, s.y - 20, '+2 miel', '#f7c948');
        }
      } else if (s.kind === 'estanque') {
        s.workTimer = (s.workTimer ?? 0) + dt;
        if (s.workTimer >= 20.0) {
          s.workTimer = 0;
          const granary =
            this.structures.find((st) => st.built && st.kind === 'granero') ??
            this.structures.find((st) => st.built && st.kind === 'cofre');
          if (granary) {
            if (!granary.storedItems) granary.storedItems = {};
            granary.storedItems.pescado = (granary.storedItems.pescado ?? 0) + 2;
          } else {
            this.inventory = addItemToInventory(this.inventory, 'pescado', 2);
          }
          this.morale = Math.min(100, this.morale + 2);
          this.addFloatingText(s.x, s.y - 20, '+2 pescado', '#7bd3f0');
        }
      } else if (s.kind === 'telar') {
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 16.0) {
          s.workTimer = 0;
          if ((this.inventory.fibra ?? 0) >= 3) {
            const next = spendItemsFromInventory(this.inventory, { fibra: 3 });
            if (next) {
              let updated = addItemToInventory(next, 'tela', 2);
              updated = addItemToInventory(updated, 'cuerda', 1);
              this.inventory = updated;
              this.spawnBurst(s.x, s.y - 10, '#e8dcc0', 5);
              this.addFloatingText(s.x, s.y - 22, '+2 tela · +1 cuerda', '#f0e2c6');
            }
          }
        }
      } else if (s.kind === 'alfareria') {
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 16.0) {
          s.workTimer = 0;
          if ((this.inventory.arcilla ?? 0) >= 2) {
            const next = spendItemsFromInventory(this.inventory, { arcilla: 2 });
            if (next) {
              this.inventory = addItemToInventory(next, 'ladrillo', 3);
              this.spawnBurst(s.x, s.y - 12, '#d87a56', 5);
              this.addFloatingText(s.x, s.y - 22, '+3 ladrillo', '#f09c75');
            }
          } else if ((this.inventory.piedra ?? 0) >= 2) {
            const next = spendItemsFromInventory(this.inventory, { piedra: 2 });
            if (next) {
              this.inventory = addItemToInventory(next, 'vidrio', 2);
              this.spawnBurst(s.x, s.y - 12, '#a8e6f7', 5);
              this.addFloatingText(s.x, s.y - 22, '+2 vidrio', '#b9f0ff');
            }
          }
        }
      } else if (s.kind === 'cocina') {
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 18.0) {
          s.workTimer = 0;
          if ((this.inventory.harina ?? 0) >= 2 && (this.inventory.miel ?? 0) >= 1) {
            const next = spendItemsFromInventory(this.inventory, { harina: 2, miel: 1 });
            if (next) {
              this.inventory = addItemToInventory(next, 'pastel_miel', 2);
              this.spawnBurst(s.x, s.y - 14, '#ffd166', 6);
              this.addFloatingText(s.x, s.y - 24, '+2 pastel de miel', '#ffe08a');
            }
          } else if ((this.inventory.hongo ?? 0) >= 2 && (this.inventory.trigo ?? 0) >= 1) {
            const next = spendItemsFromInventory(this.inventory, { hongo: 2, trigo: 1 });
            if (next) {
              this.inventory = addItemToInventory(next, 'sopa_hongos', 2);
              this.spawnBurst(s.x, s.y - 14, '#e6a563', 6);
              this.addFloatingText(s.x, s.y - 24, '+2 sopa de hongos', '#f5c384');
            }
          }
        }
      } else if (s.kind === 'herreria') {
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 18.0) {
          s.workTimer = 0;
          if ((this.inventory.lingote_cobre ?? 0) >= 2 && (this.inventory.lingote ?? 0) >= 1) {
            const next = spendItemsFromInventory(this.inventory, { lingote_cobre: 2, lingote: 1 });
            if (next) {
              this.inventory = addItemToInventory(next, 'lingote_bronce', 2);
              this.spawnBurst(s.x, s.y - 14, '#d9984a', 6);
              this.addFloatingText(s.x, s.y - 24, '+2 lingote bronce', '#f2b866');
            }
          } else if ((this.inventory.cobre ?? 0) >= 2) {
            const next = spendItemsFromInventory(this.inventory, { cobre: 2 });
            if (next) {
              this.inventory = addItemToInventory(next, 'lingote_cobre', 2);
              this.spawnBurst(s.x, s.y - 14, '#df8252', 6);
              this.addFloatingText(s.x, s.y - 24, '+2 lingote cobre', '#f4a373');
            }
          }
        }
      } else if (s.kind === 'mercado') {
        s.workTimer = (s.workTimer ?? 0) + dt;
        if (s.workTimer >= 24.0) {
          s.workTimer = 0;
          let updated = addItemToInventory(this.inventory, 'leche', 1);
          updated = addItemToInventory(updated, 'semilla_trigo', 2);
          if ((updated.madera ?? 0) >= 4) {
            const traded = spendItemsFromInventory(updated, { madera: 4 });
            if (traded) {
              updated = addItemToInventory(traded, 'oro', 1);
              this.addFloatingText(s.x, s.y - 24, '+1 leche · +1 oro', '#ffe07d');
            }
          } else {
            this.addFloatingText(s.x, s.y - 24, '+1 leche · +2 semillas', '#fff0c2');
          }
          this.inventory = updated;
        }
      } else if (s.kind === 'botica') {
        s.workTimer = (s.workTimer ?? 0) + dt;
        if (s.workTimer >= 22.0) {
          s.workTimer = 0;
          this.inventory = addItemToInventory(this.inventory, 'esencia_floral', 1);
          for (const m of this.colony.michis) {
            if (m.hp > 0 && m.hp < m.maxHp && Math.hypot(m.x - s.x, m.y - s.y) <= 150) {
              m.hp = Math.min(m.maxHp, m.hp + 6);
            }
          }
          this.spawnBurst(s.x, s.y - 14, '#c084fc', 6);
          this.addFloatingText(s.x, s.y - 24, '+1 esencia floral', '#d8b4fe');
        }
      } else if (s.kind === 'aserradero') {
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 12.0) {
          s.workTimer = 0;
          if ((this.inventory.madera ?? 0) >= 2) {
            const next = spendItemsFromInventory(this.inventory, { madera: 2 });
            if (next) {
              this.inventory = addItemToInventory(next, 'tablones', 4);
              this.spawnBurst(s.x, s.y - 10, '#d39a58', 5);
              this.addFloatingText(s.x, s.y - 22, '+4 tablones', '#e8c18b');
            }
          }
        }
      } else if (s.kind === 'comedor') {
        s.workTimer = (s.workTimer ?? 0) + dt;
        if (s.workTimer >= 16.0) {
          s.workTimer = 0;
          this.morale = Math.min(100, this.morale + 3);
          for (const m of this.colony.michis) {
            if (m.hp > 0 && m.hp < m.maxHp && Math.hypot(m.x - s.x, m.y - s.y) <= 130) {
              m.hp = Math.min(m.maxHp, m.hp + 4);
            }
          }
        }
      } else if (s.kind === 'molino') {
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 11.0) {
          s.workTimer = 0;
          if ((this.inventory.trigo ?? 0) >= 2) {
            const next = spendItemsFromInventory(this.inventory, { trigo: 2 });
            if (next) {
              this.inventory = addItemToInventory(next, 'harina', 2);
              this.addFloatingText(s.x, s.y - 26, '+2 harina', '#f4ead2');
            }
          }
        }
      } else if (s.kind === 'panaderia') {
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 11.0) {
          s.workTimer = 0;
          if ((this.inventory.harina ?? 0) >= 2) {
            const next = spendItemsFromInventory(this.inventory, { harina: 2 });
            if (next) {
              const outAmt = Math.max(2, Math.round(2 * buffs.furnaceMultiplier));
              this.inventory = addItemToInventory(next, 'pan', outAmt);
              this.addFloatingText(s.x, s.y - 22, `+${outAmt} pan`, '#ffd166');
            }
          }
        }
      } else if (s.kind === 'fundicion') {
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 12.0) {
          s.workTimer = 0;
          if ((this.inventory.lingote ?? 0) >= 2) {
            const next = spendItemsFromInventory(this.inventory, { lingote: 2 });
            if (next) {
              this.inventory = addItemToInventory(next, 'engranaje', 2);
              this.spawnBurst(s.x, s.y - 24, '#e2e8f0', 6);
              this.addFloatingText(s.x, s.y - 28, '+2 engranaje', '#ffbe76');
            }
          }
        }
      } else if (s.kind === 'refineria_vapor') {
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 16.0) {
          s.workTimer = 0;
          if ((this.inventory.combustible ?? 0) >= 1) {
            const next = spendItemsFromInventory(this.inventory, { combustible: 1 });
            if (next) {
              this.inventory = addItemToInventory(next, 'polvora', 2);
              this.spawnBurst(s.x, s.y - 22, '#d4d8e0', 6);
              this.addFloatingText(s.x, s.y - 28, '+2 pólvora', '#f4c164');
            }
          } else {
            this.inventory = addItemToInventory(this.inventory, 'polvora', 1);
            this.spawnBurst(s.x, s.y - 22, '#d4d8e0', 4);
            this.addFloatingText(s.x, s.y - 28, '+1 pólvora', '#f4c164');
          }
        }
      } else if (s.kind === 'taller_mecanico') {
        // Auto-repair nearby parked Michi Tanks!
        for (const tank of this.tanks) {
          if (tank.hp > 0 && tank.hp < tank.maxHp && Math.hypot(tank.x - s.x, tank.y - s.y) <= 118) {
            tank.hp = Math.min(tank.maxHp, tank.hp + 14 * dt);
          }
        }
        s.workTimer = (s.workTimer ?? 0) + dt * buffs.machineSpeedMultiplier;
        if (s.workTimer >= 18.0) {
          s.workTimer = 0;
          if ((this.inventory.lingote ?? 0) >= 1 && (this.inventory.polvora ?? 0) >= 1) {
            const next = spendItemsFromInventory(this.inventory, { lingote: 1, polvora: 1 });
            if (next) {
              this.inventory = addItemToInventory(next, 'municion_tanque', 2);
              this.spawnBurst(s.x, s.y - 16, '#ffd166', 6);
              this.addFloatingText(s.x, s.y - 26, '+2 proyectiles', '#ffd166');
            }
          } else if ((this.inventory.lingote ?? 0) >= 2) {
            const next = spendItemsFromInventory(this.inventory, { lingote: 2 });
            if (next) {
              this.inventory = addItemToInventory(next, 'placa_acero', 1);
              this.spawnBurst(s.x, s.y - 16, '#9fc5e8', 6);
              this.addFloatingText(s.x, s.y - 26, '+1 placa acero', '#9fc5e8');
            }
          }
        }
      }
    }

    // Kingdom Food & Morale cycle (gentle & unhurried: eats meals/bread/berries every 50s)
    this.foodAccum += dt;
    if (this.foodAccum >= 50) {
      this.foodAccum = 0;
      const foodPriority: Array<{ id: string; qty: number; morale: number }> = [
        { id: 'pastel_miel', qty: 1, morale: 16 },
        { id: 'sopa_hongos', qty: 1, morale: 14 },
        { id: 'pan', qty: 1, morale: 10 },
        { id: 'queso', qty: 1, morale: 8 },
        { id: 'pescado', qty: 1, morale: 6 },
        { id: 'bayas', qty: 2, morale: 4 },
      ];
      const chosen = foodPriority.find((f) => (this.inventory[f.id] ?? 0) >= f.qty);
      if (chosen) {
        const next = spendItemsFromInventory(this.inventory, { [chosen.id]: chosen.qty });
        if (next) this.inventory = next;
        this.morale = Math.min(100, this.morale + chosen.morale);
      } else {
        this.morale = Math.max(20, this.morale - 9);
      }
    }

    // Collect any produced items stored in Cofre del Reino into shared kingdom inventory
    for (const m of this.machineSim.machines) {
      const def = getMachineDef(m.type);
      if (def?.storage) {
        for (const [itemId, qty] of Object.entries(m.bufferOut)) {
          if (qty > 0) {
            const mult = itemId === 'mineral' || itemId === 'lingote' ? buffs.furnaceMultiplier : 1;
            this.inventory = addItemToInventory(
              this.inventory,
              itemId,
              Math.max(1, Math.round(qty * mult))
            );
            delete m.bufferOut[itemId];
          }
        }
      }
    }

    // Watchtower, Ballista Tower, Cannon Tower, Era 4 Castle auto-turrets, Auto-Gates & Spike Traps
    for (const s of this.structures) {
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt);
      if (!s.built) continue;

      if (s.kind === 'porton') {
        s.gateOpen = this.colony.michis.some(
          (m) => m.hp > 0 && Math.hypot(m.x - s.x, m.y - s.y) <= 48
        );
        continue;
      }

      if (s.kind === 'trampa_estacas') {
        if ((s.trapCooldown ?? 0) > 0) {
          s.trapCooldown = Math.max(0, (s.trapCooldown ?? 0) - dt);
        }
        continue;
      }

      const isCannon = s.kind === 'torre_canon';
      const isBallista = s.kind === 'torre_balista';
      const isImperialCastle = s.kind === 'castillo' && this.era >= 4;
      if (s.kind !== 'torre' && !isBallista && !isCannon && !isImperialCastle) continue;
      if (s.fireCooldown > 0) {
        s.fireCooldown -= dt;
        continue;
      }
      const range = isCannon ? 245 : isBallista ? 240 : isImperialCastle ? 235 : 175;
      const target = this.enemies.find((e) => e.hp > 0 && Math.hypot(e.x - s.x, e.y - s.y) < range);
      if (target) {
        s.fireCooldown = isCannon ? 1.85 : isBallista ? 1.25 : isImperialCastle ? 0.9 : 1.15;
        const dx = target.x - s.x;
        const dy = target.y - s.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const spd = isBallista ? 330 : isCannon ? 210 : 240;
        this.projectiles.push({
          x: s.x,
          y: s.y - (isImperialCastle ? 26 : 16),
          vx: (dx / len) * spd,
          vy: (dy / len) * spd,
          damage: isBallista ? 26 : isCannon ? 22 : isImperialCastle ? 14 : 7,
          color: isBallista ? '#f4c164' : isCannon ? '#ff8a47' : isImperialCastle ? '#78e6ff' : '#ffe082',
          life: 1.35,
          radius: isCannon ? 5 : isBallista || isImperialCastle ? 4 : 3,
          splashRadius: isCannon ? 54 : 0,
        });
        if (isCannon) {
          this.spawnBurst(s.x, s.y - 18, '#ff9f43', 7);
        } else if (isBallista) {
          this.spawnBurst(s.x, s.y - 18, '#f4c164', 4);
        }
      }
    }

    // Update projectiles (with cannon splash explosions)
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      for (const e of this.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + (p.radius ?? 3) + 4) {
          if (p.splashRadius && p.splashRadius > 0) {
            this.spawnBurst(p.x, p.y, '#ff8a47', 14);
            this.abilityRings.push({
              x: p.x,
              y: p.y,
              radius: 8,
              maxRadius: p.splashRadius,
              color: '#ff9f43',
              life: 0.35,
              maxLife: 0.35,
            });
            for (const other of this.enemies) {
              if (other.hp > 0 && Math.hypot(other.x - p.x, other.y - p.y) <= p.splashRadius) {
                this.damageEnemy(other, p.damage, p.vx / 220, p.vy / 220);
              }
            }
          } else {
            this.damageEnemy(e, p.damage, p.vx / 230, p.vy / 230);
          }
          p.life = 0;
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0);

    // Wave spawning
    if (this.waveActive && this.waveSpawnQueue.length > 0) {
      this.waveSpawnTimer -= dt;
      if (this.waveSpawnTimer <= 0) {
        this.waveSpawnTimer = 1.6;
        const nextType = this.waveSpawnQueue.shift()!;
        const angle = Math.random() * Math.PI * 2;
        const sx = camp.x + Math.cos(angle) * 290;
        const sy = camp.y + Math.sin(angle) * 240;
        this.spawnEnemyAt(nextType, sx, sy);
      }
    }

    // Update enemies
    this.updateEnemies(dt, hero, buffs);

    if (this.waveActive && this.waveSpawnQueue.length === 0 && this.enemies.filter((e) => !e.homeX).length === 0) {
      this.waveActive = false;
      this.score += 120 * this.waveNumber;
      this.inventory = addItemToInventory(this.inventory, 'mineral', 3 + this.waveNumber);
      this.inventory = addItemToInventory(this.inventory, 'madera', 5);
      this.sound.play('victory');
      this.showToast(`¡Oleada ${this.waveNumber} superada! +Botín del Reino.`);
      this.saveKingdom();
    }

    // Update VFX
    this.updateParticles(dt);

    // Check hero defeat (auto-revive if another colony michi is alive, or defeat if whole colony wiped)
    if (hero.hp <= 0) {
      const aliveAlly = this.colony.michis.find((m) => m.hp > 0 && m.instanceId !== hero.instanceId);
      if (aliveAlly) {
        this.switchHeroTo(aliveAlly.instanceId);
        hero.hp = Math.round(hero.maxHp * 0.4);
        hero.x = camp.x;
        hero.y = camp.y + 32;
      } else {
        this.sound.play('defeat');
        this.setMode('defeat');
      }
    }

    // Periodic HUD + autosave (throttled cleanly; instant emit still fires on every user action)
    this.hudAccum += dt;
    if (this.hudAccum >= 0.3) {
      this.hudAccum = 0;
      this.emitHud();
    }
    this.saveAccum += dt;
    if (this.saveAccum >= 15) {
      this.saveAccum = 0;
      this.saveKingdom();
    }
  }

  private updateEnemies(dt: number, hero: MichiInstance, buffs: KingdomBuffs): void {
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      e.animPhase += dt * 6;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.attackCd > 0) e.attackCd = Math.max(0, e.attackCd - dt);
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        continue;
      }
      if (e.hesitateTimer > 0) {
        e.hesitateTimer = Math.max(0, e.hesitateTimer - dt);
        continue;
      }
      if (e.confusedTimer > 0) e.confusedTimer = Math.max(0, e.confusedTimer - dt);
      if (e.terrifiedTimer > 0) e.terrifiedTimer = Math.max(0, e.terrifiedTimer - dt);

      // Apply knockback decay
      if (Math.hypot(e.knockVx, e.knockVy) > 4) {
        e.x += e.knockVx * dt;
        e.y += e.knockVy * dt;
        e.knockVx *= Math.pow(0.06, dt);
        e.knockVy *= Math.pow(0.06, dt);
      }

      // Confused enemies (Ensaladita!) attack another enemy
      if (e.confusedTimer > 0) {
        const other = this.enemies.find((o) => o.id !== e.id && o.hp > 0);
        if (other) {
          const dx = other.x - e.x;
          const dy = other.y - e.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          e.x += (dx / dist) * e.speed * dt;
          e.y += (dy / dist) * e.speed * dt;
          if (dist < e.radius + other.radius + 6 && e.attackCd <= 0) {
            e.attackCd = 1.0;
            this.damageEnemy(other, e.damage, dx / dist, dy / dist);
          }
          continue;
        }
      }

      // Camp guards stay near their island unless player/michis come close
      let targetMichi: MichiInstance | null = null;
      let bestDist = e.homeX !== undefined ? 135 : 560;
      for (const m of this.colony.michis) {
        if (m.hp <= 0) continue;
        const d = Math.hypot(m.x - e.x, m.y - e.y);
        if (d < bestDist) {
          bestDist = d;
          targetMichi = m;
        }
      }

      if (!targetMichi && e.homeX !== undefined && e.homeY !== undefined) {
        const dx = e.homeX - e.x;
        const dy = e.homeY - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 18) {
          e.x += (dx / dist) * e.speed * 0.55 * dt;
          e.y += (dy / dist) * e.speed * 0.55 * dt;
        }
        continue;
      }

      const tgt = targetMichi ?? hero;
      const dx = tgt.x - e.x;
      const dy = tgt.y - e.y;
      const dist = Math.max(1, Math.hypot(dx, dy));

      // Spike trap slow & piercing damage for enemies stepping across!
      let trapSlow = 1;
      for (const trap of this.structures) {
        if (!trap.built || trap.kind !== 'trampa_estacas' || trap.hp <= 0) continue;
        if (Math.hypot(trap.x - e.x, trap.y - e.y) <= 22) {
          trapSlow = 0.55;
          if ((trap.trapCooldown ?? 0) <= 0) {
            trap.trapCooldown = 0.65;
            trap.hp = Math.max(0, trap.hp - 2);
            trap.hitFlash = 0.14;
            this.damageEnemy(e, 11, 0, 0);
            this.spawnBurst(e.x, e.y, '#e8c48e', 4);
          }
          break;
        }
      }
      if (e.hp <= 0) continue;

      if (dist > e.radius + 14) {
        const nx = e.x + (dx / dist) * e.speed * trapSlow * dt;
        const ny = e.y + (dy / dist) * e.speed * trapSlow * dt;
        // Walls & fortified gates block enemies — enemies must bash them down!
        const blockingWall = this.structures.find(
          (s) =>
            s.built &&
            s.hp > 0 &&
            WALL_STRUCTURE_KINDS.has(s.kind) &&
            Math.hypot(s.x - nx, s.y - ny) < e.radius + 16
        );
        if (blockingWall) {
          if (e.attackCd <= 0) {
            e.attackCd = e.rate;
            const wallDmg = Math.max(2, e.damage);
            blockingWall.hp = Math.max(0, blockingWall.hp - wallDmg);
            blockingWall.hitFlash = 0.22;
            this.spawnBurst(blockingWall.x, blockingWall.y - 4, '#d9c5a0', 4);
            this.addFloatingText(blockingWall.x, blockingWall.y - 16, `-${wallDmg}`, '#ffb085');
            if (blockingWall.hp <= 0) {
              this.spawnBurst(blockingWall.x, blockingWall.y, '#b5a895', 14);
              this.showToast(`¡${getStructureDef(blockingWall.kind).name} derribada!`);
            }
          }
        } else {
          e.x = nx;
          e.y = ny;
        }
      } else if (e.attackCd <= 0) {
        // Don Refunfuño passive: Mala cara hesitation!
        if (tgt.defId === 'refunfunio' && Math.random() < 0.35) {
          e.hesitateTimer = 1.0;
          continue;
        }
        e.attackCd = e.rate;
        // ¿Eh? passive: 20% dodge! Bingus: -15% enemy accuracy!
        const dodgeChance = (tgt.defId === 'eh' ? 0.2 : 0) + buffs.enemyAccuracyPenalty;
        if (Math.random() < dodgeChance) {
          this.addFloatingText(tgt.x, tgt.y - 16, tgt.defId === 'eh' ? '¿eh? *esquiva*' : '¡Falló!', '#9ee7ff');
          continue;
        }
        const rawDmg = e.terrifiedTimer > 0 ? Math.round(e.damage * 0.7) : e.damage;
        const mountedTank = tgt.instanceId === hero.instanceId ? this.getActiveTank() : null;
        if (mountedTank) {
          const tankDmg = Math.max(1, rawDmg - 5);
          mountedTank.hp = Math.max(0, mountedTank.hp - tankDmg);
          mountedTank.hitFlash = 0.18;
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.16);
          this.addFloatingText(mountedTank.x, mountedTank.y - 20, `-${tankDmg} 🛡️`, '#9fc5e8');
          if (mountedTank.hp <= 0) {
            this.activeTankId = null;
            hero.x = mountedTank.x + 28;
            hero.y = mountedTank.y + 6;
            this.tanks = this.tanks.filter((t) => t.id !== mountedTank.id);
            this.inventory = addItemToInventory(this.inventory, 'placa_acero', 2);
            this.inventory = addItemToInventory(this.inventory, 'engranaje', 2);
            this.spawnBurst(mountedTank.x, mountedTank.y, '#ff9f43', 22);
            this.showToast('¡Tanque destruido! Recuperaste placas y engranajes.');
            this.emitHud();
          }
          continue;
        }
        const totalDef = tgt.defenseBonus + buffs.armorDefenseBonus;
        const finalDmg = Math.max(1, rawDmg - totalDef);
        if (tgt.instanceId === hero.instanceId && this.heroHurtCd > 0) continue;
        tgt.hp = Math.max(0, tgt.hp - finalDmg);
        tgt.hitFlash = 0.2;
        if (tgt.defId === 'panadero' && Math.random() < 0.3) {
          tgt.breadLostTimer = 6.0;
          tgt.bubbleText = '¡MI PAN! 🍞💢';
          tgt.bubbleTimer = 2.4;
          tgt.secretUnlocked = true;
        }
        if (tgt.instanceId === hero.instanceId) {
          this.heroHurtCd = 0.55;
          this.sound.play('playerHurt');
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.28);
        }
        this.addFloatingText(tgt.x, tgt.y - 14, `-${finalDmg}`, '#ff6b6b');
      }
    }

    // Remove destroyed defensive walls / worn-out traps cleanly
    const beforeCount = this.structures.length;
    this.structures = this.structures.filter((s) => s.hp > 0 || !s.built);
    if (this.structures.length !== beforeCount) {
      this.syncMachineSim();
      this.emitHud();
    }

    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const t of this.floatingTexts) {
      t.y -= 24 * dt;
      t.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((t) => t.life > 0);

    for (const r of this.abilityRings) {
      r.life -= dt;
      const f = 1 - r.life / r.maxLife;
      r.radius = 12 + (r.maxRadius - 12) * f;
    }
    this.abilityRings = this.abilityRings.filter((r) => r.life > 0);

    for (const tr of this.rainbowTrail) {
      tr.life -= dt;
    }
    this.rainbowTrail = this.rainbowTrail.filter((tr) => tr.life > 0);
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 24 + Math.random() * 68;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 12,
        size: 2 + Math.random() * 2.5,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
      });
    }
    if (this.particles.length > 160) {
      this.particles.splice(0, this.particles.length - 160);
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
    if (this.floatingTexts.length > 28) this.floatingTexts.shift();
  }

  private showToast(text: string): void {
    this.toastText = text;
    this.toastTimer = 3.4;
  }

  private getContextHint(): string {
    if (this.mode !== 'playing') return '';
    const hero = getHeroMichi(this.colony);
    const activeTank = this.getActiveTank();
    if (activeTank) {
      const bp = TANK_BLUEPRINTS[activeTank.kind];
      return `[E] Bajar de ${bp.name} (${Math.ceil(activeTank.hp)}/${activeTank.maxHp} HP) · Clic dispara · [Q] Embestida`;
    }
    const nearTank = this.tanks.find((t) => t.hp > 0 && Math.hypot(hero.x - t.x, hero.y - t.y) <= 64);
    if (nearTank) {
      const bp = TANK_BLUEPRINTS[nearTank.kind];
      return `[E] Subir y manejar ${bp.name} (${Math.ceil(nearTank.hp)}/${nearTank.maxHp} HP)`;
    }
    const tankFactory = this.structures.find(
      (s) => s.built && s.kind === 'fabrica_tanques' && Math.hypot(hero.x - s.x, hero.y - s.y) < 74
    );
    if (tankFactory) {
      return '[E] Fábrica de Tanques — Abrir Hangar de Ensamblaje';
    }
    const castle = this.structures.find((s) => s.built && s.kind === 'castillo');
    if (castle && Math.hypot(hero.x - castle.x, hero.y - castle.y) < 68) {
      const eraDef = KINGDOM_ERAS[this.era];
      return `[E] ${eraDef.castleName} (Era ${eraDef.roman}) — Ver Eras y Tecnología`;
    }
    const barracks = this.structures.find(
      (s) => s.built && s.kind === 'cuartel' && Math.hypot(hero.x - s.x, hero.y - s.y) < 58
    );
    if (barracks) {
      return '[E] Cuartel Banana — Reclutar Michi Banana (4 madera · 1 pan)';
    }
    const storage = this.structures.find(
      (s) =>
        s.built &&
        this.isStorageKind(s.kind) &&
        Math.hypot(hero.x - s.x, hero.y - s.y) < 62
    );
    if (storage) {
      const count = this.getStructureStoredCount(storage);
      return `[E] Abrir ${getStructureDef(storage.kind).name} (${count > 0 ? `${count} ítems` : 'Vacío'})`;
    }
    const workshop = this.structures.find(
      (s) =>
        s.built &&
        s.kind === 'mesa_crafteo' &&
        Math.hypot(hero.x - s.x, hero.y - s.y) < 58
    );
    if (workshop) {
      return `[E] ${getStructureDef(workshop.kind).name} — Abrir Taller de Crafteo`;
    }
    const sanc = this.getSanctuaryPos();
    if (Math.hypot(hero.x - sanc.x, hero.y - sanc.y) < 72) {
      return '[E] Santuario Rúnico — Invocar Michis Meme';
    }
    for (const mine of this.worldGen.getMinesNear(hero.x, hero.y, 120)) {
      if (Math.hypot(hero.x - mine.x, hero.y - mine.y) < 76) {
        const curCd = this.worldGen.mineCooldowns.get(mine.id) ?? mine.cooldown;
        return curCd > 0
          ? `${mine.name} regenerando vetas (${Math.ceil(curCd)}s)`
          : `[E] Extraer minerales en ${mine.name}`;
      }
    }
    for (const c of this.chests) {
      if (!c.opened && Math.hypot(hero.x - c.x, hero.y - c.y) < 56) {
        if (c.sealed) {
          const alive = this.enemies.filter(
            (en) => en.hp > 0 && en.landmarkId === c.landmarkId
          ).length;
          return alive > 0
            ? `Cofre sellado (${c.label}) — derrota a ${alive} guardianes`
            : `Cofre sellado (${c.label}) — derrota a los guardianes`;
        }
        return c.label
          ? `[E] Abrir Cofre de ${c.label}`
          : '[E] Abrir Cofre del Tesoro';
      }
    }
    for (const lm of this.worldGen.getLandmarksNear(hero.x, hero.y, 120)) {
      if (!lm.peaceful || lm.chestLoot) continue;
      if (Math.hypot(hero.x - lm.x, hero.y - lm.y) < 76) {
        const cd = this.landmarkCooldowns[lm.id] ?? 0;
        if (cd > 0) return `${lm.name} recargando (${Math.ceil(cd)}s)`;
        return lm.kind === 'estatua_michi'
          ? `[E] Recibir Bendición en ${lm.name}`
          : `[E] Sanar Michis y reparar tanques en ${lm.name}`;
      }
    }
    for (const s of this.structures) {
      if (s.built && s.kind === 'parcela' && Math.hypot(hero.x - s.x, hero.y - s.y) < 52) {
        if (s.planted === false) {
          return '[E] Sembrar Trigo (1 semilla)';
        }
        if ((s.cropProgress ?? 0) >= 1) {
          return '[E] Cosechar Parcela lista';
        }
      }
    }
    for (const m of this.colony.michis) {
      if (m.instanceId !== hero.instanceId && Math.hypot(m.x - hero.x, m.y - hero.y) < 52) {
        const def = getMichiDef(m.defId);
        return `[E] Acariciar a ${def?.name ?? m.nickname}`;
      }
    }
    if (this.buildMode) {
      const def = getStructureDef(this.buildKind);
      return DRAG_PLACE_KINDS.has(this.buildKind)
        ? `Colocar: ${def.name} (Clic o arrastra en línea · Clic der. / Esc sale)`
        : `Colocar plano: ${def.name} (Clic para ubicar · Clic der. / Esc cancela)`;
    }
    if (this.pendingOrder) {
      return `Clic en el mapa para marcar punto de "${this.pendingOrder === 'gather' ? 'Recolectar' : 'Defender'}"`;
    }
    return '';
  }

  public emitHud(): void {
    const hero = getHeroMichi(this.colony);
    const heroDef = getMichiDef(hero.defId) ?? MICHIS_LIST[0];
    const gx = Math.floor(hero.x / TILE_SIZE);
    const gy = Math.floor(hero.y / TILE_SIZE);
    const biome = this.worldGen.biomeAt(gx, gy);
    const buffs = computeKingdomBuffs(this.colony, this.inventory, this.morale, this.era, this.structures);
    const eraDef = KINGDOM_ERAS[this.era];

    const michisSummary: HudMichiSummary[] = this.colony.michis.map((m) => {
      const d = getMichiDef(m.defId) ?? MICHIS_LIST[0];
      return {
        instanceId: m.instanceId,
        defId: m.defId,
        name: d.name,
        nickname: m.nickname,
        role: d.role,
        rarity: d.rarity,
        squad: m.squad,
        job: m.job ?? d.defaultJob,
        hp: Math.ceil(m.hp),
        maxHp: m.maxHp,
        taskLabel: m.taskLabel,
        state: m.state,
        orderKind: m.order.kind,
        isHero: m.instanceId === this.colony.heroInstanceId,
        secretUnlocked: m.secretUnlocked,
        abilityCd: m.abilityCd,
        abilityMaxCd: d.abilityCooldown,
        abilityName: d.ability.name,
        abilityActive: m.abilityActiveTimer > 0,
      };
    });

    this.onHudUpdate({
      mode: this.mode,
      heroName: heroDef.name,
      heroDefId: heroDef.id,
      heroAbilityName: heroDef.ability.name,
      heroAbilityDesc: heroDef.ability.desc,
      heroAbilityCd: hero.abilityCd,
      heroAbilityMaxCd: heroDef.abilityCooldown,
      heroAbilityActive: hero.abilityActiveTimer > 0,
      health: Math.ceil(hero.hp),
      maxHealth: hero.maxHp,
      day: this.day,
      clock: formatClock(this.time),
      isNight: isNightAt(this.time),
      biome,
      biomeName: this.worldGen.displayName(biome),
      waveActive: this.waveActive,
      waveNumber: this.waveNumber,
      enemiesAlive: this.enemies.length,
      score: this.score,
      morale: Math.round(this.morale),
      era: this.era,
      eraName: eraDef.name,
      eraRoman: eraDef.roman,
      castleName: eraDef.castleName,
      bananaSoldiersCount: buffs.bananaSoldiersCount,
      barracksCount: this.structures.filter((s) => s.built && s.kind === 'cuartel').length,
      foundriesCount: this.structures.filter((s) => s.built && s.kind === 'fundicion').length,
      tankFactoriesCount: this.structures.filter((s) => s.built && s.kind === 'fabrica_tanques').length,
      tanksCount: this.tanks.length,
      activeTankKind: this.getActiveTank()?.kind ?? null,
      activeTankName: this.getActiveTank() ? TANK_BLUEPRINTS[this.getActiveTank()!.kind].name : null,
      activeTankHp: Math.ceil(this.getActiveTank()?.hp ?? 0),
      activeTankMaxHp: this.getActiveTank()?.maxHp ?? 0,
      activeTankRamCd: this.getActiveTank()?.ramCd ?? 0,
      saplingsCount: this.saplings.length,
      farmPlotsCount: this.structures.filter((s) => s.built && s.kind === 'parcela').length,
      windmillsCount: this.structures.filter((s) => s.built && s.kind === 'molino').length,
      bakeriesCount: this.structures.filter((s) => s.built && s.kind === 'panaderia').length,
      hornRallied: this.hornRallied,
      inventory: { ...this.inventory },
      hotbar: getHotbarItems(this.inventory),
      selectedItem: this.selectedItem,
      selectedTarget: this.colony.selectedTarget,
      pendingOrder: this.pendingOrder,
      buildMode: this.buildMode,
      buildKind: this.buildKind,
      michis: michisSummary,
      unlockedIds: [...this.colony.unlockedIds],
      totalMichis: MICHIS_LIST.length,
      colonyCapacity: getColonyCapacity(this.structures, this.era),
      storageUsed: this.getAllStoredItemsCount(),
      storageCapacity: getStorageCapacity(this.structures, this.era),
      openStorage: this.getOpenStorageView(),
      buffs,
      speedBuffTimer: this.speedBuffTimer,
      attackBuffTimer: this.attackBuffTimer,
      contextHint: this.getContextHint(),
      toast: this.toastText,
      muted: this.sound.muted,
      hasSave: this.hasSavedGame(),
      structuresBuilt: this.structures.filter((s) => s.built).length,
      blueprintsPending: this.structures.filter((s) => !s.built).length,
      heroX: hero.x,
      heroY: hero.y,
      heroFacingX: hero.facingX,
      heroFacingY: hero.facingY,
      michiPositions: this.colony.michis.map((m) => ({
        x: m.x,
        y: m.y,
        isHero: m.instanceId === this.colony.heroInstanceId,
      })),
      structurePositions: this.structures.map((s) => ({ x: s.x, y: s.y, kind: s.kind })),
      exploredKeys: Array.from(this.exploredRegions),
      discoveredLandmarks: Object.keys(this.discoveredLandmarks),
      clearedLandmarks: Object.keys(this.clearedLandmarks),
      seed: this.seed,
      seedText: this.seedText,
    });
  }

  private isStorageKind(kind: StructureKind): boolean {
    return kind === 'cofre' || kind === 'almacen' || kind === 'granero' || kind === 'armeria';
  }

  private getStorageCapacityFor(kind: StructureKind): number {
    if (kind === 'almacen') return 260;
    if (kind === 'granero') return 180;
    if (kind === 'armeria') return 160;
    return 120;
  }

  private getStructureStoredCount(s: KingdomStructureInstance): number {
    if (!s.storedItems) return 0;
    let total = 0;
    for (const qty of Object.values(s.storedItems)) {
      if (qty > 0) total += qty;
    }
    return total;
  }

  private getAllStoredItemsCount(): number {
    let total = getStoredItemCount(this.inventory);
    for (const s of this.structures) {
      if (s.built && s.storedItems) {
        total += this.getStructureStoredCount(s);
      }
    }
    return total;
  }

  private getOpenStorageView(): HudStorageView | null {
    if (!this.openStorageId) return null;
    const s = this.structures.find((st) => st.id === this.openStorageId && st.built && this.isStorageKind(st.kind));
    if (!s) return null;
    const items: Record<string, number> = {};
    for (const [k, v] of Object.entries(s.storedItems ?? {})) {
      if (v > 0) items[k] = v;
    }
    return {
      id: s.id,
      kind: s.kind,
      name: getStructureDef(s.kind).name,
      items,
      used: this.getStructureStoredCount(s),
      capacity: this.getStorageCapacityFor(s.kind),
    };
  }

  public openStorage(structureId: string): void {
    const s = this.structures.find((st) => st.id === structureId && st.built && this.isStorageKind(st.kind));
    if (!s) return;
    this.openStorageId = s.id;
    this.sound.play('chest');
    this.render();
    this.onOpenModal('storage');
    this.emitHud();
  }

  public closeStorage(): void {
    if (!this.openStorageId) return;
    this.openStorageId = null;
    this.emitHud();
  }

  public takeFromStorage(structureId: string, itemId: string, amount = 1): void {
    const s = this.structures.find((st) => st.id === structureId && st.built && this.isStorageKind(st.kind));
    if (!s || !s.storedItems) return;
    const avail = s.storedItems[itemId] ?? 0;
    if (avail <= 0) return;
    const qty = Math.min(avail, Math.max(1, amount));
    s.storedItems[itemId] = avail - qty;
    if (s.storedItems[itemId] <= 0) delete s.storedItems[itemId];
    this.inventory = addItemToInventory(this.inventory, itemId, qty);
    this.sound.play('pickup');
    this.saveKingdom();
    this.emitHud();
  }

  public takeAllFromStorage(structureId: string): void {
    const s = this.structures.find((st) => st.id === structureId && st.built && this.isStorageKind(st.kind));
    if (!s || !s.storedItems) return;
    let moved = 0;
    for (const [itemId, qty] of Object.entries(s.storedItems)) {
      if (qty > 0) {
        this.inventory = addItemToInventory(this.inventory, itemId, qty);
        moved += qty;
      }
    }
    s.storedItems = {};
    if (moved > 0) {
      this.sound.play('chest');
      this.showToast(`Recogiste ${moved} ítems del ${getStructureDef(s.kind).name}.`);
      this.saveKingdom();
    }
    this.emitHud();
  }

  public putIntoStorage(structureId: string, itemId: string, amount = 1): void {
    const s = this.structures.find((st) => st.id === structureId && st.built && this.isStorageKind(st.kind));
    if (!s) return;
    const avail = this.inventory[itemId] ?? 0;
    if (avail <= 0) return;
    const cap = this.getStorageCapacityFor(s.kind);
    const used = this.getStructureStoredCount(s);
    if (used >= cap) {
      this.showToast(`${getStructureDef(s.kind).name} lleno (${used}/${cap}).`);
      return;
    }
    const qty = Math.min(avail, Math.max(1, amount), cap - used);
    const next = spendItemsFromInventory(this.inventory, { [itemId]: qty });
    if (!next) return;
    this.inventory = next;
    if (!s.storedItems) s.storedItems = {};
    s.storedItems[itemId] = (s.storedItems[itemId] ?? 0) + qty;
    this.sound.play('place');
    this.saveKingdom();
    this.emitHud();
  }

  private render(): void {
    const hero = getHeroMichi(this.colony);
    const gx = Math.floor(hero.x / TILE_SIZE);
    const gy = Math.floor(hero.y / TILE_SIZE);
    const biome = this.worldGen.biomeAt(gx, gy);
    const shakeX = (Math.random() - 0.5) * 10 * this.shakeTrauma * this.shakeTrauma;
    const shakeY = (Math.random() - 0.5) * 10 * this.shakeTrauma * this.shakeTrauma;
    const buffs = computeKingdomBuffs(this.colony, this.inventory, this.morale, this.era, this.structures);

    this.renderer.render({
      worldGen: this.worldGen,
      cameraX: this.cameraX + shakeX,
      cameraY: this.cameraY + shakeY,
      elapsed: this.elapsed,
      time: this.time,
      era: this.era,
      armorTier: buffs.armorTier,
      toolTiers: {
        axe: buffs.axeMaterial,
        pickaxe: buffs.pickaxeMaterial,
        hoe: buffs.hoeTier,
        weapon: buffs.weaponMaterial,
      },
      openStorageId: this.openStorageId,
      nightDarkness: getNightDarkness(this.time),
      biome,
      weather: this.worldGen.weatherForBiome(biome, isNightAt(this.time)),
      chunks: this.chunks,
      structures: this.structures,
      tanks: this.tanks,
      activeTankId: this.activeTankId,
      saplings: this.saplings,
      chests: this.chests,
      colony: this.colony,
      wildlife: this.wildlife.critters,
      enemies: this.enemies,
      projectiles: this.projectiles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      abilityRings: this.abilityRings,
      rainbowTrail: this.rainbowTrail,
      heroAttackSwing: this.heroAttackSwing,
      buildMode: this.buildMode,
      buildKind: this.buildKind,
      pointerWorldX: this.pointerWorldX,
      pointerWorldY: this.pointerWorldY,
      pendingOrder: this.pendingOrder,
    });
  }

  private startLoop(): void {
    const tick = (ts: number) => {
      if (this.destroyed) return;
      const frameStart = performance.now();
      const rawDt = this.lastTs ? (ts - this.lastTs) / 1000 : 0.016;
      this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.update(dt);
      if (!this.modalOpen) {
        this.render();
      }

      const frameMs = performance.now() - frameStart;
      // Pause canvas loop cadence gently while modal overlay is open, or when CPU rasterizer lags
      if (this.modalOpen) {
        this.timeoutId = window.setTimeout(() => {
          this.rafId = window.requestAnimationFrame(tick);
        }, 180);
      } else if (frameMs > 6 || rawDt > 0.026) {
        const yieldMs = Math.min(95, Math.max(36, Math.round(frameMs * 1.45)));
        this.timeoutId = window.setTimeout(() => {
          this.rafId = window.requestAnimationFrame(tick);
        }, yieldMs);
      } else {
        this.rafId = window.requestAnimationFrame(tick);
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const zoom = this.renderer.zoom;
    return {
      x: this.cameraX + (sx - rect.width * 0.5) / zoom,
      y: this.cameraY + (sy - rect.height * 0.5) / zoom,
    };
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (this.mode !== 'playing') return;

    if (e.code === 'Escape') {
      if (this.buildMode || this.pendingOrder) {
        this.buildMode = false;
        this.pendingOrder = null;
        this.emitHud();
      } else if (this.modalOpen) {
        this.onOpenModal(null);
      } else {
        this.setMode('paused');
        this.onOpenModal('pause');
      }
      return;
    }

    if (this.modalOpen) {
      if (e.code === 'KeyI' || e.code === 'KeyC') {
        this.onOpenModal(null);
      }
      return;
    }

    this.keys.add(e.code);

    if (e.code === 'KeyQ' || e.code === 'Space') {
      e.preventDefault();
      this.triggerHeroAbility();
    } else if (e.code === 'KeyE') {
      e.preventDefault();
      this.triggerContextInteract();
    } else if (e.code === 'Digit1') {
      this.selectHotbarIndex(0);
    } else if (e.code === 'Digit2') {
      this.selectHotbarIndex(1);
    } else if (e.code === 'Digit3') {
      this.selectHotbarIndex(2);
    } else if (e.code === 'Digit4') {
      this.selectHotbarIndex(3);
    } else if (e.code === 'Digit5') {
      this.selectHotbarIndex(4);
    } else if (e.code === 'Digit6') {
      this.selectHotbarIndex(5);
    } else if (e.code === 'Digit7') {
      this.selectHotbarIndex(6);
    } else if (e.code === 'Digit8') {
      this.selectHotbarIndex(7);
    } else if (e.code === 'Digit9') {
      this.selectHotbarIndex(8);
    } else if (e.code === 'KeyK') {
      this.onOpenModal('king');
    } else if (e.code === 'KeyT') {
      this.onOpenModal('era');
    } else if (e.code === 'KeyR') {
      this.soundKingHorn();
    } else if (e.code === 'KeyM') {
      this.onOpenModal('sanctuary');
    } else if (e.code === 'KeyN') {
      this.onOpenModal('map');
    } else if (e.code === 'KeyB') {
      this.onOpenModal('build');
    } else if (e.code === 'KeyI') {
      this.onOpenModal('inventory');
    } else if (e.code === 'KeyC') {
      this.onOpenModal('craft');
    } else if (e.code === 'KeyP') {
      this.setMode('paused');
      this.onOpenModal('pause');
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    this.pointerScreenX = e.clientX;
    this.pointerScreenY = e.clientY;
    const w = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = w.x;
    this.pointerWorldY = w.y;

    if (this.buildMode && this.isDraggingBuild && DRAG_PLACE_KINDS.has(this.buildKind)) {
      const cellKey = `${Math.floor(w.x / TILE_SIZE)},${Math.floor(w.y / TILE_SIZE)}`;
      if (cellKey !== this.lastDragCell) {
        this.lastDragCell = cellKey;
        this.placeBlueprintAt(w.x, w.y, true);
      }
    }
  };

  private handlePointerUp = (): void => {
    this.isDraggingBuild = false;
    this.lastDragCell = '';
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing' || this.modalOpen) return;
    const w = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = w.x;
    this.pointerWorldY = w.y;

    // Right click: cancel build mode cleanly, or issue contextual command
    if (e.button === 2) {
      if (this.buildMode) {
        this.buildMode = false;
        this.isDraggingBuild = false;
        this.lastDragCell = '';
        this.emitHud();
        return;
      }
      // Minecraft-style right-click to eat/drink when holding food or a potion!
      if (this.selectedItem && isHotbarConsumable(this.selectedItem) && (this.inventory[this.selectedItem] ?? 0) > 0) {
        this.eatFood(this.selectedItem);
        if ((this.inventory[this.selectedItem] ?? 0) <= 0) {
          this.selectedItem = '';
          this.emitHud();
        }
        return;
      }
      const bp = this.structures.find((s) => !s.built && Math.hypot(s.x - w.x, s.y - w.y) < 34);
      if (bp) {
        issueColonyCommand(this.colony, 'build', bp.x, bp.y, bp.id);
        this.sound.play('command');
        this.showToast('¡Michis enviados a construir!');
        this.emitHud();
        return;
      }
      const res = this.getNearbyResources(w.x, w.y).find((r) => Math.hypot(r.x - w.x, r.y - w.y) < 28);
      if (res) {
        issueColonyCommand(this.colony, 'gather', res.x, res.y, res.id);
        this.sound.play('command');
        this.showToast('¡Michis enviados a recolectar ahí!');
        this.emitHud();
        return;
      }
      issueColonyCommand(this.colony, 'defend', w.x, w.y);
      this.sound.play('command');
      this.showToast('¡Punto de guardia / ataque marcado!');
      this.emitHud();
      return;
    }

    if (e.button !== 0) return;

    if (this.buildMode) {
      if (DRAG_PLACE_KINDS.has(this.buildKind)) {
        this.isDraggingBuild = true;
        this.lastDragCell = `${Math.floor(w.x / TILE_SIZE)},${Math.floor(w.y / TILE_SIZE)}`;
      }
      this.placeBlueprintAt(w.x, w.y);
      return;
    }

    if (this.pendingOrder) {
      const kind = this.pendingOrder;
      this.pendingOrder = null;
      const count = issueColonyCommand(this.colony, kind, w.x, w.y);
      this.sound.play('command');
      this.showToast(
        count > 0
          ? `¡Punto marcado para ${count} michi${count > 1 ? 's' : ''}!`
          : 'No hay michis seleccionados.'
      );
      this.emitHud();
      return;
    }

    // While piloting a Michi Tank, left-click always fires the main cannon cleanly!
    if (this.getActiveTank()) {
      this.performHeroAttack(w.x, w.y);
      return;
    }

    // Clicking on the Fábrica de Tanques opens the Tank Hangar modal!
    const clickedFactory = this.structures.find(
      (s) => s.built && s.kind === 'fabrica_tanques' && Math.hypot(w.x - s.x, w.y - s.y) < 36
    );
    if (clickedFactory) {
      this.sound.play('command');
      this.onOpenModal('hangar');
      return;
    }

    // Clicking on the Runic Sanctuary opens the 16-Michi modal
    const sanc = this.getSanctuaryPos();
    if (Math.hypot(w.x - sanc.x, w.y - sanc.y) < 32) {
      this.sound.play('command');
      this.onOpenModal('sanctuary');
      return;
    }

    // Clicking directly on a Chest / Almacén / Granero / Armería opens its visible inventory!
    const clickedStorage = this.structures.find(
      (s) => s.built && this.isStorageKind(s.kind) && Math.hypot(w.x - s.x, w.y - s.y) < 28
    );
    if (clickedStorage) {
      this.openStorage(clickedStorage.id);
      return;
    }

    // Clicking on Mesa de Crafteo opens Workshop!
    const clickedBench = this.structures.find(
      (s) => s.built && s.kind === 'mesa_crafteo' && Math.hypot(w.x - s.x, w.y - s.y) < 24
    );
    if (clickedBench) {
      this.sound.play('command');
      this.onOpenModal('craft');
      return;
    }

    // Clicking on a colony Michi selects that specific Michi for targeted commands!
    const hero = getHeroMichi(this.colony);
    const clickedMichi = this.colony.michis.find(
      (m) => m.instanceId !== hero.instanceId && Math.hypot(m.x - w.x, m.y - w.y) < 20
    );
    if (clickedMichi) {
      this.colony.selectedTarget = { scope: 'single', instanceId: clickedMichi.instanceId };
      const def = getMichiDef(clickedMichi.defId);
      this.sound.play('command');
      this.showToast(
        `Seleccionado: ${def?.name ?? clickedMichi.nickname} ("${clickedMichi.nickname}"). Usa 1-4 o clic derecho.`
      );
      this.emitHud();
      return;
    }

    // Otherwise hero attacks / chops toward cursor
    this.performHeroAttack(w.x, w.y);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.isDraggingBuild = false;
    this.lastDragCell = '';
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.mode !== 'playing' || this.modalOpen) return;
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.92 : 1.08;
    this.renderer.zoom = Math.max(1.05, Math.min(2.25, this.renderer.zoom * factor));
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    if (this.timeoutId !== null) window.clearTimeout(this.timeoutId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    this.canvas.removeEventListener('wheel', this.handleWheel);
  }
}
