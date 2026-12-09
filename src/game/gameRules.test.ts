import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToInventory,
  craftRecipe,
  deserializeSave,
  formatClock,
  getActiveObjective,
  getAttackPower,
  getHotbarItems,
  getToolPowerFor,
  isHotbarConsumable,
  isNightAt,
  serializeSave,
} from './gameRules';

test('Crafting deducts materials, adds tool, and updates hotbar & tool power', () => {
  let inv: Record<string, number> = {};
  inv = addItemToInventory(inv, 'madera', 4);
  inv = addItemToInventory(inv, 'piedra', 5);
  inv = addItemToInventory(inv, 'fibra', 2);

  const res = craftRecipe(inv, 'hacha_piedra');
  assert.equal(res.ok, true);
  assert.equal(res.inventory.hacha_piedra, 1);
  assert.equal(res.inventory.madera, 2);
  assert.equal(res.inventory.piedra, 3);

  const hotbar = getHotbarItems(res.inventory);
  assert.deepEqual(hotbar, ['', 'hacha_piedra']);
  assert.equal(getToolPowerFor('hacha_piedra', 'oak'), 3);
  assert.equal(getToolPowerFor('hacha_piedra', 'rock'), 1);
  assert.ok(getAttackPower('hacha_piedra') > getAttackPower(''));
});

test('Objective chain progresses sequentially through all 4 milestones', () => {
  const progress: Record<string, boolean> = {};
  assert.equal(getActiveObjective(progress).current?.id, 'taladro');
  progress.taladro = true;
  assert.equal(getActiveObjective(progress).current?.id, 'lingote');
  progress.lingote = true;
  assert.equal(getActiveObjective(progress).current?.id, 'noche');
  progress.noche = true;
  assert.equal(getActiveObjective(progress).current?.id, 'jefe');
  progress.jefe = true;
  assert.equal(getActiveObjective(progress).allComplete, true);
});

test('Day/night clock formatting and night window match Godot DayNight rules', () => {
  assert.equal(formatClock(0.5), '12:00');
  assert.equal(formatClock(0.0), '00:00');
  assert.equal(isNightAt(0.5), false);
  assert.equal(isNightAt(0.9), true);
  assert.equal(isNightAt(0.1), true);
});

test('Save serialization round-trips cleanly and rejects invalid payloads', () => {
  const raw = serializeSave({
    version: 2,
    seed: 555,
    heroSkin: 'michi',
    playerPos: [12, -34],
    inventory: { madera: 7, lingote: 2 },
    removed: { starter_oak_1: true },
    progress: { taladro: true },
    machines: [],
    selected: 'hacha_piedra',
    health: 85,
    maxHealth: 100,
    day: 2,
    time: 0.45,
    score: 120,
    enemiesDefeated: 4,
  });
  const loaded = deserializeSave(raw);
  assert.ok(loaded);
  assert.equal(loaded.seed, 555);
  assert.equal(loaded.heroSkin, 'michi');
  assert.equal(loaded.inventory.lingote, 2);
  assert.equal(deserializeSave('invalid json'), null);
  assert.equal(deserializeSave(JSON.stringify({ version: 99 })), null);
});

test('Minecraft 9-slot hotbar lists hand, tools, then owned consumables up to 9 slots', () => {
  assert.equal(isHotbarConsumable('pan'), true);
  assert.equal(isHotbarConsumable('pocion_vida'), true);
  assert.equal(isHotbarConsumable('hacha_piedra'), false);

  const inv: Record<string, number> = {
    hacha_piedra: 1,
    pico_piedra: 1,
    espada_lingote: 1,
    pan: 4,
    pastel_miel: 2,
    sopa_hongos: 1,
    pocion_vida: 3,
    bayas: 8,
    queso: 2,
    pescado: 5,
    miel: 3,
  };
  const hotbar = getHotbarItems(inv);
  assert.equal(hotbar.length, 9);
  assert.equal(hotbar[0], '');
  assert.equal(hotbar[1], 'hacha_piedra');
  assert.equal(hotbar[2], 'pico_piedra');
  assert.equal(hotbar[3], 'espada_lingote');
  assert.equal(hotbar[4], 'pan');
  assert.ok(hotbar.slice(4).every((id) => isHotbarConsumable(id)));
});

