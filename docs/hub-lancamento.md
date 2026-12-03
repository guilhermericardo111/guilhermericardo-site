# Portugal Esports Hub: lançamento

O Hub fica público quando a branch `hub-v4` for passada para a `main` (o Cloudflare Pages publica a `main` em gricardo.com). Antes disso, a página só existe na pré-visualização (que nunca é indexada).

## Já preparado no código
- Endereço: `/projects/portugal-esports-hub/` (o antigo `/projects/portuguese-esports-hub/` redireciona, ver `public/_redirects`).
- As 142 organizações estão `published: true`.
- Página inicial e Sobre indexáveis; Torneios (página "em breve") fica fora do Google e do sitemap.
- Título e descrição por página, `canonical`, imagem de partilha (`/images/hub/og.png`), dados estruturados (WebSite, CollectionPage com a lista de organizações, AboutPage).
- Sitemap inclui a lista e o Sobre. `robots.txt` já aponta para o sitemap.
- A página do projeto na área de Esports (`/en/esports/projects/portuguese-esports-directory/`) liga ao Hub.
- Previews de qualquer branch que não seja a `main` continuam com `noindex`.

## Passos manuais (não dá para fazer a partir do código)
1. *(Opcional, por agora de fora)* Email do Hub: o Hub não mostra nenhum email, só o X e o LinkedIn. Se criares uma caixa (por exemplo `esportshub@gricardo.com`, no Cloudflare → Email Routing), diz-me e volto a pôr o contacto no Sobre e no rodapé.
2. Confirmar que o domínio `gricardo.com` (e `www`) está ligado ao projeto no Cloudflare Pages.
3. Depois de publicado: no Google Search Console e no Bing Webmaster Tools, submeter `https://gricardo.com/sitemap-index.xml` e pedir a indexação de `https://gricardo.com/projects/portugal-esports-hub/`.
4. Testar a partilha do link (WhatsApp, X, LinkedIn) para ver a imagem de partilha.
