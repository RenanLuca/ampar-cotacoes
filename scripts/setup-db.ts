/**
 * Prepara o banco do Supabase:
 *   1. aplica as migrations de supabase/migrations que ainda não rodaram;
 *   2. carrega as tabelas do docs/dados.json (se o banco estiver vazio, ou com --recarregar);
 *   3. cria os usuários de teste (admin e vendedor).
 *
 * Uso: npm run db:setup            (idempotente)
 *      npm run db:setup -- --recarregar   (apaga e recarrega a configuração; não mexe em negociações)
 *
 * Precisa no .env.local: DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.
 */
import { randomBytes } from "node:crypto";
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

import { normalizar } from "../src/lib/cotacao/normalizar";
import type { DadosJson } from "../src/lib/cotacao/fonte-json";

const raiz = join(__dirname, "..");
const recarregar = process.argv.includes("--recarregar");

function exigir(nome: string): string {
  const valor = process.env[nome];
  if (!valor) {
    console.error(`Falta a variável ${nome} no .env.local`);
    process.exit(1);
  }
  return valor;
}

const sql = postgres(exigir("DATABASE_URL"), { prepare: false, onnotice: () => {} });

async function aplicarMigrations() {
  await sql`create schema if not exists interno`;
  await sql`create table if not exists interno.migracoes (nome text primary key, aplicada_em timestamptz default now())`;
  const aplicadas = new Set((await sql<{ nome: string }[]>`select nome from interno.migracoes`).map((r) => r.nome));
  const pasta = join(raiz, "supabase", "migrations");
  const arquivos = readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort();

  for (const arquivo of arquivos) {
    if (aplicadas.has(arquivo)) continue;
    console.log(`→ aplicando ${arquivo}`);
    const conteudo = readFileSync(join(pasta, arquivo), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(conteudo);
      await tx`insert into interno.migracoes (nome) values (${arquivo})`;
    });
  }
}

async function carregarDados() {
  const [{ total }] = await sql<{ total: number }[]>`select count(*)::int as total from public.tabelas`;
  if (total > 0 && !recarregar) {
    console.log("✓ tabelas já carregadas (use --recarregar para apagar e carregar de novo)");
    return;
  }

  const dados = JSON.parse(readFileSync(join(raiz, "docs", "dados.json"), "utf8")) as DadosJson;
  console.log("→ carregando dados.json");

  await sql.begin(async (tx) => {
    if (recarregar) {
      await tx`truncate public.faixa_mensalidades, public.faixas, public.tabelas, public.lista_marcas,
        public.listas_veiculos, public.plano_adicionais, public.plano_servicos, public.plano_regionais,
        public.adicional_conflitos, public.base_regionais, public.regional_ufs cascade`;
      await tx`delete from public.planos`;
      await tx`delete from public.adicionais`;
      await tx`delete from public.servicos`;
    }

    for (const r of dados.regionais) {
      await tx`insert into public.regionais (id, nome) values (${r.id}, ${r.nome}) on conflict (id) do update set nome = excluded.nome`;
      for (const uf of r.ufs) {
        await tx`insert into public.regional_ufs (uf, regional_id) values (${uf.toUpperCase()}, ${r.id})`;
      }
    }

    for (const b of dados.bases) {
      await tx`insert into public.bases (id, nome, publico) values (${b.id}, ${b.nome}, ${b.publico})
        on conflict (id) do update set nome = excluded.nome, publico = excluded.publico`;
      for (const r of b.regionais) {
        await tx`insert into public.base_regionais (base_id, regional_id) values (${b.id}, ${r})`;
      }
    }

    for (const c of dados.categorias) {
      await tx`insert into public.categorias (id, nome, tipo_veiculo, desempate)
        values (${c.id}, ${c.nome}, ${c.tipo_veiculo}, ${c.desempate})
        on conflict (id) do update set nome = excluded.nome, tipo_veiculo = excluded.tipo_veiculo, desempate = excluded.desempate`;
    }

    for (const s of dados.servicos) {
      await tx`insert into public.servicos (id, nome, tipo) values (${s.id}, ${s.nome}, ${s.tipo})`;
    }

    for (const a of dados.adicionais) {
      await tx`insert into public.adicionais (id, nome, preco_centavos) values (${a.id}, ${a.nome}, ${a.preco_centavos})`;
    }
    for (const a of dados.adicionais) {
      for (const outro of a.conflita_com) {
        await tx`insert into public.adicional_conflitos (adicional_id, conflita_com) values (${a.id}, ${outro})`;
      }
    }

    for (const p of dados.planos) {
      await tx`insert into public.planos (id, nome, descricao, tipo_veiculo, ordem)
        values (${p.id}, ${p.nome}, ${p.descricao}, ${p.tipo_veiculo}, ${p.ordem})`;
      for (const r of p.regionais) {
        await tx`insert into public.plano_regionais (plano_id, regional_id) values (${p.id}, ${r})`;
      }
      for (const [regional, comp] of Object.entries(p.composicao)) {
        const servicos = comp.servicos.map((s, i) => ({
          plano_id: p.id,
          regional_id: regional,
          servico_id: s.servico,
          detalhe: s.detalhe ?? null,
          ordem: i,
        }));
        if (servicos.length) await tx`insert into public.plano_servicos ${tx(servicos)}`;
        const adicionais = comp.adicionais.map((a, i) => ({
          plano_id: p.id,
          regional_id: regional,
          adicional_id: a.adicional,
          preco_centavos: a.preco_centavos,
          ordem: i,
        }));
        if (adicionais.length) await tx`insert into public.plano_adicionais ${tx(adicionais)}`;
      }
    }

    for (const [listaId, porCategoria] of Object.entries(dados.listas_de_veiculos)) {
      await tx`insert into public.listas_veiculos (id, descricao) values (${listaId}, ${"Lista de veículos " + listaId})`;
      const linhas = Object.entries(porCategoria).flatMap(([categoria, marcas]) =>
        marcas.map((m) => ({
          lista_id: listaId,
          categoria_id: categoria,
          marca: m.marca,
          marca_norm: normalizar(m.marca),
          ano_minimo: m.ano_minimo,
          familias: m.familias,
          versoes: m.versoes,
        })),
      );
      for (let i = 0; i < linhas.length; i += 50) {
        await tx`insert into public.lista_marcas ${tx(linhas.slice(i, i + 50))}`;
      }
    }

    for (const t of dados.tabelas) {
      await tx`insert into public.tabelas (id, regional_id, nome, vigente_de, vigente_ate, adesao_padrao_centavos, lista_id)
        values (${t.id}, ${t.regional}, ${t.nome}, ${t.vigente_de}, ${t.vigente_ate}, ${t.adesao_padrao_centavos}, ${t.lista_de_veiculos})`;
      for (const f of t.faixas) {
        const [{ id }] = await tx<{ id: string }[]>`insert into public.faixas
          (tabela_id, categoria_id, fipe_de_centavos, fipe_ate_centavos, adesao_centavos,
           participacao_tipo, participacao_centavos, participacao_bps, cobra_rastreador)
          values (${t.id}, ${f.categoria}, ${f.fipe_de_centavos}, ${f.fipe_ate_centavos}, ${f.adesao_centavos},
           ${f.participacao.tipo},
           ${f.participacao.tipo === "fixa" ? f.participacao.centavos : null},
           ${f.participacao.tipo === "percentual" ? f.participacao.bps : null},
           ${f.cobra_rastreador})
          returning id`;
        const mensalidades = Object.entries(f.mensalidades).map(([plano, centavos]) => ({
          faixa_id: id,
          plano_id: plano,
          mensalidade_centavos: centavos,
        }));
        if (mensalidades.length) await tx`insert into public.faixa_mensalidades ${tx(mensalidades)}`;
      }
    }
  });

  const [contagem] = await sql`select
    (select count(*) from public.regionais)::int as regionais,
    (select count(*) from public.bases)::int as bases,
    (select count(*) from public.planos)::int as planos,
    (select count(*) from public.servicos)::int as servicos,
    (select count(*) from public.adicionais)::int as adicionais,
    (select count(*) from public.faixas)::int as faixas,
    (select coalesce(sum(cardinality(familias) + cardinality(versoes)), 0)::int from public.lista_marcas) as modelos`;
  console.log("✓ dados carregados:", contagem);
}

type UsuarioTeste = { email: string; nome: string; papel: "admin" | "vendedor"; envSenha: string; whatsapp: string };

const USUARIOS: UsuarioTeste[] = [
  { email: "admin@ampar.app", nome: "Ana Administradora", papel: "admin", envSenha: "SEED_SENHA_ADMIN", whatsapp: "11990000001" },
  { email: "vendedor@ampar.app", nome: "Victor Vendedor", papel: "vendedor", envSenha: "SEED_SENHA_VENDEDOR", whatsapp: "11990000002" },
  // Acessos entregues a quem avalia o teste: separados dos de desenvolvimento, com senha própria.
  { email: "avaliacao.admin@ampar.app", nome: "Carla Coordenadora", papel: "admin", envSenha: "AVALIACAO_SENHA_ADMIN", whatsapp: "11990000003" },
  { email: "avaliacao.vendedor@ampar.app", nome: "Bruno Barbosa", papel: "vendedor", envSenha: "AVALIACAO_SENHA_VENDEDOR", whatsapp: "11990000004" },
];

const DOMINIOS_ANTIGOS = ["@norte.app", "@guarida.app"];

async function criarUsuarios() {
  const supabase = createClient(exigir("NEXT_PUBLIC_SUPABASE_URL").replace(/^(https?:\/\/[^/]+).*$/, "$1"), exigir("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  for (const u of USUARIOS) {
    const [existente] = await sql<{ id: string }[]>`select id from auth.users where email = ${u.email}`;
    let id = existente?.id;

    // A marca mudou (Guarida, depois Norte, agora Ampar): quem já existia com um domínio antigo é
    // renomeado, e mantém o mesmo usuário, a mesma senha e as mesmas negociações.
    for (const dominio of DOMINIOS_ANTIGOS) {
      if (id) break;
      const antigo = u.email.replace("@ampar.app", dominio);
      const [legado] = await sql<{ id: string }[]>`select id from auth.users where email = ${antigo}`;
      if (legado) {
        const { error } = await supabase.auth.admin.updateUserById(legado.id, { email: u.email, email_confirm: true });
        if (error) throw error;
        await sql`update public.profiles set email = ${u.email} where id = ${legado.id}`;
        id = legado.id;
        console.log(`→ usuário renomeado: ${antigo} → ${u.email}`);
      }
    }

    if (!id) {
      let senha = process.env[u.envSenha];
      if (!senha) {
        senha = `Ampar-${randomBytes(6).toString("base64url")}`;
        appendFileSync(join(raiz, ".env.local"), `\n${u.envSenha}=${senha}\n`);
        console.log(`  senha de ${u.email} gerada e gravada em .env.local (${u.envSenha})`);
      }
      const { data, error } = await supabase.auth.admin.createUser({
        email: u.email,
        password: senha,
        email_confirm: true,
        user_metadata: { nome: u.nome },
      });
      if (error) throw error;
      id = data.user.id;
      console.log(`→ usuário criado: ${u.email}`);
    }

    await sql`update public.profiles
      set nome = ${u.nome}, papel = ${u.papel}, whatsapp = ${u.whatsapp},
          base_id = coalesce(base_id, 'ligados-internos'), ativo = true
      where id = ${id}`;
  }
  console.log("✓ usuários de teste prontos:", USUARIOS.map((u) => `${u.email} (${u.papel})`).join(", "));
}

async function main() {
  await aplicarMigrations();
  await carregarDados();
  await criarUsuarios();
  await sql.end();
}

main().catch(async (e) => {
  console.error(e);
  await sql.end({ timeout: 1 });
  process.exit(1);
});
