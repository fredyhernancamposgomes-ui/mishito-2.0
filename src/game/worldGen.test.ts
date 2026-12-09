import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldGen } from './worldGen';
import { getResourceDef } from './gameData';

test('WorldGen is deterministic for the same seed', () => {
  const a = new WorldGen(12345);
  const b = new WorldGen(12345);
  for (let x = -25; x <= 25; x += 5) {
    for (let y = -25; y <= 25; y += 5) {
      assert.deepEqual(a.sample(x, y), b.sample(x, y));
    }
  }
});

test('Spawn clearing around origin and mine entrance are always walkable meadow', () => {
  const gen = new WorldGen(99999);
  for (let x = -5; x <= 5; x++) {
    for (let y = -5; y <= 5; y++) {
      if (Math.hypot(x, y) < 7) {
        const tile = gen.sample(x, y);
        assert.equal(tile.biome, 'meadow');
        assert.equal(tile.water, false);
        assert.equal(tile.height, 0);
      }
    }
  }
  const mineTile = gen.sample(9.5, -5.5);
  assert.equal(mineTile.biome, 'meadow');
  assert.equal(mineTile.water, false);
});

test('World generates diverse biomes across a wide exploration area', () => {
  const gen = new WorldGen(12345);
  const seen = new Set<string>();
  for (let x = -120; x <= 120; x += 6) {
    for (let y = -120; y <= 120; y += 6) {
      seen.add(gen.biomeAt(x, y));
    }
  }
  assert.ok(seen.size >= 5, `Expected at least 5 distinct biomes, got ${seen.size}`);
});

test('Starter chunk generates accessible oak, rock, and bush resources', () => {
  const gen = new WorldGen(12345);
  const res = gen.generateChunkResources(0, 0, {}, () => 6);
  const kinds = new Set(res.map((r) => r.kind));
  assert.ok(kinds.has('oak'));
  assert.ok(kinds.has('rock'));
  assert.ok(kinds.has('bush'));
});

test('Open world provides unobstructed cardinal roads and 5 dry discoverable mines', () => {
  const gen = new WorldGen(12345);
  assert.ok(gen.mines.length >= 5, `Expected at least 5 mines, got ${gen.mines.length}`);
  for (const mine of gen.mines) {
    const sample = gen.sample(Math.floor(mine.x / 24), Math.floor(mine.y / 24));
    assert.equal(sample.water, false, `Mine ${mine.id} must be on dry land`);
  }
  // Cardinal roads extending N, S, E, W must stay dry & open for free exploration
  for (let d = 10; d <= 45; d += 5) {
    assert.equal(gen.isDeepWaterAt(0, -d), false, `North exploration corridor blocked at y=${-d}`);
    assert.equal(gen.isDeepWaterAt(0, d), false, `South exploration corridor blocked at y=${d}`);
    assert.equal(gen.isDeepWaterAt(d, 0), false, `East exploration corridor blocked at x=${d}`);
    assert.equal(gen.isDeepWaterAt(-d, 0), false, `West exploration corridor blocked at x=${-d}`);
  }
});

test('Expanded woods, flora, and ore veins resolve cleanly via getResourceDef', () => {
  const expected = [
    'oak',
    'pine',
    'birch',
    'cherry_tree',
    'autumn_tree',
    'willow',
    'bamboo',
    'palm',
    'berry_bush',
    'fern',
    'wildflower',
    'veta_cobre',
    'veta_hierro',
    'veta_oro',
    'veta_cristal',
    'obsidiana',
  ];
  for (const kind of expected) {
    const def = getResourceDef(kind);
    assert.ok(def, `Missing resource definition for ${kind}`);
    assert.ok(def.hp > 0);
  }
});

test('World Expansion Phase 1: 4 new biomes, colossal trees, rich flora, and extended open roads', async () => {
  const { BIOME_PALETTE } = await import('./worldGen');
  const { isColossalTreeKind, isTreeKind } = await import('./worldArt');

  const newBiomes = ['redwood', 'jungle', 'sunflower', 'mushroom_forest'] as const;
  for (const b of newBiomes) {
    assert.ok(BIOME_PALETTE[b], `Missing biome palette for ${b}`);
    assert.ok(BIOME_PALETTE[b].attempts >= 30, `${b} should have lush forest/flora density`);
  }

  const gen = new WorldGen(12345);
  const seen = new Set<string>();
  for (let x = -130; x <= 130; x += 4) {
    for (let y = -130; y <= 130; y += 4) {
      seen.add(gen.biomeAt(x, y));
    }
  }
  for (const b of newBiomes) {
    assert.ok(seen.has(b), `Expected expanded world to generate biome ${b}`);
  }

  const colossal = [
    'sequoia',
    'ancient_oak',
    'giant_pine',
    'imperial_cherry',
    'baobab',
    'giant_mushroom',
  ];
  for (const k of colossal) {
    assert.equal(isColossalTreeKind(k), true, `${k} should be colossal`);
    assert.equal(isTreeKind(k), true, `${k} should be a choppable tree`);
    const def = getResourceDef(k);
    assert.ok(def && def.hp >= 10, `${k} should have sturdy HP`);
  }

  for (const flora of ['banana_tree', 'cypress', 'sunflower', 'lavender', 'tropical_flower']) {
    assert.ok(getResourceDef(flora), `Missing resource def for ${flora}`);
  }

  // Extended cardinal roads stay dry far out into the giant continent
  assert.equal(gen.isOnOpenRoad(0, 110), true);
  assert.equal(gen.isDeepWaterAt(0, 110), false);
});

test('World Expansion Phase 2: 9 dry landmarks, 13 unique biome mobs/bosses, and valid sealed chest loot', async () => {
  const { getEnemyDef, getItemDef } = await import('./gameData');
  const gen = new WorldGen(12345);

  assert.equal(gen.landmarks.length, 9, `Expected 9 discoverable landmarks, got ${gen.landmarks.length}`);
  const combatLandmarks = gen.landmarks.filter((lm) => !lm.peaceful);
  const peacefulLandmarks = gen.landmarks.filter((lm) => lm.peaceful);
  assert.equal(combatLandmarks.length, 6, 'Expected 6 guarded combat landmarks');
  assert.equal(peacefulLandmarks.length, 3, 'Expected 3 peaceful discovery landmarks');

  for (const lm of gen.landmarks) {
    const sample = gen.sample(Math.floor(lm.x / 24), Math.floor(lm.y / 24));
    assert.equal(sample.water, false, `Landmark ${lm.id} must sit on dry land`);

    if (!lm.peaceful) {
      assert.ok(lm.guardians.length >= 2, `Combat landmark ${lm.id} should have guardians`);
      let hasBoss = false;
      for (const g of lm.guardians) {
        const def = getEnemyDef(g.type);
        assert.ok(def, `Missing enemy definition for ${g.type} in ${lm.id}`);
        if (def.boss) hasBoss = true;
      }
      assert.equal(hasBoss, true, `Combat landmark ${lm.id} should include a mini-boss`);
      assert.ok(lm.chestLoot && Object.keys(lm.chestLoot).length >= 3, `${lm.id} needs rich chest loot`);
    } else {
      assert.equal(lm.guardians.length, 0, `Peaceful landmark ${lm.id} must have no enemies`);
    }

    if (lm.chestLoot) {
      for (const [itemId, qty] of Object.entries(lm.chestLoot)) {
        assert.ok(qty > 0);
        assert.ok(getItemDef(itemId), `Missing loot item definition for ${itemId} in ${lm.id}`);
      }
    }
  }
});

test('World Expansion Phase 3: peaceful biome wildlife spawns authentically, avoids water, and flees smoothly', async () => {
  const { WildlifeManager, pickWildlifeForBiome, isAirborneWildlife } = await import('./wildlife');

  // Verify biome-authentic species selection
  assert.equal(pickWildlifeForBiome('meadow', 0, 0.1)?.species, 'rabbit');
  assert.equal(pickWildlifeForBiome('redwood', 0, 0.2)?.species, 'deer');
  assert.equal(pickWildlifeForBiome('snow', 0, 0.2)?.species, 'fox');
  assert.equal(pickWildlifeForBiome('swamp', 0, 0.2)?.species, 'frog');
  assert.equal(pickWildlifeForBiome('jungle', 0, 0.1)?.species, 'bird');
  assert.equal(pickWildlifeForBiome('mushroom_forest', 0, 0.2)?.species, 'butterfly');

  const gen = new WorldGen(12345);
  const mgr = new WildlifeManager();

  // Simulate several seconds around the meadow valley
  for (let i = 0; i < 60; i++) {
    mgr.update(0.08, 0, 0, 0, 0, gen, 0);
  }
  assert.ok(mgr.critters.length >= 6, `Expected ambient wildlife to populate valley, got ${mgr.critters.length}`);
  assert.ok(mgr.critters.length <= 22, 'Wildlife count should stay bounded for smooth FPS');

  // Ground animals stay on dry tiles
  for (const c of mgr.critters) {
    if (!isAirborneWildlife(c.species)) {
      assert.equal(gen.isDeepWaterAt(c.x / 24, c.y / 24), false, `Ground critter ${c.species} entered deep water`);
    }
  }

  // Approaching hero/tank triggers peaceful startled scurry away
  const sampleCritter = mgr.critters[0];
  mgr.update(0.05, sampleCritter.x - 15, sampleCritter.y, sampleCritter.x - 15, sampleCritter.y, gen, 0);
  assert.ok(sampleCritter.startledTimer > 0, 'Critter should gently scurry when hero approaches closely');
});

test('Infinite Seed World: custom text seeds and endless procedural landmarks & mines at extreme coordinates', async () => {
  const { parseWorldSeed } = await import('./worldGen');

  const s1 = parseWorldSeed('BANANA-777');
  const s2 = parseWorldSeed('banana-777');
  const s3 = parseWorldSeed('MICHI-999');
  assert.equal(s1, s2, 'String seeds should be case-insensitive and deterministic');
  assert.notEqual(s1, s3, 'Distinct seed names should map to distinct worlds');

  const worldA = new WorldGen(s1);
  const worldB = new WorldGen(s3);

  // Far out at ~12,000 tiles away (288,000px!), procedural regions continue generating landmarks & mines!
  const farWx = 12000 * 24;
  const farWy = -18000 * 24;
  const farLandmarksA = worldA.getLandmarksNear(farWx, farWy, 3500);
  const farMinesA = worldA.getMinesNear(farWx, farWy, 3500);
  assert.ok(farLandmarksA.length >= 2, `Expected infinite procedural landmarks at 12,000 tiles away, got ${farLandmarksA.length}`);
  assert.ok(farMinesA.length >= 1, `Expected infinite procedural mines at 12,000 tiles away, got ${farMinesA.length}`);

  // Every infinite procedural landmark sits on a dry clearing and resolves via getLandmarkById
  for (const lm of farLandmarksA) {
    assert.ok(lm.id.startsWith('lm_reg_'));
    const sample = worldA.sample(Math.floor(lm.x / 24), Math.floor(lm.y / 24));
    assert.equal(sample.water, false, `Infinite landmark ${lm.id} must be on dry land`);
    assert.equal(worldA.getLandmarkById(lm.id)?.id, lm.id);
  }

  // Different seeds yield different far-world layouts
  const farLandmarksB = worldB.getLandmarksNear(farWx, farWy, 3500);
  const sigA = farLandmarksA.map((l) => `${l.kind}@${Math.round(l.x)},${Math.round(l.y)}`).join('|');
  const sigB = farLandmarksB.map((l) => `${l.kind}@${Math.round(l.x)},${Math.round(l.y)}`).join('|');
  assert.notEqual(sigA, sigB, 'Different world seeds should produce unique infinite layouts');

  // Endless cardinal highways stay open and dry 1,500+ tiles out!
  const roadX1500 = Math.sin(1500 * 0.085) * 3.0;
  assert.equal(worldA.isOnOpenRoad(roadX1500, 1500), true);
  assert.equal(worldA.isDeepWaterAt(roadX1500, 1500), false);
});




