import {
  ArrowLeftIcon,
  CalendarIcon,
  ChatBubbleIcon,
  CheckCircledIcon,
  EnvelopeClosedIcon,
  EyeOpenIcon,
  FileTextIcon,
  LightningBoltIcon,
  MobileIcon,
  Pencil1Icon,
  PaperPlaneIcon,
  PlusIcon,
  RocketIcon,
  UpdateIcon,
} from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";

import { EtapaBadge } from "@/components/app/etapa-badge";
import { Pagina, Vazio } from "@/components/app/pagina";
import { AcoesNegociacao, EnviarProposta } from "@/components/negociacao/acoes-negociacao";
import { IconeWhatsApp } from "@/components/negociacao/icone-whatsapp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { exigirUsuario } from "@/lib/auth";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import type { ResultadoCotacao } from "@/lib/cotacao/tipos";
import { formatarData, formatarDataHora, hojeSP, tempoAtras } from "@/lib/datas";
import {
  ETAPA_POR_ID,
  MOTIVOS_FORA,
  NOME_UF,
  formatarCelular,
  formatarNumero,
  formatarPlaca,
  linkWhatsApp,
  type Etapa,
} from "@/lib/dominio";
import { carregarNegociacao } from "@/lib/negociacao";
import { criarClienteServidor } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Negociação" };

type CotacaoLista = {
  id: string;
  numero: number;
  token: string;
  criado_em: string;
  data_cotacao: string;
  status: "ok" | "fora_da_tabela";
  motivo: string | null;
  plano_escolhido: string | null;
  mensalidade_escolhida_centavos: number | null;
  valida_ate: string;
  enviada_em: string | null;
  vista_em: string | null;
  visualizacoes: number;
  snapshot: { resultado: ResultadoCotacao };
  autor: { nome: string } | null;
};

type Evento = {
  id: number;
  tipo: string;
  de_etapa: Etapa | null;
  para_etapa: Etapa | null;
  descricao: string | null;
  criado_em: string;
  autor: { nome: string } | null;
};

const ICONE_EVENTO: Record<string, React.ComponentType<{ className?: string }>> = {
  criada: RocketIcon,
  etapa: LightningBoltIcon,
  cotacao: FileTextIcon,
  proposta_enviada: PaperPlaneIcon,
  proposta_vista: EyeOpenIcon,
  edicao: Pencil1Icon,
};

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className="text-sm font-medium break-words">{children}</dd>
    </div>
  );
}

function CartaoCotacao({
  c,
  destaque,
  cliente,
  negociacaoId,
}: {
  c: CotacaoLista;
  destaque: boolean;
  cliente: { nome: string; celular: string };
  negociacaoId: string;
}) {
  const r = c.snapshot.resultado;
  const vencida = c.valida_ate < hojeSP();
  const numero = formatarNumero(c.numero);
  const planos = r.status === "ok" ? r.planos : [];

  return (
    <article
      id={`cotacao-${c.id}`}
      className={cn(
        "rounded-2xl border bg-card p-5 shadow-xs",
        destaque && "border-marca ring-2 ring-marca/20",
      )}
    >
      {destaque && (
        <div className="-mx-5 -mt-5 mb-4 flex items-center gap-2 rounded-t-2xl bg-marca px-5 py-2.5 text-sm text-white">
          <CheckCircledIcon />{" "}
          {r.status === "ok"
            ? "Cotação gerada. Agora envie a proposta para o cliente."
            : "Cotação registrada fora da tabela, com o motivo no histórico."}
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">Cotação nº {numero}</h3>
            {c.status === "ok" ? (
              vencida ? (
                <Badge variant="outline" className="text-muted-foreground">Vencida</Badge>
              ) : (
                <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-800">
                  Válida até {formatarData(c.valida_ate)}
                </Badge>
              )
            ) : (
              <Badge className="bg-ambar-claro text-amber-900">
                Fora da tabela · {MOTIVOS_FORA[c.motivo ?? ""] ?? c.motivo}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {formatarDataHora(c.criado_em)} por {c.autor?.nome ?? "—"}
            {r.status !== "erro" && ` · ${r.tabela_nome}`}
            {c.data_cotacao !== c.criado_em.slice(0, 10) && ` · data da cotação ${formatarData(c.data_cotacao)}`}
          </p>
        </div>
        {c.status === "ok" && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {c.enviada_em && (
              <span className="inline-flex items-center gap-1">
                <PaperPlaneIcon /> Enviada {tempoAtras(c.enviada_em)}
              </span>
            )}
            {c.vista_em && (
              <span className="inline-flex items-center gap-1 font-medium text-marca">
                <EyeOpenIcon /> Vista pelo cliente ({c.visualizacoes}×)
              </span>
            )}
          </div>
        )}
      </div>

      {r.status === "ok" && (
        <div className="mt-4 grid gap-2 @md:grid-cols-2 @3xl:grid-cols-3">
          {planos.map((p) => (
            <div
              key={p.plano}
              className={cn(
                "rounded-xl border p-3",
                p.selecionado ? "border-marca bg-secondary" : "bg-muted/40",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{p.nome}</p>
                {p.selecionado && <Badge className="bg-marca text-[10px] text-white">Escolhido</Badge>}
              </div>
              <p className="tabular font-heading text-xl font-semibold">
                {formatarCentavos(p.mensalidade_final_centavos)}
                <span className="text-xs font-normal text-muted-foreground">/mês</span>
              </p>
              <p className="tabular text-xs text-muted-foreground">
                Adesão {formatarCentavos(p.adesao_final_centavos)}
                {p.adicionais_marcados.length > 0 && ` · ${p.adicionais_marcados.length} ${p.adicionais_marcados.length === 1 ? "adicional" : "adicionais"}`}
                {p.cupom_pct ? ` · cupom ${p.cupom_pct}%` : ""}
              </p>
            </div>
          ))}
          <div className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
            <p>
              Participação{" "}
              <span className="tabular font-medium text-foreground">
                {formatarCentavos(r.participacao.valor_centavos)}
              </span>
              {r.participacao.tipo === "percentual" && ` (${(r.participacao.bps ?? 0) / 100}% da FIPE)`}
            </p>
            <p>Categoria {r.categoria_nome} · regional {r.regional_nome}</p>
            {r.cobra_rastreador && <p className="font-medium text-amber-800">Exige rastreador</p>}
          </div>
        </div>
      )}

      {r.status === "fora_da_tabela" && (
        <p className="mt-3 text-sm text-muted-foreground">{r.mensagem}. Não há proposta para enviar; corrija os dados do veículo e cote de novo se algo estiver errado.</p>
      )}

      {c.status === "ok" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          <EnviarProposta
            cotacaoId={c.id}
            token={c.token}
            numero={numero}
            clienteNome={cliente.nome}
            clienteCelular={cliente.celular}
            validaAte={formatarData(c.valida_ate)}
            compacto={!destaque}
          />
          <Button asChild size={destaque ? "default" : "sm"} variant={vencida ? "default" : "ghost"}>
            <Link href={`/negociacoes/${negociacaoId}/cotar?de=${c.id}`}>
              <UpdateIcon /> {vencida ? "Renovar proposta" : "Recotar com estes ajustes"}
            </Link>
          </Button>
        </div>
      )}
    </article>
  );
}

export default async function NegociacaoPage({ params, searchParams }: PageProps<"/negociacoes/[id]">) {
  const { id } = await params;
  const { cotacao: novaCotacao } = await searchParams;
  const [usuario, neg] = await Promise.all([exigirUsuario(), carregarNegociacao(id)]);
  const supabase = await criarClienteServidor();

  const [{ data: cotacoes }, { data: eventos }, { data: bases }] = await Promise.all([
    supabase
      .from("cotacoes")
      .select(
        "id, numero, token, criado_em, data_cotacao, status, motivo, plano_escolhido, mensalidade_escolhida_centavos, valida_ate, enviada_em, vista_em, visualizacoes, snapshot, autor:profiles!cotacoes_criado_por_fkey(nome)",
      )
      .eq("negociacao_id", id)
      .order("criado_em", { ascending: false }),
    supabase
      .from("negociacao_eventos")
      .select("id, tipo, de_etapa, para_etapa, descricao, criado_em, autor:profiles!negociacao_eventos_usuario_id_fkey(nome)")
      .eq("negociacao_id", id)
      .order("criado_em", { ascending: false })
      .limit(40),
    supabase.from("bases").select("id, nome").order("nome"),
  ]);

  const lista = (cotacoes ?? []) as unknown as CotacaoLista[];
  const historico = (eventos ?? []) as unknown as Evento[];
  const whatsapp = linkWhatsApp(neg.cliente_celular, `Olá, ${neg.cliente_nome.split(" ")[0]}! Tudo bem?`);

  return (
    <Pagina
      titulo={
        <span className="flex flex-wrap items-center gap-3">
          {neg.cliente_nome}
          <EtapaBadge etapa={neg.etapa} className="text-sm" />
        </span>
      }
      descricao={`Negociação nº ${formatarNumero(neg.numero, 5)} · criada ${tempoAtras(neg.criado_em)} · ${neg.vendedor?.nome ?? ""}`}
      voltar={
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/negociacoes">
            <ArrowLeftIcon /> Funil
          </Link>
        </Button>
      }
      acoes={
        <>
          <Button asChild>
            <Link href={`/negociacoes/${neg.id}/cotar`}>
              <PlusIcon /> {lista.length ? "Nova cotação" : "Cotar agora"}
            </Link>
          </Button>
          <AcoesNegociacao
            id={neg.id}
            etapa={neg.etapa}
            admin={usuario.papel === "admin"}
            bases={bases ?? []}
            baseDoUsuario={usuario.base_id}
            dados={{
              cliente_nome: neg.cliente_nome,
              cliente_celular: neg.cliente_celular,
              cliente_email: neg.cliente_email ?? "",
              veiculo_placa: neg.veiculo_placa ?? "",
              veiculo_tipo: neg.veiculo_tipo,
              veiculo_marca: neg.veiculo_marca,
              veiculo_modelo: neg.veiculo_modelo,
              veiculo_ano: neg.veiculo_ano,
              valor_fipe_centavos: neg.valor_fipe_centavos,
              fipe_codigo: neg.fipe_codigo ?? "",
              uf: neg.uf ?? "",
              base_id: neg.base_id,
            }}
          />
        </>
      }
    >
      {neg.etapa === "perdida" && neg.motivo_perda && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          Perdida. {neg.motivo_perda}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="@container min-w-0 space-y-6">
          <section className="grid gap-4 rounded-2xl border bg-card p-5 shadow-xs @xl:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Cliente</p>
              <dl className="grid grid-cols-2 gap-3">
                <Dado rotulo="Celular">{formatarCelular(neg.cliente_celular)}</Dado>
                <Dado rotulo="E-mail">{neg.cliente_email || "—"}</Dado>
              </dl>
              <div className="flex flex-wrap gap-2">
                {whatsapp && (
                  <Button asChild size="sm" variant="outline">
                    <a href={whatsapp} target="_blank" rel="noopener">
                      <IconeWhatsApp className="size-4 text-[#1f9d55]" /> Conversar
                    </a>
                  </Button>
                )}
                <Button asChild size="sm" variant="outline">
                  <a href={`tel:+55${neg.cliente_celular}`}>
                    <MobileIcon /> Ligar
                  </a>
                </Button>
                {neg.cliente_email && (
                  <Button asChild size="sm" variant="outline">
                    <a href={`mailto:${neg.cliente_email}`}>
                      <EnvelopeClosedIcon /> E-mail
                    </a>
                  </Button>
                )}
              </div>
            </div>
            <div className="space-y-3 border-t pt-4 @xl:border-t-0 @xl:border-l @xl:pt-0 @xl:pl-5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Veículo</p>
              <p className="text-sm font-medium">
                {neg.veiculo_marca} {neg.veiculo_modelo}
              </p>
              <dl className="grid grid-cols-2 gap-3">
                <Dado rotulo="Ano">{neg.veiculo_ano ?? "—"}</Dado>
                <Dado rotulo="Valor FIPE">
                  <span className="tabular">{formatarCentavos(neg.valor_fipe_centavos)}</span>
                </Dado>
                <Dado rotulo="Circula em">{neg.uf ? NOME_UF[neg.uf] : "—"}</Dado>
                <Dado rotulo="Placa">{neg.veiculo_placa ? formatarPlaca(neg.veiculo_placa) : "—"}</Dado>
              </dl>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Cotações</h2>
            {lista.length === 0 ? (
              <Vazio
                icone={<FileTextIcon />}
                titulo="Nenhuma cotação ainda"
                descricao="Cote os planos para esse veículo e envie a proposta ao cliente."
                acao={
                  <Button asChild>
                    <Link href={`/negociacoes/${neg.id}/cotar`}>Cotar agora</Link>
                  </Button>
                }
              />
            ) : (
              lista.map((c) => (
                <CartaoCotacao
                  negociacaoId={neg.id}
                  key={c.id}
                  c={c}
                  destaque={c.id === novaCotacao}
                  cliente={{ nome: neg.cliente_nome, celular: neg.cliente_celular }}
                />
              ))
            )}
          </section>
        </div>

        <aside className="space-y-3">
          <h2 className="text-lg font-semibold">Histórico</h2>
          <ol className="relative space-y-4 rounded-2xl border bg-card p-5 shadow-xs">
            {historico.map((e) => {
              const Icone = ICONE_EVENTO[e.tipo] ?? ChatBubbleIcon;
              return (
                <li key={e.id} className="flex gap-3">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-marca">
                    <Icone className="size-3.5" />
                  </span>
                  <div className="min-w-0 space-y-0.5 text-sm">
                    <p>
                      {e.tipo === "etapa" && e.para_etapa
                        ? `Movida para ${ETAPA_POR_ID[e.para_etapa]?.nome}`
                        : e.descricao}
                    </p>
                    {e.tipo === "etapa" && e.descricao && <p className="text-muted-foreground">{e.descricao}</p>}
                    {e.tipo !== "etapa" && e.para_etapa && (
                      <p className="text-xs text-muted-foreground">Funil: {ETAPA_POR_ID[e.para_etapa]?.nome}</p>
                    )}
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarIcon className="size-3" /> {formatarDataHora(e.criado_em)}
                      {e.autor?.nome ? ` · ${e.autor.nome}` : e.tipo === "proposta_vista" ? " · cliente" : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </Pagina>
  );
}
