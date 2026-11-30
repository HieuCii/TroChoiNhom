import assert from "node:assert/strict";
import test from "node:test";
import { CATEGORIES, fingerprint, takeQuestion, type CategoryId } from "./questions.ts";
import { colorIndexes, indexAtRotation, pickIndex, targetRotation } from "./wheel-math.ts";

const players = [
  { id: "a", name: "Minh" },
  { id: "b", name: "Lan" },
  { id: "c", name: "Khôi" },
  { id: "d", name: "An" },
];

test("wheel lands on the chosen person", () => {
  for (let count = 2; count <= 12; count++) {
    for (let index = 0; index < count; index++) {
      const rotation = targetRotation(0.37, index, count, 5);
      assert.equal(indexAtRotation(rotation, count), index);
    }
  }
});

test("pickIndex avoids the previous person", () => {
  for (let i = 0; i < 40; i++) {
    const next = pickIndex(5, 2, () => 0);
    assert.notEqual(next, 2);
    assert.ok(next >= 0 && next < 5);
  }
  assert.equal(pickIndex(1, 0, () => 0), 0);
});

test("slice colors never touch", () => {
  for (let count = 2; count <= 12; count++) {
    const colors = colorIndexes(count, 4);
    assert.equal(colors.length, count);
    for (let i = 0; i < count; i++) {
      assert.notEqual(colors[i], colors[(i + 1) % count]);
    }
  }
});

test("questions never repeat and every category can refresh", () => {
  const used = new Set<string>();
  const recent: string[] = [];
  let fresh = 0;
  for (let round = 0; round < 40; round++) {
    for (const category of CATEGORIES) {
      const self = players[round % players.length]!;
      const drawn = takeQuestion({
        category: category.id as CategoryId,
        self,
        players,
        used,
        recentPatternIds: recent,
        rng: () => ((round * 17 + category.name.length * 3) % 100) / 100,
      });
      assert.equal(drawn.text.includes("{"), false);
      assert.equal(drawn.text.includes("}"), false);
      assert.ok(drawn.text.includes(self.name));
      assert.equal(used.has(drawn.fingerprint), false);
      used.add(drawn.fingerprint);
      assert.equal(fingerprint(drawn.text), drawn.fingerprint);
      recent.unshift(drawn.patternId);
      if (recent.length > 12) recent.pop();
      if (drawn.fresh) fresh += 1;
    }
  }
  assert.equal(used.size, 40 * CATEGORIES.length);
  assert.ok(fresh > 30);
});
