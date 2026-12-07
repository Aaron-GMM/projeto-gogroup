# 04 - Git, CI e Deploy

## Histórico e branches

O repositório usa `main` como branch de integração e branches curtas por entrega: `feat/spec-e-setup`, `feat/motor-metricas`, `feat/agente-multi-acao`, `feat/ui-torre-controle`, `test/unitarios-metricas-agente` e `ci/github-actions-vercel`. Commits devem seguir Conventional Commits e conter uma mudança coesa. Merges de entrega em `main` usam `--no-ff` para preservar o histórico funcional.

Arquivos locais sensíveis, especialmente `.env`, `.env.*` (exceto `.env.example`), `.npm-cache`, `node_modules/` e `.next/`, nunca entram no Git. Antes de commit ou push, conferir `git status` e `git diff --cached`.

## Integração contínua

`.github/workflows/ci-deploy.yml` executa no push e em pull requests. O job `verify` roda, nesta ordem, `npm ci`, `npm run lint`, `npm test` e `npm run build`. A pipeline deve falhar ao primeiro erro.

## Deploy Vercel

O job `deploy` depende de `verify`, executa somente em push para `main` e usa os secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID`. A sequência é `vercel pull --yes --environment=production`, `vercel build --prod` e `vercel deploy --prebuilt --prod`. A `GROQ_API_KEY` deve ser configurada apenas no painel da Vercel como Environment Variable, nunca no workflow ou no repositório.
