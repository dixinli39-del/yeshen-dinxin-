'use strict';

const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const out = path.resolve('artifacts/visual');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  const records = [];

  async function openPage(name, viewport, dpr, url, screenshot) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: dpr, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => failures.push(name + ' pageerror: ' + error.message));
    page.on('console', message => {
      if (message.type() === 'error') failures.push(name + ' console: ' + message.text());
    });
    const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    if (!response || !response.ok()) failures.push(name + ' HTTP response not OK');
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(out, screenshot), fullPage: false });
    records.push({ name, status: response && response.status(), screenshot });
    return { context, page };
  }

  try {
    // Desktop navigation: every label remains horizontal and the drawer opens before links compress.
    const desktop = await openPage(
      'home-desktop', { width: 1440, height: 1000 }, 1,
      'http://127.0.0.1:4173/', 'home-desktop.png'
    );
    const nav = await desktop.page.locator('#navLinks');
    const burger = desktop.page.locator('#navBurger');
    const burgerDisplay = await burger.evaluate(el => getComputedStyle(el).display);
    if (burgerDisplay === 'none') failures.push('desktop nav drawer button is hidden at 1440px');
    const linkStyles = await nav.locator('a').evaluateAll(els => els.map(el => ({
      writingMode: getComputedStyle(el).writingMode,
      whiteSpace: getComputedStyle(el).whiteSpace,
      rect: el.getBoundingClientRect().toJSON()
    })));
    if (linkStyles.some(x => x.writingMode !== 'horizontal-tb' || x.whiteSpace !== 'nowrap')) {
      failures.push('navigation links are not single-line horizontal labels');
    }
    await burger.click();
    await desktop.page.waitForTimeout(350);
    const drawerRect = await nav.evaluate(el => el.getBoundingClientRect().toJSON());
    if (drawerRect.width < 200 || drawerRect.right < 0) failures.push('navigation drawer did not open');
    // Editor isolation: use a fresh browser context seeded before navigation.
    // This avoids beforeunload saving the page's defaults over the test fixture.
    const editorContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
    await editorContext.addInitScript(() => {
      // Playwright init scripts also run inside the opaque-origin preview iframe.
      // Seed only the top-level application document; never touch iframe storage.
      if (window !== window.top) return;
      localStorage.setItem('yeshen-python', 'NOCTURNE_ISOLATION_0');
      localStorage.setItem('yeshen-js', 'void 0;');
      localStorage.setItem('yeshen-cpp', 'NOCTURNE_ISOLATION_2');
    });
    const editor = await editorContext.newPage();
    editor.on('pageerror', error => failures.push('editor pageerror: ' + (error.stack || error.message)));
    editor.on('console', message => {
      if (message.type() === 'error') failures.push('editor console: ' + message.text() + ' @ ' + JSON.stringify(message.location()));
    });
    const editorResponse = await editor.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle', timeout: 30000 });
    if (!editorResponse || !editorResponse.ok()) failures.push('editor isolation page failed to load');
    const editorValues = await Promise.all([
      editor.locator('#ed-python').inputValue(),
      editor.locator('#ed-javascript').inputValue(),
      editor.locator('#ed-cpp').inputValue()
    ]);
    if (editorValues[0] !== 'NOCTURNE_ISOLATION_0' || editorValues[1] !== 'void 0;' || editorValues[2] !== 'NOCTURNE_ISOLATION_2') {
      failures.push('Python / JavaScript / C++ workspaces did not restore their independent storage values');
    }
    await editor.locator('.tab[data-pane="python"]').click();
    if (!(await editor.locator('#ed-python').isVisible()) || await editor.locator('#preview').isVisible()) {
      failures.push('Python workspace did not isolate its editor from the JavaScript runtime');
    }
    await editor.locator('#ed-python').fill('PYTHON_CONTEXT_ONLY');
    await editor.locator('.tab[data-pane="cpp"]').click();
    if (!(await editor.locator('#ed-cpp').isVisible()) || await editor.locator('#preview').isVisible()) {
      failures.push('C++ workspace did not switch to its own editor');
    }
    await editor.locator('#ed-cpp').fill('CPP_CONTEXT_ONLY');
    await editor.locator('.tab[data-pane="javascript"]').click();
    await editor.locator('#ed-javascript').fill('console.log("NOCTURNE_JS_ISOLATION_OK");');
    await editor.locator('#runBtn').click();
    await editor.locator('#consoleOut').getByText('NOCTURNE_JS_ISOLATION_OK').waitFor({ timeout: 12000 }).catch(async () => {
      const debug = await editor.evaluate(() => ({
        output: document.querySelector('#consoleOut')?.innerText || '',
        status: document.querySelector('#workspaceStatus')?.innerText || '',
        frame: document.querySelector('#preview')?.getAttribute('sandbox') || ''
      }));
      failures.push('JavaScript isolated iframe did not return console output: ' + JSON.stringify(debug));
    });
    const frameSandbox = await editor.locator('#preview').getAttribute('sandbox');
    if (!frameSandbox || frameSandbox.includes('allow-same-origin')) {
      failures.push('JavaScript preview iframe sandbox isolation contract changed');
    }
    const storedEditors = await editor.evaluate(() =>
      ['yeshen-python', 'yeshen-js', 'yeshen-cpp'].map(key => localStorage.getItem(key))
    );
    if (storedEditors[0] !== 'PYTHON_CONTEXT_ONLY' || storedEditors[2] !== 'CPP_CONTEXT_ONLY' ||
        storedEditors[1] !== 'console.log("NOCTURNE_JS_ISOLATION_OK");') {
      failures.push('Editing one language overwrote another language localStorage workspace');
    }
    await editorContext.close();
    await desktop.context.close();

    // Game canvas: retina backing store must track CSS pixels without changing logical coordinates.
    const gameDesktop = await openPage(
      'game-desktop', { width: 1440, height: 900 }, 2,
      'http://127.0.0.1:4173/game/index.html', 'game-desktop-dpr2.png'
    );
    const metrics = await gameDesktop.page.locator('#game').evaluate(canvas => ({
      cssWidth: canvas.getBoundingClientRect().width,
      cssHeight: canvas.getBoundingClientRect().height,
      backingWidth: canvas.width,
      backingHeight: canvas.height,
      frameTop: document.querySelector('.frame').getBoundingClientRect().top
    }));
    if (Math.abs(metrics.backingWidth - metrics.cssWidth * 2) > 2 ||
        Math.abs(metrics.backingHeight - metrics.cssHeight * 2) > 2) {
      failures.push('Canvas DPR=2 backing store does not match CSS dimensions: ' + JSON.stringify(metrics));
    }
    if (metrics.frameTop < 35) failures.push('game canvas does not reserve the top navigation strip');
    const assets = await gameDesktop.page.evaluate(async () => {
      const mascot = await window.NG.sprites.loadAssets();
      const enemies = await window.NG.sprites.loadEnemyAssets();
      const runes = await window.NG.sprites.loadRuneAssets();
      const backgrounds = await window.NG.sprites.loadBackgroundAssets();
      const stickers = await window.NG.sprites.loadStickerAssets();
      window.NG.scenes.go('weave', { realmIndex: 0 });
      return { mascot, enemies, runes, backgrounds, stickers, ready: window.NG.sprites.assetsReady };
    });
    if (!assets.mascot || !assets.enemies || !assets.runes || !assets.backgrounds || !assets.stickers) {
      failures.push('one or more original SVG sprite atlases failed to load: ' + JSON.stringify(assets));
    }
    await gameDesktop.page.waitForTimeout(450);
    const hintVisibleBefore = await gameDesktop.page.locator('#hint').evaluate(el => getComputedStyle(el).visibility !== 'hidden');
    if (!hintVisibleBefore) failures.push('audio activation hint should be visible before first interaction');
    await gameDesktop.page.locator('#game').click({ position: { x: 720, y: 430 } });
    await gameDesktop.page.waitForTimeout(300);
    const hintHiddenAfter = await gameDesktop.page.locator('#hint').evaluate(el => getComputedStyle(el).visibility === 'hidden');
    if (!hintHiddenAfter) failures.push('audio activation hint did not disappear after first click');
    const tutorialState = await gameDesktop.page.evaluate(() => ({
      active: window.NG.tutorial.active,
      steps: window.NG.tutorial.tips.weave.length
    }));
    if (!tutorialState.active || tutorialState.steps !== 3) failures.push('weave does not show its three-step first-entry tutorial');
    for (let i = 0; i < 2; i++) {
      await gameDesktop.page.locator('#game').click({ position: { x: 720, y: 430 } });
      await gameDesktop.page.waitForTimeout(80);
    }
    const tutorialClosed = await gameDesktop.page.evaluate(() => !window.NG.tutorial.active);
    if (!tutorialClosed) failures.push('three-step tutorial did not close after confirmation');
    await gameDesktop.page.evaluate(() => window.NG.game.setPaused(true));
    const resume = await gameDesktop.page.evaluate(() => {
      const b = window.NG.pauseMenu.buttons(window.NG.game.w, window.NG.game.h)[0];
      return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    });
    await gameDesktop.page.locator('#game').click({ position: resume });
    const resumed = await gameDesktop.page.evaluate(() => !window.NG.game.paused);
    if (!resumed) failures.push('pause menu resume button did not resume the game');
    await gameDesktop.page.screenshot({ path: path.join(out, 'game-desktop-weave-original-sprites.png'), fullPage: false });
    await gameDesktop.context.close();

  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(out, 'visual-smoke-results.json'), JSON.stringify({ records, failures }, null, 2));
  for (const item of records) console.log('VISUAL PASS', item.name, item.screenshot);
  if (failures.length) {
    failures.forEach(message => console.error('VISUAL FAIL', message));
    process.exit(1);
  }
  console.log('Visual smoke passed: desktop-only, editor isolation, navigation drawer, Canvas DPR=2, zero browser errors.');
})();
