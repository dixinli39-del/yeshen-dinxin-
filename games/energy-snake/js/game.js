(function () {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas && canvas.getContext("2d");
  const Engine = window.EnergySnakeEngine;
  if (!canvas || !ctx || !Engine) {
    const status = document.getElementById("gameStatus");
    if (status) status.textContent = "游戏模块加载失败，请刷新页面重试。";
    return;
  }

  const $ = id => document.getElementById(id);
  const els = {
    stateDot: $("stateDot"),
    stateText: $("stateText"),
    score: $("score"),
    bestScore: $("bestScore"),
    status: $("gameStatus"),
    start: $("startBtn"),
    pause: $("pauseBtn"),
    resume: $("resumeBtn"),
    restart: $("restartBtn"),
    sound: $("soundBtn"),
    difficulty: $("difficulty")
  };
  const BEST_KEY = "nocturne_energy_snake_best_v1";
  const reducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let state = "ready";
  let engine = new Engine({ difficulty: els.difficulty.value });
  let frameId = 0;
  let lastFrame = 0;
  let accumulator = 0;
  let audio = null;
  let soundEnabled = true;
  let best = readBest();
  let lastEatAt = 0;
  let pointerStart = null;

  function readBest() {
    try { return Math.max(0, Number(localStorage.getItem(BEST_KEY)) || 0); }
    catch (error) { return 0; }
  }

  function writeBest(score) {
    if (score <= best) return;
    best = score;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch (error) {}
    els.bestScore.textContent = String(best).padStart(4, "0");
  }

  function setState(next, message) {
    state = next;
    const labels = {
      ready: "待命中",
      running: "运行中",
      paused: "已暂停",
      over: "本局结束",
      won: "挑战完成"
    };
    els.stateText.textContent = labels[next] || "状态未知";
    els.stateDot.className = "live-dot" + (next === "paused" ? " paused" : (next === "over" || next === "won" ? " ended" : ""));
    els.status.textContent = message || "";
    els.start.hidden = next === "running" || next === "paused";
    els.pause.hidden = next !== "running";
    els.resume.hidden = next !== "paused";
    if (next === "ready") els.start.textContent = "开始能量挑战";
    else if (next === "over" || next === "won") els.start.textContent = "再来一局";
    render();
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }

  function boardMetrics() {
    const width = canvas.clientWidth || 960;
    const height = canvas.clientHeight || 640;
    const tile = Math.max(1, Math.floor(Math.min(width / engine.cols, height / engine.rows)));
    return {
      width, height, tile,
      left: (width - tile * engine.cols) / 2,
      top: (height - tile * engine.rows) / 2
    };
  }

  function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, radius);
    else ctx.rect(x, y, width, height);
  }

  function drawCell(x, y, size, fill, radius) {
    roundedRect(x, y, size, size, radius);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawBoard(metrics) {
    const { width, height, tile, left, top } = metrics;
    ctx.clearRect(0, 0, width, height);
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#081629");
    bg.addColorStop(.54, "#0b1025");
    bg.addColorStop(1, "#101027");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const boardW = tile * engine.cols;
    const boardH = tile * engine.rows;
    ctx.fillStyle = "rgba(3, 9, 23, .72)";
    ctx.fillRect(left, top, boardW, boardH);

    ctx.strokeStyle = "rgba(67, 221, 251, .085)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= engine.cols; x++) {
      const px = left + x * tile + .5;
      ctx.beginPath(); ctx.moveTo(px, top); ctx.lineTo(px, top + boardH); ctx.stroke();
    }
    for (let y = 0; y <= engine.rows; y++) {
      const py = top + y * tile + .5;
      ctx.beginPath(); ctx.moveTo(left, py); ctx.lineTo(left + boardW, py); ctx.stroke();
    }

    const edge = ctx.createLinearGradient(left, top, left + boardW, top + boardH);
    edge.addColorStop(0, "rgba(67,221,251,.55)");
    edge.addColorStop(1, "rgba(152,107,255,.55)");
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left + .75, top + .75, boardW - 1.5, boardH - 1.5);
  }

  function drawFood(metrics, now) {
    if (!engine.food) return;
    const { tile, left, top } = metrics;
    const cx = left + (engine.food.x + .5) * tile;
    const cy = top + (engine.food.y + .5) * tile;
    const pulse = reducedMotion ? 0 : Math.sin(now * .004) * tile * .055;
    const size = tile * .24 + pulse;
    ctx.save();
    if (!reducedMotion) {
      ctx.shadowColor = "#43ddfb";
      ctx.shadowBlur = tile * .8;
    }
    ctx.translate(cx, cy);
    if (!reducedMotion) ctx.rotate(now * .0012);
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.3);
    ctx.lineTo(size, 0);
    ctx.lineTo(0, size * 1.3);
    ctx.lineTo(-size, 0);
    ctx.closePath();
    const gem = ctx.createLinearGradient(-size, -size, size, size);
    gem.addColorStop(0, "#e6ffff");
    gem.addColorStop(.45, "#43ddfb");
    gem.addColorStop(1, "#986bff");
    ctx.fillStyle = gem;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.8)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawSnake(metrics, now) {
    const { tile, left, top } = metrics;
    engine.snake.forEach((part, index) => {
      const inset = index === 0 ? tile * .10 : tile * .14;
      const size = tile - inset * 2;
      const x = left + part.x * tile + inset;
      const y = top + part.y * tile + inset;
      const blend = engine.snake.length <= 1 ? 0 : index / (engine.snake.length - 1);
      const color = index === 0 ? "#eaffff" : (blend < .55 ? "#43ddfb" : "#986bff");
      ctx.save();
      if (index === 0 && !reducedMotion) {
        ctx.shadowColor = "#43ddfb";
        ctx.shadowBlur = tile * .48;
      }
      drawCell(x, y, size, color, Math.max(2, tile * .22));
      if (index === 0) {
        ctx.shadowBlur = 0;
        const eyeR = Math.max(1.5, tile * .055);
        const dx = engine.direction.x, dy = engine.direction.y;
        const sideX = -dy, sideY = dx;
        const eyeBaseX = x + size / 2 + dx * size * .16;
        const eyeBaseY = y + size / 2 + dy * size * .16;
        ctx.fillStyle = "#081426";
        [1, -1].forEach(side => {
          ctx.beginPath();
          ctx.arc(eyeBaseX + sideX * size * .16 * side, eyeBaseY + sideY * size * .16 * side, eyeR, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
    });
  }

  function drawOverlay(metrics) {
    if (state === "running") return;
    const { width, height } = metrics;
    ctx.fillStyle = "rgba(4, 8, 22, .68)";
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let title = "ENERGY SNAKE";
    let subtitle = "准备收集第一颗能量晶体";
    let accent = "#43ddfb";
    if (state === "paused") {
      title = "已暂停";
      subtitle = "点击「继续」或按空格恢复";
      accent = "#ffb84c";
    } else if (state === "over") {
      title = "能量中断";
      subtitle = "撞上边界或自己的尾迹 · 点击再来一局";
      accent = "#ff647c";
    } else if (state === "won") {
      title = "全场点亮";
      subtitle = "棋盘已被能量填满 · 完美收集";
      accent = "#45d69a";
    }
    ctx.fillStyle = accent;
    ctx.font = "800 " + Math.max(19, Math.min(34, width * .045)) + "px system-ui";
    ctx.fillText(title, width / 2, height / 2 - 18);
    ctx.fillStyle = "#d7e3ff";
    ctx.font = "12px system-ui";
    ctx.fillText(subtitle, width / 2, height / 2 + 20);
  }

  function render(now) {
    if (!ctx) return;
    const metrics = boardMetrics();
    drawBoard(metrics);
    drawFood(metrics, now || 0);
    drawSnake(metrics, now || 0);
    drawOverlay(metrics);
    els.score.textContent = String(engine.score).padStart(4, "0");
    els.bestScore.textContent = String(best).padStart(4, "0");
  }

  function getAudio() {
    if (!soundEnabled) return null;
    if (audio) return audio;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try { audio = new AudioCtor(); } catch (error) { audio = null; }
    return audio;
  }

  function beep(frequency, duration, type) {
    const sound = getAudio();
    if (!sound) return;
    try {
      if (sound.state === "suspended" && sound.resume) sound.resume();
      const oscillator = sound.createOscillator();
      const gain = sound.createGain();
      const start = sound.currentTime;
      oscillator.type = type || "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(.045, start);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(sound.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
    } catch (error) {
      /* Audio is optional; visual feedback remains complete without it. */
    }
  }

  function stopLoop() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
  }

  function startLoop() {
    stopLoop();
    lastFrame = performance.now();
    accumulator = 0;
    frameId = requestAnimationFrame(loop);
  }

  function loop(now) {
    if (state !== "running") { frameId = 0; return; }
    const delta = Math.min(.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    accumulator += delta * 1000;
    let steps = 0;
    while (accumulator >= engine.tickMs() && steps < 5 && state === "running") {
      accumulator -= engine.tickMs();
      const event = engine.step();
      if (event.type === "eat") {
        lastEatAt = now;
        beep(620, .08, "triangle");
        writeBest(engine.score);
        els.status.textContent = "能量晶体 +10 · 当前速度 " + (1000 / engine.tickMs()).toFixed(1) + " 格/秒";
      } else if (event.type === "over") {
        writeBest(engine.score);
        stopLoop();
        beep(150, .2, "sawtooth");
        setState("over", event.reason === "wall" ? "撞到边界了。本局得分：" + engine.score : "碰到了自己的尾迹。本局得分：" + engine.score);
        return;
      } else if (event.type === "win") {
        writeBest(engine.score);
        stopLoop();
        beep(880, .22, "sine");
        setState("won", "棋盘已填满，最终得分：" + engine.score);
        return;
      }
      steps++;
    }
    render(now);
    frameId = requestAnimationFrame(loop);
  }

  function begin() {
    engine = new Engine({ difficulty: els.difficulty.value });
    setState("running", "收集晶体 +10 分。蛇身会增长，移动速度逐步提升。");
    beep(440, .08, "triangle");
    startLoop();
    canvas.focus({ preventScroll: true });
  }

  function pause() {
    if (state !== "running") return;
    stopLoop();
    setState("paused", "游戏已暂停。你的进度保留在当前回合。");
  }

  function resume() {
    if (state !== "paused") return;
    setState("running", "继续挑战。");
    startLoop();
    canvas.focus({ preventScroll: true });
  }

  function restart() {
    begin();
  }

  function setDirection(name) {
    if (state !== "running") return;
    engine.setDirection(name);
  }

  function onKeydown(event) {
    const target = event.target;
    if (target && /INPUT|SELECT|TEXTAREA|BUTTON/.test(target.tagName)) {
      if (event.code !== "Space") return;
    }
    const map = {
      ArrowUp: "up", KeyW: "up",
      ArrowRight: "right", KeyD: "right",
      ArrowDown: "down", KeyS: "down",
      ArrowLeft: "left", KeyA: "left"
    };
    const direction = map[event.code];
    if (direction) {
      event.preventDefault();
      setDirection(direction);
      return;
    }
    if (event.code === "Space") {
      event.preventDefault();
      if (state === "running") pause();
      else if (state === "paused") resume();
    }
  }

  canvas.addEventListener("pointerdown", event => {
    pointerStart = { x: event.clientX, y: event.clientY };
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(event.pointerId); } catch (error) {}
    }
  });
  canvas.addEventListener("pointerup", event => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    pointerStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? "right" : "left");
    else setDirection(dy > 0 ? "down" : "up");
  });
  canvas.addEventListener("pointercancel", () => { pointerStart = null; });
  window.addEventListener("keydown", onKeydown);
  window.addEventListener("resize", resizeCanvas);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "running") pause();
  });

  els.start.addEventListener("click", begin);
  els.pause.addEventListener("click", pause);
  els.resume.addEventListener("click", resume);
  els.restart.addEventListener("click", restart);
  els.sound.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    els.sound.textContent = "音效：" + (soundEnabled ? "开" : "关");
    els.sound.setAttribute("aria-pressed", String(soundEnabled));
    if (soundEnabled) beep(520, .06, "sine");
  });
  els.difficulty.addEventListener("change", () => {
    const labels = { easy: "漫游", normal: "标准", hard: "疾行" };
    els.status.textContent = "下一局将使用「" + labels[els.difficulty.value] + "」难度。";
  });

  els.bestScore.textContent = String(best).padStart(4, "0");
  resizeCanvas();
  setState("ready", "选择难度后开始。方向键 / WASD 移动，手机上可在棋盘内滑动。");
})();
