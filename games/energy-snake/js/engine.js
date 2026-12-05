(function (root, factory) {
  const Engine = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = Engine;
  if (root) root.EnergySnakeEngine = Engine;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DIRECTIONS = Object.freeze({
    up: Object.freeze({ x: 0, y: -1 }),
    right: Object.freeze({ x: 1, y: 0 }),
    down: Object.freeze({ x: 0, y: 1 }),
    left: Object.freeze({ x: -1, y: 0 })
  });

  const SPEEDS = Object.freeze({ easy: 190, normal: 145, hard: 108 });

  class EnergySnakeEngine {
    constructor(options) {
      const cfg = options || {};
      this.cols = Math.max(8, Math.floor(cfg.cols || 24));
      this.rows = Math.max(8, Math.floor(cfg.rows || 16));
      this.difficulty = SPEEDS[cfg.difficulty] ? cfg.difficulty : "normal";
      this.random = typeof cfg.random === "function" ? cfg.random : Math.random;
      this.reset();
    }

    reset() {
      const cx = Math.floor(this.cols / 2);
      const cy = Math.floor(this.rows / 2);
      this.snake = [
        { x: cx, y: cy },
        { x: cx - 1, y: cy },
        { x: cx - 2, y: cy }
      ];
      this.direction = { x: 1, y: 0 };
      this.nextDirection = { x: 1, y: 0 };
      this.score = 0;
      this.food = null;
      this.gameOver = false;
      this.won = false;
      this.food = this.placeFood();
      if (!this.food) {
        this.gameOver = true;
        this.won = true;
      }
      return this.snapshot();
    }

    setDifficulty(value) {
      if (!SPEEDS[value]) return false;
      this.difficulty = value;
      return true;
    }

    setDirection(name) {
      const candidate = DIRECTIONS[name];
      if (!candidate || this.gameOver) return false;
      if (candidate.x === -this.direction.x && candidate.y === -this.direction.y) return false;
      this.nextDirection = { x: candidate.x, y: candidate.y };
      return true;
    }

    tickMs() {
      const base = SPEEDS[this.difficulty];
      const acceleration = Math.floor(this.score / 50) * 7;
      return Math.max(72, base - acceleration);
    }

    placeFood() {
      const free = this.cols * this.rows - this.snake.length;
      if (free <= 0) return null;
      /* Try random positions first; deterministic fallback guarantees an open cell. */
      for (let i = 0; i < Math.min(80, free * 2); i++) {
        const cell = {
          x: Math.min(this.cols - 1, Math.floor(this.random() * this.cols)),
          y: Math.min(this.rows - 1, Math.floor(this.random() * this.rows))
        };
        if (!this.snake.some(part => part.x === cell.x && part.y === cell.y)) return cell;
      }
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          if (!this.snake.some(part => part.x === x && part.y === y)) return { x, y };
        }
      }
      return null;
    }

    step() {
      if (this.gameOver) return { type: this.won ? "win" : "over", score: this.score };
      this.direction = { x: this.nextDirection.x, y: this.nextDirection.y };
      const head = this.snake[0];
      const next = { x: head.x + this.direction.x, y: head.y + this.direction.y };
      const eating = !!this.food && next.x === this.food.x && next.y === this.food.y;
      const body = eating ? this.snake : this.snake.slice(0, -1);
      const hitWall = next.x < 0 || next.y < 0 || next.x >= this.cols || next.y >= this.rows;
      const hitSelf = body.some(part => part.x === next.x && part.y === next.y);

      if (hitWall || hitSelf) {
        this.gameOver = true;
        this.won = false;
        return { type: "over", reason: hitWall ? "wall" : "self", score: this.score };
      }

      this.snake.unshift(next);
      if (eating) {
        this.score += 10;
        this.food = this.placeFood();
        if (!this.food) {
          this.gameOver = true;
          this.won = true;
          return { type: "win", score: this.score };
        }
        return { type: "eat", score: this.score, food: this.food };
      }

      this.snake.pop();
      return { type: "move", score: this.score };
    }

    snapshot() {
      return {
        cols: this.cols,
        rows: this.rows,
        snake: this.snake.map(part => ({ x: part.x, y: part.y })),
        direction: { x: this.direction.x, y: this.direction.y },
        food: this.food ? { x: this.food.x, y: this.food.y } : null,
        score: this.score,
        difficulty: this.difficulty,
        gameOver: this.gameOver,
        won: this.won
      };
    }
  }

  EnergySnakeEngine.DIRECTIONS = DIRECTIONS;
  EnergySnakeEngine.SPEEDS = SPEEDS;
  return EnergySnakeEngine;
});
