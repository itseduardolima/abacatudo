# Regras de Negócio

Fonte da verdade de comportamento. Toda feature nova precisa ser consistente
com este arquivo ou atualizá-lo junto. Todo valor em **centavos inteiros**;
todo "mês" e "dia" em `America/Manaus`.

## Escopo: o que o sistema faz (leia primeiro)

Decisão de produto (2026-12-09): **o sistema não fala com banco nenhum.** Tudo
é digitado pelo User, e só o necessário:

- o **valor da fatura** de cada cartão no mês como o app do banco mostra (já
  descontados os adiantamentos);
- as compras que **não são dele** (de quem usou o cartão), com a divisão
  quando a compra foi dividida;
- **renda** e **gastos fixos**.

À parte, o User tem um caderno de **Meus gastos** (anotações livres, ver
seção própria), que não entra em nenhuma conta.

Com isso o sistema mostra, por mês: quanto foi **meu** (fatura − não é meu),
quanto **sobra** do limite, quanto **falta pagar** e quanto cada pessoa gastou,
com a mensagem pronta para mandar no WhatsApp.

Não existem: integração bancária, importação de extrato, lista de compras
"minhas" ligada à fatura ou ao orçamento, categorias, regras, relatórios, IA,
movimentações (Pix, débito), benefício (VR/VA), divisão por quinzena,
fechamento e vencimento de cartão.

## Usuários e acesso

- **User** é quem faz login. Dois papéis: `ADMIN` (o dono, criado pelo seed) e `MEMBER` (convidado). O papel só
  decide quem convida; nenhum dos dois vê dado de outro User.
- **Cadastro só por convite, e só o ADMIN convida.** O primeiro User nasce pelo seed
  (`SEED_USER_*`). O ADMIN gera **um convite por vez** (token de 32 bytes aleatórios, o banco guarda só o
  SHA-256, uso único, validade 72h, emitir novo invalida o anterior) e **copia o link na tela** para mandar como
  quiser; o sistema não envia e-mail. Quem abre o link informa nome, e-mail e a própria senha, e o sistema cria o
  User e a Person "eu". Não existe rota de cadastro aberto.
- **Dados de um User nunca são visíveis a outro**, nem para quem convidou.
  Convidar não cria vínculo de dados.
- **Ações sensíveis exigem senha de novo** (reautenticação, válida 5 min):
  exportar dados, excluir conta, desligar 2FA.
- **Excluir conta** apaga tudo do User — irreversível, com confirmação
  explícita. Ver 08 § 13.

## Autenticação

- E-mail + senha (mínimo 12 caracteres, verificada contra lista de senhas
  comuns). Hash argon2id.
- **2FA por TOTP**: opcional em v1, mas o app pede na primeira semana e
  mostra aviso enquanto estiver desligado. Com 2FA ligado, gera 10 códigos
  de recuperação de uso único (guardados como hash).
- Rate limit de login: 5 tentativas / 15 min por e-mail **e** por IP.
  Mensagem sempre genérica ("E-mail ou senha incorretos").
- Sessão em cookie `httpOnly`, expira após 30 dias **sem uso** (janela
  deslizante); logout invalida no servidor (`Session` com `revokedAt`).
  Trocar senha revoga todas as outras sessões.
- Redefinir senha: link de uso único, 1h, resposta `204` sempre (não
  confirma se o e-mail existe).

## Pessoas (Person)

- Todo User tem uma Person `isSelf = true` ("Eu"), criada junto com a conta,
  não removível.
- O User cadastra familiares como Person (`name`). Person não faz login e
  não é User.
- O nome de uma Person pode ser editado (`PATCH /people/:id`), inclusive o da
  `isSelf`: é só um rótulo. Pessoa arquivada não é editada.
- Person com compra anotada não pode ser apagada; pode ser **arquivada**
  (some das listas de escolha, o histórico fica).
- Nome de Person é dado pessoal de terceiro: guardado só como rótulo, sem
  CPF, telefone ou qualquer outro dado (ver 08 § 13). A mensagem de conta
  abre o WhatsApp **sem número**: o User escolhe o contato lá.

## Cartões (Account)

- Um cartão é só **nome** e **logo** opcional (entre os servidos em
  `brand/bancos/`). Sem tipo, limite, fechamento ou vencimento.
- O User cria, renomeia e arquiva. Cartão arquivado some das escolhas e dos
  meses em que não tem fatura digitada nem anotação; nos meses em que tem,
  continua aparecendo e somando (o histórico não muda ao arquivar).

## Fatura do mês (Invoice)

- **Fatura = cartão + mês** (`AAAA-MM`). O mês é o rótulo que o User usa para
  aquela fatura (o mesmo do app do banco); o sistema não calcula ciclo nem
  fechamento.
- O User digita o **valor que o app do banco mostra** para a fatura (≥ 0). O
  banco já mostra esse valor descontando os adiantamentos, então ele é o que
  **falta** da fatura. O User atualiza quantas vezes quiser (compras novas
  entram assim). Fatura não digitada vale zero.
- **Total da fatura** (`totalCents`, backend) = valor do banco + já pago no
  momento em que o User salva: é o total das compras, base do Meu. Lançar ou
  apagar um pagamento não muda o total; muda só o que falta.
- Quando paga uma parte, o User **lança o pagamento** em vez de redigitar o
  valor do banco: lançar baixa o que falta e guarda o registro; redigitar sem
  lançar baixaria o total (e o Meu).
- O User registra cada **pagamento** da fatura (`InvoicePayment`: data e
  valor > 0). Adiantamento em partes é um pagamento por vez; a lista fica como
  registro, da data mais recente para a mais antiga. A data vem com hoje e
  pode ser trocada.
- **Já pago** = soma dos pagamentos da fatura (backend). **Falta** = total −
  já pago (o número do banco). A API recusa um pagamento maior que o que falta.
- Sugestões de valor (backend): R$ 50, R$ 100 e R$ 200 (só os menores que o
  que falta) e o que falta da fatura (total − já pago), sem repetir valor; com
  a fatura paga, nenhuma. Tocar numa sugestão
  só preenche o valor; o pagamento é registrado quando o User lança.
- O User apaga um pagamento lançado errado (com confirmação); não há editar:
  corrigir é apagar e lançar de novo.
- A fatura está **paga** quando o total é maior que zero e o já pago chega
  ao total. Pagar não muda nenhum gasto; só reduz o "Falta pagar".
- Qualquer mês pode ser editado (corrigir um total antigo é legítimo).

## Não é meu (Charge)

O gasto de terceiros é **subtraído** da fatura; a cobrança é a mensagem
manual (§ Mensagem de conta). Quando a pessoa paga a parte dela, o User marca
como pago e o valor vira um **pagamento da fatura** (§ Recebido). Não existe
saldo acumulado por pessoa entre meses nem envio automático de cobrança.

- Uma anotação (`Charge`) tem: **cartão** (obrigatório, do próprio User e
  ativo), **descrição**, **valor da parcela**
  (`amountCents` > 0, a compra inteira naquela parcela, incluindo a minha parte
  se houver), **número de parcelas** (1 a 48, padrão 1) e **mês da 1ª
  parcela** (`firstMonth`).
- Ao anotar, o User informa o mês que está vendo e **qual parcela é** (padrão
  1); a API calcula `firstMonth` = mês − (parcela − 1). Assim uma compra antiga
  já na parcela 3 de 10 entra certa.
- A anotação aparece em todo mês de `firstMonth` até `firstMonth + parcelas − 1`,
  com o rótulo `n/N`. Nada é gravado por mês.
- **De quem é (`Split`)**: toda anotação tem uma ou mais fatias
  (`personId`, `amountCents`) cuja soma **tem que ser igual** ao valor da
  parcela (a API rejeita se não fechar).
  - Uma pessoa só: a compra inteira é dela.
  - Várias pessoas, que podem incluir "Eu": **dividir igualmente** (o backend
    distribui o resto de centavos nos primeiros) ou valores digitados.
  - Pelo menos uma fatia tem que ser de Person que **não é self** (o que é só
    meu já está no total da fatura). Person arquivada não pode ser escolhida.
- O User edita ou apaga a anotação; editar reescreve a compra inteira (todas
  as parcelas). Todas as parcelas ficam no mesmo cartão.
- Na edição, o cartão arquivado que já era o da anotação continua aceito
  (corrigir uma anotação antiga não exige restaurar o cartão).

### Recebido (pago por pessoa e por parcela)

- O pago é **por fatia (pessoa) e por parcela**: a Ana pagar a parcela 3/10
  não marca a Bia nem as outras parcelas. Só fatia de Person não-self pode ser
  marcada.
- Marcar lança um **pagamento na fatura** do cartão da compra, no mês da
  parcela, com a data de hoje e o valor da fatia (`InvoicePayment` ligado à
  fatia e à parcela). O "falta" da fatura diminui; o total das compras e o Meu
  não mudam. Se o pagamento passar do que falta da fatura, a API recusa e nada
  é marcado.
- Desmarcar apaga esse pagamento. Em "Pagamentos" ele não pode ser apagado
  (não tem lixeira): o lugar de desfazer é o "Não é meu".
- **Editar** a compra desmarca todas as fatias dela e apaga os pagamentos que
  ela gerou. Apagar a compra também.
- O User não deve lançar à mão em "Pagamentos" o mesmo valor que já marcou
  aqui (entraria duas vezes).

### Busca e filtros na lista do mês

- A lista do "Não é meu" de um mês pode ser filtrada por **cartão**, por
  **pessoa** e por **busca** (texto livre). Os três se combinam (E).
- A busca ignora maiúsculas, acentos, `R$`, pontos e espaços, e procura na
  descrição, no nome do cartão, nos nomes das pessoas e nos valores (da
  parcela e de cada fatia, no formato `1.200,00`).
- Filtro de **status**: pendentes ou recebidos, por fatia. Com status, só as
  fatias não-self naquele estado contam no total, e a anotação aparece se
  tiver pelo menos uma delas (uma compra dividida com a Ana paga e a Bia não
  aparece nos dois filtros, cada um com a sua fatia).
- Quem filtra é a API, que devolve as anotações que passam e o **total
  filtrado**: a soma das fatias de Person não-self dessas anotações. Com
  filtro de pessoa, só as fatias dela entram (é quanto ela deve no recorte).
  Sem filtro, o total filtrado é igual ao Não é meu do mês.
- A API devolve também **recebido** e **pendente** do recorte (soma das fatias
  não-self pagas e não pagas); recebido + pendente = total filtrado.

## A conta do mês

Tudo calculado no backend, em centavos, com teste:

```
Fatura do mês   = soma de totalCents das faturas do mês (ativos + arquivados com fatura no mês)
Não é meu       = soma das fatias de Person não-self das anotações do mês
Meu             = Fatura do mês − Não é meu
```

- **Por cartão**: Meu do cartão = total da fatura do cartão − Não é meu
  anotado nele. A soma do Meu de todos os cartões do mês é igual ao Meu do
  mês.

- Invariante testada: `Fatura = Meu + Não é meu`, centavo a centavo.
- "Meu" pode ficar negativo se o User anotou compras sem digitar o total da
  fatura; a Início avisa para digitar o total em vez de esconder o número.
- **Por pessoa**: soma das fatias de cada Person não-self no mês (informativo,
  base da mensagem de conta).

## Mensagem de conta (WhatsApp)

O User gera o texto da conta de cada Person não-self e o envia pelo WhatsApp.
O sistema **nunca envia sozinho**, não guarda telefone e não registra se foi
enviado, pago ou recebido.

- **Quem**: cada Person não-self com valor **pendente** > 0 no mês escolhido
  (Person arquivada só entra se tiver compra pendente no mês).
- Só entram as fatias ainda não pagas; o total é o pendente.
- **Conteúdo**: título `Sua conta de [mês]`, uma linha por anotação com a
  descrição, o valor da fatia e a parcela `n/N` quando parcelada (a última
  vira `n/N - última`), e o total.
- **Texto e dinheiro vêm do backend** (função pura, testada); o front só
  codifica e abre `wa.me/?text=` ou copia. Centavos formatados em pt-BR.

## Orçamento mensal

```
teto  = renda
gasto = max(Meu do mês, 0) + gastos fixos ativos
sobra = teto − gasto
```

- Meu negativo (compras anotadas antes de digitar a fatura) conta como zero no
  gasto, para a sobra nunca passar de renda − gastos fixos; o card "Meu"
  continua mostrando o valor real.
- **Renda e gastos fixos são informados pelo User** (`BudgetMonth.incomeCents`
  por mês, `FixedExpense` recorrente até ser arquivado). Sem meta de poupança.
- Mês atual e o seguinte ganham `BudgetMonth` copiando o mês configurado mais
  recente; meses além disso projetam esse valor só na resposta; mês passado
  sem linha é zero. **Mês passado é imutável** (editar a renda de hoje não
  reescreve o passado).
- **Ritmo**: compara o gasto com o esperado linear até hoje sobre o teto e
  sinaliza se está acima; fora do mês atual não há ritmo.
- **Gasto fixo pago**: o User marca cada gasto fixo como pago **no mês**
  (`FixedExpensePayment`: um por gasto fixo e mês). Vale só aquele mês; no
  seguinte volta a pendente. Marcar não muda gasto, teto nem sobra.
- **Falta pagar** = soma, por cartão, do que ainda falta da fatura (o valor
  do banco: total − já pago) **menos o Não é meu ainda pendente** do cartão
  no mês (fatias não-self sem recebido naquela parcela), nunca abaixo de zero,
  \+ gastos fixos ativos não pagos no mês. É o que ainda sai do bolso do User:
  os adiantamentos dele e os recebidos já baixaram o valor do banco, e o
  pendente dos outros é cobrado pela mensagem.
  - Exemplo: total das compras R$ 3.000; Não é meu R$ 1.300 (R$ 400 já
    recebidos e lançados na fatura, R$ 900 pendentes); o User adiantou R$ 800.
    Valor do banco = R$ 3.000 − R$ 400 − R$ 800 = R$ 1.800 → Falta pagar do
    cartão = R$ 1.800 − R$ 900 = R$ 900 (= Meu R$ 1.700 − R$ 800 já pagos).
  - Sem adiantamento nem recebido, dá o Meu do cartão.
- Sem envelopes, alertas, meta de poupança, benefício ou quinzenas.

## Meus gastos (PersonalNote)

Caderno de anotações do User, no lugar do papel. **Não se liga a nada**: não
entra na fatura, no Meu, no Não é meu, no orçamento nem no Falta pagar, e não
tem pessoa. O cartão é só para o User saber onde a compra caiu.

- Anotação (`PersonalNote`) = **cartão** (obrigatório, do próprio User e
  ativo), **descrição** (obrigatória, até 120 caracteres), **valor da parcela**
  (centavos, maior que zero), **número de parcelas** (1 a 48, padrão 1) e
  **data completa** da parcela que o User está anotando (`AAAA-MM-DD`, em
  `America/Manaus`; o formulário sugere hoje).
- Ao anotar, o User informa **qual parcela é** (padrão 1), como no Não é meu.
  A API guarda a data da 1ª parcela (`firstDate`) = data informada − (parcela −
  1. meses.
- A parcela `n` cai no mês `firstDate + (n − 1)` meses, no mesmo dia; se o mês
  não tem esse dia, no último dia do mês (31/01 → 28/02). Nada é gravado por
  mês além do pago.
- **Pago é por parcela** (`PersonalNotePayment`: anotação + número da parcela).
  O User marca e desmarca cada parcela a qualquer momento; marcar a 3/10 não
  muda as outras. É só status: não muda nenhum número fora desta tela.
- O User cria, edita e apaga. Editar reescreve a compra inteira (todas as
  parcelas, todas no mesmo cartão); as parcelas pagas que continuam existindo
  seguem pagas, e as que deixam de existir (menos parcelas) perdem o pago.
  Apagar remove a compra inteira, com confirmação, e não tem volta. Não há
  arquivar.
- Na edição, o cartão arquivado que já era o da anotação continua aceito.
- A lista é por mês: as parcelas que caem nele, da data mais recente para a
  mais antiga (empate: a criada por último primeiro), com o rótulo `n/N` quando
  há mais de uma parcela.

### Busca, filtros e totais

- Filtros que se combinam (E): **busca** (texto livre), **status** da parcela
  (todos, pagas, não pagas) e **período** dentro do mês (`de` e `até`,
  opcionais, inclusivos, sobre a data da parcela; fora do mês é recusado).
- A busca segue a mesma normalização do Não é meu (maiúsculas, acentos, `R$`,
  pontos e espaços) e procura na descrição, no nome do cartão e no valor da
  parcela (`1.200,00`).
- Quem filtra é a API, que devolve as anotações que passam e três totais
  delas: **total**, **pago** e **não pago** (total = pago + não pago). Sem
  filtro, são os do mês inteiro.

## Exportação e privacidade

- O User exporta os próprios dados (CSV/JSON) — exige reautenticação. Todo
  campo de texto do CSV exportado é neutralizado contra injeção de fórmula
  (prefixo `'` em valores que começam com `=`, `+`, `-`, `@`).
- Ver 08 § 13 (LGPD) para exclusão de conta e dado de terceiros.
