// Reading controls: filter reference entries and reveal direct links inside collapsed sections.
(() => {
  const controls = [...document.querySelectorAll('[data-reference-search]')];
  const apply = input => {
    const group = input.dataset.referenceSearch;
    const query = input.value.trim().toLocaleLowerCase();
    const items = [...document.querySelectorAll(`[data-reference-group="${group}"]`)];
    let visible = 0;
    for (const item of items) {
      item.hidden = !item.textContent.toLocaleLowerCase().includes(query);
      if (!item.hidden) visible++;
    }
    document.querySelector(`[data-reference-count="${group}"]`).textContent = `${visible} / ${items.length} 项`;
  };
  for (const input of controls) input.addEventListener('input', () => apply(input));
  for (const reset of document.querySelectorAll('[data-reference-reset]')) {
    reset.addEventListener('click', () => {
      const input = controls.find(x => x.dataset.referenceSearch === reset.dataset.referenceReset);
      input.value = ''; apply(input); input.focus();
    });
  }
  function revealHash() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target) return;
    const group = target.closest('[data-reference-group]')?.dataset.referenceGroup;
    if (group) {
      const input = controls.find(x => x.dataset.referenceSearch === group);
      if (input && input.value) { input.value = ''; apply(input); }
    }
    for (let node = target; node; node = node.parentElement) {
      if (node.tagName === 'DETAILS') node.open = true;
      if (node.hasAttribute('data-reference-group')) node.hidden = false;
    }
    target.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange', revealHash);
  revealHash();
})();
