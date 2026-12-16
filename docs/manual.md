# Manual de como cotar · Ampar Proteção Veicular

**App:** https://ampar-cotacoes.vercel.app

| Perfil | Login | O que faz |
|---|---|---|
| Vendedor | `avaliacao.vendedor@ampar.app` | cadastra clientes, cota, envia propostas e move o funil (vê só as próprias negociações) |
| Administrador | `avaliacao.admin@ampar.app` | tudo o que o vendedor faz, em todas as negociações, mais a Configuração |

As senhas seguem junto com a entrega do teste.

O caminho de uma venda, em seis passos: **nova negociação → cotar → gerar a cotação → enviar a
proposta → acompanhar no funil → venda ou perda.**

---

## 1. Entrar

Abra o link e entre com o e-mail e a senha. Sem login ninguém vê nem muda nada; só a proposta do
cliente abre sem login.

![Tela de entrada](manual/01-login.jpg)

## 2. Início

O resumo do dia: negociações abertas e, no período escolhido em **Período** (7, 15 ou 30 dias),
cotações, propostas enviadas e vendas com a conversão. Embaixo,
o que pede atenção: **quem abriu a proposta** (hora boa para chamar no WhatsApp), **propostas
vencendo** nos próximos 2 dias e **leads sem cotação**.

![Início do vendedor](manual/02-inicio.jpg)

## 3. Nova negociação

Menu **Nova negociação** (ou o botão no Início e no Funil).

1. **Cliente:** nome e celular (WhatsApp). E-mail é opcional.
2. **Veículo:** escolha Carro, Moto ou Caminhão e busque na FIPE: marca, modelo e ano. Aparece um
   resumo em verde com o veículo, o código FIPE e o valor, que vem sozinho. Se a FIPE estiver fora
   do ar ou o carro não aparecer, use **Digitar à mão**.
3. **Estado onde circula:** é ele que define a regional e a tabela de preços. Placa é opcional.
4. **Salvar e cotar** leva direto para os planos. **Salvar como lead** guarda para cotar depois.

**Cliente repetido:** se o celular ou a placa já estão em outra negociação, aparece um aviso em
amarelo com o número, a etapa e o vendedor dela, mesmo que seja de um colega. O aviso não impede de
salvar: serve para continuar pela negociação que já existe e o cliente não receber duas propostas.

![Nova negociação preenchida](manual/03-nova-negociacao.jpg)

## 4. Cotar

Os planos disponíveis para aquele veículo aparecem lado a lado, já com o preço certo. Acima deles, as
etiquetas mostram de onde veio o preço: regional, tabela, categoria e faixa de FIPE.

- **Escolher o plano:** marca o plano que o cliente quer (pode deixar sem escolher; a proposta mostra
  todos e o cliente decide).
- **Adicionais:** cada plano tem os seus. Marcar soma o preço na mensalidade daquele plano.
  Adicionais que não combinam entre si não podem ir juntos.
- **Cupom de desconto:** 5, 10 ou 15%. Vale só para a mensalidade, em todos os planos.
- **Adesão:** é a da tabela (R$ 249,99). Em **Combinar** você acerta outro valor com o cliente,
  plano a plano. A mensalidade não é editável.

O **Resumo** à direita mostra plano, mensalidade, adesão, participação e a validade da proposta
(7 dias). Os valores se atualizam na hora.

![Cotador com o Principal escolhido e um adicional](manual/04-cotador.jpg)

## 5. Gerar a cotação

Clique em **Gerar cotação**. Ela ganha um número e vira um retrato: **não muda mais**, nem se a tabela
de preços mudar depois. Precisa de outros valores? Clique em **Nova cotação** na negociação.

**Renovar:** a proposta venceu ou a tabela mudou? Na cotação, **Renovar proposta** (ou **Recotar com
estes ajustes**, se ainda estiver válida) abre o cotador com o mesmo plano, adicionais, cupom e adesão
da cotação anterior, já recalculados pela tabela de hoje. É só conferir e gerar a nova cotação.

![Renovar com os mesmos ajustes](manual/15-renovar.jpg)

Na página da negociação ficam os dados do cliente e do veículo (com atalhos para conversar, ligar e
mandar e-mail), as cotações geradas e o histórico de tudo o que aconteceu.

![Negociação com a cotação gerada](manual/05-negociacao.jpg)

## 6. Enviar a proposta

Na cotação gerada:

- **Enviar no WhatsApp** abre a conversa com o cliente já com a mensagem e o link;
- **Copiar link** copia o endereço para mandar por onde quiser;
- **Ver proposta** abre a proposta como o cliente vê.

Ao enviar, a negociação passa para **Em negociação** no funil. Quando o cliente abre o link, o sistema
avisa: a cotação ganha a marca **Vista** e aparece no Início em "Abriram a proposta".

## 7. A proposta do cliente

Abre sem login, no computador e no celular. Traz o cliente e o veículo, os planos com mensalidade e
serviços (o escolhido em destaque), a adesão, a participação em evento, a validade e o contato do
vendedor. Cada plano tem o seu botão **Quero o (plano)**, que abre o WhatsApp do vendedor com a
mensagem pronta dizendo o plano e o valor escolhidos. Embaixo ficam **Falar com o consultor**, para
tirar dúvidas, e **Salvar em PDF** (sai em uma folha A4). Se a proposta venceu, os botões dos planos
somem e o cliente pode pedir os valores atualizados.

![Proposta no computador](manual/06-proposta.jpg)

<img src="manual/07-proposta-celular.jpg" alt="Proposta no celular" width="320">

## 8. Funil

Cada negociação é um cartão numa etapa: **Novo lead → Cotação → Em negociação → Venda** ou
**Perdida**. Arraste o cartão entre as etapas ou use o menu (⋮) do cartão. Regras:

- **Venda** exige uma cotação válida;
- **Perdida** pede o motivo (dá para reabrir depois).

O administrador vê as negociações de todos e pode filtrar por vendedor.

![Funil de negociações](manual/08-funil.jpg)

## 9. Histórico e propostas

Todas as cotações geradas, com plano, mensalidade, validade e situação (válida, enviada, vista,
vencida, fora da tabela). Dá para buscar por cliente ou número e filtrar pela situação e pela
validade (vencem hoje, em 3 dias, em 7 dias, já vencidas).

![Histórico e propostas](manual/09-historico.jpg)

## 10. Quando o veículo está fora da tabela

A cotação é gravada mesmo assim, sem planos e **com o motivo**, para o vendedor saber o que dizer ao
cliente:

| Motivo | O que significa |
|---|---|
| Acima do teto | o valor FIPE passa do limite da categoria (R$ 150 mil para carro, R$ 80 mil para moto) |
| Sem plano para esse veículo | o modelo não está na lista de veículos da tabela |
| Ano não coberto | o veículo é mais velho que o ano mínimo da marca (a mensagem diz desde quando cobre) |
| Sem faixa | a categoria não tem preço na tabela (hoje, van e caminhão) |

Se for erro de digitação, use **Corrigir dados** e cote de novo.

![Cotação fora da tabela](manual/14-fora-da-tabela.jpg)

---

## Para o administrador: Configuração

O menu **Configuração** só aparece para o administrador.

No **Início**, o administrador vê também o **Desempenho por vendedor** no mesmo período: negociações em aberto,
cotações, propostas enviadas, propostas abertas pelo cliente, vendas, perdidas e a conversão. Clicar no
nome abre o Funil filtrado por aquele vendedor.

![Desempenho por vendedor](manual/16-desempenho.jpg)

| Tela | O que se edita |
|---|---|
| Regionais | os estados de cada regional |
| Bases | as regionais que cada base atende (o vendedor cota pela base dele) |
| Serviços | nome e tipo: **Assistência** (guincho, chaveiro, pane…) ou **Benefício** (colisão, roubo, terceiros…) |
| Adicionais | nome, preço e com quais outros adicionais não podem ir juntos |
| Planos | dados do plano, as regionais onde é vendido e, por regional, os serviços incluídos e os adicionais oferecidos |
| Tabelas de preços | vigência de cada tabela e, em **Faixas**, a mensalidade de cada plano, a adesão e a participação por faixa de FIPE |
| Lista de veículos | consulta dos 16 mil modelos importados (só leitura) |
| Usuários | criar vendedores e administradores, base, WhatsApp e ativar ou desativar o acesso |
| Conferência | os 10 casos de conferência rodando contra o banco agora |

**Mudar preço a partir de uma data:** crie uma tabela nova copiando a atual e defina a vigência. As
cotações já geradas não mudam.

![Tabelas de preços](manual/10-tabelas.jpg)

![Faixas de uma tabela](manual/12-faixas.jpg)

![Composição de um plano por regional](manual/13-plano.jpg)

A **Conferência** mostra, a qualquer momento, se o motor ainda bate os 10 casos ao centavo com as
tabelas que estão no banco. Se alguém mudar uma tabela e um caso deixar de bater, aparece aqui.

![Conferência dos 10 casos](manual/11-conferencia.jpg)
