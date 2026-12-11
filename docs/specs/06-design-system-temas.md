# Design System e Temas

**Estilo definido:** referência **Wise** — verde-musgo profundo (Forest Ink
`#163300`) com lima elétrico (`#9fe870`) só como ação e estado ativo, números
em display pesado, tudo em pílula. Tokens, componentes, contrastes e
adaptações estão em [`apps/web/docs/DESIGN_SYSTEM.md`](../../apps/web/docs/DESIGN_SYSTEM.md)
(fonte: https://styles.refero.design/style/367c0c6e-73a7-441c-a8ff-91d139ac60dc).
É referência de **estilo, não de marca**: sem nome, logo, fonte Wise Sans nem
ilustrações da Wise.

O protótipo das telas abaixo (HU 0.7) **segue esse estilo**: 23 telas mobile em 7
fluxos, no repositório irmão `../gastos-prototipo` e publicado em
https://claude.ai/artifact/CAyHffJCJ5wDrutNeEai1k. É referência visual, não código de produção.

## Decisões já tomadas

- **Mobile-first, PWA instalável**, alvo 390–430 px de largura; desktop é
  expansão.
- **Sem white-label**: um tema só, definido em `styles/theme.css` como CSS
  variables (cor, tipografia, espaçamento, raio, sombra). Nenhuma cor
  hardcoded em componente — usar sempre o token semântico
  (`--color-primary`, nunca `--color-lime-voltage`).
- **Tema claro no v1.** O estilo de referência só define o claro; o escuro
  precisa ser desenhado (não é inversão automática) e fica para depois — a
  camada de token semântico já permite. Ver `DESIGN_SYSTEM.md` § Tema escuro.
- **Números são o protagonista**: tipografia com `tabular-nums` para todo
  valor monetário, hierarquia clara (total do mês > envelopes > lista).
- **Gráficos** seguem a skill `dataviz` e a paleta do `DESIGN_SYSTEM.md`
  (Forest Ink/Spruce/Signal Blue/Slate; lima nunca como série sobre branco).
  Estado de orçamento nunca só por cor: sempre ícone/texto junto (`OK`,
  `Atenção`, `Estourou`).
- **Feedback de erro**: mensagem inline (`InlineAlert`/mensagem de campo),
  nunca toast — mesma regra do `pdv-web`. A mensagem é sempre a que a API
  devolveu.
- **Estados vazios e de carregamento** desenhados desde o início: "nenhum
  cartão", "digite o total da fatura", "ninguém usou seu cartão neste mês".
- **Privacidade na tela**: opção "ocultar valores" (borra os números com um
  toque) — o app é usado em lugar público. Preferência guardada localmente
  (`localStorage`, é conveniência por dispositivo).

## Telas

O protótipo foi desenhado para a versão com integração bancária; das telas
dele valem o visual e os componentes. As telas atuais (decisão de
2026-12-09):

1. **Início**: seletor de mês; card escuro (`inverse`) com o **"Meu"** em
   display lima, teto e sobra (sem ritmo nem valor por dia); "Falta pagar";
   faturas do mês (um cartão por linha com o que falta, igual ao app do banco,
   Meu do cartão quando há anotação nele, selo "paga" quando quitada; tocar
   abre o sheet com "Valor no app do banco", o pago e o total das compras, e
   um link para os **Pagamentos** da fatura);
   gastos fixos. O total por pessoa fica só no "Não é meu".
   - **Pagamentos da fatura** (`/invoice-payments?account=&month=`): já pago
     grande, "pago de" total, barra e o que falta (ou "Fatura paga"); o botão "Novo
     pagamento" abre o formulário ali mesmo (valor com sugestões tocáveis
     vindas da API, data no calendário próprio, "Cancelar"; fecha ao lançar) e,
     embaixo, os lançados (data e valor, apagar com confirmação; o que veio do
     Não é meu mostra "Ana · Fone 3/10", a inicial da pessoa no bloquinho de
     data e não tem lixeira; o resumo diz quanto veio do Não é meu).
2. **Não é meu** (`/charges`): seletor de mês, total do mês (ou filtrado, vindo
   da API) com "recebido" e "pendente" embaixo, busca e filtros de cartão,
   pessoa e status (todos, pendentes, recebidos), lista das anotações com o
   cartão e a parcela `n/N`; compra de uma pessoa tem o círculo de pago à
   direita, compra dividida tem um chip por pessoa ("Ana R$ 60") que marca só
   ela (lima com ✓ quando paga); linha toda paga fica cinza; "Anotar" abre o bottom sheet (cartão,
   descrição, valor, parcelas, qual parcela, pessoas, dividir); "Enviar
   contas" abre as mensagens por pessoa (WhatsApp ou copiar). Um link leva a
   "Meus gastos".
3. **Meus gastos** (`/personal-notes`): seletor de mês, total grande com pago e
   não pago (ou filtrados, vindos da API), busca, status e calendário de
   período, lista por dia (círculo de pago por parcela, descrição, cartão,
   `n/N`, valor); "Anotar" abre o bottom sheet (cartão, descrição, valor,
   parcelas, qual parcela, data num calendário próprio, "Já paguei esta
   parcela"); lixeira com confirmação na edição.
4. **Cartões**: criar, renomear, escolher logo, arquivar.
5. **Configurações**: pessoas, renda, gastos fixos,
   perfil, segurança (2FA, sessões), convite, ocultar valores.
