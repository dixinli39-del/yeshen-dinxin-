/* =============================================================
 * 启动 main.js —— 初始化画布、设置、触摸、成就、启动循环
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG;

  function boot() {
    const canvas = document.getElementById('game');
    if (!canvas) { console.error('找不到 #game 画布'); return; }
    // 首次在游戏页点击或按键后收起音效提示，避免与操作说明长期叠在画面上。
    const audioHint = document.getElementById('hint');
    const hideAudioHint = () => {
      if (audioHint) audioHint.classList.add('is-hidden');
    };
    document.addEventListener('pointerdown', hideAudioHint, { once: true, passive: true });
    document.addEventListener('keydown', hideAudioHint, { once: true });

    // 首屏只预载小夜精灵图，其余场景素材按需加载。
    const assetLoader = document.getElementById('assetLoader');
    const assetProgress = document.getElementById('assetLoaderProgress');
    const assetText = document.getElementById('assetLoaderText');
    if (NG.sprites && (NG.sprites.loadAllAssets || NG.sprites.loadAssets)) {
      const loadAssets = NG.sprites.loadAllAssets || NG.sprites.loadAssets;
      loadAssets.call(NG.sprites, (loaded, total) => {
        if (assetProgress) assetProgress.style.width = (total ? loaded / total * 100 : 100) + '%';
        if (assetText) assetText.textContent = loaded >= total ? '秘境美术已就绪，准备进入秘境' : '小夜正在载入秘境美术 ' + loaded + ' / ' + total;
      }).then(() => {
        if (assetLoader) { assetLoader.classList.add('is-done'); setTimeout(() => assetLoader.remove(), 420); }
      });
    } else if (assetLoader) assetLoader.remove();

    // 先加载设置（音效/动效/对比度）
    if (NG.settings) NG.settings.load();
    if (NG.tutorial) NG.tutorial.load();

    NG.save.load();
    NG.game.init(canvas);
    NG.game.reduceMotion = NG.settings ? NG.settings.data.reduceMotion : false;
    NG.game.start();

    // 数据打通：初始化桥接（读主站存档 + 汇总游戏进度到共享契约）
    let shared = null;
    if (NG.bridge) {
      try {
        shared = NG.bridge.init();
        NG.bridge.hook();
        NG.bridge.pullToGame();
      } catch (e) { console.warn('桥接初始化失败（不影响游戏）:', e.message); }
    }

    // 虫母：隐藏的站内匿名统计（普通用户无感，Ctrl+Shift+B 唤出）
    if (NG.brood) { try { NG.brood.init(); } catch (e) { console.warn('虫母初始化失败:', e.message); } }

    // 触摸支持（移动端可玩）
    if (NG.touch) NG.touch.init(canvas);

    // 首次进入菜单
    NG.scenes.go('menu');

    // 等级解锁监听
    NG.bus.on('levelup', () => { NG.Weave.checkUnlocks(); if (NG.achievements) NG.achievements.check(); });
    NG.bus.on('achievement', (a) => {
      if (NG.Menu) NG.Menu.showToast('🏆 成就解锁：' + a.name, '#ffcf5c');
    });

    // 初次根据等级补解锁 + 巡检一次成就
    NG.Weave.checkUnlocks();
    if (NG.achievements) setTimeout(() => NG.achievements.check(), 500);

    // 首次真实操作激活 WebAudio，并移除引导提示，避免与画布操作说明重叠。
    const hint = document.getElementById('hint');
    const dismissHint = () => { if (hint) { hint.classList.add('is-hidden'); hint.setAttribute('aria-hidden', 'true'); } };
    const activateAudio = () => { if (NG.audio && NG.audio.init) NG.audio.init(); dismissHint(); };
    document.addEventListener('pointerdown', activateAudio, { once: true, passive: true });
    document.addEventListener('keydown', activateAudio, { once: true });
    canvas.addEventListener('click', dismissHint, { once: true });

    console.log('[夜神·符阵] 已启动 · 6 大玩法 + 设置/成就/触摸 · 纯前端零依赖');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})(window);
