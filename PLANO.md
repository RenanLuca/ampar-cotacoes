# Motor de cotações: plano inicial e escopo

Teste prático Pancore / Liga Proteção Veicular · entrega **quinta 17/12/2026 às 19h**.
Fontes: `docs/manual-do-teste-motor-de-cotacoes.pdf`, `docs/playbook.md`, `docs/dados.json`.

---

## 1. Decisões de stack (e por quê)

| Pergunta | Decisão | Motivo |
|---|---|---|
| Precisa de banco? | **Sim, Supabase (Postgres + Auth)** | Login real com perfis, configuração editável, cotação gravada como retrato, proposta pública por link, funil. Tudo isso exige persistência. "Dado fixo no código" reprova. |
| Next ou React puro? | **Next.js (App Router)** | É a stack pedida no teste. E ajuda de verdade: o cálculo roda no servidor (Server Actions), a chave de serviço nunca vai pro navegador, a proposta pública é renderizada no servidor (abre rápido no celular). |
| Onde roda o cálculo? | **Função pura em TS, executada no servidor** | O motor recebe entrada + dados e devolve o resultado. Nos testes, os dados vêm do `dados.json`; em produção, do Supabase. Mesmo código nos dois. |
| Deploy | **Vercel** | Pedido no teste, integra com Next. |

### Bibliotecas

- **Base:** Next.js (versão estável mais recente), React 19, TypeScript `strict`, Tailwind CSS v4
- **UI:** shadcn/ui (Radix por baixo), Radix primitives quando o shadcn não tiver, `@radix-ui/react-icons`
- **Dados no cliente:** `@tanstack/react-query` (mutações do funil e da configuração, cache, invalidação)
- **Feedback:** `react-hot-toast`
- **Formulários:** `react-hook-form` + `zod` + `@hookform/resolvers` (o mesmo schema zod valida no cliente e no servidor)
- **Supabase:** `@supabase/ssr` + `@supabase/supabase-js`, Supabase CLI para migrations e tipos gerados
- **Funil:** `@dnd-kit/core` (arrastar entre etapas no desktop, menu "Mover para" no celular)
- **Datas:** `date-fns` com locale pt-BR
- **Testes:** `vitest` (motor de cálculo)

---

## 2. Escopo

### Dentro

1. **Login** (Supabase Auth, e-mail e senha) com dois perfis: `admin` e `vendedor`. Sem login não se vê nada, exceto a proposta pública.
2. **Nova negociação:** cliente (nome, celular, e-mail) + veículo (placa, tipo, marca, modelo, ano, valor FIPE, UF de circulação). Busca na API FIPE **e** digitação manual.
3. **Cotador:** planos lado a lado (mensalidade, adesão, participação, serviços), adicionais por plano, cupom 5/10/15%, adesão combinada por plano, escolha do plano. Recalcula ao vivo.
4. **Gerar cotação:** número sequencial, retrato imutável (R26). Fora da tabela também grava, com o motivo em linguagem clara. Erros (R1 a R3, R13, R21, R22) bloqueiam e aparecem para o vendedor.
5. **Proposta pública** `/p/[token]`: sem login, marca da seguradora, cara de documento, mobile-first, botão de WhatsApp do vendedor, "Salvar PDF" (print CSS). Validade = data + 7 dias.
6. **Funil:** Novo lead → Cotação → Em negociação → Venda / Perdida (com motivo da perda). Histórico de mudanças de etapa.
7. **Histórico de cotações** com filtros e link da proposta.
8. **Início:** resumo do dia (negociações abertas, propostas enviadas, vendas, conversão).
9. **Configuração (só admin):** Regionais (UFs), Bases (regionais), Serviços, Adicionais (preço e conflitos), Planos (composição por regional: serviços + adicionais com preço), Tabelas de preço (vigência e faixas), Usuários. Lista de veículos só importada.
10. **Marca própria da seguradora** (diferencial): nome, logo SVG, paleta, aplicada no app e na proposta.

### Diferenciais que valem o tempo

- **Tela "Conferência"** (admin): roda os 10 casos do `dados.json` contra o banco **ao vivo** e mostra ✓ / ✗ ao centavo. Prova pro avaliador que tudo bate.
- **`POST /api/cotar`** (autenticado): recebe a entrada no formato exato do playbook e devolve o resultado no formato do `esperado`. Facilita os "outros casos que você não viu".
- Compartilhar proposta direto no WhatsApp do cliente (`wa.me` com mensagem pronta).

### Fora (vai pras observações da entrega)

- Edição da lista de veículos (só importada, como o teste permite).
- Multi-empresa, notificações, assinatura digital, pagamento.
- PDF gerado no servidor (usamos impressão do navegador com CSS de impressão).

---

## 3. Modelo de dados (Supabase)

Dinheiro sempre `integer` em centavos. IDs de configuração em `text` (os mesmos do `dados.json`).

**Configuração**
- `regionais(id, nome)` · `regional_ufs(uf PK, regional_id)`: UF como PK garante "cada estado em uma regional só" (R1)
- `bases(id, nome, publico)` · `base_regionais(base_id, regional_id)`
- `categorias(id, nome, tipo_veiculo, desempate)`
- `servicos(id, nome, tipo)`
- `adicionais(id, nome, preco_centavos)` · `adicional_conflitos(adicional_id, conflita_com)`
- `planos(id, nome, descricao, tipo_veiculo, ordem)` · `plano_regionais(plano_id, regional_id)`
- `plano_servicos(plano_id, regional_id, servico_id, detalhe, ordem)`
- `plano_adicionais(plano_id, regional_id, adicional_id, preco_centavos)`
- `tabelas(id, regional_id, nome, vigente_de, vigente_ate null, adesao_padrao_centavos, lista_id)`
- `faixas(id, tabela_id, categoria_id, fipe_de_centavos, fipe_ate_centavos, adesao_centavos null, participacao_tipo, participacao_centavos null, participacao_bps null, cobra_rastreador)`
- `faixa_mensalidades(faixa_id, plano_id, mensalidade_centavos)`
- `listas_veiculos(id)` · `lista_itens(lista_id, categoria_id, marca, marca_norm, ano_minimo, tipo 'versao'|'familia', nome, nome_norm)` com índice em `(lista_id, marca_norm)`. ~16 mil linhas.
- Teto (R11) é **derivado** do maior `fipe_ate` da categoria, pra continuar certo depois de editar faixas.

**Operação**
- `profiles(id → auth.users, nome, whatsapp, papel, base_id)`
- `negociacoes(id, numero, etapa, motivo_perda, cliente_nome, cliente_celular, cliente_email, veiculo_placa, veiculo_tipo, veiculo_marca, veiculo_modelo, veiculo_ano, valor_fipe_centavos, uf, vendedor_id, base_id, criado_em, atualizado_em)`
- `negociacao_eventos(id, negociacao_id, de_etapa, para_etapa, usuario_id, criado_em)`
- `cotacoes(id, numero serial, negociacao_id, token_publico, status 'ok'|'fora_da_tabela', motivo, criado_por, criado_em, valida_ate, snapshot jsonb, + colunas-chave pra filtro)`. Retrato imutável: sem `update` nas policies.

**Segurança (RLS)**
- Configuração: `select` pra autenticado, escrita só `papel = 'admin'`.
- Negociações e cotações: vendedor vê as próprias; admin vê todas.
- Proposta pública: função `security definer` `proposta_publica(token)` liberada pro `anon`, que devolve **só** o snapshot daquele token (sem listar nada).
- `SUPABASE_SERVICE_ROLE_KEY` só no script de seed e no servidor, nunca em `NEXT_PUBLIC_*`. `.env*` no `.gitignore`.

---

## 4. Motor de cálculo (o coração do teste)

```
src/lib/cotacao/
  tipos.ts          entrada, resultado (ok | fora_da_tabela | erro), códigos de erro
  dinheiro.ts       divisão com meio centavo pra cima (inteiros), formatação BRL
  normalizar.ts     R7: sem acento, maiúscula, só letras e números
  motor.ts          cotar(entrada, dados) → resultado. Puro, sem I/O
  fonte-json.ts     monta `dados` a partir do dados.json (testes)
  fonte-supabase.ts monta `dados` a partir do banco (produção)
  motor.test.ts     os 10 casos + um teste por regra/código de erro
```

Ordem das regras: regional (R1–R3) → tabela vigente (R4) → categoria pela lista (R5–R9) → faixa e teto (R10–R11) → planos (R12–R13) → adesão, participação, rastreador (R14–R17) → serviços e adicionais (R18–R21) → cupom e adesão combinada (R22–R24) → validade (R25).

Testes além dos 10 casos: `uf_sem_regional`, `uf_obrigatoria`, `regional_fora_da_base`, `base_inexistente`, `sem_tabela_vigente`, `ano_nao_coberto`, `sem_faixa` (van/caminhão), `plano_indisponivel`, `adicionais_conflitantes`, cupom inválido, UF minúscula, `vigente_ate` inclusivo, família mais longa vence, desempate entre categorias, arredondamento 1.806,105 → 1.806,11.

---

## 5. Telas e rotas

```
/login
/                         Início (resumo do dia)
/negociacoes              Funil (kanban)
/negociacoes/nova         Fluxo: Cliente → Veículo → Cotar e ajustar → Gerar
/negociacoes/[id]         Detalhe: dados, cotações, etapa, enviar proposta
/cotacoes                 Histórico e propostas
/config/regionais | bases | servicos | adicionais | planos | tabelas | tabelas/[id] | usuarios | conferencia
/p/[token]                Proposta pública (sem login)
/api/cotar                Entrada do playbook → resultado (autenticado)
/api/fipe/...             Proxy da API FIPE com cache (evita CORS e limite)
```

Fluxo pensado pra quem vende: o cotador mostra os planos lado a lado **enquanto** o vendedor ajusta; "fora da tabela" aparece com o motivo e o que fazer; depois de gerar, um botão leva direto ao WhatsApp do cliente com o link da proposta.

---

## 6. Padrões de código e do Claude

- `CLAUDE.md` na raiz: stack, convenções, "dinheiro em centavos", "motor puro", "nunca service key no cliente", comandos (`dev`, `test`, `db:types`).
- Server Components por padrão; `"use client"` só onde há interação. Mutações por Server Actions validadas com zod.
- React Query nas telas interativas (funil, configuração), com `invalidateQueries` após mutação e toast de sucesso/erro.
- Nenhum botão sem ação: todo botão tem handler, estado de loading e feedback.
- Commits pequenos, em português, com `Co-Authored-By: Claude` (exigência do teste).
- Migrations versionadas em `supabase/migrations`, seed em `scripts/seed.ts` lendo o `dados.json`.

---

## 7. Cronograma

| Quando | Entrega |
|---|---|
| **Ter 15/12 (hoje)** | Scaffold, git, `CLAUDE.md`, motor + testes com os 10 casos passando |
| **Qua 16/12 manhã** | Supabase: schema, RLS, seed; login e layout; fonte-supabase do motor |
| **Qua 16/12 tarde** | Nova negociação + cotador + gerar cotação; proposta pública |
| **Qua 16/12 noite** | Funil, histórico, início; primeiro deploy na Vercel |
| **Qui 17/12 manhã** | Configuração (CRUDs), usuários, tela de conferência, marca |
| **Qui 17/12 até 17h** | Polimento mobile, README, manual com prints, observações, checklist em aba anônima |
| **19h** | Entrega |

---

## 8. O que eu preciso de você

1. **Projeto no Supabase** criado (URL, anon key e service role key num `.env.local`, que eu não comito).
2. **Repositório público no GitHub** e conta na **Vercel** (pro deploy).
3. **Nome da seguradora** (ou deixo três opções pra você escolher).
