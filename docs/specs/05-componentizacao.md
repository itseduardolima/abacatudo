# Componentização e Reuso

Mesmo princípio do `pdv-web`: **um componente por conceito, responsivo — não
um componente por breakpoint.** O que muda entre celular e desktop é o shell
(bottom-nav vs. sidebar) e a densidade, resolvidos com Tailwind (`sm:`/`md:`/
`lg:`), nunca com detecção de device em JS.

Aqui o **celular é o alvo principal** (é onde o dono anota o que não é dele
no dia a dia): desenhar mobile primeiro.

## Três camadas

1. **`components/ui/`** — primitivos sem conhecimento de domínio: `Button`,
   `Input`, `SegmentedControl`, `Badge`, `Sheet` (bottom sheet no celular,
   modal no desktop), `Toggle`, `Avatar`, `InlineAlert`. Mapeamento para o
   estilo em `apps/web/docs/DESIGN_SYSTEM.md`. Sobre Radix UI. Só tokens de tema (06),
   nunca cor hardcoded.
2. **`components/finance/`** — domínio, reutiliza `ui/`: `MoneyText`,
   `PersonBadge`, `BankAvatar`, `SplitEditor`.
3. **`components/layout/`** — `AppShell` (barra superior no desktop, sem sidebar), `BottomNav`, `PageHeader`.

Um componente de `finance/` nunca sabe em que tamanho de tela está.

## Componentes que carregam regra de UX importante

- **`MoneyText`**: única forma de mostrar dinheiro. Recebe centavos, formata
  em BRL (`format-money.ts`), cor por sinal só com reforço não-cromático
  (ícone/sinal), tabular-nums. Nunca `toFixed` solto em componente.
- **Anotar "não é meu"**: a interação mais frequente do produto. Descrição,
  valor, parcelas e pessoas num bottom sheet só, ações em zona do polegar;
  uma pessoa é o caso comum e não pede mais nada.
- **`SplitEditor`**: "dividir igualmente" é calculado pela API; valores
  digitados são enviados como estão e a API recusa com a mensagem dela se a
  soma não fechar. Nenhuma matemática de rateio no cliente.
- **Ritmo**: recebe valores e estado já calculados pela API; o componente só
  desenha. Estado nunca só por cor.

## Hooks

Igual ao `pdv-web`: hook de página (colocado, orquestra), hook de dado
(`hooks/queries/`, TanStack Query), hook compartilhado (`hooks/`). Ver
`04-padroes-codigo.md`.

## Testes de componente

Cypress Component Testing em `components/ui` e `components/finance`: testar
**comportamento** (o que emite, o que exibe dado o input), não aparência.
`MoneyText` tem teste de formatação (negativos, zero, milhar, arredondamento
de exibição); o formulário de anotação testa uma pessoa e a divisão.
