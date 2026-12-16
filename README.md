# Ampar Proteção Veicular · Motor de cotações

[![CI](https://github.com/RenanLuca/ampar-cotacoes/actions/workflows/ci.yml/badge.svg)](https://github.com/RenanLuca/ampar-cotacoes/actions/workflows/ci.yml)

**App publicado:** https://ampar-cotacoes.vercel.app

**Manual de como cotar (com as telas):** [docs/manual.md](docs/manual.md)

| Perfil | Login | O que vê |
|---|---|---|
| Administrador | `avaliacao.admin@ampar.app` | tudo, mais a Configuração (tabelas, planos, usuários e a Conferência dos 10 casos) |
| Vendedor | `avaliacao.vendedor@ampar.app` | as próprias negociações, o cotador e o histórico |

As senhas seguem junto com a entrega do teste.

Sistema de cotação de proteção veicular feito para o teste de Desenvolvedor(a) Full Stack Júnior.
O vendedor cadastra o cliente e o veículo, cota os planos pelas tabelas de preço reais, gera uma
cotação (que vira um retrato imutável) e manda ao cliente um link de proposta com cara de documento.
O administrador mantém as regionais, bases, planos, tabelas e usuários, e confere o motor contra os
10 casos do `dados.json` sem sair do sistema.

## Stack

| | |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript strict |
| Interface | Tailwind v4, shadcn/ui sobre Radix, `@radix-ui/react-icons`, `react-hot-toast` |
| Dados no cliente | `@tanstack/react-query`, `react-hook-form` + `zod` (o mesmo schema valida no servidor) |
| Banco e login | Supabase (Postgres, Auth, RLS) via `@supabase/ssr` |
| Testes | `vitest` (motor contra os 10 casos e testes por regra) |

## Como rodar

Precisa de Node 22+ e de um projeto no Supabase.

```bash
npm install
cp .env.example .env.local   # preencha com os dados do seu projeto Supabase
npm run db:setup             # cria as tabelas, carrega o dados.json e cria os usuários de teste
npm run dev
```

`npm run db:setup` faz tudo pela conexão direta do Postgres (`DATABASE_URL`):

1. aplica as migrations de `supabase/migrations` (anota as já aplicadas);
2. carrega regionais, bases, planos, tabelas, faixas e a lista de veículos do `docs/dados.json`
   (só se o banco estiver vazio; `npm run db:setup -- --recarregar` apaga e carrega de novo, sem tocar
   nas negociações);
3. cria os usuários de teste (`admin@` e `vendedor@ampar.app`, para desenvolver, e `avaliacao.admin@` e
   `avaliacao.vendedor@ampar.app`, entregues a quem avalia). Se a senha de algum não estiver no
   `.env.local` (`SEED_SENHA_*`, `AVALIACAO_SENHA_*`), ele gera uma e a grava lá.

### Variáveis de ambiente

| Variável | Onde é usada |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | navegador e servidor (públicas por natureza; o RLS protege os dados) |
| `SUPABASE_SERVICE_ROLE_KEY` | só no servidor (`src/lib/supabase/admin.ts`, com `server-only`): gravar a cotação, criar usuários, ler a lista de veículos |
| `DATABASE_URL` | só no `db:setup` (não vai para a Vercel) |

Nenhuma chave está no código. `.env*` está no `.gitignore` (menos o `.env.example`).

### Outros comandos

```bash
npm test            # motor contra os 10 casos de conferência + testes por regra
npm run typecheck   # gera os tipos das rotas e roda o tsc
npm run lint
npm run build
```

### CI

A cada push na `main` e em todo pull request, o GitHub Actions roda os tipos, o lint, os testes do
motor e o build (`.github/workflows/ci.yml`). O build usa chaves fictícias: nenhuma chave real entra
no CI.

### Deploy (Vercel)

O projeto está ligado ao repositório: cada push na `main` publica sozinho. As funções rodam em
`pdx1` (Oregon, `vercel.json`), a mesma região do banco no Supabase, para cada tela não atravessar o
continente várias vezes. Para publicar outra cópia, importe o repositório na Vercel e cadastre `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
e `SUPABASE_SERVICE_ROLE_KEY`. No Supabase, em Authentication, desligue o cadastro público
(“Allow new users to sign up”): os acessos são criados pelo administrador em Configuração › Usuários.

## Como está organizado

```
src/
  lib/cotacao/        o motor (puro: não importa Next nem Supabase)
    motor.ts          cotar(entrada, fonte): regras R1 a R25 do playbook (R26, o retrato, fica na action)
    dinheiro.ts       centavos inteiros; divisão com meio centavo pra cima
    fonte-json.ts     fonte de dados dos testes (lê o dados.json)
    fonte-supabase.ts fonte de produção (catálogo em cache, invalidado quando a configuração muda)
    motor.test.ts     os 10 casos + testes por regra
  app/
    (app)/            telas internas (login obrigatório)
      negociacoes/    funil, nova negociação, detalhe, cotador
      cotacoes/       histórico de cotações geradas
      config/         configuração (só administrador)
    p/[token]/        proposta pública (sem login, link com token aleatório)
    api/cotar/        o motor por HTTP (simulação; aceita uma entrada ou uma lista)
    api/fipe/         proxy da tabela FIPE para preencher marca, modelo, ano e valor
    actions/          Server Actions (toda action revalida sessão e papel)
supabase/migrations/  schema, RLS e funções
scripts/setup-db.ts   migrations + carga do dados.json + usuários de teste
```

## Fluxo do vendedor

1. **Nova negociação**: nome e WhatsApp do cliente, veículo pela FIPE (marca, modelo e ano preenchem
   o valor) ou digitado, estado de circulação.
2. **Cotador**: os planos aparecem calculados enquanto ele mexe em adicionais, cupom e adesão
   combinada. Fora da tabela, o motivo aparece em português e a negociação fica registrada.
3. **Gerar cotação**: o servidor recalcula tudo (não confia no que veio da tela) e grava o resultado
   completo. A cotação nunca é alterada; se a tabela mudar, gera-se outra.
4. **Enviar proposta**: WhatsApp com o link pronto ou copiar link. O sistema avisa quando o cliente abre.
5. **Funil**: arrastar entre etapas (novo lead, cotação, em negociação, venda, perdida); perda pede o
   motivo, venda exige uma cotação válida.

## Decisões e observações

- **Dinheiro em centavos inteiros** do banco à tela. As únicas divisões (percentual da FIPE e cupom)
  passam por `dividirArredondando`, com meio centavo pra cima, em `BigInt`.
- **O motor é o mesmo em todo lugar**: testes, cotador, geração da cotação, `/api/cotar` e a tela de
  Conferência usam `cotar()`. A diferença é só a fonte de dados.
- **A cotação gerada é um retrato** (`cotacoes.snapshot`): o banco tem trigger que impede alteração e
  o usuário não tem política de insert; só o servidor grava, depois de recalcular.
- **Proposta pública por token** de 36 caracteres hexadecimais aleatórios, lida por uma função
  `security definer` que devolve só aquela proposta e conta a visualização.
- **Segurança no banco, não só no app**: RLS em todas as tabelas; o anônimo não tem permissão em
  nenhuma (a proposta pública passa por uma função `security definer` que devolve só aquela); o vendedor
  vê apenas as próprias negociações e o próprio perfil; só o admin altera a configuração; a cotação
  não pode ser alterada (trigger) nem criada pelo navegador; e as regras do funil (venda exige cotação,
  perda exige motivo) valem também para quem chamar a API direto.
- **Prévia no WhatsApp**: o link da proposta abre um cartão com o logo, o número, o veículo e o preço
  escolhido (`opengraph-image`). O robô que monta a prévia não conta como "o cliente abriu": a função
  `proposta_publica` só conta a visualização quando quem pede não é robô nem está logado.
- **Cupom**: só 5, 10 ou 15%. `cupom_pct: 0` é tratado como cupom inválido (só ausente ou `null` é
  “sem cupom”).
- **Marca repetida na mesma categoria** (grafias diferentes no `dados.json`): as entradas são unidas
  antes de procurar versão e família.
- **Data da cotação**: o vendedor sempre cota com a data de hoje (fuso de São Paulo); o administrador
  pode escolher outra data, para conferir tabelas futuras ou passadas.
- **Lista de veículos é só consulta** na Configuração (16 mil modelos importados do `dados.json`);
  editar a lista ficou fora do escopo.
- **PDF da proposta** sai pela impressão do navegador, com CSS de impressão próprio; não há geração de
  PDF no servidor.
- **Carregamento e erro**: toda tela interna tem esqueleto com o mesmo desenho da página (`loading.tsx`)
  e uma tela de erro com "Tentar de novo" e o código para o suporte (`error.tsx`, `global-error.tsx`).
  A proposta pública tem a própria tela de erro, sem link para a área interna.
- **Além do pedido, pensando no dia a dia da venda**:
  - cada plano da proposta tem o botão **Quero o (plano)**, que manda ao vendedor no WhatsApp o plano e
    o valor escolhidos;
  - **aviso de cliente repetido** (mesmo celular ou placa), inclusive de outro vendedor, por uma função
    `security definer` que devolve só o resumo; o vendedor continua sem ver as negociações dos colegas;
  - **renovar** a cotação com os mesmos plano, adicionais, cupom e adesão, recalculados pela tabela
    de hoje (a cotação antiga não muda);
  - **desempenho por vendedor** no Início do administrador: cotações, enviadas, abertas, vendas e
    conversão, com filtro de 7, 15 ou 30 dias.
- **Fora do escopo**: multiempresa, notificações por e-mail, assinatura digital e pagamento.

## Autoria

Desenvolvido com o Claude Code; os commits têm o Claude como coautor, como o teste pede.
