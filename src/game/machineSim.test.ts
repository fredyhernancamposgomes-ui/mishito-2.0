import test from 'node:test';
import assert from 'node:assert/strict';
import { MachineSim, totalOutput, takeAllFromMachine } from './machineSim';

function createContext(overrides?: Partial<{
  water: boolean;
  resource: boolean;
  inventory: Record<string, number>;
  playerPos: { x: number; y: number };
}>) {
  const inv = overrides?.inventory ?? { madera: 20, piedra: 20 };
  return {
    isWater: () => overrides?.water ?? false,
    hasNearbyResource: () => overrides?.resource ?? false,
    playerPos: overrides?.playerPos ?? { x: 0, y: 0 },
    hasItems: (cost: Record<string, number>) =>
      Object.entries(cost).every(([k, v]) => (inv[k] ?? 0) >= v),
    spendItems: (cost: Record<string, number>) => {
      for (const [k, v] of Object.entries(cost)) {
        inv[k] = (inv[k] ?? 0) - v;
      }
      return true;
    },
  };
}

test('Taladro -> Horno -> Cofre automated chain produces and transfers lingotes at 10 Hz', () => {
  const milestones: string[] = [];
  const sim = new MachineSim((id) => milestones.push(id));
  const ctx = createContext();

  const drill = sim.place('taladro', 48, 0, ctx, true);
  const furnace = sim.place('horno', 72, 0, ctx, true);
  const chest = sim.place('cofre', 96, 0, ctx, true);

  assert.ok(drill && furnace && chest);
  assert.ok(milestones.includes('taladro'));

  // Advance 24 seconds of deterministic 10 Hz simulation
  sim.advance(24.0);

  assert.ok(milestones.includes('lingote'), 'Furnace should smelt a lingote from adjacent drill ore');
  const totalIngots = (furnace.bufferOut.lingote ?? 0) + (chest.bufferOut.lingote ?? 0);
  assert.ok(totalIngots >= 2, `Expected at least 2 ingots produced in 24s, got ${totalIngots}`);
  assert.ok(totalOutput(chest) > 0, 'Chest should automatically pull outputs from adjacent furnace');

  const collected = takeAllFromMachine(chest);
  assert.ok((collected.lingote ?? 0) > 0);
  assert.equal(totalOutput(chest), 0);
});

test('canPlace validates water, materials, overlap, and player distance', () => {
  const sim = new MachineSim();
  assert.equal(
    sim.canPlace('taladro', 48, 0, createContext({ water: true })),
    'No se puede construir sobre agua'
  );
  assert.equal(
    sim.canPlace('taladro', 48, 0, createContext({ inventory: {} })),
    'Faltan materiales'
  );
  assert.equal(
    sim.canPlace('taladro', 5, 0, createContext()),
    'Muy cerca del jugador'
  );
  assert.equal(
    sim.canPlace('taladro', 300, 0, createContext()),
    'Muy lejos del jugador'
  );
  const ctx = createContext();
  assert.ok(sim.place('taladro', 48, 0, ctx));
  assert.equal(sim.canPlace('horno', 48, 0, ctx), 'Ya hay una máquina acá');
});
