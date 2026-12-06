/* Run with node tests/playground.cjs; see playground/README.md. */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { chromium } = require(process.env.PAGEGUIDE_PLAYWRIGHT_MODULE || 'playwright');

async function checkSeparateRoutes(page) {
  const routes = await page.locator('[data-tf-route]').evaluateAll(elements => elements.map(element => ({
    id: element.dataset.tfRoute, points: JSON.parse(element.dataset.tfPoints),
    gaps: Number(element.dataset.tfCrossingGaps), path: element.getAttribute('d')
  })));
  const segments = route => route.points.slice(1).map((point, index) => [route.points[index], point]);
  for (let i = 0; i < routes.length; i++) {
    assert(routes[i].points.flat().every(Number.isFinite));
    assert.equal((routes[i].path.match(/M /g) || []).length, routes[i].gaps + 1, 'Crossings must be visibly broken rather than drawn as joins');
    for (let j = i + 1; j < routes.length; j++) {
      for (const [a, b] of segments(routes[i])) for (const [c, d] of segments(routes[j])) {
        let axis = -1;
        if (a[0] === b[0] && c[0] === d[0] && a[0] === c[0]) axis = 1;
        if (a[1] === b[1] && c[1] === d[1] && a[1] === c[1]) axis = 0;
        if (axis < 0) continue;
        const overlap = Math.min(Math.max(a[axis], b[axis]), Math.max(c[axis], d[axis])) - Math.max(Math.min(a[axis], b[axis]), Math.min(c[axis], d[axis]));
        assert(overlap < .5, `${routes[i].id} and ${routes[j].id} must not share a connector segment`);
      }
    }
  }
  const arrivals = new Map();
  for (const route of routes) {
    const target = route.id.split('-')[1], port = route.points.at(-1).join(',');
    if (!arrivals.has(target)) arrivals.set(target, new Set());
    assert(!arrivals.get(target).has(port), `Connections entering component ${target} must use distinct ports`);
    arrivals.get(target).add(port);
  }
  const labels = await page.locator('[data-tf-route-label]').evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect();
    return { id: element.dataset.tfRouteLabel, left: box.left, right: box.right, top: box.top, bottom: box.bottom };
  }));
  for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
    const a = labels[i], b = labels[j];
    const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    assert(width < 1 || height < 1, `Route labels ${a.id} and ${b.id} must not overlap`);
  }
  return routes;
}

(async () => {
  const server = spawn(process.execPath, ['dev-server.js'], {
    cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: '0', HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe']
  });
  let browser;
  try {
    const url = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Preview server did not start')), 10000);
      server.on('error', reject);
      server.on('exit', code => { clearTimeout(timeout); reject(new Error(`Server exited: ${code}`)); });
      server.stdout.on('data', data => {
        const match = data.toString().match(/http:\/\/localhost:(\d+)\//);
        if (match) { clearTimeout(timeout); resolve(`http://127.0.0.1:${match[1]}`); }
      });
    });
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // The terminal skin must survive a missing separately served stylesheet.
    await page.route('**/terminal-skin.css', route => route.abort());
    await page.goto(url);
    assert.equal((await page.locator('.hero-actions a[href="playground.html"]').innerText()).replace(/\s+/g, ' '), 'Learn tutorial ↗');
    assert.equal(await page.locator('.playground-invite a').getAttribute('href'), 'playground.html');
    assert.equal(await page.locator('#chips .chip').count(), 5);
    const selectedTabStyle = await page.locator('.ttab[aria-selected="true"]').evaluate(element => {
      const style = getComputedStyle(element);
      return { background: style.backgroundColor, weight: style.fontWeight };
    });
    const inactiveBackground = await page.locator('.ttab[aria-selected="false"]').first().evaluate(element => getComputedStyle(element).backgroundColor);
    assert.notEqual(selectedTabStyle.background, inactiveBackground);
    assert.equal(selectedTabStyle.weight, '700');
    const demoOrder = selector => page.locator(selector).evaluateAll(elements => elements.map(element => element.dataset.demo));
    assert.deepEqual(await demoOrder('.term-tabs > .ttab'), ['bug', 'redundant', 'code', 'dash', 'diff']);
    assert.deepEqual(await demoOrder('#chips .chip'), ['bug', 'redundant', 'code', 'dash', 'diff']);
    assert.deepEqual(await demoOrder('#extraTabs .ttab'), ['arrow', 'pdf', 'web']);
    assert.deepEqual(await demoOrder('#extraChips .chip'), ['arrow', 'pdf', 'web']);
    assert.deepEqual(await page.locator('.primary-features h3').allTextContents(), ['Find the bug', 'Redundant code', 'Explain code', 'Track agents', 'Git diff']);
    assert.deepEqual(await page.locator('.side-features h3').allTextContents(), ['Big arrow on screen', 'Cite PDFs & papers', 'Find on a site']);
    console.log('PASS: matching workflow order across tabs, shortcuts, and feature cards');
    await page.locator('#moreDemos').click();
    assert.equal(await page.locator('#extraChips .chip:visible').count(), 3);
    console.log('PASS: hero and demo playground links; organized command shortcuts');
    assert.equal(await page.locator('.side-features .feat:visible').count(), 0);
    await page.locator('.feature-more summary').press('Enter');
    assert.equal(await page.locator('.side-features .feat:visible').count(), 3);
    await page.waitForFunction(() => document.querySelector('.feature-more-label').textContent === 'Show less');
    await page.locator('.feature-more summary').press('Enter');
    assert.equal(await page.locator('.side-features .feat:visible').count(), 0);
    console.log('PASS: lightweight feature disclosure and keyboard expand/collapse');
    await page.locator('.ttab[data-demo="code"]').click();
    await page.locator('.tf-demo').waitFor();
    assert.equal(await page.locator('[data-tf-main-arrow]').count(), 4);
    assert.equal(await page.locator('.tf-flow-list>li').count(), 5);
    assert.deepEqual(await page.locator('.tf-flow-step>h4').allTextContents(), ['Your text prompt', 'Encode the prompt', 'Generate new tokens', 'Decode the result', 'Generated text']);
    assert.match(await page.locator('.tf-flow-start').innerText(), /START/);
    assert.match(await page.locator('.tf-flow-end').innerText(), /END/);
    assert.equal(await page.locator('.tf-node:visible').count(), 3);
    assert.equal(await page.locator('[data-tf-route]').count(), 0);
    await page.locator('.tf-inline-source[data-tf-select="6"]').click();
    assert.match(await page.locator('.tf-code').innerText(), /generate/);
    await page.locator('[data-tf-action="overview"]').click();
    await page.locator('.tf-internals summary').press('Enter');
    await page.locator('[data-tf-node="10"]').click();
    assert.match(await page.locator('.tf-code').innerText(), /lm_head/);
    await page.locator('[data-tf-action="overview"]').click();
    assert.equal(await page.locator('[data-tf-main-arrow]').count(), 4);
    await page.locator('.tf-setup summary').click();
    await page.locator('[data-tf-node="1"] .tf-number').click();
    assert.match(await page.locator('.tf-code').innerText(), /infer_framework_load_model/);
    await page.locator('[data-tf-action="overview"]').click();
    await page.locator('.tf-training summary').click();
    await page.locator('[data-tf-node="11"]').click();
    assert.match(await page.locator('.tf-source-path').innerText(), /trainer.py/);
    await page.locator('[data-tf-action="overview"]').click();
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 1100 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      const centers = await page.locator('[data-tf-main-arrow]').evaluateAll(elements => elements.map(element => {
        const box = element.getBoundingClientRect(); return box.left + box.width / 2;
      }));
      assert.equal(centers.length, 4);
      assert(Math.max(...centers) - Math.min(...centers) < 1, 'All main arrows must align on one vertical reading axis');
    }
    await page.locator('[data-tf-view="map"]').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-tf-route]').length === 9);
    assert.equal(await page.locator('[data-tf-all-connections]').isChecked(), false);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 1100 });
      await page.waitForFunction(() => Math.abs(document.querySelector('.tf-canvas').getBoundingClientRect().width - document.querySelector('.tf-wires').viewBox.baseVal.width) < 1);
      await checkSeparateRoutes(page);
    }
    await page.locator('[data-tf-all-connections]').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-tf-route]').length === 14);
    console.log('PASS: clear START-to-END reading guide, four main arrows, optional internals/setup/training, and nine-link component map');
    assert.equal(await page.locator('.tf-node').count(), 11);
    assert.equal(await page.locator('[data-tf-route-label]').count(), 14);
    for (const width of [1440, 1280, 390]) {
      await page.setViewportSize({ width, height: 1100 });
      await page.waitForFunction(() => {
        const canvas = document.querySelector('.tf-canvas'), wires = document.querySelector('.tf-wires');
        return Math.abs(canvas.getBoundingClientRect().width - wires.viewBox.baseVal.width) < 1;
      });
      const routes = await checkSeparateRoutes(page);
      const returns = routes.filter(route => ['9-10', '10-8'].includes(route.id));
      assert.notEqual(returns[0].points[1][1], returns[1].points[1][1], 'Model return paths require separate horizontal lanes');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    }
    await page.setViewportSize({ width: 1440, height: 1100 });
    console.log('PASS: separate connector lanes and target ports, no shared segments or overlapping labels, and non-joining crossings');
    const sourceCases = await page.evaluate(() => window.PageGuideTransformersData.nodes.map(node => ({
      id: node.id, file: node.excerpts[0].file, start: node.excerpts[0].start, end: node.excerpts[0].end,
      lines: node.excerpts[0].lines, url: node.excerpts[0].url
    })));
    for (const example of sourceCases) {
      if (await page.locator('.tf-source').count()) await page.locator('[data-tf-action="overview"]').click();
      await page.locator(`[data-tf-node="${example.id}"] .tf-number`).click();
      assert.equal(await page.locator('.tf-source').count(), 1);
      assert.match(await page.locator('.tf-source-path').innerText(), new RegExp(example.file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.equal(await page.locator('.tf-source-path').getAttribute('href'), example.url);
      assert.equal(await page.locator('.tf-line').first().getAttribute('data-line'), String(example.start));
      assert.equal(await page.locator('.tf-line').last().getAttribute('data-line'), String(example.end));
      const displayed = await page.locator('.tf-line code').evaluateAll(elements => elements.map(element => element.textContent.replace(/\u00a0/g, '')));
      assert.deepEqual(displayed, example.lines);
    }
    await page.locator('[data-tf-component]').selectOption('1');
    await page.locator('[data-tf-excerpt]').selectOption('1');
    assert.match(await page.locator('.tf-code').innerText(), /AutoModelForCausalLM/);
    await page.locator('.tf-connection[data-tf-select="2"]').click();
    assert.match(await page.locator('.tf-source-path').innerText(), /models\/auto\/auto_factory.py/);
    await page.locator('.tf-source').press('Escape');
    assert.equal(await page.locator('.tf-node').count(), 11);
    await page.locator('[data-tf-stage-filter="model"]').click();
    assert.equal(await page.locator('.tf-node').count(), 3);
    await page.waitForFunction(() => document.querySelectorAll('[data-tf-route]').length === 4);
    await checkSeparateRoutes(page);
    await page.locator('[data-tf-stage-filter="model"]').click();
    await page.locator('[data-tf-node="1"]').focus();
    await page.keyboard.press('Enter');
    assert.match(await page.locator('.tf-code').innerText(), /infer_framework_load_model/);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(await page.locator('.tf-source').isVisible(), true);
    await page.locator('.tf-source').press('0');
    assert.equal(await page.locator('.tf-node').count(), 11);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.locator('.ttab[data-demo="bug"]').click();
    assert.equal(await page.locator('.tf-demo').count(), 0);
    console.log('PASS: 11 Transformers components, 14 labeled routes, exact pinned code, source selectors, keyboard navigation, and mobile layout');
    await page.locator('.hero-actions a[href="playground.html"]').click();
    const frame = page.frameLocator('#tutorial-terminal');
    await frame.locator('#pgInput').waitFor();
    await page.waitForFunction(() => document.querySelector('#tutorial-terminal').contentDocument.querySelector('#pgTermOut').textContent.includes('hello-playground'));
    assert.equal(await page.locator('#answer-options').evaluate(element => element.disabled), true);
    assert.equal(await page.locator('#next-lesson').isDisabled(), true);
    assert.equal(await page.locator('#scenario-step').innerText(), 'STEP 1 OF 3');
    const guidanceBounds = await frame.locator('.pg-hints').boundingBox();
    const titleBounds = await frame.locator('.pg-topbar').boundingBox();
    assert(guidanceBounds.y + guidanceBounds.height <= titleBounds.y + 1, 'Guidance must sit above the dark title bar');
    assert.equal(await frame.locator('.pg-hints').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(255, 246, 234)');
    assert.equal(await frame.locator('.pg-suggests').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(232, 242, 252)');
    assert.equal(await frame.locator('#tutorial-terminal-skin').count(), 1);
    assert.equal(await frame.locator('link[href*="terminal-skin.css"]').count(), 0);
    assert.equal(await frame.locator('#pgInput').evaluate(element => getComputedStyle(element, '::placeholder').color), 'rgb(181, 191, 204)');
    assert.equal(await frame.locator('#pgInput').evaluate(element => getComputedStyle(element).fontSize), '14px');
    assert.equal(await frame.locator('.pg-sg').first().evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(255, 255, 255)');
    console.log('PASS: self-contained skin, cream guidance, readable prompt, and blue TRY bar with white buttons');

    async function launch(agent) {
      await page.waitForFunction(() => {
        const repo = document.querySelector('#lesson-count').textContent.split(' · ')[1];
        return document.querySelector('#tutorial-terminal').contentDocument.querySelector('#pgPs1').textContent.includes(repo);
      });
      await frame.locator('#pgInput').fill(agent);
      await frame.locator('#pgInput').press('Enter');
      await frame.locator('[data-aprompt]').waitFor();
      assert.equal(await frame.locator('.pg-suggests').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(232, 242, 252)');
    }
    async function runSuggested(count) {
      await frame.locator('[data-aprompt]').click();
      await frame.locator('#pgInput').press('Enter');
      await frame.locator('.pg-amd').nth(count - 1).waitFor();
    }
    async function inspectAnswer(index = 0) {
      await frame.locator('.pg-amd').nth(index).locator('.pg-cite').first().click();
      await frame.locator('#pgWs').waitFor({ state: 'visible' });
    }
    async function closeEvidence() {
      if (await frame.locator('.pg-ws-pane').count()) await frame.locator('#pgWs').press('Escape');
      await frame.locator('#pgWs').press('Escape');
      await frame.locator('#pgWs').waitFor({ state: 'hidden' });
    }
    await launch('codex');
    assert.match(await frame.locator('[data-aprompt]').innerText(), /^\$pg/);
    await runSuggested(1);
    await inspectAnswer();
    await frame.locator('.pg-ws-conn path').first().waitFor({ state: 'attached' });
    const firstNote = await frame.locator('.pg-ann.on').getAttribute('data-i');
    await frame.locator('#pgWs').press('Tab');
    assert.notEqual(await frame.locator('.pg-ann.on').getAttribute('data-i'), firstNote);
    await frame.locator('#pgWs').press('g');
    assert.equal(await frame.locator('.architecture-map').isVisible(), true);
    await frame.locator('#pgWs').press('Escape');
    await closeEvidence();
    assert.equal(await page.locator('#answer-options').evaluate(element => element.disabled), true);
    assert.equal(await page.locator('#scenario-step').innerText(), 'STEP 2 OF 3');
    await runSuggested(2);
    await frame.locator('.pg-amd').nth(1).locator('[data-tool="live"]').click();
    await frame.locator('.pg-snaps').waitFor();
    assert.match(await frame.locator('.pg-snaps').innerText(), /Hello, friend/);
    await page.waitForFunction(() => !document.querySelector('#answer-options').disabled);
    await closeEvidence();
    assert.equal(await page.locator('#scenario-step').innerText(), 'STEP 3 OF 3');
    await page.locator('#answer-options button').nth(0).click();
    assert.match(await page.locator('#question-status').innerText(), /completed/);
    await page.locator('#next-lesson').click();
    console.log('PASS: greeting explanation, citations, connectors, keyboard navigation, diagram, change and snapshots');

    await launch('claude');
    assert.equal(await page.locator('#scenario-number').innerText(), 'Scenario 2 of 3');
    assert.equal(await page.locator('#scenario-step').innerText(), 'STEP 1 OF 1');
    assert.match(await frame.locator('[data-aprompt]').innerText(), /^\/pg/);
    await runSuggested(1);
    await inspectAnswer();
    await closeEvidence();
    await page.waitForFunction(() => !document.querySelector('#answer-options').disabled);
    await page.locator('#answer-options button').nth(0).click();
    assert.equal(await page.locator('#next-lesson').isDisabled(), true);
    assert.match(await page.locator('#answer-feedback').innerText(), /lines 16 and 17/);
    await page.locator('#answer-options button').nth(1).click();
    await page.locator('#next-lesson').click();
    console.log('PASS: shipping bug, /pg prompt, evidence-gated question and corrective feedback');

    await launch('codex');
    await runSuggested(1);
    await inspectAnswer();
    await closeEvidence();
    await page.waitForFunction(() => !document.querySelector('#answer-options').disabled);
    await page.locator('#answer-options button').nth(2).click();
    await page.locator('#next-lesson').click();
    assert.equal(await page.locator('#finished').isVisible(), true);
    assert.equal(await page.locator('#completion-count').innerText(), '3 / 3 completed');
    await frame.locator('#pgReset').click();
    await page.waitForFunction(() => document.querySelector('#answer-options').disabled);
    assert.equal(await page.locator('#finished').isHidden(), true);
    assert.equal(await page.locator('#completion-count').innerText(), '2 / 3 completed');
    console.log('PASS: unnecessary code, completion flow, per-lesson reset');

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      assert.equal(await frame.locator('html').evaluate(element => element.scrollWidth > innerWidth), false);
      if (width === 390) {
        assert.equal(await frame.locator('#pgInput').evaluate(element => getComputedStyle(element).fontSize), '16px');
        assert((await frame.locator('#pgInput').boundingBox()).width > 240, 'Mobile command input must not be squeezed beside the path');
      }
    }
    await page.goto(`${url}/playground.html#shipping`);
    await page.waitForFunction(() => document.querySelector('#tutorial-terminal').contentDocument?.querySelector('#pgTermOut')?.textContent.includes('checkout-trace'));
    assert.match(await page.locator('#lesson-title').innerText(), /logic bug/);
    // Switching during a scripted response must not leak its output into another task.
    await frame.locator('#pgReset').click();
    await launch('claude');
    await frame.locator('[data-aprompt]').click();
    await frame.locator('#pgInput').press('Enter');
    await page.locator('[data-lesson="c1"]').click();
    await page.waitForTimeout(700);
    assert.match(await frame.locator('#pgTermOut').innerText(), /shirt-checkout/);
    assert.equal(await frame.locator('.pg-amd').count(), 0);
    console.log('PASS: changing lessons cancels pending responses without mixing output');
    await page.goto(url);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(await page.locator('.hero-actions a[href="playground.html"]').isVisible(), true);
    console.log('PASS: responsive site and terminal, lesson deep link');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.reload();
    const collapsedHeight = (await page.locator('.demo-controls').boundingBox()).height;
    await page.locator('#moreDemos').click();
    assert.equal(await page.locator('#extraTabs').evaluate(element => element.getAnimations().length > 0), true);
    await page.waitForFunction(() => document.querySelector('#extraTabs').getAnimations().length === 0);
    const coreTab = await page.locator('.term-tabs .ttab').first().boundingBox();
    const extraTab = await page.locator('#extraTabs .ttab').first().boundingBox();
    assert(Math.abs(coreTab.y - extraTab.y) < 1, 'Extra workflows must appear in the same bar');
    assert(Math.abs((await page.locator('.demo-controls').boundingBox()).height - collapsedHeight) < 1, 'Expanding workflows must not add a second tab row');
    await page.locator('#moreDemos').click();
    await page.waitForFunction(() => document.querySelector('#extraTabs').hidden);
    // Reverse a collapse while it is still running: the latest request must win.
    await page.locator('#moreDemos').click();
    await page.locator('#moreDemos').click();
    await page.locator('#moreDemos').click();
    await page.waitForTimeout(250);
    assert.equal(await page.locator('#moreDemos').getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('#extraTabs').isVisible(), true);
    await page.setViewportSize({ width: 390, height: 844 });
    const toggle = await page.locator('#moreDemos').boundingBox();
    assert(toggle.x >= 0 && toggle.x + toggle.width <= 390);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.locator('#moreDemos').press('Enter');
    assert.equal(await page.locator('#extraTabs').isHidden(), true);
    console.log('PASS: same-bar animated disclosure, rapid reversal, mobile rail and instant keyboard collapse');
    assert.deepEqual(errors, []);
    console.log('PASS: no browser JavaScript errors');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
