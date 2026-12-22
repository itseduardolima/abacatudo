# gastos-web (AbacaTudo)

> **Leia [`TODO.md`](./TODO.md) antes de qualquer outra coisa.** É o
> checklist vivo do projeto — o que já está feito e o que falta, por
> sprint. Toda sessão que trabalhar aqui lê esse arquivo primeiro e o
> atualiza (marca `[x]`, adiciona linha nova) antes de terminar. Sem isso,
> trabalho duplicado ou fora de ordem é praticamente garantido.

Sistema web (PWA, uso principal no celular) para quem empresta o cartão de
crédito para a família: o User digita o total da fatura de cada cartão no mês
e anota só o que **não é dele** (com parcelas e divisão); o sistema mostra
quanto foi dele (fatura − não é meu), quanto sobra do limite da renda, quanto
falta pagar, e monta a mensagem de conta de cada pessoa para o WhatsApp.
**Sem integração bancária e sem IA** (decisão de 2026-12-09, spec 00).

Projeto irmão de `../pdv-web` e **segue o mesmo padrão de arquitetura,
código e segurança dele** (monorepo pnpm + Turborepo, Next.js só frontend,
NestJS + Prisma + PostgreSQL, isolamento em duas camadas com RLS, VPS
própria com Docker Compose + Caddy). Em caso de dúvida sobre "como o
`pdv-web` faz isso", olhe lá primeiro. As diferenças deliberadas (multiusuário
em vez de multi-tenant, um domínio só, sem MinIO) estão nos specs.

## Antes de qualquer alteração, leia

Todo o contexto está em `docs/specs/`, nesta ordem:

1. `docs/specs/00-visao-geral.md` — o que é, por quê, fora de escopo
2. `docs/specs/01-arquitetura.md` — peças, isolamento por usuário, sync, jobs
3. `docs/specs/02-tecnologias.md` — stack e o que NÃO usar
4. `docs/specs/03-regras-negocio.md` — **fonte da verdade de comportamento**
   (fatura digitada, não é meu, divisão, mensagem de conta, orçamento) — toda
   feature nova precisa ser consistente com isso ou atualizá-lo junto
5. `docs/specs/04-padroes-codigo.md` — estrutura de pastas, nomenclatura,
   vocabulário fixo, testes, commits
6. `docs/specs/05-componentizacao.md` — reuso de componentes, mobile-first
7. `docs/specs/06-design-system-temas.md` — decisões de design; tokens e
   componentes em `apps/web/docs/DESIGN_SYSTEM.md` (estilo Wise: Forest Ink +
   lima, pílulas; ler antes de qualquer UI). Protótipo visual (da versão com
   banco; vale o visual): https://claude.ai/artifact/CAyHffJCJ5wDrutNeEai1k
8. `docs/specs/08-seguranca.md` — checklist de segurança — consultar antes de
   tocar em auth, sessão, cripto ou qualquer query
9. `docs/specs/09-operacao.md` — runbook (health, backup/restore, deploy,
   incidentes) — consultar antes de tocar em deploy, migration ou VPS

O **estado atual** e o plano são o `TODO.md`, na raiz. `docs/scrum/` é
histórico da versão com Pluggy (vale só a Definition of Done do `SPRINTS.md`).

Se uma tarefa contradiz algo de `docs/specs/`, o spec vence — ou a tarefa é,
na verdade, "atualizar o spec" (avisar o usuário).

## Regras que valem sempre

- **Dado de um usuário nunca chega a outro.** Todo `Repository` recebe
  `userId` obrigatório do contexto da request/job; toda tabela de domínio tem
  RLS (`FORCE`); a API roda sem superusuário. Todo módulo novo entrega teste
  com dois Users. Nunca query Prisma em `Controller`, nunca banco em
  `apps/web`. (spec 08 § 1)
- **Dinheiro é inteiro em centavos (`...Cents`), nunca `number` decimal.**
  Mês e dia sempre em `America/Manaus`.
- **Dinheiro nunca é calculado no frontend.** Soma, meu, sobra, falta pagar,
  rateio, percentual de orçamento: backend, código determinístico, testado.
- **Nenhuma integração bancária nem IA.** Não reintroduzir Pluggy, import de
  extrato, categorias, relatórios ou LLM sem atualizar o spec 00 junto.
- **Fatura é digitada, não calculada.** `Invoice` = cartão + mês (`AAAA-MM`)
  com o valor que o app do banco mostra (já sem os adiantamentos) e a lista
  de pagamentos feitos (adiantamento em partes é um pagamento por vez; já
  pago = soma); o total das compras = valor do banco + já pago (backend). Cartão é só nome e logo: sem
  fechamento, vencimento ou ciclo. (spec 03 § Fatura do mês)
- **Gasto de terceiros no meu cartão é subtraído; a cobrança é só uma mensagem
  manual.** O User anota o que não é dele (`Charge`, com parcelas e `Split`
  que fecha no valor da parcela; pelo menos uma Person não-self). O pago é por
  pessoa e por parcela e vira um pagamento da fatura (desmarcar ou editar a
  compra apaga); não existe saldo acumulado por pessoa; o texto da conta (só o
  pendente) vai pelo WhatsApp na mão, sem telefone guardado.
  Vale a invariante `Fatura = Meu + Não é meu`. (spec 03)
- **Orçamento**: teto = renda; gasto = meu + gastos fixos; sobra = teto −
  gasto; falta pagar = por cartão, o que falta da fatura (valor do banco)
  menos o Não é meu ainda pendente (nunca abaixo de zero), + fixos não pagos
  no mês. Sem
  benefício e sem quinzenas. (spec 03 § Orçamento mensal)
- **Segredo/token só criptografado em repouso ou fora do banco; nunca em
  log, nunca no browser.** `DATA_ENCRYPTION_KEY` (AES-256-GCM) para o que
  precisa ficar no banco. (spec 08 § 9, 10)
- **`page.tsx` é só view.** Hook de página (colocado, só orquestra) / hook de
  dado em `hooks/queries/` (TanStack Query) / hook compartilhado em `hooks/`.
  Nenhuma função solta em componente: pura → `lib/utils/`. (spec 04)
- **Toda regra e toda mensagem de validação vêm do backend.** O front nunca
  roda `.parse()`/`.safeParse()` para bloquear submit nem inventa mensagem de
  erro — só exibe a da API. Erro nunca em toast. (spec 04 § Formulários)
- **Nunca usar `any`** em TypeScript, nem em teste. Desconhecido é `unknown`
  com narrowing. O ESLint falha.
- **Código em inglês, poucos comentários (em português), commits
  Conventional Commits em inglês.** Vocabulário fixo na seção Idioma do
  spec 04. Texto ao usuário em português.
- **Commits: vários, por assunto, nunca tudo junto.** Sem `Co-authored-by` e
  **sem citar modelo ou IA** em mensagem de commit ou de PR. Autor do
  repositório: `itseduardolima <eduardolima2417@gmail.com>` (config local,
  nunca a global da máquina). Nunca `--no-verify`. (spec 04 § Commits)
- **Nunca cor hardcoded em componente** — sempre token semântico de
  `styles/theme.css` (`bg-primary`, `text-ink`...). Lima **só como fundo** de
  ação/estado ativo (1,5:1 no branco: nunca texto nem traço); Pebble nunca
  como texto; display 900 só no número principal. (`DESIGN_SYSTEM.md`)
- **Construir por etapas.** Um módulo/feature por vez, validado (typecheck +
  testes) antes do próximo. Não scaffoldar vários módulos de uma vez.
- **Toda regra de negócio nova em `apps/api` tem teste unitário Jest no
  `Service` (Repository mockado)** antes de ser considerada pronta.
- **Nunca commitar `.env`, chave ou dado financeiro real** (nem em fixture de
  teste: usar dado sintético).

## Stack e topologia (resumo — detalhe em docs/specs)

Monorepo pnpm + Turborepo: `apps/web` (Next.js, só frontend/PWA), `apps/api`
(NestJS, toda regra e todo acesso a dado via Prisma/PostgreSQL),
`packages/shared` (schemas Zod), `packages/config`. Hospedagem: **VPS
própria**, Docker Compose (`caddy` + `web` + `api` + `postgres`), **um
domínio só** (`/api/*` → API, resto → web). Sem PaaS/BaaS (nada de Vercel,
Supabase, Railway). Única integração externa: SMTP (redefinir senha).

## Comandos

```bash
pnpm install
pnpm dev              # turbo run dev (web + api em paralelo)
pnpm build
pnpm lint
pnpm typecheck
pnpm test             # Jest — apps/api/src/modules/**/*.spec.ts
pnpm --filter web cy:run        # Cypress component tests
pnpm --filter web cy:run:e2e    # Cypress E2E
pnpm --filter api db:generate   # Prisma Client (antes de tipar/testar a API)
pnpm --filter api db:migrate    # prisma migrate dev
pnpm --filter api db:studio
pnpm format                     # Prettier (a CI roda format:check)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d postgres   # localhost:5433
docker compose up -d --build    # sobe tudo na VPS
```

## Estado atual do projeto

Versão sem integração bancária em produção desde 2026-12-09 (PR #17, deploy automático pelo merge na
`main`). Ver `TODO.md` § Sem integração bancária.
