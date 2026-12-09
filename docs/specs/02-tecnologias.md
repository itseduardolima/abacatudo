# Tecnologias

Mesma base do `pdv-web`. A tabela abaixo lista o que é **igual** (só
referenciado) e o que é **específico** deste projeto (detalhado).

## Igual ao pdv-web (ver `../pdv-web/docs/specs/02-tecnologias.md`)

| Camada      | Escolha                                                                            |
| ----------- | ---------------------------------------------------------------------------------- |
| Monorepo    | pnpm workspaces + Turborepo                                                        |
| Backend     | NestJS + TypeScript strict, Prisma + PostgreSQL 16                                 |
| Validação   | `nestjs-zod` sobre schemas Zod de `packages/shared`                                |
| Frontend    | Next.js 14+ (App Router, só frontend), Tailwind, Radix UI, TanStack Query, Zustand |
| Formulários | React Hook Form sem resolver — validação é sempre da API                           |
| Testes      | Jest (Service com Repository mockado), Cypress (component + E2E)                   |
| Qualidade   | ESLint + Prettier em `packages/config`, sem `any`, CI no GitHub Actions            |
| Docs de API | `@nestjs/swagger`                                                                  |
| Hospedagem  | VPS própria, Docker Compose, Caddy (TLS automático). Nada de PaaS                  |
| PWA         | Serwist (`@serwist/next`), só cache de leitura                                     |
| Backup      | `pg_dump` criptografado para destino S3-compatível fora da VPS                     |

## Específico deste projeto

| Camada                  | Escolha                                                                                                                                                                  | Por quê                                                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth                    | Sessão por **token opaco** em cookie `__Host-` `httpOnly` (tabela `Session` no servidor, revogável), senha com **argon2id**, **TOTP (2FA)** opcional no v1 e recomendado | Login por e-mail+senha (não PIN): dado financeiro real, celular pessoal. Token opaco, não JWT: dá para revogar no servidor (08 § 4). 2FA entra porque é dado financeiro |
| Isolamento              | Postgres RLS por `user_id` + `Repository` com `userId` obrigatório                                                                                                       | Mesmo desenho de duas camadas do PDV, trocando `tenantId` por `userId`                                                                                                  |
| Criptografia em repouso | AES-256-GCM (`node:crypto`) com `DATA_ENCRYPTION_KEY`, para o segredo TOTP                                                                                               | Um dump de banco vazado não pode entregar o 2FA                                                                                                                         |
| Dinheiro                | Inteiro em centavos (`amountCents`), nunca `number` decimal; lib de cálculo só para divisão/rateio                                                                       | Mesma regra do PDV. Rateio de compra entre pessoas usa distribuição do resto de centavos (soma sempre fecha)                                                            |
| Datas                   | `timestamptz` em UTC no banco; "mês" e "dia" sempre calculados em `America/Manaus`                                                                                       | Compra às 23h30 do dia 31 não pode cair no mês seguinte por fuso                                                                                                        |
| E-mail                  | SMTP externo via `nodemailer`                                                                                                                                            | Redefinir senha                                                                                                                                                         |

## Coisas que optamos por NÃO usar (e por quê)

- **Supabase / Firebase / qualquer BaaS**: cliente falando direto com o banco
  faz a segurança depender de cada política estar certa para sempre; e o
  projeto hospeda tudo na VPS. Mesma decisão do `pdv-web`.
- **Better Auth / Auth.js**: o `pdv-web` já tem auth próprio no Nest
  (`AuthGuard` global + cookie + argon2), mas com sessão opaca em vez de JWT. Reaproveitar o padrão é menos
  superfície nova do que introduzir outra biblioteca de auth.
- **Integração bancária (agregador Open Finance, scraping)**: a versão com
  Pluggy trazia transação repetida, sync lento e dia sem dado nenhum
  (decisão de 2026-12-09, ver 00). O User digita o total da fatura.
- **Redis/BullMQ**: sem necessidade de fila em v1.
- **IA / LLM**: saiu junto com categorias e relatórios; toda conta é código
  determinístico no backend.
- **App nativo, GraphQL, Redux**: mesmos motivos do `pdv-web`.
