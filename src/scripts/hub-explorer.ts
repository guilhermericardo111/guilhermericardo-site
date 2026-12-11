// Search and filters for the Hub. Runs in the visitor's browser: no server involved.
// Everything is already in the page (so it works without JavaScript), the script only hides what does not match.
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function init(root: HTMLElement) {
  const items = [...root.querySelectorAll<HTMLElement>('[data-item]')];
  const controls = [...root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-filter]')];
  const eraButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-era]')];
  const countEl = root.querySelector<HTMLElement>('[data-count]');
  const emptyEl = root.querySelector<HTMLElement>('[data-empty]');
  const moreEl = root.querySelector<HTMLElement>('[data-more]');
  const titleEl = root.querySelector<HTMLElement>('[data-title]');
  const limit = Number(root.dataset.limit || 0);
  const noun = root.dataset.noun || 'resultados';
  const nounOne = root.dataset.nounOne || noun;
  const total = items.length;
  const state: Record<string, string> = { q: '', era: 'all' };
  let showAll = false;

  // restore filters from the address, so a search can be shared as a link
  const params = new URLSearchParams(location.search);
  for (const c of controls) { const v = params.get(c.dataset.filter!); if (v) { c.value = v; state[c.dataset.filter!] = v; } }
  if (params.get('era')) state.era = params.get('era')!;
  if (params.get('all')) showAll = true;

  const isActive = () => Object.entries(state).some(([k, v]) => v && !(k === 'era' && v === 'all')) || showAll;

  function matches(el: HTMLElement, skip?: string) {
    for (const [k, v] of Object.entries(state)) {
      if (!v || k === skip) continue;
      if (k === 'q') { if (!fold(el.dataset.q || '').includes(fold(v))) return false; continue; }
      if (k === 'era') {
        const s = el.dataset.status || '';
        if (v === 'current' && s !== 'active') return false;
        if (v === 'historical' && !(s === 'inactive' || s === 'closed' || s === 'ended')) return false;
        continue;
      }
      if (k === 'yearMin' || k === 'yearMax') {
        const y = Number(el.dataset.year || 0);
        if (!y) return false;
        if (k === 'yearMin' && y < Number(v)) return false;
        if (k === 'yearMax' && y > Number(v)) return false;
        continue;
      }
      if (k === 'orgstatus' && v === 'ended') { const s = el.dataset.orgstatus || ''; if (!(s === 'inactive' || s === 'closed')) return false; continue; }
      if (!(el.dataset[k] || '').split(' ').includes(v)) return false;
    }
    return true;
  }

  function apply() {
    const active = isActive();
    let shown = 0, matched = 0;
    for (const el of items) {
      const ok = matches(el);
      if (ok) matched++;
      const hiddenByLimit = !!limit && !active && Number(el.dataset.rank) >= limit;
      el.hidden = !ok || hiddenByLimit;
      if (!el.hidden) shown++;
    }
    // status counters follow the other filters (not the status filter itself, or choosing one would zero the others)
    root.querySelectorAll<HTMLElement>('[data-count-status]').forEach((b) => {
      b.textContent = String(items.filter((el) => el.dataset.status === b.dataset.countStatus && matches(el, 'status')).length);
    });
    // game options show how many organisations match the OTHER filters; options with none are disabled (no empty results)
    root.querySelectorAll<HTMLSelectElement>('select[data-counted]').forEach((sel) => {
      const key = sel.dataset.filter!;
      for (const opt of [...sel.options]) {
        if (!opt.value) continue;
        const n = items.filter((el) => (el.dataset[key] || '').split(' ').includes(opt.value) && matches(el, key)).length;
        opt.textContent = `${opt.dataset.label} (${n})`;
        opt.disabled = n === 0 && sel.value !== opt.value;
      }
    });
    if (countEl) countEl.textContent = active ? `${matched} ${matched === 1 ? nounOne : noun}` : limit ? `A mostrar ${shown} de ${total} ${noun}` : `${total} ${noun}`;
    if (emptyEl) emptyEl.hidden = matched !== 0;
    if (moreEl) moreEl.hidden = !limit || active;
    if (titleEl && titleEl.dataset.featured) titleEl.textContent = active ? titleEl.dataset.results! : titleEl.dataset.featured!;
    eraButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.era === state.era)));
    const out = new URLSearchParams();
    for (const [k, v] of Object.entries(state)) if (v && !(k === 'era' && v === 'all')) out.set(k, v);
    if (showAll) out.set('all', '1');
    history.replaceState(null, '', out.toString() ? `?${out}` : location.pathname);
  }

  controls.forEach((c) => c.addEventListener('input', () => { state[c.dataset.filter!] = c.value.trim(); apply(); }));
  eraButtons.forEach((b) => b.addEventListener('click', () => { state.era = b.dataset.era!; apply(); }));
  root.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => {
    for (const c of controls) c.value = '';
    for (const k of Object.keys(state)) state[k] = '';
    state.era = 'all'; showAll = false; apply();
  }));
  root.querySelector('[data-show-all]')?.addEventListener('click', (e) => { e.preventDefault(); showAll = true; apply(); });
  root.querySelectorAll<HTMLButtonElement>('[data-example]').forEach((b) => b.addEventListener('click', () => {
    for (const c of controls) c.value = '';
    for (const k of Object.keys(state)) state[k] = '';
    state.era = 'all'; showAll = false;
    for (const [k, v] of Object.entries(JSON.parse(b.dataset.example!) as Record<string, string>)) {
      state[k] = v;
      const c = controls.find((x) => x.dataset.filter === k); if (c) c.value = v;
    }
    apply();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  apply();
}

document.querySelectorAll<HTMLElement>('[data-explorer]').forEach(init);
