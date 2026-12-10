// Painel privado das sugestões: lista, muda o estado e prepara o texto para colar no chat do Claude.
type Row = { id: number; created_at: string; status: string; data: any; contributor: string | null; consent: number; note: string | null };
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const STATE: Record<string, string> = { nova: 'Novas', aceite: 'Aceites', recusada: 'Recusadas', aplicada: 'Aplicadas', todas: 'Todas' };
const STATUS: Record<string, string> = { active: 'Ativa', inactive: 'Inativa', closed: 'Encerrada' };
let tab = 'nova', rows: Row[] = [], counts: Record<string, number> = {};

const link = (u: string) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>`;
function fields(d: any) {
  const f: [string, string][] = [];
  if (d.foundedYear) f.push(['Ano de fundação', String(d.foundedYear)]);
  if (d.decades?.length) f.push(['Décadas ativas', d.decades.join(', ')]);
  if (d.status) f.push(['Estado', STATUS[d.status] + (d.closedEvidence ? ` — prova: ${d.closedEvidence}` : '')]);
  if (d.mainGame) f.push(['Jogo principal', d.mainGame]);
  if (d.games?.length) f.push(['Outros jogos', d.games.join(', ')]);
  return f;
}
function forClaude(r: Row) {
  const d = r.data, L: string[] = [];
  L.push(`Sugestão #${r.id} (${d.mode === 'nova' ? 'organização nova' : 'correção'}) — ${d.org}`);
  for (const [k, v] of fields(d)) L.push(`- ${k}: ${v}`);
  for (const [k, v] of Object.entries(d.social ?? {})) L.push(`- Rede (${k}): ${v}`);
  d.sources.forEach((s: any, i: number) => L.push(`- Fonte ${i + 1}: ${s.url}${s.note ? ` (${s.note})` : ''}`));
  if (d.name) L.push(`- Contribuidor: ${d.name} (${d.consent ? 'aceita aparecer nos agradecimentos' : 'NÃO quer aparecer'})`);
  L.push('Aplica no Hub só o que as fontes confirmam; não inventes nada.');
  return L.join('\n');
}
function card(r: Row) {
  const d = r.data, f = fields(d);
  const socials = Object.entries(d.social ?? {}).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${link(String(v))}</dd>`).join('');
  const srcs = d.sources.map((s: any) => `<dd>${link(s.url)}${s.note ? ` — ${esc(s.note)}` : ''}</dd>`).join('');
  const act = (st: string, label: string) => r.status === st ? '' : `<button data-act="${st}" data-id="${r.id}">${label}</button>`;
  return `<article class="ct"><h2>${esc(d.org)}<span class="pill">${d.mode === 'nova' ? 'organização nova' : 'correção'}</span><span class="pill">${esc(r.status)}</span></h2>
  <p class="note">${new Date(r.created_at).toLocaleString('pt-PT')}${r.contributor ? ` · ${esc(r.contributor)}${r.consent ? ' (aceita aparecer)' : ' (não quer aparecer)'}` : ' · anónimo'}${d.contact ? ` · contacto: ${esc(d.contact)}` : ''}</p>
  <dl>${f.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}${socials}<dt>Fontes</dt>${srcs}</dl>
  <div class="acts">${act('aceite', 'Aceitar')}${act('recusada', 'Recusar')}${act('aplicada', 'Marcar como aplicada')}${act('nova', 'Voltar a nova')}<button data-copy="${r.id}">Copiar para o Claude</button></div></article>`;
}
function render() {
  $('#tabs').innerHTML = Object.keys(STATE).map((k) => `<button data-tab="${k}" aria-pressed="${k === tab}">${STATE[k]}${k !== 'todas' ? ` (${counts[k] ?? 0})` : ''}</button>`).join(' ');
  $('#list').innerHTML = rows.map(card).join('') || '<p class="note">Sem sugestões neste estado.</p>';
}
async function load() {
  const r = await fetch(`/api/admin/contributions?status=${tab}`, { credentials: 'same-origin' });
  if (r.status === 401) { $('#app').hidden = true; $('#login').hidden = false; return; }
  if (!r.ok) { $('#msg').textContent = r.status === 503 ? 'A base de dados (D1) ainda não está ligada a este site.' : 'Não foi possível carregar as sugestões.'; return; }
  const j = await r.json(); rows = j.rows; counts = j.counts; $('#login').hidden = true; $('#app').hidden = false; $('#msg').textContent = ''; render();
}
document.addEventListener('click', async (e) => {
  const t = (e.target as HTMLElement).closest<HTMLElement>('[data-tab],[data-act],[data-copy]'); if (!t) return;
  if (t.dataset.tab) { tab = t.dataset.tab; load(); }
  else if (t.dataset.act) { await fetch('/api/admin/contributions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: Number(t.dataset.id), status: t.dataset.act }) }); load(); }
  else if (t.dataset.copy) {
    const r = rows.find((x) => x.id === Number(t.dataset.copy))!; const txt = forClaude(r);
    try { await navigator.clipboard.writeText(txt); t.textContent = 'Copiado!'; } catch { window.prompt('Copia o texto:', txt); }
  }
});
$('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $<HTMLInputElement>('#pw').value }) });
  if (r.ok) { $<HTMLInputElement>('#pw').value = ''; $('#err').textContent = ''; load(); } else $('#err').textContent = 'Palavra-passe incorreta.';
});
$('#out').addEventListener('click', async () => { await fetch('/api/admin/logout', { method: 'POST' }); $('#app').hidden = true; $('#login').hidden = false; });
load();
