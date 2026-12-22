# Visão Geral do Produto

## O que é

**AbacaTudo** (repositório `gastos-web`): sistema web (PWA, uso principal no
celular) para quem empresta o cartão de crédito para a família. O User digita
o total da fatura e anota só o que **não é dele**; o sistema mostra quanto foi
dele, quanto sobra do limite da renda, quanto falta pagar e monta a mensagem
de conta de cada pessoa para o WhatsApp.

Nasceu de um caso real: um usuário com cartões no Nubank, Banco do Brasil e
PicPay, que empresta cartão para a família.

## Por que sem integração bancária

Decisão de 2026-12-09. A primeira versão puxava os dados pelo Pluggy (Open
Finance) e isso virou o maior problema do produto: transação repetida, sync
lento, dia em que nada chegava, e uma lógica de ciclo, parcela e estorno
diferente por banco. O que o User precisa é pouco: o total da fatura (que o
app do banco já mostra) e as compras dos outros (que ele sabe quais são).
Digitar isso é mais rápido e mais confiável do que conferir o que o agregador
trouxe.

## Por que web/PWA

- Um único código para celular (uso diário) e desktop.
- Sem loja de app, instalável na tela inicial.
- Não é offline-first: leitura do último mês visto fica em cache e a tela
  mostra "sem conexão"; escrita exige rede.

## Por que multiusuário desde o início

O dono convida **uma** pessoa para usar o sistema. Cada uma tem conta própria
e dados 100% separados — nada de "conta compartilhada". Todo registro pertence
a um `User`, isolado por RLS (ver [08-seguranca](./08-seguranca.md) § 1). Não
é um SaaS aberto: cadastro só por convite.

## Escopo v1

- Cartões (só nome e logo).
- Total da fatura de cada cartão por mês, digitado, com "paga".
- **Não é meu**: compras de terceiros, parceladas ou não, de uma pessoa ou
  divididas entre várias (o User pode entrar na divisão). Subtraídas da
  fatura: **Meu = Fatura − Não é meu**.
- Mensagem de conta por pessoa, enviada na mão pelo WhatsApp.
- Orçamento mensal: teto = renda, gasto = meu + gastos fixos, com ritmo
  e sobra; gastos fixos marcados como pagos no mês.
- "Falta pagar": o que ainda sai do meu bolso no mês: o que falta das faturas
  menos o que os outros ainda vão me pagar, mais os gastos fixos não pagos.

## Fora de escopo

- Qualquer integração bancária ou importação de extrato (OFX/CSV).
- Lista das compras "minhas" ligada à fatura ou ao orçamento (o caderno
  "Meus gastos" é só anotação e não entra em conta nenhuma), categorias,
  regras, relatórios, IA.
- Pix, débito, conta corrente, benefício (VR/VA), quinzenas.
- Fechamento, vencimento e limite do cartão.
- Saldo de dívida acumulado por pessoa entre meses e qualquer envio
  **automático** de cobrança (marcar uma fatia como paga existe: spec 03 §
  Recebido).
- Múltiplos usuários compartilhando os mesmos dados (household).
- App nativo, multi-moeda, investimentos, monetização.

## Glossário

| Termo     | Significado                                                                  |
| --------- | ---------------------------------------------------------------------------- |
| User      | Quem tem conta no sistema (login). Dados isolados dos demais Users           |
| Person    | Quem gastou: o próprio User (`isSelf`, "Eu") ou um familiar. Não faz login   |
| Account   | Cartão de crédito: só nome e logo                                            |
| Invoice   | Fatura de um cartão num mês: valor do banco digitado e os pagamentos feitos  |
| Charge    | Compra anotada como "não é meu", com parcelas                                |
| Split     | Fatia de uma Charge para uma Person; a soma fecha no valor da parcela        |
| Meu       | Fatura do mês − Não é meu                                                    |
| Não é meu | Soma das fatias de Persons não-self no mês. Sem saldo nem controle de dívida |
| Orçamento | Teto mensal = renda; gasto = meu + gastos fixos                              |
