# ClubRH — frontend (Next.js 14)

```bash
cp .env.local.example .env.local   # BACKEND_URL=http://localhost:8000
npm install && npm run dev         # http://localhost:3000
npm run build                      # vérifie types + lint
E2E_PASSWORD='…' npx playwright test
```
Le navigateur ne parle qu'à ce serveur : `/api/*` est relayé vers le backend (`next.config.mjs`), ce qui garde cookie de session,
CSRF et contrôle d'Origin cohérents (localhost, 127.0.0.1, réseau local, domaine).
Pages : `/` tableau de bord · `/members` (+ `/members/[id]`) · `/bureau` · `/evaluations` · `/tasks` · `/cells` (+ `/cells/[id]`) · `/reports` · `/audit` · `/settings` · `/login`, `/forgot-password`, `/reset-password`, `/change-password`.
