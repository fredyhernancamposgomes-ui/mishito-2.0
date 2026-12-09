import michisJson from '../../data/michis.json';

export type MichiRole =
  | 'tanque'
  | 'soporte'
  | 'explorador'
  | 'economia'
  | 'curador'
  | 'control'
  | 'produccion'
  | 'tirador'
  | 'luchador'
  | 'especial';

export type MichiRarity = 'comun' | 'raro' | 'epico' | 'legendario' | 'mitico';

export type MichiSquad = 'recolectores' | 'constructores' | 'guardia';

export type MichiJob =
  | 'lenador'
  | 'reforestador'
  | 'minero'
  | 'granjero'
  | 'constructor'
  | 'guardia';

export interface MichiJobMeta {
  id: MichiJob;
  label: string;
  short: string;
  color: string;
  squad: MichiSquad;
  desc: string;
}

export const MICHI_JOB_ORDER: MichiJob[] = [
  'lenador',
  'reforestador',
  'minero',
  'granjero',
  'constructor',
  'guardia',
];

export const MICHI_JOBS: Record<MichiJob, MichiJobMeta> = {
  lenador: {
    id: 'lenador',
    label: 'Leñador',
    short: 'LEÑ',
    color: '#c98849',
    squad: 'recolectores',
    desc: 'Tala árboles maduros y reúne madera y brotes.',
  },
  reforestador: {
    id: 'reforestador',
    label: 'Reforestador',
    short: 'ÁRB',
    color: '#79d96b',
    squad: 'recolectores',
    desc: 'Planta brotes de árboles en claros para renovar el bosque.',
  },
  minero: {
    id: 'minero',
    label: 'Minero',
    short: 'MIN',
    color: '#7bc6e8',
    squad: 'recolectores',
    desc: 'Pica rocas, vetas de hierro, oro y cristales.',
  },
  granjero: {
    id: 'granjero',
    label: 'Granjero',
    short: 'GRJ',
    color: '#f2c94c',
    squad: 'recolectores',
    desc: 'Cuida parcelas de cultivo, acelera brotes y cosecha trigo y hierba gatera.',
  },
  constructor: {
    id: 'constructor',
    label: 'Constructor',
    short: 'OBR',
    color: '#f5a962',
    squad: 'constructores',
    desc: 'Levanta planos de edificios y repara estructuras dañadas.',
  },
  guardia: {
    id: 'guardia',
    label: 'Guardia',
    short: 'GRD',
    color: '#ff7a6b',
    squad: 'guardia',
    desc: 'Patrulla fronteras y protege al reino de enemigos y oleadas.',
  },
};

export type MichiOrderKind = 'auto' | 'gather' | 'build' | 'defend' | 'follow';

export interface MichiAbilityDef {
  name: string;
  type: 'activa' | 'pasiva';
  desc: string;
}

export interface MichiDef {
  id: string;
  name: string;
  meme: string;
  role: MichiRole;
  rarity: MichiRarity;
  hp: number;
  damage: number;
  speed: number;
  ability: MichiAbilityDef;
  quirk: string;
  secret: string;
  color: string;
  visual: string;
  defaultSquad: MichiSquad;
  defaultJob: MichiJob;
  summonCost: Record<string, number>;
  abilityCooldown: number;
  quirkLines: string[];
}

export interface MichiOrder {
  kind: MichiOrderKind;
  x?: number;
  y?: number;
  targetId?: string;
}

export interface MichiInstance {
  instanceId: string;
  defId: string;
  nickname: string;
  squad: MichiSquad;
  job: MichiJob;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  hp: number;
  maxHp: number;
  defenseBonus: number;
  order: MichiOrder;
  taskLabel: string;
  state: 'idle' | 'move' | 'gather' | 'build' | 'fight' | 'heal' | 'quirk' | 'sleep';
  abilityCd: number;
  abilityActiveTimer: number;
  attackCd: number;
  quirkTimer: number;
  quirkDuration: number;
  bubbleText: string;
  bubbleTimer: number;
  petCount: number;
  snacksGiven: number;
  tasksCompleted: number;
  flyStraightTimer: number;
  giantTimer: number;
  floppaModeTimer: number;
  breadLostTimer: number;
  secretUnlocked: boolean;
  hitFlash: number;
  animPhase: number;
  carryingItem?: string;
  carryingAmount?: number;
}

export type KingdomEra = 1 | 2 | 3 | 4;

export interface KingdomEraDef {
  era: KingdomEra;
  roman: string;
  name: string;
  castleName: string;
  tagline: string;
  color: string;
  upgradeCost: Record<string, number>;
  popBonus: number;
  gatherBonusPct: number;
  armyDamageBonusPct: number;
  unlocks: string[];
}

export const KINGDOM_ERA_ORDER: KingdomEra[] = [1, 2, 3, 4];

export const KINGDOM_ERAS: Record<KingdomEra, KingdomEraDef> = {
  1: {
    era: 1,
    roman: 'I',
    name: 'Edad de Piedra y Granja',
    castleName: 'Campamento Real',
    tagline: 'Bases del reino: oficios, cultivos, reforestación y el primer pelotón Banana.',
    color: '#c9a86b',
    upgradeCost: {},
    popBonus: 0,
    gatherBonusPct: 0,
    armyDamageBonusPct: 0,
    unlocks: ['Parcela, Molino y Panadería', 'Cuartel Banana', 'Herramientas de Piedra'],
  },
  2: {
    era: 2,
    roman: 'II',
    name: 'Edad del Hierro y Murallas',
    castleName: 'Castillo de Piedra',
    tagline: 'Fortificación real, metalurgia en lingotes y murallas defensivas.',
    color: '#e5b869',
    upgradeCost: { madera: 18, piedra: 18, lingote: 6, pan: 4 },
    popBonus: 4,
    gatherBonusPct: 15,
    armyDamageBonusPct: 15,
    unlocks: ['Castillo de Piedra', 'Muralla de Piedra', 'Horno, Taladro y Torre Vigía', '+4 población y +15% recolección'],
  },
  3: {
    era: 3,
    roman: 'III',
    name: 'Edad Industrial y Vapor',
    castleName: 'Ciudadela de Vapor',
    tagline: 'Engranajes automáticos, artillería de cañón y armas de chispa.',
    color: '#ff9f5a',
    upgradeCost: { madera: 26, piedra: 26, lingote: 12, mineral: 10, pan: 6 },
    popBonus: 8,
    gatherBonusPct: 30,
    armyDamageBonusPct: 35,
    unlocks: ['Ciudadela de Vapor', 'Fundición a Vapor (Engranajes)', 'Torre de Cañón', '+8 población y +35% daño militar'],
  },
  4: {
    era: 4,
    roman: 'IV',
    name: 'Edad Blindada y Tanques',
    castleName: 'Fortaleza Imperial',
    tagline: 'Ingeniería blindada suprema: fábrica de tanques y arsenal imperial.',
    color: '#78e6ff',
    upgradeCost: { madera: 34, piedra: 32, lingote: 16, engranaje: 10, pan: 8 },
    popBonus: 14,
    gatherBonusPct: 45,
    armyDamageBonusPct: 60,
    unlocks: ['Fortaleza Imperial', 'Fábrica de Tanques (listo para Fase 3)', 'Escudo Real y +14 población'],
  },
};

export const BANANA_SOLDIER_DEF_ID = 'michi_banana';
export const BANANA_RECRUIT_COST: Record<string, number> = { madera: 4, pan: 1 };
export const BANANA_CALLSIGNS: string[] = [
  'Cabo Potasio',
  'Sargento Cáscara',
  'Soldado Hapi',
  'Teniente Plátano',
  'Recluta Tropical',
  'Brigada Amarilla',
  'Alférez Banana',
  'Capitán Racimo',
  'Centinela Potasio',
  'Escolta Hapi',
];

export type StructureKind =
  | 'castillo'
  | 'fogata'
  | 'santuario'
  | 'mesa_crafteo'
  | 'cabana'
  | 'cuartel'
  | 'parcela'
  | 'huerto'
  | 'colmena'
  | 'estanque'
  | 'pozo'
  | 'granero'
  | 'molino'
  | 'panaderia'
  | 'cocina'
  | 'comedor'
  | 'cofre'
  | 'almacen'
  | 'mercado'
  | 'botica'
  | 'armeria'
  | 'aserradero'
  | 'telar'
  | 'alfareria'
  | 'herreria'
  | 'taladro'
  | 'horno'
  | 'fundicion'
  | 'refineria_vapor'
  | 'taller_mecanico'
  | 'cerca'
  | 'muralla_madera'
  | 'muralla_ladrillo'
  | 'muro_piedra'
  | 'muralla_acero'
  | 'porton'
  | 'trampa_estacas'
  | 'brasero'
  | 'farol'
  | 'camino'
  | 'torre'
  | 'torre_balista'
  | 'torre_canon'
  | 'fabrica_tanques'
  | 'puente';

export const WALL_STRUCTURE_KINDS: ReadonlySet<StructureKind> = new Set<StructureKind>([
  'cerca',
  'muralla_madera',
  'muralla_ladrillo',
  'muro_piedra',
  'muralla_acero',
  'porton',
]);

export const DRAG_PLACE_KINDS: ReadonlySet<StructureKind> = new Set<StructureKind>([
  'cerca',
  'muralla_madera',
  'muralla_ladrillo',
  'muro_piedra',
  'muralla_acero',
  'porton',
  'camino',
  'trampa_estacas',
]);

export function snapStructureCoords(kind: StructureKind, wx: number, wy: number): { x: number; y: number } {
  if (!DRAG_PLACE_KINDS.has(kind)) return { x: wx, y: wy };
  const cell = 32;
  return {
    x: Math.floor(wx / cell) * cell + cell * 0.5,
    y: Math.floor(wy / cell) * cell + cell * 0.5,
  };
}

export type StructureCategory = 'agricultura' | 'economia' | 'industria' | 'defensa';

export interface KingdomStructureDef {
  id: StructureKind;
  name: string;
  short: string;
  category: StructureCategory;
  minEra?: KingdomEra;
  desc: string;
  color: string;
  cost: Record<string, number>;
  buildWork: number;
  maxHp: number;
  radius: number;
  walkable?: boolean;
  machineType?: 'taladro' | 'horno' | 'cofre';
  popBonus?: number;
  storageBonus?: number;
  lightRadius?: number;
}

export interface KingdomStructureInstance {
  id: string;
  kind: StructureKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  built: boolean;
  buildProgress: number;
  buildWork: number;
  fireCooldown: number;
  hitFlash: number;
  cropProgress?: number;
  cropKind?: 'trigo' | 'hierba_gatera';
  planted?: boolean;
  workTimer?: number;
  storedItems?: Record<string, number>;
  gateOpen?: boolean;
  trapCooldown?: number;
}

const DEFAULT_SQUAD_BY_ROLE: Record<MichiRole, MichiSquad> = {
  produccion: 'recolectores',
  economia: 'recolectores',
  explorador: 'recolectores',
  curador: 'constructores',
  soporte: 'constructores',
  tanque: 'guardia',
  luchador: 'guardia',
  tirador: 'guardia',
  control: 'guardia',
  especial: 'guardia',
};

const DEFAULT_JOB_BY_ID: Partial<Record<string, MichiJob>> = {
  panadero: 'granjero',
  licenciado_miau: 'minero',
  eh: 'constructor',
  chillido: 'lenador',
  refunfunio: 'guardia',
  pusheencito: 'granjero',
  nyam: 'reforestador',
  del_techo: 'reforestador',
  bongo: 'minero',
  teclitas: 'constructor',
  estiron: 'constructor',
  bingus: 'reforestador',
  michi_banana: 'guardia',
};

const DEFAULT_JOB_BY_ROLE: Record<MichiRole, MichiJob> = {
  produccion: 'granjero',
  economia: 'minero',
  explorador: 'lenador',
  curador: 'granjero',
  soporte: 'constructor',
  tanque: 'guardia',
  luchador: 'guardia',
  tirador: 'guardia',
  control: 'guardia',
  especial: 'guardia',
};

const SUMMON_COSTS: Record<MichiRarity, Record<string, number>> = {
  comun: { madera: 4, piedra: 2 },
  raro: { madera: 6, piedra: 4, fibra: 2 },
  epico: { madera: 8, piedra: 6, mineral: 3 },
  legendario: { madera: 12, piedra: 10, mineral: 6 },
  mitico: { madera: 10, piedra: 10, mineral: 8, gel: 3 },
};

const COOLDOWNS: Record<string, number> = {
  refunfunio: 6,
  teclitas: 9,
  nyam: 7,
  estiron: 8,
  del_techo: 8,
  licenciado_miau: 10,
  pusheencito: 6,
  ensaladita: 9,
  panadero: 8,
  pop: 5,
  bongo: 8,
  giro: 6,
  eh: 7,
  chillido: 9,
  bingus: 8,
  floppa: 7,
  michi_banana: 5,
};

const QUIRK_LINES: Record<string, string[]> = {
  refunfunio: ['odio los lunes 😾', 'si pudiera... 💢', 'mrrp... no me gusta', 'no me toques'],
  teclitas: ['*teclea en el Casio* 🎹', '♪ solo épico ♪', '¡arriba dormilones!'],
  nyam: ['★ gatito estrella ★', 'nyan nyan~ 🌈', '¡arcoíris turbo!', '*flota feliz*'],
  estiron: ['¡soy gato largo! 🐱', 'me estirooo...', 'soy un puente michi'],
  del_techo: ['blep 👅', '👀 te vigilo', 'hola desde arriba', 'veo todo...'],
  licenciado_miau: ['☕ 0 ganas hoy', 'reunión a las 5', 'sinergia pura 💼', 'firmá acá, miau'],
  pusheencito: ['*ñam ñam* 🍪', '¿hay snacks?', '*rebota tierno*'],
  ensaladita: ['¡NO quiero ensalada!', '¡mesa indignada!', '😾 ¡qué gritás!'],
  panadero: ['pan calentito 🍞', 'beleza 👍', 'no me toquen el pan', 'amasando...'],
  pop: ['POP! 😮', 'pop pop pop!', '¡O gigante!'],
  bongo: ['*tap tap tap* 🥁', 'ritmo michi!', '♪ bongo loco ♪'],
  giro: ['oiiaiooo!! 🌀', 'oztia...', '*te mira fijamente*', 'modo licuadora'],
  eh: ['esperame... ⏳', 'deja pienso 🤓', '¿eh? 👁️👄👁️', 'de hecho... ☝️'],
  chillido: ['¡MIAAAAUUU!!', 'diavlo 😈', '¡energía 3 AM!', '¡oztiaz papu!'],
  bingus: ['...hola soy Bingus', '*vibra raro*', 'no me importa nada'],
  floppa: ['*cabe en caja mini*', 'respeto al Floppa', 'kerplunk.'],
  michi_banana: ['¡HAPI HAPI HAPI! 🍌', '¡Por el Rey Michi! ⚔️', '¡Potasio táctico! 🍌', '¡Escuadrón Banana listo!'],
};

export const PERSONAL_NICKNAMES: string[] = [
  'Bigotes',
  'Mochi',
  'Pelusa',
  'Chispita',
  'Bollo',
  'Cucho',
  'Nube',
  'Tito',
  'Canela',
  'Pantufla',
  'Fideo',
  'Turrón',
  'Pipa',
  'Sombra',
  'Galleta',
  'Copito',
];

export const RARITY_ORDER: MichiRarity[] = ['comun', 'raro', 'epico', 'legendario', 'mitico'];

export const RARITY_LABELS: Record<MichiRarity, { label: string; color: string; bg: string }> = {
  comun: { label: 'Común', color: '#d8d2c3', bg: 'rgba(120, 128, 122, 0.25)' },
  raro: { label: 'Raro', color: '#6fd3ff', bg: 'rgba(56, 152, 212, 0.25)' },
  epico: { label: 'Épico', color: '#d39bff', bg: 'rgba(155, 89, 218, 0.26)' },
  legendario: { label: 'Legendario', color: '#ffd166', bg: 'rgba(217, 155, 38, 0.28)' },
  mitico: { label: 'Mítico', color: '#ff8fb8', bg: 'rgba(220, 74, 134, 0.28)' },
};

export const ROLE_LABELS: Record<MichiRole, string> = {
  tanque: 'Tanque',
  soporte: 'Soporte',
  explorador: 'Explorador',
  economia: 'Economía',
  curador: 'Curador',
  control: 'Control',
  produccion: 'Producción',
  tirador: 'Tirador',
  luchador: 'Luchador',
  especial: 'Especial',
};

interface RawMichiJson {
  name: string;
  meme: string;
  role: MichiRole;
  rarity: MichiRarity;
  hp: number;
  damage: number;
  speed: number;
  ability: MichiAbilityDef;
  quirk: string;
  secret: string;
  color: string;
  visual: string;
}

const rawMichis = (michisJson as { michis: Record<string, RawMichiJson> }).michis;

export const MICHIS_LIST: MichiDef[] = Object.entries(rawMichis)
  .map(([id, m]) => ({
    id,
    ...m,
    defaultSquad: DEFAULT_SQUAD_BY_ROLE[m.role] ?? 'guardia',
    defaultJob: DEFAULT_JOB_BY_ID[id] ?? DEFAULT_JOB_BY_ROLE[m.role] ?? 'guardia',
    summonCost: { ...SUMMON_COSTS[m.rarity] },
    abilityCooldown: COOLDOWNS[id] ?? 7,
    quirkLines: QUIRK_LINES[id] ?? ['miau!'],
  }))
  .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity));

export const MICHIS_BY_ID: Record<string, MichiDef> = Object.fromEntries(
  MICHIS_LIST.map((m) => [m.id, m])
);

export function getMichiDef(id: string): MichiDef | undefined {
  return MICHIS_BY_ID[id];
}

export const STRUCTURE_ORDER: StructureKind[] = [
  'parcela',
  'huerto',
  'colmena',
  'estanque',
  'pozo',
  'granero',
  'molino',
  'panaderia',
  'cocina',
  'comedor',
  'cabana',
  'almacen',
  'cofre',
  'mercado',
  'botica',
  'fogata',
  'farol',
  'mesa_crafteo',
  'aserradero',
  'telar',
  'alfareria',
  'horno',
  'herreria',
  'taladro',
  'fundicion',
  'refineria_vapor',
  'taller_mecanico',
  'fabrica_tanques',
  'cuartel',
  'armeria',
  'cerca',
  'muralla_madera',
  'porton',
  'trampa_estacas',
  'brasero',
  'torre',
  'muralla_ladrillo',
  'muro_piedra',
  'torre_balista',
  'muralla_acero',
  'torre_canon',
  'camino',
  'puente',
];

export const KINGDOM_STRUCTURES: Record<StructureKind, KingdomStructureDef> = {
  castillo: {
    id: 'castillo',
    name: 'Castillo Real',
    short: 'CAST',
    category: 'economia',
    minEra: 1,
    desc: 'Corazón del Reino. Evoluciona a través de las 4 Eras desde Campamento hasta Fortaleza Imperial.',
    color: '#ffd166',
    cost: { madera: 20, piedra: 20 },
    buildWork: 8,
    maxHp: 600,
    radius: 30,
    storageBonus: 120,
    lightRadius: 230,
  },
  mesa_crafteo: {
    id: 'mesa_crafteo',
    name: 'Mesa de Crafteo',
    short: 'MESA',
    category: 'industria',
    minEra: 1,
    desc: 'Estilo Minecraft: desbloquea herramientas de hierro/cristal, acero y armaduras avanzadas (pulsa E cerca).',
    color: '#c98e4b',
    cost: { tablones: 4 },
    buildWork: 2.0,
    maxHp: 120,
    radius: 15,
  },
  fogata: {
    id: 'fogata',
    name: 'Fogata del Reino',
    short: 'FOG',
    category: 'economia',
    minEra: 1,
    desc: 'Ilumina la noche y cura suavemente a los michis cercanos.',
    color: '#ff9442',
    cost: { madera: 5, piedra: 4 },
    buildWork: 3,
    maxHp: 140,
    radius: 16,
    lightRadius: 210,
  },
  santuario: {
    id: 'santuario',
    name: 'Santuario Rúnico',
    short: 'RUNA',
    category: 'economia',
    minEra: 1,
    desc: 'Monolito mágico para invocar a los michis meme únicos del reino.',
    color: '#63d8ff',
    cost: { piedra: 12, mineral: 6 },
    buildWork: 6,
    maxHp: 260,
    radius: 20,
    lightRadius: 175,
  },
  parcela: {
    id: 'parcela',
    name: 'Parcela de Cultivo',
    short: 'CULT',
    category: 'agricultura',
    minEra: 1,
    desc: 'Requiere Semillas de Trigo (y Azada para ir rápido). Los Granjeros siembran, cosechan y llevan al Granero.',
    color: '#d9b54a',
    cost: { tablones: 3, fibra: 2 },
    buildWork: 2.2,
    maxHp: 90,
    radius: 18,
    walkable: true,
  },
  granero: {
    id: 'granero',
    name: 'Granero Michi',
    short: 'GRAN',
    category: 'agricultura',
    minEra: 1,
    desc: 'Almacén agrícola (+120 capacidad): los Granjeros depositan trigo aquí y tus cosechas rinden +25%.',
    color: '#c95240',
    cost: { tablones: 8, fibra: 4 },
    buildWork: 4.0,
    maxHp: 190,
    radius: 22,
    storageBonus: 120,
    lightRadius: 115,
  },
  molino: {
    id: 'molino',
    name: 'Molino de Viento',
    short: 'MOL',
    category: 'agricultura',
    minEra: 1,
    desc: 'Muele automáticamente Trigo en Harina Fresca para alimentar al reino.',
    color: '#e6d3a7',
    cost: { madera: 8, piedra: 5, fibra: 4 },
    buildWork: 4.5,
    maxHp: 170,
    radius: 20,
    lightRadius: 110,
  },
  panaderia: {
    id: 'panaderia',
    name: 'Panadería Real',
    short: 'PAN',
    category: 'agricultura',
    minEra: 1,
    desc: 'Hornea Harina en Pan Michi (+25% con Michi Panadero) para subir la moral.',
    color: '#e08943',
    cost: { madera: 6, piedra: 7 },
    buildWork: 4.0,
    maxHp: 160,
    radius: 19,
    lightRadius: 135,
  },
  cabana: {
    id: 'cabana',
    name: 'Cabaña Michi',
    short: 'CASA',
    category: 'economia',
    minEra: 1,
    desc: 'Techo de paja acogedor. +3 de capacidad para tu colonia.',
    color: '#c98e4b',
    cost: { madera: 7, fibra: 3 },
    buildWork: 4.5,
    maxHp: 160,
    radius: 22,
    popBonus: 3,
    lightRadius: 120,
  },
  almacen: {
    id: 'almacen',
    name: 'Almacén Real',
    short: 'ALMA',
    category: 'economia',
    minEra: 1,
    desc: 'Bodega de madera y piedra (+150 capacidad). Leñadores y Mineros traen sus cargas aquí ordenadamente.',
    color: '#9c7344',
    cost: { tablones: 8, piedra: 6 },
    buildWork: 4.2,
    maxHp: 220,
    radius: 23,
    storageBonus: 150,
    lightRadius: 115,
  },
  cuartel: {
    id: 'cuartel',
    name: 'Cuartel Banana',
    short: 'BANA',
    category: 'defensa',
    minEra: 1,
    desc: 'Base del ejército mayoritario: +4 de población y reclutamiento rápido de Michis Banana (E).',
    color: '#f6d54a',
    cost: { madera: 8, piedra: 4, fibra: 3 },
    buildWork: 4.2,
    maxHp: 220,
    radius: 22,
    popBonus: 4,
    lightRadius: 135,
  },
  armeria: {
    id: 'armeria',
    name: 'Armería Real',
    short: 'ARME',
    category: 'defensa',
    minEra: 2,
    desc: 'Era II: Guarda armas y armaduras (+100 capacidad). Da +3 Defensa y +15% ataque a tus Guardias y Bananas.',
    color: '#9bb3c9',
    cost: { tablones: 6, piedra: 8, lingote: 4 },
    buildWork: 4.8,
    maxHp: 280,
    radius: 21,
    storageBonus: 100,
    lightRadius: 130,
  },
  cofre: {
    id: 'cofre',
    name: 'Cofre del Reino',
    short: 'COFR',
    category: 'economia',
    minEra: 1,
    desc: 'Depósito rápido (+60 capacidad) donde los michis descargan sus cargas cercanas.',
    color: '#b67d3b',
    cost: { tablones: 4, piedra: 2 },
    buildWork: 2.5,
    maxHp: 110,
    radius: 14,
    storageBonus: 60,
    machineType: 'cofre',
  },
  taladro: {
    id: 'taladro',
    name: 'Aserradero / Taladro',
    short: 'TAL',
    category: 'industria',
    minEra: 1,
    desc: 'Extrae mineral automáticamente a 10 Hz (+bono Bongó).',
    color: '#808899',
    cost: { madera: 4, piedra: 5 },
    buildWork: 4,
    maxHp: 120,
    radius: 15,
    machineType: 'taladro',
  },
  horno: {
    id: 'horno',
    name: 'Horno de Fundición',
    short: 'HORN',
    category: 'industria',
    minEra: 1,
    desc: 'Funde mineral en lingotes (+25% con Panadero en la colonia).',
    color: '#d96e3b',
    cost: { piedra: 7, madera: 3 },
    buildWork: 4,
    maxHp: 130,
    radius: 15,
    machineType: 'horno',
    lightRadius: 125,
  },
  fundicion: {
    id: 'fundicion',
    name: 'Fundición a Vapor',
    short: 'VAP',
    category: 'industria',
    minEra: 3,
    desc: 'Era III: Transforma automáticamente Lingotes en Engranajes de Vapor para máquinas pesadas.',
    color: '#ff9f5a',
    cost: { madera: 8, piedra: 10, lingote: 6 },
    buildWork: 5.5,
    maxHp: 230,
    radius: 21,
    lightRadius: 150,
  },
  refineria_vapor: {
    id: 'refineria_vapor',
    name: 'Refinería a Vapor',
    short: 'REFI',
    category: 'industria',
    minEra: 3,
    desc: 'Era III: Destila automáticamente +2 Pólvora Michi cada 16s para munición y cañones de tanque.',
    color: '#d98a4a',
    cost: { ladrillo: 6, lingote: 6, engranaje: 3 },
    buildWork: 5.2,
    maxHp: 260,
    radius: 22,
    lightRadius: 145,
  },
  taller_mecanico: {
    id: 'taller_mecanico',
    name: 'Taller Mecánico',
    short: 'MECA',
    category: 'industria',
    minEra: 3,
    desc: 'Era III: Forja Proyectiles de Tanque cada 18s y repara automáticamente tanques estacionados cerca.',
    color: '#7da2c2',
    cost: { tablones: 8, placa_acero: 2, engranaje: 4 },
    buildWork: 5.5,
    maxHp: 280,
    radius: 23,
    lightRadius: 140,
  },
  fabrica_tanques: {
    id: 'fabrica_tanques',
    name: 'Fábrica de Tanques',
    short: 'TANQ',
    category: 'industria',
    minEra: 4,
    desc: 'Era IV: Hangar blindado imperial (+30% daño militar). Pulsa E cerca para ensamblar y desplegar Tanques Michi.',
    color: '#78e6ff',
    cost: { piedra: 16, lingote: 12, engranaje: 8 },
    buildWork: 7.5,
    maxHp: 420,
    radius: 28,
    popBonus: 4,
    lightRadius: 185,
  },
  torre: {
    id: 'torre',
    name: 'Torre Vigía',
    short: 'TORR',
    category: 'defensa',
    minEra: 1,
    desc: 'Dispara flechas a los enemigos que se acercan a tus fronteras.',
    color: '#8f9b74',
    cost: { madera: 6, piedra: 6 },
    buildWork: 4.5,
    maxHp: 180,
    radius: 16,
    lightRadius: 115,
  },
  muralla_madera: {
    id: 'muralla_madera',
    name: 'Empalizada de Madera',
    short: 'EMPA',
    category: 'defensa',
    minEra: 1,
    desc: 'Muralla de troncos afilados (220 HP). Se conecta sola con muros y portones vecinos al arrastrar.',
    color: '#a36e3b',
    cost: { madera: 3, palos: 2 },
    buildWork: 1.6,
    maxHp: 220,
    radius: 16,
  },
  muralla_ladrillo: {
    id: 'muralla_ladrillo',
    name: 'Muralla de Ladrillo',
    short: 'MLAD',
    category: 'defensa',
    minEra: 2,
    desc: 'Era II: Muro de ladrillo cocido (380 HP) con almenas cálidas; se une automáticamente en línea o esquina.',
    color: '#c96548',
    cost: { ladrillo: 4, piedra: 2 },
    buildWork: 2.4,
    maxHp: 380,
    radius: 16,
  },
  muro_piedra: {
    id: 'muro_piedra',
    name: 'Muralla de Piedra',
    short: 'MURO',
    category: 'defensa',
    minEra: 2,
    desc: 'Era II: Muralla medieval fortificada (520 HP) que frena oleadas y se conecta automáticamente.',
    color: '#9aa4ad',
    cost: { piedra: 5, lingote: 1 },
    buildWork: 2.8,
    maxHp: 520,
    radius: 16,
  },
  muralla_acero: {
    id: 'muralla_acero',
    name: 'Muralla Blindada',
    short: 'MACE',
    category: 'defensa',
    minEra: 3,
    desc: 'Era III: Placas de acero remachado (820 HP) capaces de resistir grandes asedios.',
    color: '#6b7e91',
    cost: { placa_acero: 2, piedra: 3 },
    buildWork: 3.4,
    maxHp: 820,
    radius: 16,
  },
  porton: {
    id: 'porton',
    name: 'Portón Fortificado',
    short: 'PORT',
    category: 'defensa',
    minEra: 1,
    desc: 'Se conecta a murallas y se abre automáticamente para ti y tus michis, pero bloquea a los enemigos.',
    color: '#b87d3c',
    cost: { tablones: 4, lingote: 2, piedra: 2 },
    buildWork: 2.8,
    maxHp: 340,
    radius: 16,
  },
  trampa_estacas: {
    id: 'trampa_estacas',
    name: 'Trampa de Estacas',
    short: 'TRAM',
    category: 'defensa',
    minEra: 1,
    desc: 'Transitable para aliados. Hiere y ralentiza (-45%) a los enemigos que cruzan frente a tus murallas.',
    color: '#9e7246',
    cost: { palos: 4, piedra: 2 },
    buildWork: 1.4,
    maxHp: 160,
    radius: 15,
    walkable: true,
  },
  brasero: {
    id: 'brasero',
    name: 'Brasero de Muralla',
    short: 'BRAS',
    category: 'defensa',
    minEra: 1,
    desc: 'Ilumina ampliamente el perímetro nocturno y da +20% fuerza a los guardias que defienden cerca.',
    color: '#ff9642',
    cost: { piedra: 3, combustible: 2, mineral: 1 },
    buildWork: 2.0,
    maxHp: 180,
    radius: 13,
    lightRadius: 215,
  },
  torre_balista: {
    id: 'torre_balista',
    name: 'Torre Balista',
    short: 'BALI',
    category: 'defensa',
    minEra: 2,
    desc: 'Era II: Ballesta gigante de bronce de largo alcance que dispara virotes pesados de alto daño.',
    color: '#d49246',
    cost: { tablones: 5, lingote_bronce: 3, cuerda: 4, piedra: 4 },
    buildWork: 5.0,
    maxHp: 320,
    radius: 18,
    lightRadius: 125,
  },
  torre_canon: {
    id: 'torre_canon',
    name: 'Torre de Cañón',
    short: 'CAÑ',
    category: 'defensa',
    minEra: 3,
    desc: 'Era III: Artillería pesada de largo alcance que dispara balas explosivas en área.',
    color: '#d4824a',
    cost: { piedra: 10, lingote: 6, engranaje: 3 },
    buildWork: 5.5,
    maxHp: 280,
    radius: 18,
    lightRadius: 135,
  },
  huerto: {
    id: 'huerto',
    name: 'Huerto de Bayas',
    short: 'HUER',
    category: 'agricultura',
    minEra: 1,
    desc: 'Arbustos cuidados de madera y fibra que producen +2 bayas frescas periódicamente para el reino.',
    color: '#d9536f',
    cost: { madera: 5, fibra: 4 },
    buildWork: 2.5,
    maxHp: 110,
    radius: 17,
  },
  pozo: {
    id: 'pozo',
    name: 'Pozo de Agua',
    short: 'POZO',
    category: 'agricultura',
    minEra: 1,
    desc: 'Pozo de piedra y tejado de madera. Riega las parcelas cercanas y acelera un +65% el crecimiento de cultivos.',
    color: '#6ec4e8',
    cost: { piedra: 8, madera: 4 },
    buildWork: 3.4,
    maxHp: 190,
    radius: 16,
  },
  comedor: {
    id: 'comedor',
    name: 'Comedor Michi',
    short: 'COME',
    category: 'agricultura',
    minEra: 1,
    desc: 'Mesa comunitaria techada (+1 población). Sube la moral del reino y cura suavemente a los michis cercanos.',
    color: '#e6a856',
    cost: { madera: 10, piedra: 6, fibra: 4 },
    buildWork: 4.0,
    maxHp: 200,
    radius: 22,
    popBonus: 1,
    lightRadius: 120,
  },
  aserradero: {
    id: 'aserradero',
    name: 'Aserradero',
    short: 'ASER',
    category: 'industria',
    minEra: 1,
    desc: 'Sierra artesanal de madera y piedra que convierte automáticamente 2 madera en 4 tablones.',
    color: '#c98e4b',
    cost: { madera: 8, piedra: 6 },
    buildWork: 3.6,
    maxHp: 180,
    radius: 20,
  },
  farol: {
    id: 'farol',
    name: 'Farol de Aldea',
    short: 'FARO',
    category: 'economia',
    minEra: 1,
    desc: 'Poste de madera con farol cálido que ilumina caminos, granjas y almacenes durante la noche.',
    color: '#ffd966',
    cost: { madera: 3, piedra: 2, fibra: 1 },
    buildWork: 1.4,
    maxHp: 85,
    radius: 10,
    lightRadius: 170,
  },
  cerca: {
    id: 'cerca',
    name: 'Cerca de Madera',
    short: 'CERC',
    category: 'defensa',
    minEra: 1,
    desc: 'Valla rústica de madera para rodear tus granjas, huertos y entradas del pueblo.',
    color: '#a87444',
    cost: { madera: 3 },
    buildWork: 1.2,
    maxHp: 130,
    radius: 14,
  },
  camino: {
    id: 'camino',
    name: 'Camino de Piedra',
    short: 'CAMI',
    category: 'defensa',
    minEra: 1,
    desc: 'Adoquines transitables de piedra. Caminar por ellos otorga +22% de velocidad de paso.',
    color: '#a8a296',
    cost: { piedra: 2 },
    buildWork: 0.9,
    maxHp: 140,
    radius: 16,
    walkable: true,
  },
  puente: {
    id: 'puente',
    name: 'Puente de Madera',
    short: 'PUEN',
    category: 'defensa',
    minEra: 1,
    desc: 'Permite cruzar ríos hacia islotes con cofres y campamentos.',
    color: '#a87444',
    cost: { madera: 4 },
    buildWork: 2,
    maxHp: 120,
    radius: 18,
    walkable: true,
  },
  colmena: {
    id: 'colmena',
    name: 'Colmena Michi',
    short: 'MIEL',
    category: 'agricultura',
    minEra: 1,
    desc: 'Colmenas de madera que producen +2 miel cada 18s y polinizan huertos y parcelas cercanas (+35% crecimiento).',
    color: '#f2b749',
    cost: { madera: 6, fibra: 4 },
    buildWork: 2.6,
    maxHp: 115,
    radius: 16,
  },
  estanque: {
    id: 'estanque',
    name: 'Estanque Michi',
    short: 'PESC',
    category: 'agricultura',
    minEra: 1,
    desc: 'Estanque sereno de piedra que genera +2 pescado fresco cada 20s y eleva suavemente la moral de la aldea.',
    color: '#5ab4db',
    cost: { piedra: 8, madera: 4 },
    buildWork: 3.4,
    maxHp: 165,
    radius: 20,
  },
  telar: {
    id: 'telar',
    name: 'Telar Artesanal',
    short: 'TELA',
    category: 'industria',
    minEra: 1,
    desc: 'Telar de madera que teje automáticamente 3 fibra en 2 tela resistente y 1 cuerda cada 16s.',
    color: '#d9c5a0',
    cost: { tablones: 6, fibra: 5 },
    buildWork: 3.4,
    maxHp: 150,
    radius: 18,
  },
  alfareria: {
    id: 'alfareria',
    name: 'Alfarería y Vidrio',
    short: 'LADR',
    category: 'industria',
    minEra: 1,
    desc: 'Horno de barro que cuece 2 arcilla en 3 ladrillos o funde 2 piedra en 2 vidrio limpio cada 16s.',
    color: '#c96d4b',
    cost: { piedra: 8, arcilla: 4 },
    buildWork: 3.8,
    maxHp: 190,
    radius: 19,
    lightRadius: 110,
  },
  cocina: {
    id: 'cocina',
    name: 'Cocina Real',
    short: 'COCI',
    category: 'agricultura',
    minEra: 2,
    desc: 'Era II: Prepara automáticamente Sopa de Hongos o Pastel de Miel cada 18s para nutrir al reino.',
    color: '#e8954c',
    cost: { ladrillo: 6, tablones: 6, piedra: 4 },
    buildWork: 4.5,
    maxHp: 220,
    radius: 22,
    lightRadius: 130,
  },
  herreria: {
    id: 'herreria',
    name: 'Herrería Real',
    short: 'HERR',
    category: 'industria',
    minEra: 2,
    desc: 'Era II: Alea automáticamente Lingotes de Bronce cada 18s y otorga +2 daño a las armas del Rey.',
    color: '#d49246',
    cost: { ladrillo: 6, piedra: 8, lingote: 4 },
    buildWork: 4.8,
    maxHp: 250,
    radius: 22,
    lightRadius: 145,
  },
  mercado: {
    id: 'mercado',
    name: 'Mercado Michi',
    short: 'MERC',
    category: 'economia',
    minEra: 2,
    desc: 'Era II: +2 población y +60 almacén. Cada 24s recibe suministros frescos (leche, semillas y oro).',
    color: '#e5b869',
    cost: { tablones: 10, tela: 4, ladrillo: 4 },
    buildWork: 4.6,
    maxHp: 210,
    radius: 23,
    popBonus: 2,
    storageBonus: 60,
    lightRadius: 135,
  },
  botica: {
    id: 'botica',
    name: 'Botica Michi',
    short: 'BOTI',
    category: 'economia',
    minEra: 2,
    desc: 'Era II: Desbloquea elixires y tónicos avanzados, destila esencia floral cada 22s y cura a michis cercanos.',
    color: '#b07fe8',
    cost: { tablones: 6, vidrio: 4, ladrillo: 4 },
    buildWork: 4.5,
    maxHp: 195,
    radius: 20,
    lightRadius: 145,
  },
};

export function getStructureDef(kind: StructureKind): KingdomStructureDef {
  return KINGDOM_STRUCTURES[kind];
}

export type TankKind = 'tanqueta_banana' | 'michi_tanque';

export interface TankBlueprintDef {
  id: TankKind;
  name: string;
  tagline: string;
  accent: string;
  maxHp: number;
  speed: number;
  cannonDamage: number;
  cannonCooldown: number;
  splashRadius: number;
  ramDamage: number;
  cost: Record<string, number>;
}

export interface TankEntity {
  id: string;
  kind: TankKind;
  x: number;
  y: number;
  hullAngle: number;
  turretAngle: number;
  hp: number;
  maxHp: number;
  fireCd: number;
  ramCd: number;
  recoil: number;
  hitFlash: number;
  treadPhase: number;
}

export const TANK_BLUEPRINTS: Record<TankKind, TankBlueprintDef> = {
  tanqueta_banana: {
    id: 'tanqueta_banana',
    name: 'Tanqueta Banana',
    tagline: 'Ágil blindado amarillo de patrulla: cañón rápido y Turbo Embiste (Q).',
    accent: '#ffd447',
    maxHp: 340,
    speed: 156,
    cannonDamage: 30,
    cannonCooldown: 0.48,
    splashRadius: 46,
    ramDamage: 46,
    cost: { orugas: 1, motor_vapor: 1, placa_acero: 2, polvora: 2 },
  },
  michi_tanque: {
    id: 'michi_tanque',
    name: 'Michi-Tanque Pesado',
    tagline: 'Coloso imperial de 4 piezas: artillería explosiva masiva y Embestida Blindada (Q).',
    accent: '#78e6ff',
    maxHp: 640,
    speed: 120,
    cannonDamage: 58,
    cannonCooldown: 0.85,
    splashRadius: 76,
    ramDamage: 82,
    cost: { orugas: 1, chasis_tanque: 1, motor_vapor: 1, torreta_canon: 1 },
  },
};

export const TANK_BLUEPRINT_ORDER: TankKind[] = ['tanqueta_banana', 'michi_tanque'];
