@AGENTS.md

# Motor de cotações (Guarida Proteção Veicular)

Sistema de cotação de proteção veicular: o vendedor cadastra cliente e veículo, cota os planos
pelas tabelas de preço reais, gera uma cotação imutável e envia uma proposta pública. As regras
do cálculo estão em `docs/playbook.md` (R1 a R26) e os dados de origem em `docs/dados.json`.

## Stack

- Next.js 16 (App Router, `src/`), React 19, TypeScript strict, Tailwind v4
- shadcn/ui sobre Radix (`src/components/ui`), ícones **só** de `@radix-ui/react-icons`
  (o shadcn gera com lucide: ao adicionar um componente, troque o import pelo equivalente Radix)
- Supabase (Postgres, Auth, RLS) via `@supabase/ssr`
- `@tanstack/react-query` no cliente, `react-hot-toast` para feedback
- `react-hook-form` + `zod` nos formulários (o mesmo schema valida no servidor)
- `vitest` para o motor de cálculo

## Regras do projeto

- **Dinheiro é sempre inteiro, em centavos.** Nunca `float` para valor monetário. Divisões só via
  `dividirArredondando` (`src/lib/cotacao/dinheiro.ts`), meio centavo pra cima.
- **O motor (`src/lib/cotacao/motor.ts`) é puro.** Não importa Supabase nem Next. Recebe a entrada
  e uma `FonteDados`; a fonte JSON serve aos testes, a fonte Supabase à produção.
- **Nenhum valor de tabela escrito no código.** Tudo vem do banco (seed a partir do `dados.json`).
- **A cotação gerada é um retrato:** grava o resultado completo em `cotacoes.snapshot` e nunca é
  atualizada. Tabela mudou? Gera-se outra cotação.
- **Segurança:** a `SUPABASE_SERVICE_ROLE_KEY` só existe no servidor (`src/lib/supabase/admin.ts`,
  com `import "server-only"`) e no script de seed. Nada de chave em `NEXT_PUBLIC_*` além da URL e da
  anon key. Toda Server Action e Route Handler revalida a sessão e o papel.
- **Todo botão tem ação**, estado de carregamento e feedback (toast). Sem tela de mentira.
- Server Components por padrão; `"use client"` só onde há interação.
- Textos da interface em português do Brasil. Código em português quando é do domínio
  (cotação, faixa, plano), inglês quando é técnico genérico.
- Datas no formato `AAAA-MM-DD` no banco e no motor; exibição com `date-fns` em pt-BR.

## Comandos

- `npm run dev` · `npm run build` · `npm run typecheck` · `npm run lint`
- `npm test`: roda o motor contra os 10 casos de conferência e os testes por regra
- `npm run db:setup`: aplica as migrations, carrega o `dados.json` e cria os usuários de teste
  (precisa do `.env.local`; `-- --recarregar` apaga e recarrega a configuração)

## Commits

Commits pequenos, mensagem em português, sempre com
`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (exigência do teste).
