"use client";

import {
  CheckIcon,
  ExclamationTriangleIcon,
  InfoCircledIcon,
  Pencil1Icon,
  ReloadIcon,
  ResetIcon,
} from "@radix-ui/react-icons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { gerarCotacao } from "@/app/actions/negociacoes";
import { InputDinheiro } from "@/components/app/input-dinheiro";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAcao } from "@/hooks/use-acao";
import { useDebounce } from "@/hooks/use-debounce";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import type { EntradaCotacao, PlanoCotado, ResultadoCotacao, ResultadoOk } from "@/lib/cotacao/tipos";
import { formatarData } from "@/lib/datas";
import { NOME_UF, formatarPlaca } from "@/lib/dominio";
import { cn } from "@/lib/utils";

type NegociacaoCotador = {
  id: string;
  base_id: string;
  base_nome: string;
  uf: string | null;
  tipo: "carro" | "moto" | "caminhao";
  marca: string;
  modelo: string;
  ano: number | null;
  placa: string | null;
  valor_fipe_centavos: number;
};

const CUPONS = [null, 5, 10, 15] as const;

async function simular(entrada: EntradaCotacao): Promise<ResultadoCotacao> {
  const resposta = await fetch("/api/cotar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(entrada),
  });
  const corpo = await resposta.json();
  if (!resposta.ok) throw new Error(corpo?.erro ?? "Falha ao cotar");
  return corpo as ResultadoCotacao;
}

function Linha({ rotulo, valor, destaque }: { rotulo: string; valor: React.ReactNode; destaque?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{rotulo}</span>
      <span className={cn("tabular text-right", destaque && "font-semibold text-foreground")}>{valor}</span>
    </div>
  );
}

function CartaoPlano({
  plano,
  escolhido,
  aoEscolher,
  aoMarcar,
  adesaoCombinada,
  aoCombinarAdesao,
}: {
  plano: PlanoCotado;
  escolhido: boolean;
  aoEscolher: () => void;
  aoMarcar: (adicional: string, marcado: boolean) => void;
  adesaoCombinada: number | undefined;
  aoCombinarAdesao: (centavos: number | undefined) => void;
}) {
  const [todos, setTodos] = useState(false);
  const [editandoAdesao, setEditandoAdesao] = useState(adesaoCombinada != null);
  const servicos = todos ? plano.servicos : plano.servicos.slice(0, 6);
  const mudou = plano.mensalidade_final_centavos !== plano.mensalidade_original_centavos;

  return (
    <article
      className={cn(
        "relative flex flex-col overflow-hidden rounded-2xl border bg-card p-5 shadow-xs transition-all",
        escolhido ? "border-marca ring-2 ring-marca/25" : "hover:border-marca/40",
      )}
    >
      {/* Faixa no topo do cartão: coral no plano escolhido */}
      <span aria-hidden="true" className={cn("absolute inset-x-0 top-0 h-1", escolhido ? "bg-destaque" : "bg-marca/15")} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold">{plano.nome}</h3>
          <p className="text-sm text-muted-foreground">{plano.descricao}</p>
        </div>
        {escolhido && (
          <Badge className="bg-marca text-white">
            <CheckIcon /> Escolhido
          </Badge>
        )}
      </div>

      <div className="mt-5">
        <p className="tabular font-heading text-4xl font-semibold tracking-tight">
          {formatarCentavos(plano.mensalidade_final_centavos)}
          <span className="ml-1 text-base font-normal text-muted-foreground">/mês</span>
        </p>
        {mudou && (
          <div className="mt-2 space-y-0.5 rounded-lg bg-muted/70 p-2.5">
            <Linha rotulo="Mensalidade de tabela" valor={formatarCentavos(plano.mensalidade_original_centavos)} />
            {plano.adicionais_centavos > 0 && (
              <Linha rotulo="Adicionais" valor={`+ ${formatarCentavos(plano.adicionais_centavos)}`} />
            )}
            {plano.cupom_pct && (
              <Linha
                rotulo={`Cupom de ${plano.cupom_pct}%`}
                valor={`− ${formatarCentavos(
                  plano.mensalidade_original_centavos + plano.adicionais_centavos - plano.mensalidade_final_centavos,
                )}`}
              />
            )}
          </div>
        )}
      </div>

      <Button
        type="button"
        variant={escolhido ? "secondary" : "default"}
        className="mt-4 h-10"
        onClick={aoEscolher}
        aria-pressed={escolhido}
      >
        {escolhido ? "Plano escolhido" : `Escolher o ${plano.nome}`}
      </Button>

      {plano.adicionais_oferecidos.length > 0 && (
        <div className="mt-5 space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Adicionais</p>
          {plano.adicionais_oferecidos.map((a) => {
            const id = `${plano.plano}-${a.id}`;
            return (
              <label
                key={a.id}
                htmlFor={id}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/60"
              >
                <Checkbox id={id} checked={a.marcado} onCheckedChange={(v) => aoMarcar(a.id, v === true)} />
                <span className="flex-1">{a.nome}</span>
                <span className="tabular text-muted-foreground">
                  {a.preco_centavos === 0 ? "grátis" : `+ ${formatarCentavos(a.preco_centavos)}`}
                </span>
              </label>
            );
          })}
        </div>
      )}

      <div className="mt-5 space-y-2 rounded-xl border border-dashed p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Adesão (uma vez)</p>
            <p className="tabular font-medium">
              {formatarCentavos(plano.adesao_final_centavos)}
              {plano.adesao_final_centavos !== plano.adesao_original_centavos && (
                <span className="ml-2 text-xs font-normal text-muted-foreground line-through">
                  {formatarCentavos(plano.adesao_original_centavos)}
                </span>
              )}
            </p>
          </div>
          {editandoAdesao ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditandoAdesao(false);
                aoCombinarAdesao(undefined);
              }}
            >
              <ResetIcon /> Tabela
            </Button>
          ) : (
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditandoAdesao(true)}>
              <Pencil1Icon /> Combinar
            </Button>
          )}
        </div>
        {editandoAdesao && (
          <div className="space-y-1">
            <Label htmlFor={`adesao-${plano.plano}`} className="text-xs text-muted-foreground">
              Adesão combinada com o cliente
            </Label>
            <InputDinheiro
              id={`adesao-${plano.plano}`}
              valor={adesaoCombinada ?? plano.adesao_original_centavos}
              aoMudar={(v) => aoCombinarAdesao(v ?? 0)}
            />
          </div>
        )}
      </div>

      <div className="mt-5 flex-1 space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {plano.qtd_servicos} serviços incluídos
        </p>
        <ul className="space-y-1.5 text-sm">
          {servicos.map((s) => (
            <li key={s.id} className="flex gap-2">
              <CheckIcon className="mt-0.5 size-4 shrink-0 text-marca" />
              <span>{s.texto}</span>
            </li>
          ))}
        </ul>
        {plano.servicos.length > 6 && (
          <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={() => setTodos((t) => !t)}>
            {todos ? "Mostrar menos" : `Ver todos os ${plano.servicos.length} serviços`}
          </Button>
        )}
      </div>
    </article>
  );
}

const DICAS_FORA: Record<string, string> = {
  nao_coberto:
    "Esse modelo não está na lista de veículos da tabela. Confira se marca e modelo estão escritos como na FIPE; se estiverem, não há plano para ele.",
  ano_nao_coberto: "A marca só é coberta a partir do ano informado. Confira o ano do modelo.",
  sem_faixa: "Essa categoria não tem faixas de preço nesta tabela (hoje, van e caminhão).",
  acima_do_teto: "Não existe cotar pelo teto. Confira o valor FIPE; se estiver certo, o veículo fica fora da tabela.",
};

export type AjustesIniciais = {
  numero: number;
  plano: string | null;
  adicionais: Record<string, string[]>;
  adesoes: Record<string, number>;
  cupom_pct: number | null;
};

export function Cotador({
  negociacao,
  admin,
  hoje,
  inicial,
}: {
  negociacao: NegociacaoCotador;
  admin: boolean;
  hoje: string;
  /** Renovar: começa com os ajustes de uma cotação anterior, recalculados pela tabela de hoje. */
  inicial?: AjustesIniciais;
}) {
  const router = useRouter();
  const [plano, setPlano] = useState<string | null>(inicial?.plano ?? null);
  const [adicionais, setAdicionais] = useState<Record<string, string[]>>(inicial?.adicionais ?? {});
  const [adesoes, setAdesoes] = useState<Record<string, number>>(inicial?.adesoes ?? {});
  const [cupom, setCupom] = useState<(typeof CUPONS)[number]>(
    (CUPONS as readonly (number | null)[]).includes(inicial?.cupom_pct ?? null)
      ? ((inicial?.cupom_pct ?? null) as (typeof CUPONS)[number])
      : null,
  );
  const [data, setData] = useState(hoje);

  const entrada: EntradaCotacao = useMemo(
    () => ({
      data,
      base: negociacao.base_id,
      uf: negociacao.uf,
      tipo: negociacao.tipo,
      marca: negociacao.marca,
      modelo: negociacao.modelo,
      ano_modelo: negociacao.ano,
      valor_fipe_centavos: negociacao.valor_fipe_centavos,
      plano,
      adicionais,
      adesoes,
      cupom_pct: cupom,
    }),
    [data, negociacao, plano, adicionais, adesoes, cupom],
  );
  const entradaAtrasada = useDebounce(entrada, 200);

  const consulta = useQuery({
    queryKey: ["simulacao", entradaAtrasada],
    queryFn: () => simular(entradaAtrasada),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  // Guarda o último resultado com planos: um erro (ex.: adicionais conflitantes) não apaga a tela.
  const [ultimoOk, setUltimoOk] = useState<ResultadoOk | null>(null);
  const resultado = consulta.data;
  // Renovação: se o plano da cotação antiga não é mais oferecido para esse veículo, volta para "todos".
  if (resultado?.status === "erro" && resultado.codigo === "plano_indisponivel" && plano) setPlano(null);
  if (resultado?.status === "ok" && resultado !== ultimoOk) setUltimoOk(resultado);
  const ok = resultado?.status === "ok" ? resultado : resultado?.status === "erro" ? ultimoOk : null;
  const calculando = consulta.isFetching || entrada !== entradaAtrasada;

  const gerar = useAcao(gerarCotacao, {
    sucesso: (r) =>
      r.status === "ok" ? `Cotação nº ${r.numero} gerada` : `Cotação nº ${r.numero} registrada fora da tabela`,
    atualizar: false,
    aoConcluir: (r) => router.push(`/negociacoes/${negociacao.id}?cotacao=${r.id}`),
  });

  function gerarAgora() {
    gerar.mutate({
      negociacaoId: negociacao.id,
      ajustes: { plano, adicionais, adesoes, cupom_pct: cupom, data: admin ? data : undefined },
    });
  }

  function marcar(planoId: string, adicional: string, marcado: boolean) {
    setAdicionais((atual) => {
      const lista = new Set(atual[planoId] ?? []);
      if (marcado) lista.add(adicional);
      else lista.delete(adicional);
      return { ...atual, [planoId]: [...lista] };
    });
  }

  function combinarAdesao(planoId: string, centavos: number | undefined) {
    setAdesoes((atual) => {
      const novo = { ...atual };
      if (centavos == null) delete novo[planoId];
      else novo[planoId] = centavos;
      return novo;
    });
  }

  const escolhido = ok?.planos.find((p) => p.plano === plano);

  return (
    <div className="grid gap-6 pb-24 lg:grid-cols-[1fr_288px] xl:grid-cols-[1fr_320px] lg:pb-0">
      <div className="@container min-w-0 space-y-5">
        {/* Veículo */}
        <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-xs @md:flex-row @md:items-center @md:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Veículo</p>
            <p className="truncate font-medium">
              {negociacao.marca} {negociacao.modelo} {negociacao.ano ?? ""}
            </p>
            <p className="text-sm text-muted-foreground">
              FIPE <span className="tabular">{formatarCentavos(negociacao.valor_fipe_centavos)}</span> · circula em{" "}
              {negociacao.uf ? NOME_UF[negociacao.uf] : "estado não informado"}
              {negociacao.placa ? ` · ${formatarPlaca(negociacao.placa)}` : ""} · base {negociacao.base_nome}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href={`/negociacoes/${negociacao.id}?editar=1`}>
              <Pencil1Icon /> Corrigir dados
            </Link>
          </Button>
        </section>

        {/* Contexto da tabela */}
        {resultado && resultado.status !== "erro" && (
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge variant="outline">Regional {resultado.regional_nome}</Badge>
            <Badge variant="outline">{resultado.tabela_nome}</Badge>
            {resultado.categoria_nome && <Badge variant="outline">Categoria {resultado.categoria_nome}</Badge>}
            {resultado.status === "ok" && (
              <Badge variant="outline" className="tabular">
                Faixa {formatarCentavos(resultado.faixa[0])} a {formatarCentavos(resultado.faixa[1])}
              </Badge>
            )}
            {resultado.status === "ok" && resultado.cobra_rastreador && (
              <Badge className="bg-ambar-claro text-amber-900">Exige rastreador</Badge>
            )}
          </div>
        )}

        {consulta.isError && (
          <Alert variant="destructive">
            <ExclamationTriangleIcon />
            <AlertTitle>Não foi possível cotar</AlertTitle>
            <AlertDescription className="flex items-center gap-3">
              {(consulta.error as Error).message}
              <Button size="sm" variant="outline" onClick={() => consulta.refetch()}>
                <ReloadIcon /> Tentar de novo
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {resultado?.status === "erro" && (
          <Alert variant="destructive">
            <ExclamationTriangleIcon />
            <AlertTitle>{resultado.mensagem}</AlertTitle>
            <AlertDescription>
              {resultado.codigo === "adicionais_conflitantes"
                ? "Desmarque um dos dois para continuar."
                : resultado.codigo === "uf_obrigatoria"
                  ? "Corrija os dados da negociação informando o estado onde o veículo circula."
                  : "Ajuste os dados e tente de novo."}
            </AlertDescription>
          </Alert>
        )}

        {resultado?.status === "fora_da_tabela" && (
          <section className="space-y-4 rounded-2xl border border-amber-300 bg-ambar-claro p-6">
            <div className="flex gap-3">
              <ExclamationTriangleIcon className="mt-1 size-5 shrink-0 text-amber-700" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-amber-950">Fora da tabela: {resultado.mensagem}</h2>
                <p className="text-sm text-amber-900/80">{DICAS_FORA[resultado.motivo]}</p>
              </div>
            </div>
            <p className="text-sm text-amber-900/80">
              Você pode registrar a cotação mesmo assim: ela fica gravada sem planos, com o motivo, no histórico da
              negociação.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={gerarAgora} disabled={gerar.isPending || calculando}>
                {gerar.isPending ? "Registrando…" : "Registrar cotação fora da tabela"}
              </Button>
              <Button asChild variant="outline">
                <Link href={`/negociacoes/${negociacao.id}?editar=1`}>Corrigir os dados do veículo</Link>
              </Button>
            </div>
          </section>
        )}

        {!resultado && consulta.isLoading && (
          <div className="grid gap-4 @xl:grid-cols-2">
            <Skeleton className="h-[520px] rounded-2xl" />
            <Skeleton className="h-[520px] rounded-2xl" />
          </div>
        )}

        {inicial && (
          <p className="rounded-xl border border-marca/20 bg-secondary px-4 py-2.5 text-sm">
            Começando com os ajustes da cotação nº {String(inicial.numero).padStart(6, "0")} (plano, adicionais, cupom e
            adesão), recalculados pela tabela de hoje. Confira e gere a nova cotação.
          </p>
        )}

        {ok && resultado?.status !== "fora_da_tabela" && (
          <>
            <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs @lg:flex-row @lg:items-center @lg:justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-medium">Cupom de desconto</p>
                <p className="text-xs text-muted-foreground">Vale só para a mensalidade, em todos os planos.</p>
              </div>
              <div className="inline-flex self-start rounded-xl bg-muted p-1" role="radiogroup" aria-label="Cupom">
                {CUPONS.map((c) => (
                  <button
                    key={String(c)}
                    type="button"
                    role="radio"
                    aria-checked={cupom === c}
                    onClick={() => setCupom(c)}
                    className={cn(
                      "rounded-lg px-3.5 py-1.5 text-sm transition-colors",
                      cupom === c ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {c ? `${c}%` : "Sem cupom"}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={cn(
                "grid gap-4 transition-opacity",
                ok.planos.length > 1 ? "@xl:grid-cols-2" : "max-w-xl",
                calculando && "opacity-70",
              )}
            >
              {ok.planos.map((p) => (
                <CartaoPlano
                  key={p.plano}
                  plano={p}
                  escolhido={plano === p.plano}
                  aoEscolher={() => setPlano((atual) => (atual === p.plano ? null : p.plano))}
                  aoMarcar={(a, m) => marcar(p.plano, a, m)}
                  adesaoCombinada={adesoes[p.plano]}
                  aoCombinarAdesao={(v) => combinarAdesao(p.plano, v)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Resumo */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Resumo</h2>
            {calculando && <ReloadIcon className="size-4 animate-spin text-muted-foreground" aria-label="Calculando" />}
          </div>

          {ok && resultado?.status !== "fora_da_tabela" ? (
            <div className="space-y-2.5">
              <Linha rotulo="Plano" valor={escolhido?.nome ?? "Todos (cliente escolhe)"} destaque />
              {escolhido && (
                <Linha rotulo="Mensalidade" valor={formatarCentavos(escolhido.mensalidade_final_centavos)} destaque />
              )}
              <Linha
                rotulo="Adesão"
                valor={formatarCentavos(escolhido ? escolhido.adesao_final_centavos : ok.adesao_original_centavos)}
              />
              <Linha
                rotulo={`Participação${ok.participacao.tipo === "percentual" ? ` (${(ok.participacao.bps ?? 0) / 100}% da FIPE)` : ""}`}
                valor={formatarCentavos(ok.participacao.valor_centavos)}
              />
              {cupom && <Linha rotulo="Cupom" valor={`${cupom}% na mensalidade`} />}
              <Linha rotulo="Proposta válida até" valor={formatarData(ok.valida_ate)} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {resultado?.status === "fora_da_tabela" ? "Sem planos para esse veículo." : "Calculando os planos…"}
            </p>
          )}

          {admin && (
            <div className="space-y-1.5 border-t pt-4">
              <Label htmlFor="data-cotacao" className="text-xs">
                Data da cotação (administrador)
              </Label>
              <Input
                id="data-cotacao"
                type="date"
                value={data}
                max="2099-12-31"
                onChange={(e) => e.target.value && setData(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Define qual tabela vale. Vendedores cotam sempre com a data de hoje.</p>
            </div>
          )}

          {resultado?.status !== "fora_da_tabela" && (
            <>
              <Button
                className="h-11 w-full text-base"
                disabled={!ok || resultado?.status === "erro" || calculando || gerar.isPending}
                onClick={gerarAgora}
              >
                {gerar.isPending ? "Gerando…" : "Gerar cotação"}
              </Button>
              <p className="flex gap-2 text-xs text-muted-foreground">
                <InfoCircledIcon className="mt-0.5 size-3.5 shrink-0" />
                A cotação ganha um número e não muda mais, mesmo que a tabela mude. Depois é só enviar a proposta.
              </p>
            </>
          )}
        </div>
      </aside>

      {/* No celular o resumo fica no fim da página: esta barra deixa o botão sempre à mão. */}
      {ok && resultado?.status !== "fora_da_tabela" && (
        <div className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-card/95 px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted-foreground">{escolhido ? `Plano ${escolhido.nome}` : `${ok.planos.length} planos na proposta`}</p>
            <p className="tabular truncate font-semibold">
              {escolhido
                ? `${formatarCentavos(escolhido.mensalidade_final_centavos)}/mês`
                : `a partir de ${formatarCentavos(Math.min(...ok.planos.map((p) => p.mensalidade_final_centavos)))}`}
            </p>
          </div>
          <Button
            className="h-11 shrink-0"
            disabled={resultado?.status === "erro" || calculando || gerar.isPending}
            onClick={gerarAgora}
          >
            {gerar.isPending ? "Gerando…" : "Gerar cotação"}
          </Button>
        </div>
      )}
    </div>
  );
}
