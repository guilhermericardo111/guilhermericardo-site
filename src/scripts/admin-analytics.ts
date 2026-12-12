// Painel privado: gráficos em SVG simples, sem bibliotecas.
type Row = Record<string, any>;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
let D: any, tab = 'overview', sortKey = 'opens', sortDir = -1, q = '', pick = '';
const nf = (n: number) => Math.round(n).toLocaleString('pt-PT');
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

function daysList(): string[] {
  const out: string[] = []; const d = new Date(D.from + 'T00:00:00Z');
  for (let i = 0; i < D.days; i++) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  return out;
}
function chart(series: { name: string; color: string; v: number[] }[], labels: string[]) {
  const W = 700, H = 200, P = 28, max = Math.max(1, ...series.flatMap((s) => s.v));
  const x = (i: number) => P + (labels.length < 2 ? 0 : (i * (W - P * 1.5)) / (labels.length - 1));
  const y = (v: number) => H - P - (v / max) * (H - P * 1.6);
  const lines = series.map((s) => `<polyline fill="none" stroke="${s.color}" stroke-width="2" points="${s.v.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${series.map((s) => s.name).join(', ')}"><text x="2" y="14" font-size="11" fill="#888">${nf(max)}</text><line x1="${P}" y1="${H - P}" x2="${W}" y2="${H - P}" stroke="#8886"/><text x="${P}" y="${H - 8}" font-size="11" fill="#888">${labels[0]}</text><text x="${W}" y="${H - 8}" font-size="11" text-anchor="end" fill="#888">${labels.at(-1)}</text>${lines}</svg><p class="note">${series.map((s) => `<span style="color:${s.color}">■</span> ${s.name}`).join(' &nbsp; ')}</p>`;
}
const byDay = (rows: Row[], key: string, labels: string[], f: (r: Row) => number = (r) => r[key]) => labels.map((l) => rows.filter((r) => r.day === l).reduce((a, r) => a + f(r), 0));

function overview() {
  const L = daysList(), views = byDay(D.hub, 'views', L), uniq = byDay(D.hub, 'uniques', L);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  return `<div class="cards"><div class="card"><b>${nf(D.hubTotal.views)}</b>visualizações (total)</div><div class="card"><b>${nf(sum(views))}</b>visualizações no período</div><div class="card"><b>${nf(sum(uniq))}</b>visitantes únicos (soma diária, estimativa)</div><div class="card"><b>${nf(sum(byDay(D.orgs, '', L, (r) => r.opens)))}</b>aberturas de organizações</div></div>
  <h2>Visualizações e visitantes por dia</h2>${chart([{ name: 'Visualizações', color: '#0a7', v: views }, { name: 'Únicos', color: '#c60', v: uniq }], L)}
  <p class="note">Recolha iniciada em ${D.hubTotal.since ?? '—'}. Os únicos são estimados por dia (não se somam entre dias como pessoas distintas). Não há dados retroativos.</p>`;
}
function site() {
  const L = daysList(), views = byDay(D.site, 'views', L), uniq = byDay(D.site, 'uniques', L);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const agg: Record<string, Row> = {};
  for (const r of D.pages) { const a = (agg[r.path] ??= { path: r.path, views: 0, uniques: 0 }); a.views += r.views; a.uniques += r.uniques; }
  let rows = Object.values(agg);
  if (q) rows = rows.filter((r) => r.path.toLowerCase().includes(q.toLowerCase()));
  const key = ['path', 'views', 'uniques'].includes(sortKey) ? sortKey : 'views';
  rows.sort((a, b) => (typeof a[key] === 'string' ? a[key].localeCompare(b[key]) : a[key] - b[key]) * sortDir);
  const tot = sum(rows.map((r) => r.views)) || 1;
  return `<div class="cards"><div class="card"><b>${nf(D.siteTotal.views)}</b>visualizações do site (total)</div><div class="card"><b>${nf(sum(views))}</b>visualizações no período</div><div class="card"><b>${nf(sum(uniq))}</b>visitantes únicos (soma diária, estimativa)</div><div class="card"><b>${nf(Object.keys(agg).length)}</b>páginas com visitas</div></div>
  <h2>Todo o site: visualizações e visitantes por dia</h2>${chart([{ name: 'Visualizações', color: '#0a7', v: views }, { name: 'Únicos', color: '#c60', v: uniq }], L)}
  <h2>Por página</h2><p><input id="q" type="search" placeholder="Procurar página (ex.: /pt/esports/)" value="${esc(q)}"></p>
  <table><thead><tr>${[['path', 'Página'], ['views', 'Visualizações'], ['uniques', 'Únicos'], ['pct', '% do total']].map(([k, n]) => `<th data-s="${k === 'pct' ? 'views' : k}">${n}${(k === 'pct' ? 'views' : k) === key ? (sortDir < 0 ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><td><a href="${esc(r.path)}" target="_blank" rel="noopener">${esc(r.path)}</a></td><td>${nf(r.views)}</td><td>${nf(r.uniques)}</td><td>${((r.views / tot) * 100).toFixed(1)}%</td></tr>`).join('') || '<tr><td>Sem dados ainda.</td></tr>'}</tbody></table>
  <p class="note">Recolha de todas as páginas iniciada em ${D.siteTotal.since ?? '—'} (o total do Hub, mais antigo, está na "Visão geral"). Os únicos são estimados por dia e não se somam entre dias como pessoas distintas. O painel privado não é medido. Não há dados retroativos.</p>`;
}
function orgs() {
  const agg: Record<string, Row> = {};
  for (const r of D.orgs) { const a = (agg[r.org] ??= { org: r.org, opens: 0, selects: 0, cards: 0, pages: 0, links: 0 }); for (const k of ['opens', 'selects', 'cards', 'pages', 'links']) a[k] += r[k]; }
  let rows = Object.values(agg).map((a) => ({ ...a, name: D.orgNames[a.org] ?? a.org, total: a.opens + a.selects + a.cards + a.pages }));
  const tot = rows.reduce((s, r) => s + r.total, 0) || 1;
  rows.forEach((r) => (r.pct = (r.total / tot) * 100));
  if (q) rows = rows.filter((r) => (r.name + r.org).toLowerCase().includes(q.toLowerCase()));
  rows.sort((a, b) => (typeof a[sortKey] === 'string' ? a[sortKey].localeCompare(b[sortKey]) : a[sortKey] - b[sortKey]) * sortDir);
  const cols = [['name', 'Organização'], ['opens', 'Aberturas'], ['selects', 'Seleções'], ['cards', 'Cliques no cartão'], ['pages', 'Páginas vistas'], ['links', 'Cliques em redes'], ['total', 'Total'], ['pct', '% do total']];
  const hide = (k: string) => ['selects', 'cards', 'pages'].includes(k) && !D.orgs.some((r: Row) => r[k] > 0);
  const vis = cols.filter(([k]) => !hide(k));
  const L = daysList(), sel = pick ? D.orgs.filter((r: Row) => r.org === pick) : [];
  return `<p><input id="q" type="search" placeholder="Procurar organização" value="${esc(q)}"></p>
  <table><thead><tr>${vis.map(([k, n]) => `<th data-s="${k}">${n}${sortKey === k ? (sortDir < 0 ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr data-org="${esc(r.org)}">${vis.map(([k]) => `<td>${k === 'name' ? `<a href="#" data-pick="${esc(r.org)}">${esc(r.name)}</a>` : k === 'pct' ? r.pct.toFixed(1) + '%' : nf(r[k])}</td>`).join('')}</tr>`).join('') || '<tr><td>Sem dados ainda.</td></tr>'}</tbody></table>
  <p class="note">${[['selects', 'seleções no dropdown'], ['cards', 'cliques no cartão'], ['pages', 'páginas de organização']].filter(([k]) => hide(k)).map(([, n]) => n).join(', ') || 'Todos os eventos têm dados.'}${cols.some(([k]) => hide(k)) ? ' — colunas ocultas: ainda não existem estes elementos no site, por isso não há dados.' : ''}</p>
  ${pick ? `<h2>Evolução: ${esc(D.orgNames[pick] ?? pick)}</h2>${chart([{ name: 'Aberturas', color: '#0a7', v: byDay(sel, 'opens', L) }, { name: 'Cliques em redes', color: '#c60', v: byDay(sel, 'links', L) }], L)}` : '<p class="note">Clica numa organização para ver a evolução diária.</p>'}`;
}
function content() {
  const agg: Record<string, Row> = {};
  for (const r of D.content) { const a = (agg[r.id] ??= { id: r.id, views: 0, uniques: 0, time_sum: 0, time_n: 0, s25: 0, s50: 0, s75: 0, s100: 0 }); for (const k of Object.keys(a)) if (k !== 'id') a[k] += r[k]; }
  const cats: Record<string, { v: number; u: number; n: number }> = {};
  for (const id of Object.keys(D.contentMeta)) { const c = D.contentMeta[id].category; const a = agg[id]; (cats[c] ??= { v: 0, u: 0, n: 0 }); cats[c].n++; cats[c].v += a?.views ?? 0; cats[c].u += a?.uniques ?? 0; }
  const L = daysList(), p = (a: Row, k: string) => (a.views ? Math.round((a[k] / a.views) * 100) + '%' : '—');
  const detail = pick && D.contentMeta[pick] ? (() => { const a = agg[pick] ?? { views: 0, uniques: 0, time_sum: 0, time_n: 0, s25: 0, s50: 0, s75: 0, s100: 0 }; const refs = D.refs.filter((r: Row) => r.id === pick); const sel = D.content.filter((r: Row) => r.id === pick);
    return `<h2>${esc(D.contentMeta[pick].title)}</h2>${chart([{ name: 'Visualizações', color: '#0a7', v: byDay(sel, 'views', L) }, { name: 'Únicos', color: '#c60', v: byDay(sel, 'uniques', L) }], L)}
    <p>Tempo médio de leitura: <b>${a.time_n ? Math.round(a.time_sum / a.time_n) + ' s' : '—'}</b> · scroll 25%: ${p(a, 's25')} · 50%: ${p(a, 's50')} · 75%: ${p(a, 's75')} · 100%: ${p(a, 's100')}</p>
    <table><thead><tr><th>Origem</th><th>Visualizações</th></tr></thead><tbody>${refs.map((r: Row) => `<tr><td>${esc(r.ref)}</td><td>${nf(r.views)}</td></tr>`).join('') || '<tr><td>Sem dados.</td></tr>'}</tbody></table>`; })() : '<p class="note">Clica num artigo para ver o detalhe.</p>';
  return `<h2>Por categoria</h2><table><thead><tr><th>Categoria</th><th>Páginas</th><th>Visualizações</th><th>Únicos</th></tr></thead><tbody>${Object.entries(cats).map(([c, a]) => `<tr><td>${c}</td><td>${a.n}</td><td>${nf(a.v)}</td><td>${nf(a.u)}</td></tr>`).join('')}</tbody></table>
  <h2>Páginas</h2><table><thead><tr><th>Título</th><th>Categoria</th><th>Visualizações</th><th>Únicos</th><th>Tempo médio</th></tr></thead><tbody>${Object.entries(D.contentMeta).map(([id, m]: [string, any]) => { const a = agg[id] ?? { views: 0, uniques: 0, time_sum: 0, time_n: 0 }; return `<tr><td><a href="#" data-pick="${esc(id)}">${esc(m.title)}</a></td><td>${m.category}/${m.section}</td><td>${nf(a.views)}</td><td>${nf(a.uniques)}</td><td>${a.time_n ? Math.round(a.time_sum / a.time_n) + ' s' : '—'}</td></tr>`; }).join('')}</tbody></table>${detail}
  <p class="note">Esports = artigos de Esports; economia = investigação e projetos de Economia. Os visitantes únicos são estimados por dia.</p>`;
}
function render() {
  $('#view').innerHTML = tab === 'site' ? site() : tab === 'orgs' ? orgs() : tab === 'content' ? content() : overview();
  document.querySelectorAll<HTMLElement>('#tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
  const qi = document.querySelector<HTMLInputElement>('#q');
  qi?.addEventListener('input', () => { q = qi.value; const pos = qi.selectionStart; render(); const n = document.querySelector<HTMLInputElement>('#q')!; n.focus(); n.setSelectionRange(pos, pos); });
}
async function load() {
  const r = await fetch(`/api/admin/data?days=${$<HTMLSelectElement>('#days').value}`, { credentials: 'same-origin' });
  if (r.status === 401) { $('#app').hidden = true; $('#login').hidden = false; return; }
  if (!r.ok) { $('#msg').textContent = r.status === 503 ? 'A base de dados (D1) ainda não está ligada a este site.' : 'Não foi possível carregar os dados.'; return; }
  D = await r.json(); $('#login').hidden = true; $('#app').hidden = false; $('#msg').textContent = ''; render();
}
$('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $<HTMLInputElement>('#pw').value }) });
  if (r.ok) { $<HTMLInputElement>('#pw').value = ''; $('#err').textContent = ''; load(); } else $('#err').textContent = 'Palavra-passe incorreta.';
});
$('#out').addEventListener('click', async () => { await fetch('/api/admin/logout', { method: 'POST' }); D = null; $('#app').hidden = true; $('#login').hidden = false; });
$('#days').addEventListener('change', load);
$('#tabs').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]'); if (b) { tab = b.dataset.tab!; pick = ''; q = ''; sortKey = tab === 'orgs' ? 'opens' : 'views'; sortDir = -1; render(); } });
$('#view').addEventListener('click', (e) => {
  const t = e.target as HTMLElement, th = t.closest<HTMLElement>('th[data-s]'), a = t.closest<HTMLElement>('[data-pick]');
  if (th) { const k = th.dataset.s!; sortDir = sortKey === k ? -sortDir : -1; sortKey = k; render(); }
  if (a) { e.preventDefault(); pick = a.dataset.pick!; render(); }
});
load();
