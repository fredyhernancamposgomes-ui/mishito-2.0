import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignMichiJob,
  computeKingdomBuffs,
  createStarterColony,
  getColonyCapacity,
  getHeroMichi,
  getStorageCapacity,
  issueColonyCommand,
  petMichi,
  recruitBananaSoldier,
  setHeroMichi,
  stepColonyAI,
  summonMichiAtSanctuary,
  triggerMichiAbility,
} from './colonySim';
import { craftRecipe, getHotbarItems } from './gameRules';
import { BANANA_SOLDIER_DEF_ID, KingdomStructureInstance, MICHIS_LIST } from './michiData';

test('Catalog loads all 17 meme michis from data/michis.json', () => {
  assert.equal(MICHIS_LIST.length, 17);
  const ids = new Set(MICHIS_LIST.map((m) => m.id));
  for (const required of ['refunfunio', 'panadero', 'pusheencito', 'giro', 'floppa', 'bingus', 'nyam', 'michi_banana']) {
    assert.ok(ids.has(required), `Missing michi ${required}`);
  }
});

test('Hybrid command system targets single michi, squad, or entire colony accurately', () => {
  const colony = createStarterColony(0, 0);
  assert.equal(colony.michis.length, 6);
  const tank = colony.michis.find((m) => m.defId === 'refunfunio')!;
  const baker = colony.michis.find((m) => m.defId === 'panadero')!;
  const office = colony.michis.find((m) => m.defId === 'licenciado_miau')!;
  const nerd = colony.michis.find((m) => m.defId === 'eh')!;

  // Single target order
  const singleCount = issueColonyCommand(colony, 'defend', 100, 50, undefined, {
    scope: 'single',
    instanceId: tank.instanceId,
  });
  assert.equal(singleCount, 1);
  assert.equal(tank.order.kind, 'defend');
  assert.equal(baker.order.kind, 'auto');

  // Squad target order (panadero + licenciado_miau are recolectores)
  const squadCount = issueColonyCommand(colony, 'gather', 40, 20, undefined, {
    scope: 'squad',
    squad: 'recolectores',
  });
  assert.equal(squadCount, 2);
  assert.equal(baker.order.kind, 'gather');
  assert.equal(office.order.kind, 'gather');
  assert.equal(nerd.order.kind, 'auto');

  // Global order affects all 5 non-hero starter michis
  const allCount = issueColonyCommand(colony, 'follow', 0, 0, undefined, { scope: 'all' });
  assert.equal(allCount, 5);
  assert.equal(nerd.order.kind, 'follow');
  assert.equal(getHeroMichi(colony).order.kind, 'auto');
});

test('Runic Sanctuary summoning deducts supplies, respects capacity, and enables hero switching', () => {
  const colony = createStarterColony(0, 0);
  const inv = { madera: 20, piedra: 20, fibra: 10, mineral: 10, gel: 5 };
  const cap = getColonyCapacity([
    {
      id: 'c1',
      kind: 'cabana',
      x: 50,
      y: 0,
      hp: 160,
      maxHp: 160,
      built: true,
      buildProgress: 4.5,
      buildWork: 4.5,
      fireCooldown: 0,
      hitFlash: 0,
    },
  ]);
  assert.equal(cap, 9);

  const res = summonMichiAtSanctuary(colony, inv, 90, 30, 'teclitas', cap);
  assert.equal(res.ok, true);
  assert.ok(res.michi);
  assert.equal(res.michi?.defId, 'teclitas');
  assert.ok(colony.unlockedIds.includes('teclitas'));
  assert.equal(res.inventory.madera, 14);

  // Switch playable Hero to newly summoned Teclitas
  const switched = setHeroMichi(colony, res.michi!.instanceId);
  assert.equal(switched, true);
  assert.equal(getHeroMichi(colony).defId, 'teclitas');
});

test('Autonomous michis construct placed blueprints to completion', () => {
  const colony = createStarterColony(0, 0);
  const blueprint: KingdomStructureInstance = {
    id: 'bp_1',
    kind: 'torre',
    x: 22,
    y: 12,
    hp: 60,
    maxHp: 180,
    built: false,
    buildProgress: 0,
    buildWork: 2.0,
    fireCooldown: 0,
    hitFlash: 0,
  };

  issueColonyCommand(colony, 'build', blueprint.x, blueprint.y, blueprint.id, { scope: 'all' });

  let builtEventSeen = false;
  for (let i = 0; i < 40; i++) {
    const events = stepColonyAI(
      colony,
      {
        heroX: 0,
        heroY: 0,
        campfireX: 0,
        campfireY: 0,
        resources: [],
        structures: [blueprint],
        enemies: [],
        getResourceLoot: () => ({ item: 'madera', amount: 2 }),
        isWalkable: () => true,
      },
      0.1
    );
    if (events.some((e) => e.type === 'structure_built')) {
      builtEventSeen = true;
      break;
    }
  }

  assert.equal(blueprint.built, true);
  assert.equal(builtEventSeen, true);
});

test('Meme secrets and abilities work: Don Refunfuño 3 pets, Giró AoE, Licenciado Miau buffs', () => {
  const colony = createStarterColony(0, 0);
  const tank = colony.michis.find((m) => m.defId === 'refunfunio')!;
  const hero = getHeroMichi(colony);

  // Pet 3 times unlocks Don Refunfuño secret
  petMichi(tank);
  petMichi(tank);
  assert.equal(tank.secretUnlocked, false);
  const thirdEvents = petMichi(tank);
  assert.equal(tank.secretUnlocked, true);
  assert.equal(tank.defenseBonus, 6);
  assert.ok(thirdEvents.some((e) => e.type === 'secret_unlocked'));

  // Giró active ability damages nearby enemies
  hero.abilityCd = 0;
  const enemies = [
    {
      id: 1,
      x: hero.x + 20,
      y: hero.y,
      hp: 30,
      maxHp: 30,
      damage: 5,
      stunTimer: 0,
      confusedTimer: 0,
      terrifiedTimer: 0,
      hesitateTimer: 0,
      vx: 0,
      vy: 0,
    },
  ];
  const abEvents = triggerMichiAbility(hero, colony, enemies);
  assert.ok(abEvents.some((e) => e.type === 'enemy_hit' && e.enemyId === 1));
  assert.ok(hero.abilityActiveTimer > 0);

  // Buffs include Panadero +25% furnace
  const buffs = computeKingdomBuffs(colony);
  assert.equal(buffs.furnaceMultiplier, 1.25);
});

test('Phase 1: assignMichiJob updates job, syncs squad, and resets order to auto', () => {
  const colony = createStarterColony(0, 0);
  const tank = colony.michis.find((m) => m.defId === 'refunfunio')!;
  issueColonyCommand(colony, 'defend', 100, 100, undefined, {
    scope: 'single',
    instanceId: tank.instanceId,
  });
  assert.equal(tank.order.kind, 'defend');

  const ok = assignMichiJob(colony, tank.instanceId, 'granjero');
  assert.equal(ok, true);
  assert.equal(tank.job, 'granjero');
  assert.equal(tank.squad, 'recolectores');
  assert.equal(tank.order.kind, 'auto');
});

test('Phase 1: specialized Reforestador plants saplings and Granjero harvests farm plots', () => {
  const colony = createStarterColony(0, 0);
  const planter = colony.michis.find((m) => m.defId === 'chillido')!;
  const farmer = colony.michis.find((m) => m.defId === 'panadero')!;
  assignMichiJob(colony, planter.instanceId, 'reforestador');
  assignMichiJob(colony, farmer.instanceId, 'granjero');
  planter.x = 60;
  planter.y = 0;
  farmer.x = -20;
  farmer.y = 0;

  const plot: KingdomStructureInstance = {
    id: 'st_parcela_test',
    kind: 'parcela',
    x: -22,
    y: 2,
    hp: 90,
    maxHp: 90,
    built: true,
    buildProgress: 2.5,
    buildWork: 2.5,
    fireCooldown: 0,
    hitFlash: 0,
    cropProgress: 0.96,
    cropKind: 'trigo',
  };

  let planted = false;
  let harvested = false;
  for (let i = 0; i < 60; i++) {
    const events = stepColonyAI(
      colony,
      {
        heroX: 0,
        heroY: 0,
        campfireX: 0,
        campfireY: 0,
        resources: [],
        structures: [plot],
        enemies: [],
        inventory: { brote: 5 },
        morale: 85,
        saplingsCount: 0,
        getResourceLoot: () => ({ item: 'madera', amount: 2 }),
        isWalkable: () => true,
      },
      0.15
    );
    if (events.some((e) => e.type === 'plant_sapling')) planted = true;
    if (events.some((e) => e.type === 'harvest_crop' && e.item === 'trigo')) harvested = true;
    if (planted && harvested) break;
  }

  assert.equal(planted, true, 'Reforestador should emit plant_sapling event');
  assert.equal(harvested, true, 'Granjero should harvest mature parcela');
});

test('Phase 1: computeKingdomBuffs scales with colony tool tiers and kingdom morale', () => {
  const colony = createStarterColony(0, 0);
  const high = computeKingdomBuffs(
    colony,
    {
      hacha_lingote: 1,
      pico_cristal: 1,
      espada_cristal: 1,
      azada_piedra: 1,
    },
    90
  );
  assert.equal(high.axeTier, 'lingote');
  assert.equal(high.pickaxeTier, 'cristal');
  assert.equal(high.weaponTier, 'cristal');
  assert.equal(high.hasHoe, true);
  assert.ok(high.axePowerBonus > 0);
  assert.ok(high.pickaxePowerBonus > high.axePowerBonus);
  assert.ok(high.weaponDamageBonus > 0);
  assert.ok(high.moraleWorkMultiplier > 1);
  assert.ok(high.moraleCombatMultiplier > 1);

  const low = computeKingdomBuffs(colony, {}, 20);
  assert.equal(low.axeTier, 'piedra');
  assert.equal(low.hasHoe, false);
  assert.ok(low.moraleWorkMultiplier < 1);
  assert.ok(low.moraleCombatMultiplier < 1);
});

test('Phase 2: Michi Banana soldiers can be mass-recruited with callsigns, armor bonus, and Carga Banana ability', () => {
  const colony = createStarterColony(0, 0);
  const inv = { madera: 20, pan: 5 };
  const cap = 16;

  const first = recruitBananaSoldier(colony, inv, 100, -40, cap, false, false);
  assert.equal(first.ok, true);
  assert.ok(first.michi);
  assert.equal(first.michi?.defId, BANANA_SOLDIER_DEF_ID);
  assert.equal(first.michi?.job, 'guardia');
  assert.equal(first.michi?.squad, 'guardia');
  assert.equal(first.inventory.madera, 16);
  assert.equal(first.inventory.pan, 4);

  const second = recruitBananaSoldier(colony, first.inventory, 110, -40, cap, true, false);
  assert.equal(second.ok, true);
  assert.ok(second.michi);
  assert.notEqual(second.michi?.nickname, first.michi?.nickname);
  assert.equal(second.michi?.defenseBonus, 3);
  assert.equal(second.michi!.maxHp, first.michi!.maxHp + 35);

  // Free starter recruit costs 0 supplies
  const third = recruitBananaSoldier(colony, second.inventory, 120, -40, cap, false, true);
  assert.equal(third.ok, true);
  assert.equal(third.inventory.madera, second.inventory.madera);

  // Trigger Carga Banana ability damages nearby enemy and emits ability_fx
  const soldier = first.michi!;
  soldier.abilityCd = 0;
  const enemies = [
    {
      id: 77,
      x: soldier.x + 25,
      y: soldier.y,
      hp: 40,
      maxHp: 40,
      damage: 6,
      stunTimer: 0,
      confusedTimer: 0,
      terrifiedTimer: 0,
      hesitateTimer: 0,
      vx: 0,
      vy: 0,
    },
  ];
  const abEvents = triggerMichiAbility(soldier, colony, enemies);
  assert.ok(abEvents.some((e) => e.type === 'enemy_hit' && e.enemyId === 77));
  assert.ok(abEvents.some((e) => e.type === 'ability_fx' && Boolean(e.text?.includes('Banana'))));
});

test('Phase 2: Era progression, Cuartel, and Fábrica de Tanques scale colony capacity and army buffs', () => {
  const colony = createStarterColony(0, 0);
  const structures: KingdomStructureInstance[] = [
    {
      id: 'st_cuartel',
      kind: 'cuartel',
      x: 80,
      y: 0,
      hp: 260,
      maxHp: 260,
      built: true,
      buildProgress: 5,
      buildWork: 5,
      fireCooldown: 0,
      hitFlash: 0,
    },
    {
      id: 'st_fabrica',
      kind: 'fabrica_tanques',
      x: -80,
      y: 0,
      hp: 460,
      maxHp: 460,
      built: true,
      buildProgress: 9,
      buildWork: 9,
      fireCooldown: 0,
      hitFlash: 0,
    },
  ];

  // Base 6 + Era 4 popBonus (14) + cuartel (4) + fabrica_tanques (4) = 28
  assert.equal(getColonyCapacity(structures, 4), 28);
  assert.equal(getColonyCapacity(structures, 1), 14);

  // Recruit 3 Michi Bananas to activate Banana Formation
  let inv: Record<string, number> = { madera: 30, pan: 10, casco_banana: 1 };
  for (let i = 0; i < 3; i++) {
    const res = recruitBananaSoldier(colony, inv, 80 + i * 10, 0, 24, true, false);
    assert.equal(res.ok, true);
    inv = res.inventory;
  }

  const buffs = computeKingdomBuffs(colony, inv, 80, 4, structures);
  assert.equal(buffs.era, 4);
  assert.equal(buffs.eraGatherMultiplier, 1.45);
  assert.equal(buffs.eraArmyDamageMultiplier, 1.6);
  assert.equal(buffs.bananaSoldiersCount, 3);
  assert.equal(buffs.bananaFormationActive, true);
  assert.equal(buffs.hasBananaArmor, true);
  assert.equal(buffs.hasTankFactory, true);
});

test('Minecraft chain: wood -> planks -> sticks -> wooden hoe, armor defense, and warehouse storage scaling', () => {
  let inv: Record<string, number> = { madera: 2, lingote: 6, fibra: 8 };
  const p1 = craftRecipe(inv, 'tablones');
  assert.equal(p1.ok, true);
  assert.equal(p1.inventory.tablones, 4);

  const p2 = craftRecipe(p1.inventory, 'palos');
  assert.equal(p2.ok, true);
  assert.equal(p2.inventory.palos, 4);

  const p3 = craftRecipe(p2.inventory, 'azada_madera');
  assert.equal(p3.ok, true);
  assert.equal(p3.inventory.azada_madera, 1);

  const p4 = craftRecipe(p3.inventory, 'cuero');
  assert.equal(p4.ok, true);
  const p5 = craftRecipe(p4.inventory, 'armadura_hierro');
  assert.equal(p5.ok, true);

  const colony = createStarterColony(0, 0);
  const structs: KingdomStructureInstance[] = [
    { id: 's1', kind: 'almacen', x: 40, y: 0, hp: 220, maxHp: 220, built: true, buildProgress: 4, buildWork: 4, fireCooldown: 0, hitFlash: 0 },
    { id: 's2', kind: 'granero', x: -40, y: 0, hp: 190, maxHp: 190, built: true, buildProgress: 4, buildWork: 4, fireCooldown: 0, hitFlash: 0 },
    { id: 's3', kind: 'armeria', x: 0, y: 40, hp: 280, maxHp: 280, built: true, buildProgress: 5, buildWork: 5, fireCooldown: 0, hitFlash: 0 },
    { id: 's4', kind: 'mesa_crafteo', x: 10, y: 10, hp: 120, maxHp: 120, built: true, buildProgress: 2, buildWork: 2, fireCooldown: 0, hitFlash: 0 },
  ];

  // Base 120 + almacen 150 + granero 120 + armeria 100 = 490
  assert.equal(getStorageCapacity(structs, 1), 490);
  const buffs = computeKingdomBuffs(colony, p5.inventory, 80, 2, structs);
  assert.equal(buffs.hoeTier, 'madera');
  assert.equal(buffs.armorTier, 'hierro');
  assert.equal(buffs.armorDefenseBonus, 9); // 6 iron armor + 3 armory
  assert.equal(buffs.hasCraftingBench, true);
  assert.equal(buffs.hasGranary, true);
  assert.equal(buffs.hasWarehouse, true);
  assert.equal(buffs.hasArmory, true);
});

test('Orderly logistics: Granjero sows seeds on empty parcela, harvests, carries wheat, and deposits into Granero', () => {
  const colony = createStarterColony(0, 0);
  const farmer = colony.michis.find((m) => m.defId === 'panadero')!;
  assignMichiJob(colony, farmer.instanceId, 'granjero');
  farmer.x = -18;
  farmer.y = 0;

  const plot: KingdomStructureInstance = {
    id: 'st_plot_seq',
    kind: 'parcela',
    x: -20,
    y: 0,
    hp: 90,
    maxHp: 90,
    built: true,
    buildProgress: 2.2,
    buildWork: 2.2,
    fireCooldown: 0,
    hitFlash: 0,
    planted: false,
    cropProgress: 0,
    cropKind: 'trigo',
  };
  const granero: KingdomStructureInstance = {
    id: 'st_granero_seq',
    kind: 'granero',
    x: 20,
    y: 0,
    hp: 190,
    maxHp: 190,
    built: true,
    buildProgress: 4,
    buildWork: 4,
    fireCooldown: 0,
    hitFlash: 0,
  };

  let sawPlant = false;
  let sawCarryHarvest = false;
  let sawDeposit = false;

  for (let i = 0; i < 140; i++) {
    // Fast-forward crop right after sowing so test verifies full sow -> harvest -> carry -> deposit loop
    if (sawPlant && !sawCarryHarvest && plot.planted && (plot.cropProgress ?? 0) < 1) {
      plot.cropProgress = 1;
    }
    const events = stepColonyAI(
      colony,
      {
        heroX: 0,
        heroY: -120,
        campfireX: 0,
        campfireY: 0,
        resources: [],
        structures: [plot, granero],
        enemies: [],
        inventory: { semilla_trigo: 3, azada_piedra: 1 },
        morale: 85,
        getResourceLoot: () => ({ item: 'madera', amount: 2 }),
        isWalkable: () => true,
      },
      0.15
    );
    if (events.some((e) => e.type === 'plant_crop' && e.michiId === farmer.instanceId)) sawPlant = true;
    if (events.some((e) => e.type === 'harvest_crop' && e.michiId === farmer.instanceId && e.carried === true)) {
      sawCarryHarvest = true;
    }
    if (events.some((e) => e.type === 'deposit_loot' && e.structureId === 'st_granero_seq' && e.item === 'trigo')) {
      sawDeposit = true;
      break;
    }
  }

  assert.equal(sawPlant, true, 'Granjero should sow semilla_trigo on empty parcela');
  assert.equal(sawCarryHarvest, true, 'Granjero should pick up harvested wheat to carry');
  assert.equal(sawDeposit, true, 'Granjero should walk to Granero and deposit wheat');
  assert.equal(farmer.carryingItem, undefined);
});

test('Crafted tools enforcement: Minero requires crafted pickaxe and tier for iron veins; Leñador warns without axe', () => {
  const colony = createStarterColony(0, 0);
  const miner = colony.michis.find((m) => m.defId === 'eh')!;
  const lumber = colony.michis.find((m) => m.defId === 'licenciado_miau')!;
  assignMichiJob(colony, miner.instanceId, 'minero');
  assignMichiJob(colony, lumber.instanceId, 'lenador');
  miner.x = 18;
  miner.y = 0;
  lumber.x = -18;
  lumber.y = 0;

  const ironVein = {
    id: 'res_iron_1',
    kind: 'veta_hierro',
    x: 22,
    y: 0,
    hp: 12,
    maxHp: 12,
    solid: true,
    radius: 12,
    scale: 1,
    hitFlash: 0,
    shakeTimer: 0,
  };
  const oakTree = {
    id: 'res_oak_1',
    kind: 'oak',
    x: -22,
    y: 0,
    hp: 10,
    maxHp: 10,
    solid: true,
    radius: 12,
    scale: 1,
    hitFlash: 0,
    shakeTimer: 0,
  };

  // Without tools: miner deals 0 damage to iron vein & warns 'Sin Pico'; lumber scratches weakly with 'Sin Hacha'
  for (let i = 0; i < 20; i++) {
    stepColonyAI(
      colony,
      {
        heroX: 0,
        heroY: -120,
        campfireX: 0,
        campfireY: 0,
        resources: [ironVein, oakTree],
        structures: [],
        enemies: [],
        inventory: {},
        morale: 85,
        getResourceLoot: (k) => ({ item: k === 'oak' ? 'madera' : 'mineral', amount: 2 }),
        isWalkable: () => true,
      },
      0.15
    );
  }
  assert.equal(ironVein.hp, 12, 'Minero without pickaxe must not damage rock/ore');
  assert.equal(miner.taskLabel, 'Sin Pico');
  assert.equal(lumber.taskLabel, 'Sin Hacha');
  assert.ok(oakTree.hp > 8, 'Leñador without axe should only scratch slowly');

  // With wooden pickaxe: still too weak for iron vein!
  miner.attackCd = 0;
  stepColonyAI(
    colony,
    {
      heroX: 0,
      heroY: -120,
      campfireX: 0,
      campfireY: 0,
      resources: [ironVein],
      structures: [],
      enemies: [],
      inventory: { pico_madera: 1 },
      morale: 85,
      getResourceLoot: () => ({ item: 'mineral', amount: 2 }),
      isWalkable: () => true,
    },
    0.15
  );
  assert.equal(ironVein.hp, 12, 'Wooden pickaxe must not mine iron vein');
  assert.equal(miner.taskLabel, 'Pico débil');

  // With stone pickaxe + stone axe: both mine/chop properly!
  miner.attackCd = 0;
  lumber.attackCd = 0;
  const oakHpBefore = oakTree.hp;
  stepColonyAI(
    colony,
    {
      heroX: 0,
      heroY: -120,
      campfireX: 0,
      campfireY: 0,
      resources: [ironVein, oakTree],
      structures: [],
      enemies: [],
      inventory: { pico_piedra: 1, hacha_piedra: 1 },
      morale: 85,
      getResourceLoot: (k) => ({ item: k === 'oak' ? 'madera' : 'mineral', amount: 2 }),
      isWalkable: () => true,
    },
    0.15
  );
  assert.ok(ironVein.hp < 12, 'Stone pickaxe should damage iron vein');
  assert.ok(oakTree.hp < oakHpBefore - 1, 'Stone axe should chop tree cleanly');
});

test('Expanded Era I village structures are registered with wood/stone costs and Comedor adds population capacity', async () => {
  const { KINGDOM_STRUCTURES, STRUCTURE_ORDER } = await import('./michiData');
  const expected = ['huerto', 'pozo', 'comedor', 'aserradero', 'farol', 'cerca', 'camino'] as const;
  for (const kind of expected) {
    assert.ok(STRUCTURE_ORDER.includes(kind), `Missing ${kind} in STRUCTURE_ORDER`);
    const def = KINGDOM_STRUCTURES[kind];
    assert.equal(def.minEra ?? 1, 1, `${kind} should be Era I`);
    assert.ok(Object.keys(def.cost).length > 0, `${kind} should have material cost`);
  }
  assert.equal(KINGDOM_STRUCTURES.farol.lightRadius, 170);
  assert.equal(KINGDOM_STRUCTURES.camino.walkable, true);

  const capWithComedor = getColonyCapacity([
    {
      id: 'st_comedor_1',
      kind: 'comedor',
      x: 0,
      y: 0,
      hp: 200,
      maxHp: 200,
      built: true,
      buildProgress: 4,
      buildWork: 4,
      fireCooldown: 0,
      hitFlash: 0,
    },
  ]);
  assert.equal(capWithComedor, 7, 'Comedor Michi should add +1 population capacity over base 6');
});

test('Balanced expansion: 8 active structures, 2-3 step craft chains, and Botica/Herrería/Oro buffs', async () => {
  const { KINGDOM_STRUCTURES, STRUCTURE_ORDER } = await import('./michiData');
  const newKinds = [
    'colmena',
    'estanque',
    'telar',
    'alfareria',
    'cocina',
    'herreria',
    'mercado',
    'botica',
  ] as const;

  for (const kind of newKinds) {
    assert.ok(STRUCTURE_ORDER.includes(kind), `Missing ${kind} in STRUCTURE_ORDER`);
    const def = KINGDOM_STRUCTURES[kind];
    assert.ok(Object.keys(def.cost).length > 0, `${kind} should define a build cost`);
  }

  // Chain 1: piedra + fibra -> arcilla -> ladrillo
  const c1 = craftRecipe({ piedra: 2, fibra: 2, combustible: 1 }, 'arcilla_manual');
  assert.equal(c1.ok, true);
  assert.equal(c1.inventory.arcilla, 3);
  const c2 = craftRecipe(c1.inventory, 'ladrillo');
  assert.equal(c2.ok, true);
  assert.equal(c2.inventory.ladrillo, 3);

  // Chain 2: cobre -> lingote_cobre + lingote -> lingote_bronce -> hacha_bronce
  const b1 = craftRecipe({ cobre: 2, combustible: 1, lingote: 1, palos: 2 }, 'lingote_cobre');
  assert.equal(b1.ok, true);
  const b2 = craftRecipe(b1.inventory, 'lingote_bronce');
  assert.equal(b2.ok, true);
  assert.equal(b2.inventory.lingote_bronce, 2);
  const b3 = craftRecipe(b2.inventory, 'hacha_bronce');
  assert.equal(b3.ok, true);
  assert.equal(b3.inventory.hacha_bronce, 1);

  // Chain 3: petalos + miel -> esencia_floral + vidrio + bayas -> pocion_vida
  const a1 = craftRecipe({ petalos: 2, miel: 1, vidrio: 1, bayas: 2 }, 'esencia_floral');
  assert.equal(a1.ok, true);
  const a2 = craftRecipe(a1.inventory, 'pocion_vida');
  assert.equal(a2.ok, true);
  assert.equal(a2.inventory.pocion_vida, 2);

  // Mercado +2 pop & +60 storage; Botica & Herrería buffs + armadura_oro defense
  const structs: KingdomStructureInstance[] = [
    { id: 'st_m', kind: 'mercado', x: 0, y: 0, hp: 210, maxHp: 210, built: true, buildProgress: 4, buildWork: 4, fireCooldown: 0, hitFlash: 0 },
    { id: 'st_b', kind: 'botica', x: 30, y: 0, hp: 195, maxHp: 195, built: true, buildProgress: 4, buildWork: 4, fireCooldown: 0, hitFlash: 0 },
    { id: 'st_h', kind: 'herreria', x: -30, y: 0, hp: 250, maxHp: 250, built: true, buildProgress: 4, buildWork: 4, fireCooldown: 0, hitFlash: 0 },
  ];
  assert.equal(getColonyCapacity(structs, 1), 8);
  assert.equal(getStorageCapacity(structs, 1), 180);

  const colony = createStarterColony(0, 0);
  const buffs = computeKingdomBuffs(
    colony,
    { hacha_bronce: 1, armadura_oro: 1 },
    80,
    2,
    structs
  );
  assert.equal(buffs.hasApothecary, true);
  assert.equal(buffs.hasSmithy, true);
  assert.equal(buffs.axeMaterial, 'bronce');
  assert.equal(buffs.armorTier, 'oro');
  assert.equal(buffs.armorDefenseBonus, 8);
  assert.ok(buffs.weaponDamageBonus >= 2, 'Herrería Real should grant +2 weapon damage bonus');
});

test('Fase 1: Engineering & ranged tools craft cleanly, appear in hotbar, and grant weapon buffs', () => {
  // Craft Martillo Constructor
  const rHammer = craftRecipe({ palos: 2, piedra: 3, cuerda: 1 }, 'martillo_constructor');
  assert.equal(rHammer.ok, true);
  assert.equal(rHammer.inventory.martillo_constructor, 1);

  // Craft Llave Inglesa
  const rWrench = craftRecipe({ lingote: 3, palos: 1, cuerda: 1 }, 'llave_inglesa');
  assert.equal(rWrench.ok, true);
  assert.equal(rWrench.inventory.llave_inglesa, 1);

  // Craft Ballesta Michi
  const rCrossbow = craftRecipe({ tablones: 3, cuerda: 3, lingote_bronce: 2 }, 'ballesta');
  assert.equal(rCrossbow.ok, true);
  assert.equal(rCrossbow.inventory.ballesta, 1);

  // Craft Mosquete de Chispa
  const rMusket = craftRecipe({ tablones: 2, lingote: 4, engranaje: 2, cristal: 2 }, 'mosquete_chispa');
  assert.equal(rMusket.ok, true);
  assert.equal(rMusket.inventory.mosquete_chispa, 1);

  const combinedInv = {
    martillo_constructor: 1,
    llave_inglesa: 1,
    ballesta: 1,
    mosquete_chispa: 1,
  };
  const hotbar = getHotbarItems(combinedInv);
  assert.ok(hotbar.includes('martillo_constructor'));
  assert.ok(hotbar.includes('llave_inglesa'));
  assert.ok(hotbar.includes('ballesta'));
  assert.ok(hotbar.includes('mosquete_chispa'));

  const colony = createStarterColony(0, 0);
  const crossbowBuffs = computeKingdomBuffs(colony, { ballesta: 1 }, 80);
  assert.equal(crossbowBuffs.weaponMaterial, 'lingote');
  assert.ok(crossbowBuffs.weaponDamageBonus >= 4);

  const musketBuffs = computeKingdomBuffs(colony, { mosquete_chispa: 1 }, 80);
  assert.equal(musketBuffs.weaponMaterial, 'cristal');
  assert.ok(musketBuffs.weaponDamageBonus >= 8.5);
});

test('Fase 2: Auto-connecting walls, fortified gate, spike traps, ballista tower, brazier, and grid snapping', async () => {
  const {
    DRAG_PLACE_KINDS,
    KINGDOM_STRUCTURES,
    snapStructureCoords,
    STRUCTURE_ORDER,
    WALL_STRUCTURE_KINDS,
  } = await import('./michiData');

  const phase2Kinds = [
    'muralla_madera',
    'muralla_ladrillo',
    'muro_piedra',
    'muralla_acero',
    'porton',
    'trampa_estacas',
    'brasero',
    'torre_balista',
  ] as const;

  for (const kind of phase2Kinds) {
    assert.ok(STRUCTURE_ORDER.includes(kind), `Missing ${kind} in STRUCTURE_ORDER`);
    const def = KINGDOM_STRUCTURES[kind];
    assert.equal(def.category, 'defensa');
    assert.ok(Object.keys(def.cost).length > 0);
  }

  // Wall tier HP progression: wood < brick < stone < steel
  assert.ok(KINGDOM_STRUCTURES.muralla_madera.maxHp < KINGDOM_STRUCTURES.muralla_ladrillo.maxHp);
  assert.ok(KINGDOM_STRUCTURES.muralla_ladrillo.maxHp < KINGDOM_STRUCTURES.muro_piedra.maxHp);
  assert.ok(KINGDOM_STRUCTURES.muro_piedra.maxHp < KINGDOM_STRUCTURES.muralla_acero.maxHp);

  // Wall & gate sets and walkable/light traits
  assert.equal(WALL_STRUCTURE_KINDS.has('muralla_madera'), true);
  assert.equal(WALL_STRUCTURE_KINDS.has('porton'), true);
  assert.equal(DRAG_PLACE_KINDS.has('trampa_estacas'), true);
  assert.equal(KINGDOM_STRUCTURES.trampa_estacas.walkable, true);
  assert.ok((KINGDOM_STRUCTURES.brasero.lightRadius ?? 0) >= 200);

  // 32px grid snapping aligns walls flush and leaves non-grid buildings free
  const snappedWall = snapStructureCoords('muralla_madera', 41, -10);
  assert.deepEqual(snappedWall, { x: 48, y: -16 });
  const freeHouse = snapStructureCoords('cabana', 41, -10);
  assert.deepEqual(freeHouse, { x: 41, y: -10 });
});

test('Fase 3: Industrial supply chain, Refinería de Vapor, Taller Mecánico, and pilotable Michi Tank blueprints', async () => {
  const { getItemDef, RECIPES } = await import('./gameData');
  const {
    KINGDOM_STRUCTURES,
    STRUCTURE_ORDER,
    TANK_BLUEPRINT_ORDER,
    TANK_BLUEPRINTS,
  } = await import('./michiData');

  // 1. All 6 new industrial & tank parts exist in items and recipes
  const tankItems = [
    'polvora',
    'municion_tanque',
    'orugas',
    'chasis_tanque',
    'motor_vapor',
    'torreta_canon',
  ] as const;
  for (const id of tankItems) {
    assert.ok(getItemDef(id), `Missing item ${id}`);
    const recipe = RECIPES.find((r) => r.out === id);
    assert.ok(recipe, `Missing recipe for ${id}`);
    for (const matId of Object.keys(recipe.cost)) {
      assert.ok(getItemDef(matId), `Invalid recipe ingredient ${matId} for ${id}`);
    }
  }

  // 2. Era III–IV industrial support buildings exist
  for (const kind of ['refineria_vapor', 'taller_mecanico', 'fabrica_tanques'] as const) {
    assert.ok(STRUCTURE_ORDER.includes(kind), `Missing ${kind} in STRUCTURE_ORDER`);
    assert.equal(KINGDOM_STRUCTURES[kind].category, 'industria');
  }
  assert.equal(KINGDOM_STRUCTURES.refineria_vapor.minEra, 3);
  assert.equal(KINGDOM_STRUCTURES.taller_mecanico.minEra, 3);
  assert.equal(KINGDOM_STRUCTURES.fabrica_tanques.minEra, 4);

  // 3. Pilotable tank blueprints have valid parts costs and clear tier scaling
  assert.deepEqual(TANK_BLUEPRINT_ORDER, ['tanqueta_banana', 'michi_tanque']);
  const light = TANK_BLUEPRINTS.tanqueta_banana;
  const heavy = TANK_BLUEPRINTS.michi_tanque;
  assert.ok(heavy.maxHp > light.maxHp, 'Heavy Michi-Tanque should have higher armor HP');
  assert.ok(heavy.cannonDamage > light.cannonDamage, 'Heavy Michi-Tanque should hit harder');
  assert.ok(light.speed > heavy.speed, 'Tanqueta Banana should be faster than Heavy Michi-Tanque');
  for (const bp of [light, heavy]) {
    for (const matId of Object.keys(bp.cost)) {
      assert.ok(getItemDef(matId), `Invalid tank blueprint ingredient ${matId}`);
    }
  }
});
