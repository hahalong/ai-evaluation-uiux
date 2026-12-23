// NODE_PATH=<Playwright node_modules> [CHROME_BIN=...] node tests/module-labels-browser.cjs
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

async function verify(browser, entry, width) {
  const page = await browser.newPage({ viewport: { width, height: 960 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(pathToFileURL("dist/" + entry).href);
  page.setDefaultTimeout(3500);
  const click = sel => page.locator(sel).first().click();
  const label = sel => page.locator(sel).first().getAttribute("data-module-label");
  const count = () => page.locator("[data-module-label]").count();
  const mode = "#module-mode";
  const title = ".page-title";
  assert.equal(await count(), 0);
  await page.locator(mode).press("Space");
  assert.match(await label(title), /主责 P12/);
  assert.match(await label("#ov-new-task"), /FR-P02-04/);
  if (width < 800) await click("#btn-mobile-nav");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="specialists"]');
  await click('[data-spec-group="p05"]');
  assert.match(await label(title), /主责 P05.*协作 P02 \/ P06.*FR-P05-01、FR-P05-02/);
  assert.match(await label(".alert-info"), /FR-P05-01$/);
  const save = "#ext-p05-obs-save";
  assert.match(await label(save), /P15.*FR-P05-02/);
  await page.locator(save).focus();
  await page.locator("#module-hint").waitFor({state:"visible"});
  assert.match(await page.locator("#module-hint").innerText(), /可观测范围声明/);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#module-hint").isVisible(), false);
  await click('[data-ext-toggle-obs="0"]');
  assert.equal(await page.locator('[data-ext-toggle-obs="0"]').textContent(), "恢复可用");
  await click("#module-expand");
  assert.ok(await page.locator(save).evaluate(b => getComputedStyle(b,"::after").content.includes("FR-P05-02")));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await click(mode);
  assert.equal(await count(), 0);
  assert.equal(await page.locator('[data-ext-toggle-obs="0"]').textContent(), "恢复可用");
  await click(mode);
  await click('[data-ext-state="denied"]');
  assert.equal(await page.locator(save).count(), 0);
  assert.match(await label(title), /FR-P05-02/);
  await click('[data-ext-state="normal"]');
  await click('[data-spec-sub="P05-UI-04"]');
  assert.match(await label("[data-ext-sum-to-p07]"), /P07.*FR-P05-05/);
  await click('[data-spec-sub="P05-UI-05"]');
  assert.match(await label(title), /FR-P05-06/);
  if (width < 800) await click("#btn-mobile-nav");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  assert.match(await label("#btn-new-formal"), /主责 P02.*FR-P02-04/);
  const search = page.locator("#task-filter-q");
  await search.fill("TASK");
  await click(mode);
  assert.equal(await search.inputValue(), "TASK");
  await click(mode);
  assert.equal(await search.inputValue(), "TASK");
  await click('[data-eval-tab="human_eval"]');
  await click("#btn-new-hb");
  assert.match(await label("#modal-card h3"), /FR-P07-01/);
  await click("#m-close");
  await click('[data-eval-tab="tasks"]');
  await page.locator("#role-select").selectOption("reviewer");
  assert.equal(await page.locator("#btn-new-formal").isDisabled(), true);
  assert.match(await label("#btn-new-formal"), /FR-P02-04/);
  await page.locator("#role-select").selectOption("eval_owner");
  await click("#btn-new-formal");
  assert.match(await label(title), /FR-P02-03/);
  assert.match(await label('[data-goto-step="6"]'), /FR-P08-01/);
  await page.reload();
  await click(mode);
  if (width >= 800) {
    await click("#btn-nav-roadmap");
    const refs = await page.evaluate(() => window.AI_EVAL_ALL_89.map(p => [p.ref,p.reqRef.split("/")[0]]));
    assert.equal(refs.length, 89);
    for (const [ref, req] of refs) {
      const link = '[data-rm-open="' + ref + '"]';
      assert.ok((await label(link)).includes(req), ref);
      await page.locator(link).first().evaluate(b => b.click());
      const check = await page.evaluate(() => ({
        labels: [...document.querySelectorAll(".breadcrumb,.page-title")].map(e => e.dataset.moduleLabel).join(" "),
        broken: [...document.querySelectorAll("[data-module-label]")].some(e => e.getAttribute("aria-description").includes("undefined")),
        overflow: document.documentElement.scrollWidth > innerWidth,
      }));
      assert.ok(check.labels.includes(req), ref + " " + check.labels);
      assert.equal(check.broken, false, ref);
      assert.equal(check.overflow, false, ref);
      await page.locator("#btn-nav-roadmap").evaluate(b => b.click());
    }
  }
  await page.reload();
  assert.equal(await count(), 0);
  assert.deepEqual(errors, []);
  console.log(entry, width, "passed", width >= 800 ? "including 89 roadmap entries" : "");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  try {
    await verify(browser, "index.html", 1440);
    await verify(browser, "aiev94-v1.4/index.html", 390);
  } finally { await browser.close(); }
})();
