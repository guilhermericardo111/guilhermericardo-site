# Contribuições do Portugal Esports Hub

Formulário público para sugerir correções ou organizações novas. Nada é publicado sozinho: cada sugestão fica numa lista privada e é revista à mão.

## Peças
| O quê | Onde |
|---|---|
| Formulário | `/projects/portugal-esports-hub/contribute/` (`src/pages/.../contribute/index.astro`, `src/scripts/contribute.ts`) |
| Receção | `POST /api/contribute` (`functions/api/contribute.ts`), validação em `functions/_lib/contrib.ts` |
| Base de dados | tabela `contributions` na mesma D1 das estatísticas (`DB`); criada sozinha no primeiro uso |
| Painel privado | `/admin/contributions/` (mesma palavra-passe `ADMIN_PASSWORD` do painel de estatísticas) |
| Agradecimentos | `/projects/portugal-esports-hub/thanks/`, lê `src/hub/contributors.ts` (lista editada à mão) |

## Como se trata uma sugestão
1. Abre `/admin/contributions/`, lê a sugestão e as fontes.
2. **Aceitar** ou **Recusar**.
3. Numa aceite, **Copiar para o Claude**, cola no chat e pede para aplicar. Só se aplica o que as fontes confirmam.
4. Depois de aplicada, **Marcar como aplicada**. Se a pessoa aceitou aparecer, acrescenta-se uma linha em `src/hub/contributors.ts` (nome e número de sugestões aceites).

## Proteções
- Só pedidos da própria origem; bots por User-Agent recusados.
- Campo escondido (armadilha) e tempo mínimo de 3 s: se falhar, finge-se sucesso e não se guarda nada.
- Máximo de 5 sugestões por visitante e por dia (identificador anónimo diário; o IP nunca é guardado).
- Validação no servidor: ligações só `http(s)`, tamanhos máximos, "encerrada" exige prova, pelo menos uma fonte.
- Cloudflare Turnstile (opcional, grátis): ver abaixo.

## Ativar extras (opcional, tudo grátis)
- **Turnstile (anti-robô):** Cloudflare → Turnstile → Add widget → copiar a *site key* e o *secret key*. No projeto Pages: variável de build `PUBLIC_TURNSTILE_SITEKEY` (a chave pública) e segredo `TURNSTILE_SECRET`. Sem as duas, o formulário funciona só com as armadilhas.
- **Aviso de novas sugestões:** criar um webhook num canal privado do Discord (Definições do canal → Integrações → Webhooks) e guardar o URL como segredo `NOTIFY_WEBHOOK_URL`. O aviso só leva o nome da organização, nunca dados pessoais.
- Em previews sem `DB` ligada, o formulário responde "não foi possível enviar agora".

## Privacidade
- O nome só é público se a pessoa marcar a caixa de consentimento; pode pedir para sair (apagar a linha em `contributors.ts`).
- O contacto nunca é publicado.
- Sem cookies e sem IP guardado.

## Testes
`npm run check:hub` (inclui `tests/contributions.test.mts`) e `npx playwright test` (inclui `tests/contribute.spec.ts`).
