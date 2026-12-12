// Medição anónima e leve. Sem cookies, sem localStorage, sem identificadores persistentes.
// Falha em silêncio: se o servidor de estatísticas não responder, o site funciona na mesma.
(() => {
  try {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.doNotTrack === '1' || nav.globalPrivacyControl) return;
    const path = location.pathname;
    const isHub = document.body.dataset.world === 'hub';
    const m = path.match(/^\/(?:pt|en)\/(esports\/articles|economics\/research|economics\/projects)\/([^/]+)\/$/);
    const contentId = m ? `${m[1].startsWith('esports') ? 'esports' : 'economia'}/${m[1].split('/')[1]}/${m[2]}` : null;
    if (path.startsWith('/admin')) return; // painel privado: nunca medido

    const pv = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
    const send = (body: Record<string, unknown>) => {
      const data = JSON.stringify({ pv, ...body });
      try { fetch('/api/collect', { method: 'POST', body: data, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {}); } catch { /* ignora */ }
    };
    const refKind = () => {
      if (!document.referrer) return 'direto';
      try {
        const h = new URL(document.referrer).hostname.replace(/^www\./, '');
        return h === location.hostname.replace(/^www\./, '') ? 'interno' : h;
      } catch { return 'direto'; }
    };

    const start = () => {
      if (isHub) {
        const el = document.querySelector<HTMLElement>('[data-hub-views]');
        const done = (r: Response) => r.ok ? r.json() : null;
        fetch('/api/collect', { method: 'POST', body: JSON.stringify({ pv, e: 'pageview', path }), keepalive: true, headers: { 'Content-Type': 'text/plain' } })
          .then(done).then((j) => { if (el && j && typeof j.views === 'number') { el.textContent = `◉ ${j.views.toLocaleString('en-US')} views`; el.hidden = false; } }).catch(() => {});
        // abertura de uma organização: só quando o utilizador a abre (clique), uma vez por organização e página
        document.addEventListener('click', (ev) => {
          const t = ev.target as Element | null;
          const sum = t?.closest?.('details.org > summary');
          if (sum && !t?.closest('a')) {
            const d = sum.parentElement as HTMLDetailsElement;
            if (!d.open) send({ e: 'org', a: 'open', org: d.id });
            return;
          }
          const a = t?.closest?.('details.org a[href]');
          if (a) send({ e: 'org', a: 'link', org: (a.closest('details.org') as HTMLElement).id });
        }, true);
      }
      if (!isHub) send({ e: 'page', path });
      if (contentId) {
        send({ e: 'content', id: contentId, ref: refKind() });
        let maxScroll = 0, visible = 0, shown = document.visibilityState === 'visible' ? performance.now() : 0;
        const onScroll = () => {
          const h = document.documentElement.scrollHeight - innerHeight;
          maxScroll = Math.max(maxScroll, h <= 0 ? 100 : Math.min(100, ((scrollY / h) * 100)));
        };
        addEventListener('scroll', onScroll, { passive: true }); onScroll();
        let sent = false;
        const finish = () => {
          if (shown) { visible += performance.now() - shown; shown = 0; }
          if (sent) return;
          sent = true; // o servidor também ignora repetidos da mesma visita
          send({ e: 'engage', id: contentId, t: Math.round(visible / 1000), s: Math.floor(Math.min(maxScroll, 100) / 25) * 25 });
        };
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') finish(); else if (!sent) shown = performance.now(); });
        addEventListener('pagehide', finish);
      }
    };
    if ((document as Document & { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', start, { once: true });
    else if ('requestIdleCallback' in window) (window as any).requestIdleCallback(start, { timeout: 2000 }); else setTimeout(start, 300);
  } catch { /* nunca bloqueia a página */ }
})();
