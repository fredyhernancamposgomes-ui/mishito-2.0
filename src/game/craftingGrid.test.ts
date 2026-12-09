import test from 'node:test';
import assert from 'node:assert/strict';
import { RECIPES } from './gameData';
import {
  buildAutoFillGrid,
  deductCraftFromGrid,
  GridCell,
  matchCraftingGrid,
  RECIPE_PATTERNS,
  sumGridCounts,
} from './craftingGrid';

test('Every recipe pattern sums cleanly to its exact recipe cost', () => {
  assert.equal(RECIPE_PATTERNS.length, RECIPES.length);
  for (const spec of RECIPE_PATTERNS) {
    const totals3 = sumGridCounts(spec.pattern3x3);
    assert.deepEqual(
      totals3,
      spec.recipe.cost,
      `3x3 pattern totals mismatch for ${spec.recipe.id}`
    );
    if (spec.pattern2x2) {
      const totals2 = sumGridCounts(spec.pattern2x2);
      assert.deepEqual(
        totals2,
        spec.recipe.cost,
        `2x2 pattern totals mismatch for ${spec.recipe.id}`
      );
    }
  }
});

test('2x2 survival crafting matches planks anywhere and vertical sticks', () => {
  const inv = { madera: 4, tablones: 4 };

  // 1 wood placed in bottom-right of 2x2 -> tablones
  const woodGrid: Array<GridCell | null> = [
    null,
    null,
    null,
    { itemId: 'madera', count: 1 },
  ];
  const planksMatch = matchCraftingGrid(woodGrid, 2, inv, false, false);
  assert.ok(planksMatch);
  assert.equal(planksMatch.recipe.id, 'tablones');
  assert.equal(planksMatch.canCraftNow, true);

  // 2 planks stacked vertically in right column of 2x2 -> palos
  const stickGrid: Array<GridCell | null> = [
    null,
    { itemId: 'tablones', count: 1 },
    null,
    { itemId: 'tablones', count: 1 },
  ];
  const sticksMatch = matchCraftingGrid(stickGrid, 2, inv, false, false);
  assert.ok(sticksMatch);
  assert.equal(sticksMatch.recipe.id, 'palos');
  assert.equal(sticksMatch.canCraftNow, true);
});

test('3x3 crafting table matches classic pickaxe and mirrored wooden axe patterns', () => {
  const inv = { tablones: 6, palos: 4, piedra: 6 };

  // Mirrored wooden axe (blade facing right instead of left)
  const mirroredAxe: Array<GridCell | null> = [
    null,
    { itemId: 'tablones', count: 1 },
    { itemId: 'tablones', count: 1 },
    null,
    { itemId: 'palos', count: 1 },
    { itemId: 'tablones', count: 1 },
    null,
    { itemId: 'palos', count: 1 },
    null,
  ];
  const axeMatch = matchCraftingGrid(mirroredAxe, 3, inv, false, false);
  assert.ok(axeMatch);
  assert.equal(axeMatch.recipe.id, 'hacha_madera');
  assert.equal(axeMatch.canCraftNow, true);

  // Stone pickaxe T-shape
  const pickGrid: Array<GridCell | null> = [
    { itemId: 'piedra', count: 1 },
    { itemId: 'piedra', count: 1 },
    { itemId: 'piedra', count: 1 },
    null,
    { itemId: 'palos', count: 1 },
    null,
    null,
    { itemId: 'palos', count: 1 },
    null,
  ];
  const pickMatch = matchCraftingGrid(pickGrid, 3, inv, false, false);
  assert.ok(pickMatch);
  assert.equal(pickMatch.recipe.id, 'pico_piedra');
  assert.equal(pickMatch.canCraftNow, true);
});

test('Recipe Book auto-fill places available items, shows ghost missing slots, and deducts cleanly', () => {
  // Partial inventory for pico_piedra (needs 3 piedra, 2 palos)
  const partialInv = { piedra: 2, palos: 2 };
  const partialFill = buildAutoFillGrid('pico_piedra', 3, partialInv);
  assert.equal(partialFill.complete, false);
  assert.ok(partialFill.ghosts.some((g) => g?.itemId === 'piedra'));

  // Full inventory auto-fill + craft deduction
  const fullInv = { piedra: 5, palos: 4 };
  const fullFill = buildAutoFillGrid('pico_piedra', 3, fullInv);
  assert.equal(fullFill.complete, true);
  assert.equal(fullFill.ghosts.every((g) => g === null), true);

  const match = matchCraftingGrid(fullFill.cells, 3, fullInv, true, false);
  assert.ok(match);
  assert.equal(match.recipe.id, 'pico_piedra');
  assert.equal(match.canCraftNow, true);

  const afterCraft = deductCraftFromGrid(fullFill.cells, match.recipe.cost, 1);
  assert.equal(Object.keys(sumGridCounts(afterCraft)).length, 0);
});
