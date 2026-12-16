import {
  ArrowRightIcon,
  CheckCircledIcon,
  ClockIcon,
  EyeOpenIcon,
  FileTextIcon,
  PaperPlaneIcon,
  PersonIcon,
  PlusIcon,
} from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";

import { EtapaBadge } from "@/components/app/etapa-badge";
import { DesempenhoVendedores } from "@/components/app/desempenho-vendedores";
import { FiltroPeriodo } from "@/components/app/filtro-periodo";
import { Pagina } from "@/components/app/pagina";
import { Button } from "@/components/ui/button";
import { exigirUsuario } from "@/lib/auth";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import { somarDias } from "@/lib/cotacao/motor";
import { formatarData, hojeSP, instanteHaDias, tempoAtras } from "@/lib/datas";
import { formatarNumero, type Etapa } from "@/lib/dominio";
import { lerPeriodo } from "@/lib/periodo";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Início" };

const ABERTAS = ["novo_lead", "cotacao", "em_negociacao"];

/** Tons leves para os ícones: dão cor à tela sem pesar. */
const TONS = {
  marca: "bg-secondary text-marca",
  destaque: "bg-destaque-claro text-destaque-escuro",
  ceu: "bg-sky-50 text-sky-700",
  verde: "bg-emerald-50 text-emerald-700",
  ambar: "bg-ambar-claro text-amber-700",
} as const;
type Tom = keyof typeof TONS;

function IconeTom({ icone: Icone, tom }: { icone: React.ComponentType<{ className?: string }>; tom: Tom }) {
  return (
    <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${TONS[tom]}`}>
      <Icone className="size-4" />
    </span>
  );
}

function Indicador({
  rotulo,
  valor,
  detalhe,
  icone,
  tom,
  href,
}: {
  rotulo: string;
  valor: React.ReactNode;
  detalhe?: string;
  icone: React.ComponentType<{ className?: string }>;
  tom: Tom;
  href?: string;
}) {
  const conteudo = (
    <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border bg-card p-5 shadow-xs transition-colors hover:border-marca/40">
      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        <span className="text-sm">{rotulo}</span>
        <IconeTom icone={icone} tom={tom} />
      </div>
      <div>
        <p className="tabular font-heading text-3xl font-semibold">{valor}</p>
        {detalhe && <p className="text-xs text-muted-foreground">{detalhe}</p>}
      </div>
    </div>
  );
  return href ? <Link href={href}>{conteudo}</Link> : conteudo;
}

function Lista({
  titulo,
  descricao,
  vazio,
  icone,
  tom,
  children,
}: {
  titulo: string;
  descricao: string;
  vazio: string;
  icone: React.ComponentType<{ className?: string }>;
  tom: Tom;
  children: React.ReactNode[];
}) {
  return (
    <section className="rounded-2xl border bg-card shadow-xs">
      <header className="flex items-center gap-3 border-b px-5 py-4">
        <IconeTom icone={icone} tom={tom} />
        <div>
          <h2 className="font-semibold">{titulo}</h2>
          <p className="text-xs text-muted-foreground">{descricao}</p>
        </div>
      </header>
      {children.length ? (
        <ul className="divide-y">{children}</ul>
      ) : (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">{vazio}</p>
      )}
    </section>
  );
}

function saudacao() {
  const hora = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }).format(new Date()),
  );
  return hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
}

export default async function InicioPage({ searchParams }: PageProps<"/">) {
  const usuario = await exigirUsuario();
  const { aviso, periodo } = await searchParams;
  const dias = lerPeriodo(periodo);
  const supabase = await criarClienteServidor();
  const hoje = hojeSP();
  // Os números do topo e o desempenho por vendedor seguem o período escolhido (7, 15 ou 30 dias).
  const desde = instanteHaDias(dias);

  const contar = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);

  const [abertas, cotacoesPeriodo, enviadasPeriodo, vendas, perdidas, vistas, vencendo, leads] = await Promise.all([
    contar(supabase.from("negociacoes").select("id", { count: "exact", head: true }).in("etapa", ABERTAS)),
    contar(supabase.from("cotacoes").select("id", { count: "exact", head: true }).gte("criado_em", desde)),
    contar(supabase.from("cotacoes").select("id", { count: "exact", head: true }).gte("enviada_em", desde)),
    contar(
      supabase
        .from("negociacoes")
        .select("id", { count: "exact", head: true })
        .eq("etapa", "venda")
        .gte("atualizado_em", desde),
    ),
    contar(
      supabase
        .from("negociacoes")
        .select("id", { count: "exact", head: true })
        .eq("etapa", "perdida")
        .gte("atualizado_em", desde),
    ),
    supabase
      .from("cotacoes")
      .select("id, numero, vista_em, visualizacoes, mensalidade_escolhida_centavos, negociacoes!inner(id, cliente_nome, etapa)")
      .not("vista_em", "is", null)
      .in("negociacoes.etapa", ABERTAS)
      .order("vista_em", { ascending: false })
      .limit(5),
    supabase
      .from("cotacoes")
      .select("id, numero, valida_ate, negociacoes!inner(id, cliente_nome, etapa)")
      .eq("status", "ok")
      .gte("valida_ate", hoje)
      .lte("valida_ate", somarDias(hoje, 2))
      .in("negociacoes.etapa", ABERTAS)
      .order("valida_ate")
      .limit(5),
    supabase
      .from("negociacoes")
      .select("id, cliente_nome, veiculo_marca, veiculo_modelo, criado_em, etapa")
      .eq("etapa", "novo_lead")
      .order("criado_em")
      .limit(5),
  ]);

  const fechadas = vendas + perdidas;
  type Neg = { id: string; cliente_nome: string; etapa: Etapa };

  return (
    <Pagina
      titulo={`${saudacao()}, ${usuario.nome.split(" ")[0]}`}
      descricao="O que está em andamento e o que pede a sua atenção hoje."
      acoes={
        <Button asChild>
          <Link href="/negociacoes/nova">
            <PlusIcon /> Nova negociação
          </Link>
        </Button>
      }
    >
      {aviso === "somente-admin" && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-ambar-claro px-4 py-3 text-sm text-amber-900">
          A Configuração é só para administradores. Peça acesso se precisar mexer nas tabelas.
        </div>
      )}

      <div className="mb-3 flex justify-end">
        <FiltroPeriodo atual={dias} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador rotulo="Negociações abertas" valor={abertas} detalhe="agora" icone={PersonIcon} tom="marca" href="/negociacoes" />
        <Indicador rotulo="Cotações" valor={cotacoesPeriodo} detalhe={`nos últimos ${dias} dias`} icone={FileTextIcon} tom="ceu" href="/cotacoes" />
        <Indicador rotulo="Propostas enviadas" valor={enviadasPeriodo} detalhe={`nos últimos ${dias} dias`} icone={PaperPlaneIcon} tom="destaque" />
        <Indicador
          rotulo="Vendas"
          valor={vendas}
          detalhe={
            fechadas
              ? `nos últimos ${dias} dias · ${Math.round((vendas / fechadas) * 100)}% de conversão`
              : `nenhuma fechada nos últimos ${dias} dias`
          }
          icone={CheckCircledIcon}
          tom="verde"
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Lista
          titulo="Abriram a proposta"
          descricao="Hora boa para chamar no WhatsApp."
          vazio="Nenhum cliente abriu uma proposta ainda."
          icone={EyeOpenIcon}
          tom="destaque"
        >
          {(vistas.data ?? []).map((c) => {
            const n = c.negociacoes as unknown as Neg;
            return (
              <li key={c.id}>
                <Link href={`/negociacoes/${n.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/50">
                  <EyeOpenIcon className="shrink-0 text-destaque-escuro" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{n.cliente_nome}</p>
                    <p className="text-xs text-muted-foreground">
                      Proposta nº {formatarNumero(c.numero)} · vista {tempoAtras(c.vista_em)}
                    </p>
                  </div>
                  {c.mensalidade_escolhida_centavos != null && (
                    <span className="tabular text-sm">{formatarCentavos(c.mensalidade_escolhida_centavos)}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </Lista>

        <Lista
          titulo="Propostas vencendo"
          descricao="Vencem nos próximos 2 dias."
          vazio="Nenhuma proposta vencendo."
          icone={ClockIcon}
          tom="ambar"
        >
          {(vencendo.data ?? []).map((c) => {
            const n = c.negociacoes as unknown as Neg;
            return (
              <li key={c.id}>
                <Link href={`/negociacoes/${n.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/50">
                  <ClockIcon className="shrink-0 text-amber-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{n.cliente_nome}</p>
                    <p className="text-xs text-muted-foreground">
                      Proposta nº {formatarNumero(c.numero)} · vence {formatarData(c.valida_ate)}
                    </p>
                  </div>
                  <EtapaBadge etapa={n.etapa} />
                </Link>
              </li>
            );
          })}
        </Lista>

        <Lista
          titulo="Leads sem cotação"
          descricao="Os mais antigos primeiro."
          vazio="Todos os leads já foram cotados."
          icone={PersonIcon}
          tom="marca"
        >
          {(leads.data ?? []).map((n) => (
            <li key={n.id}>
              <Link href={`/negociacoes/${n.id}/cotar`} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/50">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{n.cliente_nome}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {n.veiculo_marca} {n.veiculo_modelo} · {tempoAtras(n.criado_em)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-marca">
                  Cotar <ArrowRightIcon />
                </span>
              </Link>
            </li>
          ))}
        </Lista>
      </div>

      {usuario.papel === "admin" && <DesempenhoVendedores desde={desde} dias={dias} />}
    </Pagina>
  );
}
