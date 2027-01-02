// Read-only review layer. No task state, DOM replacement, persistence or network calls.
(function () {
  "use strict";
  const { modules, titles, describe, pages, steps, tabs } = window.ModuleMap;
  const main = document.getElementById("main-content");
  const mode = document.getElementById("module-mode");
  const expand = document.getElementById("module-expand");
  const roadmapTargets = new WeakMap();
  const originalDescriptions = new WeakMap();
  const tooltip = document.createElement("div");
  tooltip.id = "module-hint";
  tooltip.hidden = true;
  tooltip.setAttribute("aria-hidden", "true");
  document.body.append(tooltip);

  // Match stable action IDs, not translated or user-entered content.
  const actions = [
    ["[data-ext-sum-idx]", "FR-P05-05", "P01 P06"],
    ["[data-ext-p10-handoff],[data-ext-p10-sync]", "FR-P10-03", "P12"],
    ["[data-ext-p10-verify]", "FR-P10-04", "P02 P11"],
    ["[data-ext-p12-handoff]", "FR-P12-03", "P02"],
    ["[data-ext-cand-adopt],[data-ext-cand-reval],#ext-p12-adopt-gen", "FR-P12-02", "P01"],
    ["#btn-new-template,[data-template]", "FR-P04-01", "P01"],
    ["#btn-add-member,#btn-new-caseset,#empty-add-member,[data-open-member]", "FR-P01-01/05", "P02"],
    ["#btn-new-metric,[data-approve-metric]", "FR-P06-02", "P01"],
    ["#btn-env-probe,#btn-new-executor", "FR-P02-02", "P15"],
    ["#btn-reg-price-ver", "FR-P14-01", "P02"],
    ["#btn-test-lark-gw", "FR-P12-03", "P15"],
    ["#ov-jump-cases,#batch,#empty-batch-import,#btn-start-batch-import,[id^=btn-bi-],[id^=btn-open-ds-import],#btn-aa-goto-program-import", "FR-P01-02", "P12"],
    ["#send,#m-st-trial", "FR-P01-03", "P02"],
    ["#sign,#publish,[id^=dsSign],#btn-open-cs-confirm,[data-confirm-suite],#m-st-pub,#m-st-biz,#m-st-tech", "FR-P01-04", "P13 P15"],
    ["#btn-create-cs-rev,[data-history],[data-impact],[data-upgrade-deps]", "FR-P01-05", "P02"],
    ["#btn-new-suite,#m-ns-save,[data-use-suite],[data-pick-suite],#btn-step2-pick-suite", "FR-P01-06", "P02 P06"],
    ["#editData,#btn-step2-fill-asset", "FR-P01-01", "P02"],
    ["#ov-jump-objects,#btn-add-object,[data-obj-versions],[data-ov-approve],[data-ov-toggle],[data-ov-confirm],[id^=versionOBJ]", "FR-P02-01", "P13"],
    ["[data-verify-obj],[id^=verifyOBJ],#m-ov-run,#jump-source,#jump-adapter", "FR-P02-02", "P15"],
    ["#ov-new-task,#ov-go-explore,#ov-jump-tasks,#btn-new-explore,#btn-back-task-list,#btn-wiz-save,#btn-wiz-done,#btn-new-plan-rev,[data-clone-task],[data-delete-task],[id^=taskOBJ],#m-ov-start-task,[data-set-tier],#btn-manual-assemble", "FR-P02-04", "P01 P13"],
    ["#btn-run-trial,#reuse-material", "FR-P02-05", "P06 P14"],
    ["#btn-confirm-biz,#btn-confirm-tech,#confirmQA,#btn-freeze-plan", "FR-P02-06", "P13 P15"],
    ["#btn-start-run,#btn-pause-run,#btn-resume-run,#btn-retry-attempt,#btn-cancel-run,#btn-finish-run", "FR-P02-07", "P14 P15"],
    ["#ov-jump-imports,#btn-sim-import,#newRecord,[data-verify-import],[data-supersede-import],#btn-go-import-for-task", "FR-P02-08", "P06 P08"],
    ["#ext-p05-obs-save", "FR-P05-02", "P02 P06 P15"],
    ["[data-ext-toggle-obs]", "FR-P05-02", "P02"],
    ["[data-ext-sum-to-p07]", "FR-P05-05", "P07"],
    ["#batch-score,#btn-new-scorer", "FR-P06-01", "P02 P07"],
    ["[data-go-calib],#calibrate,#debug", "FR-P06-03", "P01"],
    ["[data-ext-rescore-job],#rescore-summary-card .card-title", "FR-P06-04", "P02 P08"],
    ["#btn-new-hb,#ov-jump-human,#btn-goto-special-p07,#btn-go-manual-todo,[data-ext-jump-p07]", "FR-P07-01", "P02 P06"],
    ["[data-hb-key][id^=rate]", "FR-P07-02", "P02"],
    ["[data-hb-key][id^=arb]", "FR-P07-03", "P13"],
    ["[data-spot-ok],[data-spot-reject]", "FR-P07-04", "P13"],
    ["[data-lock-hb],[id^=lockHB]", "FR-P07-06", "P08"],
    ["#snapshot-export,#btn-delivery-sim", "FR-P08-04", "P13 P15"],
    ["[data-view-evidence]", "FR-P08-05", "P02"],
    ["#btn-save-acceptance", "FR-P08-06", "P13 P15"],
    ["#btn-goto-ci-gate", "FR-P08-07", "P15"],
    ["[data-mark-baseline],[data-ext-approve-bl]", "FR-P09-04", "P08"],
    ["[data-ext-to-diag],[data-diag-evidence]", "FR-P10-02", "P08"],
    ["[data-recycle-sample],[data-recycle-from-run],[data-ext-push-p01]", "FR-P10-04", "P01 P11"],
    ["#btn-step1-ai-apply,[data-rec-suite]", "FR-P12-01", "P01 P02"],
    ["[id^=btn-inline-ai-],#empty-ai-draft,#generate,#saveAccept", "FR-P12-02", "P01"],
    ["[data-lark-key]", "FR-P12-03", "P02"],
    ["[data-ask-ai]", "FR-P12-04", "P01 P02"],
    ["[data-toggle-bind]", "FR-P13-06", "P02 P15"],
    ["#check-usage", "FR-P14-01", "P02"], ["#check-limit", "FR-P14-03", "P02"],
    ["#check-bill", "FR-P14-04", "P02"],
    ["#ops-env,#jump-env,[data-release-lease],[data-probe-node]", "FR-P15-03", "P02 P04"],
    ["#ops-attempt,#btn-goto-reconcile,[data-resolve-rec]", "FR-P15-06", "P02"],
  ].map(([selector, req, peers]) => [selector, describe(req, peers)]);

  function target(el) {
    if (!el) return;
    const d = el.dataset;
    const ref = d.rmOpen || d.extJump || d.extP03Dest || d.specSub || d.p12Sub || d.qualitySub || d.adminSub;
    if (ref) return pages.get(ref);
    if (d.gotoStep || d.nextStep || d.openStep) return steps[d.gotoStep || d.nextStep || d.openStep];
    for (const key of Object.keys(tabs)) {
      if (d[key]) return tabs[key][d[key]];
    }
  }

  function currentPage() {
    const ext = main.querySelector("[data-ext-page]");
    if (ext) return pages.get(ext.dataset.extPage);
    if (main.querySelector("#rm-mod")) return null; // Index controls have no business FR.
    if (main.querySelector("#btn-bi-next,#btn-bi-finish")) return describe("FR-P01-02", "P12");
    return target(main.querySelector(".step-item.active[data-goto-step],.active:is([data-human-sub],[data-runs-sub],[data-asset-sub],[data-admin-sub],[data-quality-sub])"))
      || target(main.querySelector(".module-tab.active"))
      || target(main.querySelector(".page-header"))
      || describe("FR-P13-04", "P02");
  }

  function action(el, context) {
    const req = el.dataset.actionFr;
    if (req) return describe(req, req.startsWith("FR-P12-") ? undefined : "P12");
    if (el.id === "btn-new-formal") {
      return describe("FR-P02-04", main.querySelector("[data-spec-group]") ? context.owner : "P01 P13");
    }
    if (el.dataset.qualityTab === "specialists" || el.dataset.evalTab === "specialists") {
      return target(main.querySelector(".active[data-spec-group]")) || tabs.specGroup.p03;
    }
    return target(el) || actions.find(([selector]) => el.matches(selector))?.[1];
  }

  const name = id => id + " " + modules[id];
  function mark(el, item, inherited = false) {
    if (!el || !item) return;
    const { owner, peers, ids } = item;
    const roles = (inherited ? "随区 · " : "") + "主责 " + owner + "  ·  协作 " + peers.join(" / ");
    const info = ["主责  " + name(owner), "协作  " + peers.map(name).join("、"),
      ...ids.map(id => id + "  " + titles[owner][Number(id.slice(-2)) - 1])];
    if (inherited) info.push("沿用所在功能区的需求，未单独映射此按钮");
    if (!originalDescriptions.has(el)) originalDescriptions.set(el, el.getAttribute("aria-description"));
    el.dataset.moduleLabel = roles + "  ·  " + ids.join("、");
    el.dataset.moduleExpanded = roles + "\n" + ids.join("、");
    el.dataset.moduleShort = owner + (inherited ? " · 随区" : "");
    el.setAttribute("aria-description", info.join("\n"));
  }

  const heading = ".card-title,.fieldset-title,.kpi-label,.ext-meta strong,h2,h3,.modal-title,[data-fr]";
  const skip = ".icon-btn,.state-pill,[data-close],#review-close,#m-close,#m-cancel,[data-ext-reset-state],#btn-rm-toggle-scope";
  function annotate(root, context) {
    const sections = new Map();
    root.querySelectorAll(heading).forEach(el => {
      const item = el.dataset.fr ? describe(el.dataset.fr) : action(el, context) || context;
      mark(el, item);
      const card = el.closest(".card,.fieldset-box,.kpi-card");
      if (card && !sections.has(card)) sections.set(card, item);
    });
    root.querySelectorAll("button").forEach(el => {
      if (el.matches(skip)) return;
      const item = action(el, context);
      mark(el, item || sections.get(el.closest(".card,.fieldset-box")) || context, !item);
    });
  }

  function refresh() {
    hideHint();
    const current = currentPage();
    mark(document.getElementById("btn-notifs"), tabs.ovTab.summary);
    mark(document.getElementById("btn-ai-toggle"), describe("FR-P12-04", "P01 P02"));
    const title = main.querySelector(".page-title");
    mark(title, current);
    const source = roadmapTargets.get(title);
    if (source && source.ref !== current?.ref && current?.ids[0] !== "FR-P13-04") {
      mark(main.querySelector(".breadcrumb"), source);
    }
    annotate(main, current);
    if (current?.ref === "P05-UI-01") {
      const card = main.querySelector("#ext-p05-obs-save")?.closest(".card");
      if (card) {
        mark(card.querySelector(".alert-info"), describe("FR-P05-01", "P02"));
        mark(card.querySelector(".card-title"), describe("FR-P05-02", "P02 P06"));
        card.querySelectorAll("tbody tr td:first-child strong").forEach(el =>
          mark(el, describe("FR-P05-02", "P02")));
      }
    }
    annotate(document.getElementById("ai-sidebar"), describe("FR-P12-04", "P01 P02"));
    annotate(document.getElementById("notif-panel"), tabs.ovTab.summary);
    const modal = document.getElementById("modal-card");
    if (modal.childElementCount) annotate(modal, modalOrigin || current);
  }

  // A fresh view gets fresh nodes. Preserve input values, listeners, focus and disabled reasons.
  const observer = new MutationObserver(refresh);
  let modalOrigin;
  function rememberOrigin(event) {
    const button = event.target.closest("button");
    if (button && !button.closest("#modal-root,.module-tools")) modalOrigin = action(button, currentPage());
  }
  function hideHint() { tooltip.hidden = true; }
  function showHint(event) {
    const el = event.target.closest("[data-module-label]");
    if (!el) return hideHint();
    tooltip.textContent = el.getAttribute("aria-description");
    tooltip.hidden = false;
    const rect = el.getBoundingClientRect();
    const x = Math.min(rect.left, innerWidth - tooltip.offsetWidth - 10);
    const y = rect.bottom + tooltip.offsetHeight + 8 < innerHeight ? rect.bottom + 6 : rect.top - tooltip.offsetHeight - 6;
    tooltip.style.left = Math.max(8, x) + "px";
    tooltip.style.top = Math.max(8, y) + "px";
  }
  function escapeHint(e) { if (e.key === "Escape") hideHint(); }
  const events = { click: rememberOrigin, pointerover: showHint, pointerout: hideHint,
    focusin: showHint, focusout: hideHint, scroll: hideHint, keydown: escapeHint };
  function setExpanded(value) {
    expand.setAttribute("aria-pressed", String(value));
    expand.textContent = value ? "收起按钮标注" : "展开按钮标注";
    document.body.classList.toggle("module-expanded", value);
  }
  expand.addEventListener("click", () => setExpanded(!document.body.classList.contains("module-expanded")));
  mode.addEventListener("click", () => {
    const enabled = mode.getAttribute("aria-checked") !== "true";
    mode.setAttribute("aria-checked", String(enabled));
    expand.hidden = !enabled;
    for (const [type, fn] of Object.entries(events)) {
      if (enabled) document.addEventListener(type, fn, true);
      else document.removeEventListener(type, fn, true);
    }
    if (enabled) {
      for (const id of ["main-content", "modal-card", "ai-sidebar", "notif-panel"]) {
        observer.observe(document.getElementById(id), { childList: true, subtree: true });
      }
      refresh();
    } else {
      observer.disconnect();
      hideHint();
      setExpanded(false);
      modalOrigin = null;
      document.querySelectorAll("[data-module-label]").forEach(el => {
        delete el.dataset.moduleLabel;
        delete el.dataset.moduleShort;
        delete el.dataset.moduleExpanded;
        const saved = originalDescriptions.get(el);
        if (saved === null) el.removeAttribute("aria-description");
        else el.setAttribute("aria-description", saved);
        originalDescriptions.delete(el);
      });
    }
  });
  window.ModuleLabels = {
    locate(ref) {
      const title = main.querySelector(".page-title");
      if (title) roadmapTargets.set(title, pages.get(ref));
    },
  };
})();
