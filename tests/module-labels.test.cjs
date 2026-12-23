const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const dist = path.join(__dirname, "..", "dist");
const read = file => fs.readFileSync(path.join(dist, "aiev94-v1.4", file), "utf8");
const ctx = { window: {} };
for (const file of ["roadmap-data.js", "module-map.js"]) vm.runInNewContext(read(file), ctx);
const { modules, titles, steps, tabs, pages, describe } = ctx.window.ModuleMap;

test("Both current entries load the review layer in order, initially off", () => {
  for (const file of ["index.html", "aiev94-v1.4/index.html"]) {
    const html = fs.readFileSync(path.join(dist, file), "utf8");
    assert.match(html, /id="module-mode" role="switch" aria-checked="false"/);
    assert.match(html, /roadmap-data\.js[\s\S]*module-map\.js[\s\S]*module-labels\.js/);
    for (const [, src] of html.matchAll(/(?:href|src)="([^"]*module-(?:map|labels)\.(?:js|css))"/g)) {
      assert.ok(fs.existsSync(path.resolve(dist, path.dirname(file), src)));
    }
  }
  assert.doesNotMatch(fs.readFileSync(path.join(dist, "r11-legacy.html"), "utf8"), /module-mode/);
});

test("All roadmap, tab, wizard and direct action mappings reference defined FRs and other modules", () => {
  const controls = read("module-labels.js") + read("app.js");
  const mapped = [...controls.matchAll(/"(FR-P\d\d-\d\d(?:\/\d\d)*)"(?:, "(P\d\d(?: P\d\d)*)")?/g)]
    .map(([,req, peers]) => describe(req, peers));
  assert.equal(pages.size, 89);
  assert.equal(Object.keys(modules).length, 15);
  assert.equal(Object.values(titles).flat().length, 88);
  assert.ok(mapped.length > 40);
  for (const item of [...pages.values(), ...Object.values(tabs).flatMap(Object.values), ...steps.slice(1), ...mapped]) {
    const {owner, peers, ids} = item;
    assert.ok(modules[owner] && peers.length && ids.length);
    for (const peer of peers) assert.ok(modules[peer] && owner !== peer, peer);
    for (const id of ids) {
      assert.equal(id.slice(3,6), owner);
      assert.ok(titles[owner][Number(id.slice(-2))-1], id);
    }
  }
});

test("Shared workspaces retain the functional owner and multi-requirement references", () => {
  assert.equal(pages.get("P01-UI-06").owner, "P12");
  assert.equal(pages.get("P01-UI-07").owner, "P04");
  assert.equal(pages.get("P05-UI-01").ids.join(","), "FR-P05-01,FR-P05-02");
  assert.equal(pages.get("P05-UI-04").ids[0], "FR-P05-05");
  assert.equal(steps[6].owner, "P08");
  assert.equal(tabs.assetCat.objects.owner, "P02");
  assert.equal(tabs.assetSub.judge.owner, "P06");
});
