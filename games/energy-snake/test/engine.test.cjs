"use strict";
const assert = require("assert");
const Engine = require("../js/engine.js");

function create(options) {
  return new Engine(Object.assign({ cols: 12, rows: 10, random: () => 0.01 }, options || {}));
}

const engine = create();
assert.strictEqual(engine.snake.length, 3, "new game starts with a three-cell snake");
assert.strictEqual(engine.score, 0, "new game score starts at zero");
assert.ok(engine.food, "food is created on an empty cell");
assert.ok(!engine.snake.some(p => p.x === engine.food.x && p.y === engine.food.y), "food never overlaps the snake");

assert.strictEqual(engine.setDirection("left"), false, "cannot reverse directly into the body");
assert.strictEqual(engine.setDirection("up"), true, "valid direction can be queued");
const before = engine.snake[0];
assert.strictEqual(engine.step().type, "move", "valid movement advances the snake");
assert.deepStrictEqual(engine.snake[0], { x: before.x, y: before.y - 1 }, "queued direction controls the next step");

const eater = create();
eater.food = { x: eater.snake[0].x + 1, y: eater.snake[0].y };
const eat = eater.step();
assert.strictEqual(eat.type, "eat", "touching an energy crystal emits an eat event");
assert.strictEqual(eater.score, 10, "eating adds ten points");
assert.strictEqual(eater.snake.length, 4, "eating grows the snake by one cell");

const wall = create();
let result = null;
for (let i = 0; i < 20 && !wall.gameOver; i++) result = wall.step();
assert.strictEqual(result.type, "over", "wall collision ends the run");
assert.strictEqual(result.reason, "wall", "wall collision reports its cause");
assert.strictEqual(wall.step().type, "over", "a finished round does not continue moving");

const self = create();
self.snake = [
  { x: 5, y: 5 }, { x: 5, y: 6 }, { x: 4, y: 6 },
  { x: 4, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }
];
self.direction = { x: 1, y: 0 };
self.nextDirection = { x: 1, y: 0 };
self.food = { x: 0, y: 0 };
assert.strictEqual(self.step().reason, "self", "self collision ends the run");

const speed = create();
assert.ok(speed.tickMs() > 0, "tick interval is positive");
const normal = speed.tickMs();
speed.setDifficulty("hard");
const hard = speed.tickMs();
speed.setDifficulty("easy");
const easy = speed.tickMs();
assert.ok(hard < normal && normal < easy, "difficulty changes actual game speed");
assert.strictEqual(speed.setDifficulty("impossible"), false, "unknown difficulty is rejected");

console.log("Energy Snake engine tests: 18 assertions passed");
