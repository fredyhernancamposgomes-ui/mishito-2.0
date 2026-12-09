import itemsJson from '../../data/items.json';
import recipesJson from '../../data/recipes.json';
import machinesJson from '../../data/machines.json';
import enemiesJson from '../../data/enemies.json';
import objectivesJson from '../../data/objectives.json';

export interface ItemDef {
  id: string;
  name: string;
  short?: string;
  type: 'material' | 'tool' | 'weapon' | 'light' | 'armor';
  tool?: 'axe' | 'pickaxe' | 'shovel' | 'hoe';
  power?: number;
  defense?: number;
  color: string;
}

export interface ResourceDef {
  id: string;
  name: string;
  verb: string;
  hp: number;
  tool: string;
  loot: { item: string; amount: number };
}

export interface RecipeDef {
  id: string;
  out: string;
  amount: number;
  cost: Record<string, number>;
  group?: 'basicos' | 'herramientas' | 'armaduras' | 'comida' | 'alquimia';
  requiresBench?: boolean;
  requiresApothecary?: boolean;
}

export interface MachineDef {
  id: string;
  name: string;
  short: string;
  color: string;
  cost: Record<string, number>;
  hp: number;
  rate?: number;
  cap: number;
  input?: Record<string, number>;
  output?: { item: string; amount: number };
  storage?: boolean;
}

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  rate: number;
  radius: number;
  color: string;
  drop: { item: string; amount: number };
  score: number;
  boss?: boolean;
}

export interface ObjectiveDef {
  id: string;
  text: string;
  hint: string;
}

const EXTRA_ITEMS: Record<string, ItemDef> = {
  madera_sakura: { id: 'madera_sakura', name: 'Madera de Cerezo', type: 'material', color: '#e89ab8' },
  madera_ebano: { id: 'madera_ebano', name: 'Madera de Ébano', type: 'material', color: '#4d3a4b' },
  bambu: { id: 'bambu', name: 'Bambú', type: 'material', color: '#6ea84f' },
  bayas: { id: 'bayas', name: 'Bayas Silvestres', type: 'material', color: '#e04f68' },
  cobre: { id: 'cobre', name: 'Mineral de Cobre', type: 'material', color: '#d87a42' },
  oro: { id: 'oro', name: 'Pepita de Oro', type: 'material', color: '#f5c542' },
  obsidiana: { id: 'obsidiana', name: 'Obsidiana', type: 'material', color: '#664085' },
};

const EXTRA_RESOURCES: Record<string, ResourceDef> = {
  birch: { id: 'birch', name: 'Abedul', verb: 'Talar', hp: 6, tool: 'axe', loot: { item: 'madera', amount: 3 } },
  willow: { id: 'willow', name: 'Sauce Llorón', verb: 'Talar', hp: 8, tool: 'axe', loot: { item: 'madera', amount: 3 } },
  bamboo: { id: 'bamboo', name: 'Bambú', verb: 'Cortar', hp: 4, tool: 'axe', loot: { item: 'madera', amount: 2 } },
  palm: { id: 'palm', name: 'Palmera', verb: 'Talar', hp: 6, tool: 'axe', loot: { item: 'madera', amount: 2 } },
  sequoia: { id: 'sequoia', name: 'Secuoya Colosal', verb: 'Talar', hp: 16, tool: 'axe', loot: { item: 'madera', amount: 7 } },
  ancient_oak: { id: 'ancient_oak', name: 'Roble Ancestral', verb: 'Talar', hp: 15, tool: 'axe', loot: { item: 'madera', amount: 6 } },
  giant_pine: { id: 'giant_pine', name: 'Abeto Gigante', verb: 'Talar', hp: 14, tool: 'axe', loot: { item: 'madera', amount: 6 } },
  imperial_cherry: { id: 'imperial_cherry', name: 'Cerezo Imperial', verb: 'Talar', hp: 14, tool: 'axe', loot: { item: 'madera', amount: 5 } },
  baobab: { id: 'baobab', name: 'Baobab Milenario', verb: 'Talar', hp: 16, tool: 'axe', loot: { item: 'madera', amount: 6 } },
  banana_tree: { id: 'banana_tree', name: 'Árbol de Banano', verb: 'Talar', hp: 7, tool: 'axe', loot: { item: 'madera', amount: 3 } },
  cypress: { id: 'cypress', name: 'Ciprés Alto', verb: 'Talar', hp: 9, tool: 'axe', loot: { item: 'madera', amount: 4 } },
  giant_mushroom: { id: 'giant_mushroom', name: 'Hongo Luminoso Gigante', verb: 'Talar', hp: 10, tool: 'axe', loot: { item: 'hongo', amount: 4 } },
  sapling: { id: 'sapling', name: 'Brote joven', verb: 'Cuidar', hp: 3, tool: '', loot: { item: 'brote', amount: 1 } },
  berry_bush: { id: 'berry_bush', name: 'Mata de Bayas', verb: 'Cosechar', hp: 2, tool: '', loot: { item: 'fibra', amount: 2 } },
  fern: { id: 'fern', name: 'Helecho', verb: 'Cortar', hp: 1, tool: '', loot: { item: 'fibra', amount: 2 } },
  wildflower: { id: 'wildflower', name: 'Flores Silvestres', verb: 'Recoger', hp: 1, tool: '', loot: { item: 'petalos', amount: 2 } },
  sunflower: { id: 'sunflower', name: 'Girasol Dorado', verb: 'Recoger', hp: 1, tool: '', loot: { item: 'petalos', amount: 2 } },
  lavender: { id: 'lavender', name: 'Lavanda Silvestre', verb: 'Recoger', hp: 1, tool: '', loot: { item: 'petalos', amount: 2 } },
  tropical_flower: { id: 'tropical_flower', name: 'Flor Tropical', verb: 'Recoger', hp: 1, tool: '', loot: { item: 'petalos', amount: 2 } },
  moss_log: { id: 'moss_log', name: 'Tronco con Musgo', verb: 'Talar', hp: 4, tool: 'axe', loot: { item: 'madera', amount: 2 } },
  veta_cobre: { id: 'veta_cobre', name: 'Veta de Cobre', verb: 'Picar', hp: 9, tool: 'pickaxe', loot: { item: 'mineral', amount: 2 } },
  veta_oro: { id: 'veta_oro', name: 'Veta de Oro', verb: 'Picar', hp: 13, tool: 'pickaxe', loot: { item: 'mineral', amount: 4 } },
  obsidiana: { id: 'obsidiana', name: 'Roca de Obsidiana', verb: 'Picar', hp: 15, tool: 'pickaxe', loot: { item: 'mineral', amount: 5 } },
};

export const RESOURCE_BONUS_DROPS: Record<string, { item: string; amount: number }> = {
  oak: { item: 'brote', amount: 1 },
  pine: { item: 'brote', amount: 1 },
  birch: { item: 'brote', amount: 1 },
  tree: { item: 'brote', amount: 1 },
  autumn_tree: { item: 'brote', amount: 1 },
  sequoia: { item: 'brote', amount: 2 },
  ancient_oak: { item: 'brote', amount: 2 },
  giant_pine: { item: 'brote', amount: 2 },
  cypress: { item: 'brote', amount: 1 },
  cherry_tree: { item: 'madera_sakura', amount: 1 },
  imperial_cherry: { item: 'madera_sakura', amount: 3 },
  baobab: { item: 'fibra', amount: 3 },
  banana_tree: { item: 'bayas', amount: 3 },
  giant_mushroom: { item: 'esencia_floral', amount: 2 },
  dead_tree: { item: 'madera_ebano', amount: 1 },
  bamboo: { item: 'bambu', amount: 2 },
  berry_bush: { item: 'bayas', amount: 2 },
  bush: { item: 'semilla_trigo', amount: 2 },
  fern: { item: 'semilla_trigo', amount: 2 },
  reed: { item: 'semilla_trigo', amount: 1 },
  sunflower: { item: 'semilla_trigo', amount: 2 },
  lavender: { item: 'esencia_floral', amount: 1 },
  tropical_flower: { item: 'miel', amount: 1 },
  veta_cobre: { item: 'cobre', amount: 2 },
  veta_oro: { item: 'oro', amount: 2 },
  obsidiana: { item: 'obsidiana', amount: 2 },
  veta_cristal: { item: 'cristal', amount: 2 },
  rock: { item: 'arcilla', amount: 1 },
  wildflower: { item: 'petalos', amount: 2 },
};

export const ITEMS: Record<string, ItemDef> = {
  ...Object.fromEntries(
    Object.entries(itemsJson.items).map(([id, def]) => [
      id,
      { id, ...(def as Omit<ItemDef, 'id'>) },
    ])
  ),
  ...EXTRA_ITEMS,
};

export const RESOURCES: Record<string, ResourceDef> = {
  ...Object.fromEntries(
    Object.entries(itemsJson.resources).map(([id, def]) => [
      id,
      { id, ...(def as Omit<ResourceDef, 'id'>) },
    ])
  ),
  ...EXTRA_RESOURCES,
};

export const RECIPES: RecipeDef[] = (recipesJson as unknown as RecipeDef[]).map((r) => ({
  ...r,
  cost: Object.fromEntries(
    Object.entries(r.cost).filter(([, v]) => typeof v === 'number' && v > 0)
  ) as Record<string, number>,
}));

export const MACHINE_ORDER: string[] = machinesJson.order as string[];

export const MACHINES: Record<string, MachineDef> = Object.fromEntries(
  Object.entries(machinesJson.machines).map(([id, def]) => [
    id,
    { id, ...(def as Omit<MachineDef, 'id'>) },
  ])
);

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(
  Object.entries(enemiesJson).map(([id, def]) => [
    id,
    { id, ...(def as Omit<EnemyDef, 'id'>) },
  ])
);

export const OBJECTIVES: ObjectiveDef[] = objectivesJson as ObjectiveDef[];

export function getItemDef(id: string): ItemDef | undefined {
  return ITEMS[id];
}

export function getResourceDef(kind: string): ResourceDef | undefined {
  return RESOURCES[kind];
}

export function getMachineDef(type: string): MachineDef | undefined {
  return MACHINES[type];
}

export function getEnemyDef(type: string): EnemyDef | undefined {
  return ENEMIES[type];
}

export function getRecipeDef(id: string): RecipeDef | undefined {
  return RECIPES.find((r) => r.id === id);
}
