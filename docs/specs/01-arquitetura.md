# Arquitetura

## Visão em alto nível

Mesma arquitetura do `pdv-web`: monorepo com **Next.js** (só frontend, SSR +
PWA) consumindo uma **API NestJS** dedicada (REST/JSON) sobre **PostgreSQL**
via Prisma. Nenhuma regra de negócio nem acesso a dado no Next.

```
┌──────────────────────────────────────────────────────────┐
│                     Browser / PWA (celular)                │
│  Next.js App Router (RSC + client islands)                 │
│  - Service Worker: cache de assets + último mês lido       │
└───────────────┬──────────────────────────────────────────┘
                │ HTTPS, mesma origem (/api/*)
┌───────────────▼──────────────────────────────────────────┐
│  Caddy (TLS, headers de segurança, limite de body)         │
└───────┬───────────────────────────────┬──────────────────┘
        │ /*                            │ /api/*
┌───────▼───────────┐   ┌───────────────▼──────────────────┐
│  web (Next.js)     │   │  api (NestJS)                     │
│  só apresentação   │   │  - AuthGuard: sessão do User      │
└───────────────────┘   │  - Módulos por domínio (04)       │
                        │  - Regras nos Services (03)       │
                        └───────┬──────────────────────────┘
                                │ Prisma
                    ┌───────────▼────────┐
                    │ PostgreSQL (RLS    │
                    │ por user_id)       │
                    └────────────────────┘
```

Só o Caddy publica portas (80/443). Postgres nunca sai da rede Docker. Não há
MinIO: o sistema não guarda arquivo. A API não chama nenhum serviço externo
além do SMTP (redefinir senha): sem banco, sem IA (decisão de
2026-12-09, ver [00-visao-geral](./00-visao-geral.md)).

## Por que NestJS separado (e não Next full-stack)

Mesma decisão e mesmos motivos do `pdv-web` (fronteira de domínio explícita,
`Service` testável com `Repository` mockado, contrato reaproveitável).

## Um domínio só (diferença deliberada do pdv-web)

O `pdv-web` usa hosts separados (`app.`, `api.`, subdomínio por loja) porque é
multi-tenant por host. Aqui não há tenant por host, então:

- Caddy serve **um** `APP_DOMAIN`: `/api/*` → API (prefixo removido pelo
  `handle_path`), o resto → Next.
- Browser e API compartilham a origem: **sem CORS**, sem `Domain` no cookie,
  sem `COOKIE_DOMAIN`. Menos configuração = menos jeito de errar.
- Em dev, o `rewrites()` do Next faz o mesmo (`/api/*` → `localhost:3001`).

## Estrutura de monorepo

```
apps/
  web/            # Next.js — frontend (SSR das telas, PWA, chama a API)
  api/            # NestJS — backend (regra de negócio, acesso a dado, jobs)
packages/
  shared/         # schemas Zod compartilhados (contrato de request/response)
  config/         # tsconfig, eslint compartilhados
```

pnpm workspaces + Turborepo, igual ao `pdv-web`. Escopo de pacote: `@gastos/*`.

## Isolamento entre usuários (a decisão central)

Equivalente do multi-tenant do PDV, com `userId` no lugar de `tenantId`:

1. Toda tabela de domínio tem `userId`.
2. **Camada de aplicação**: todo método de `Repository` recebe `userId`
   obrigatório, vindo do contexto da request (`AsyncLocalStorage`, decorator
   `CurrentUser`) — nunca escolhido pelo Controller, nunca opcional.
3. **Camada de banco (RLS)**: policies `user_isolation` com `FORCE ROW LEVEL
SECURITY`; a extensão do Prisma roda cada operação numa transação com
   `set_config('app.user_id', <user da request>, true)`. A API conecta como
   usuário **sem superusuário e sem BYPASSRLS** (`infra/postgres/init-app-role.sh`).
4. Se um dia existir job em background (hoje não há), ele não tem request:
   roda por usuário, declarando o `userId` explicitamente (`userStorage.run`)
   e com o `await` da query DENTRO do callback (spec 08 § 1).

Ver [08-seguranca](./08-seguranca.md) § 1 para o teste obrigatório.

## Módulos da API

```
auth          # login, sessão, 2FA, convite, redefinir senha
person        # eu + familiares
account       # cartões (nome e logo)
invoice       # total da fatura por cartão e mês, paga, conta do mês (meu, não é meu, por pessoa), mensagem
charge        # "não é meu": compras de terceiros, parcelas e divisão (Split)
budget        # orçamento mensal (renda, poupança), ritmo, falta pagar
fixed-expense # gastos fixos e pagamento no mês
mail          # SMTP
health        # GET /health
```

Detalhe de estrutura de pastas em [04-padroes-codigo](./04-padroes-codigo.md).

## Ambientes e deploy

VPS própria, tudo via Docker Compose (`caddy`, `web`, `api`, `postgres`) —
sem PaaS, sem Supabase/Vercel, igual ao `pdv-web`. Deploy por push na `main`
via GitHub Actions + SSH, com `deploy-check.sh` e health check pós-deploy.
Runbook em [09-operacao](./09-operacao.md).
