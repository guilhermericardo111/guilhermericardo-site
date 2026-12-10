// Formulário de contribuições: campos condicionais, validação e envio para /api/contribute.
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const val = (id: string) => ($(`#${id}`) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value.trim();
const checked = (name: string) => [...document.querySelectorAll<HTMLInputElement>(`input[name=${name}]:checked`)].map((e) => e.value);
const started = Date.now();
const isUrl = (s: string) => { try { return /^https?:$/.test(new URL(s).protocol); } catch { return false; } };

const modeInputs = document.querySelectorAll<HTMLInputElement>('input[name=mode]');
const mode = () => ([...modeInputs].find((r) => r.checked)?.value === 'nova' ? 'nova' : 'existente');
modeInputs.forEach((r) => r.addEventListener('change', () => {
  const nova = mode() === 'nova';
  $('#orgLabel').textContent = nova ? 'Nome da organização' : 'Organização';
  const org = $<HTMLInputElement>('#org');
  org.placeholder = nova ? 'Nome tal como é conhecida' : 'Começa a escrever o nome…';
  if (nova) org.removeAttribute('list'); else org.setAttribute('list', 'orgs');
}));
$<HTMLSelectElement>('#orgStatus').addEventListener('change', (e) => { $('#evidBox').hidden = (e.target as HTMLSelectElement).value !== 'closed'; });
$<HTMLSelectElement>('#mainGame').addEventListener('change', (e) => { $('#mainOtherBox').hidden = (e.target as HTMLSelectElement).value !== '__outro'; });
$('#addSrc').addEventListener('click', () => {
  const d = document.createElement('div'); d.className = 'srcitem';
  d.innerHTML = '<div class="field"><label>Ligação</label><input type="url" class="s-url" maxlength="400" placeholder="https://…"></div><div class="field"><label>O que prova? <span class="opt">(opcional)</span></label><input type="text" class="s-note" maxlength="200" placeholder="ex.: ano de fundação, encerramento, jogo principal"></div>';
  $('#srcs').appendChild(d);
});

function payload() {
  const social: Record<string, string> = {};
  for (const k of ['linktree', 'x', 'instagram', 'facebook', 'youtube', 'twitch', 'website']) { const v = val(`s-${k}`); if (v) social[k] = v; }
  const other = val('gamesOther').split(',').map((s) => s.trim()).filter(Boolean);
  const mainOther = val('mainOther');
  return {
    mode: mode(), org: val('org'), foundedYear: val('year') ? Number(val('year')) : null, decades: checked('dec'),
    status: val('orgStatus') || null, closedEvidence: val('orgStatus') === 'closed' ? val('evid') : '',
    mainGame: val('mainGame') === '__outro' ? mainOther : val('mainGame'), games: [...checked('game'), ...other], social,
    sources: [...document.querySelectorAll<HTMLElement>('.srcitem')].map((s) => ({ url: s.querySelector<HTMLInputElement>('.s-url')!.value.trim(), note: s.querySelector<HTMLInputElement>('.s-note')!.value.trim() })).filter((s) => s.url),
    name: val('name'), consent: $<HTMLInputElement>('#consent').checked, contact: val('contact'),
  };
}
function problems(p: ReturnType<typeof payload>) {
  const e: string[] = [];
  if (p.org.length < 2) e.push('Indica a organização.');
  if (p.foundedYear !== null && !(Number.isInteger(p.foundedYear) && p.foundedYear >= 1980 && p.foundedYear <= new Date().getFullYear() + 1)) e.push('O ano de fundação não é válido.');
  if (p.status === 'closed' && p.closedEvidence.length < 5) e.push('Para marcar como encerrada, explica como o sabes.');
  for (const [k, v] of Object.entries(p.social)) if (!isUrl(v)) e.push(`A ligação de ${k} tem de começar por https://`);
  if (!p.sources.length) e.push('Junta pelo menos uma fonte com ligação.');
  else if (p.sources.some((s) => !isUrl(s.url))) e.push('Uma das fontes não é uma ligação válida (tem de começar por https://).');
  if (!p.foundedYear && !p.decades.length && !p.status && !p.mainGame && !p.games.length && !Object.keys(p.social).length) e.push('Preenche pelo menos um dado (ano, década, estado, jogo ou rede social).');
  return e;
}
function show(kind: 'ok' | 'warn', title: string, lines: string[]) {
  const r = $('#res'); r.hidden = false; r.className = `result ${kind}`;
  r.innerHTML = `<h2></h2><ul></ul>`;
  r.querySelector('h2')!.textContent = title;
  const ul = r.querySelector('ul')!; lines.forEach((l) => { const li = document.createElement('li'); li.textContent = l; ul.appendChild(li); });
  r.scrollIntoView({ block: 'center' }); r.focus();
}

$<HTMLFormElement>('#cf').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const p = payload(), errs = problems(p);
  if (errs.length) return show('warn', 'Falta completar', errs);
  const btn = $<HTMLButtonElement>('.send'); btn.disabled = true;
  try {
    const token = (document.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]'))?.value ?? '';
    const r = await fetch('/api/contribute', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...p, trap: val('trap'), elapsed: Date.now() - started, turnstile: token }) });
    const j = await r.json().catch(() => ({} as any));
    if (r.ok) { $<HTMLFormElement>('#cf').hidden = true; return show('ok', 'Obrigado! Sugestão recebida', ['Vamos rever a informação e a fonte antes de a juntar ao Hub.', 'Se aceitaste aparecer nos agradecimentos, o teu nome entra quando a sugestão for aceite.']); }
    if (r.status === 429) return show('warn', 'Já enviaste muitas sugestões hoje', ['Volta amanhã para enviar mais.']);
    if (j.errors) return show('warn', 'Falta completar', j.errors);
    if (j.error === 'verificacao') return show('warn', 'Não foi possível confirmar que não és um robô', ['Atualiza a página e tenta outra vez.']);
    show('warn', 'Não foi possível enviar agora', ['Tenta de novo daqui a pouco. Se continuar, escreve-nos no X (@hexsparkyy).']);
  } catch { show('warn', 'Não foi possível enviar agora', ['Verifica a ligação à internet e tenta outra vez.']); }
  finally { btn.disabled = false; }
});
