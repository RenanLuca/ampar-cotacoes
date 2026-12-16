"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { DotsVerticalIcon, EyeOpenIcon, MagnifyingGlassIcon, PlusIcon } from "@radix-ui/react-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";

import { listarFunil } from "@/app/actions/funil";
import { moverEtapa } from "@/app/actions/negociacoes";
import { DialogPerda } from "@/components/negociacao/acoes-negociacao";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import { tempoAtras } from "@/lib/datas";
import { ETAPAS, formatarNumero, type Etapa } from "@/lib/dominio";
import type { CartaoFunil } from "@/lib/funil";
import { normalizar } from "@/lib/cotacao/normalizar";
import { cn } from "@/lib/utils";

const CHAVE = ["funil"];

function Cartao({
  n,
  admin,
  arrastando,
  aoMover,
}: {
  n: CartaoFunil;
  admin: boolean;
  arrastando?: boolean;
  aoMover?: (etapa: Etapa) => void;
}) {
  const nomePlano = n.ultima?.plano ? n.ultima.plano.charAt(0).toUpperCase() + n.ultima.plano.slice(1) : null;
  return (
    <div
      className={cn(
        "group rounded-xl border bg-card p-3.5 shadow-xs transition-shadow",
        arrastando ? "rotate-1 shadow-lg ring-2 ring-marca/30" : "hover:shadow-md",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <Link href={`/negociacoes/${n.id}`} className="min-w-0 flex-1 outline-none" draggable={false}>
          <p className="truncate font-medium group-hover:text-marca">{n.cliente_nome}</p>
          <p className="truncate text-xs text-muted-foreground">{n.veiculo}</p>
        </Link>
        {aoMover && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Mover ${n.cliente_nome}`}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <DotsVerticalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel className="text-xs text-muted-foreground">Mover para</DropdownMenuLabel>
              {ETAPAS.filter((e) => e.id !== n.etapa).map((e) => (
                <DropdownMenuItem key={e.id} onSelect={() => aoMover(e.id)}>
                  <span className={`size-2 rounded-full ${e.ponto}`} /> {e.nome}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <div className="mt-3 flex items-end justify-between gap-2 text-xs">
        {n.ultima ? (
          n.ultima.status === "ok" ? (
            <p className="tabular">
              {n.ultima.mensalidade_centavos != null ? (
                <span className="font-semibold text-foreground">{formatarCentavos(n.ultima.mensalidade_centavos)}</span>
              ) : (
                <span className="text-muted-foreground">Cotação nº {formatarNumero(n.ultima.numero)}</span>
              )}
              {nomePlano && <span className="text-muted-foreground"> · {nomePlano}</span>}
            </p>
          ) : (
            <p className="text-amber-700">Fora da tabela</p>
          )
        ) : (
          <p className="text-muted-foreground">Sem cotação</p>
        )}
        <div className="flex items-center gap-2 text-muted-foreground">
          {n.ultima?.vista && (
            <span title="O cliente abriu a proposta" className="text-marca">
              <EyeOpenIcon />
            </span>
          )}
          <span>{tempoAtras(n.atualizado_em)}</span>
        </div>
      </div>
      {admin && n.vendedor && <p className="mt-2 truncate text-[11px] text-muted-foreground">{n.vendedor}</p>}
    </div>
  );
}

function CartaoArrastavel(props: { n: CartaoFunil; admin: boolean; aoMover: (etapa: Etapa) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: props.n.id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn("touch-manipulation", isDragging && "opacity-30")}
    >
      <Cartao {...props} />
    </div>
  );
}

function Coluna({
  etapa,
  itens,
  admin,
  aoMover,
  noCelular,
}: {
  etapa: (typeof ETAPAS)[number];
  itens: CartaoFunil[];
  admin: boolean;
  aoMover: (id: string, etapa: Etapa) => void;
  /** No celular aparece uma etapa por vez: a escolhida na barra de etapas. */
  noCelular: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa.id });
  const total = itens.reduce((s, n) => s + (n.ultima?.mensalidade_centavos ?? 0), 0);

  return (
    <section
      ref={setNodeRef}
      className={cn(
        "relative shrink-0 flex-col overflow-hidden rounded-2xl bg-muted/70 p-2.5 transition-colors sm:flex sm:w-64 sm:snap-start 2xl:w-auto 2xl:min-w-0 2xl:flex-1",
        noCelular ? "flex w-full" : "hidden",
        isOver && "bg-secondary ring-2 ring-marca/30",
      )}
      aria-label={etapa.nome}
    >
      {/* Faixa fina na cor da etapa, no topo da coluna */}
      <span aria-hidden="true" className={cn("absolute inset-x-0 top-0 h-1", etapa.ponto)} />
      <header className="px-1.5 pt-1 pb-3">
        <div className="flex items-center gap-2">
          <span className={cn("size-2 shrink-0 rounded-full", etapa.ponto)} />
          <h2 className="truncate text-sm font-semibold">{etapa.nome}</h2>
          <span className="rounded-full bg-card px-2 text-xs text-muted-foreground">{itens.length}</span>
        </div>
        <p className="tabular mt-0.5 h-4 pl-4 text-xs text-muted-foreground">
          {total > 0 ? `${formatarCentavos(total)}/mês` : ""}
        </p>
      </header>
      <div className="flex min-h-24 flex-1 flex-col gap-2">
        {itens.map((n) => (
          <CartaoArrastavel key={n.id} n={n} admin={admin} aoMover={(e) => aoMover(n.id, e)} />
        ))}
        {itens.length === 0 && (
          <p className="rounded-xl border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
            <span className="sm:hidden">Nenhuma negociação nesta etapa</span>
            <span className="hidden sm:inline">Arraste uma negociação para cá</span>
          </p>
        )}
      </div>
    </section>
  );
}

/** Barra de etapas do celular: escolhe a etapa visível e recebe cartões arrastados. */
function AbaEtapa({
  etapa,
  quantidade,
  ativa,
  aoEscolher,
}: {
  etapa: (typeof ETAPAS)[number];
  quantidade: number;
  ativa: boolean;
  aoEscolher: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `aba:${etapa.id}` });
  return (
    <button
      ref={setNodeRef}
      type="button"
      role="tab"
      aria-selected={ativa}
      onClick={aoEscolher}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition-colors",
        ativa ? "border-marca/30 bg-card font-medium text-foreground shadow-xs" : "border-transparent bg-muted/70 text-muted-foreground",
        isOver && "border-marca bg-secondary ring-2 ring-marca/30",
      )}
    >
      <span className={cn("size-2 rounded-full", etapa.ponto)} />
      {etapa.nome}
      <span className={cn("tabular text-xs", ativa ? "text-muted-foreground" : "text-muted-foreground/80")}>{quantidade}</span>
    </button>
  );
}

export function QuadroFunil({
  inicial,
  admin,
  vendedorInicial,
}: {
  inicial: CartaoFunil[];
  admin: boolean;
  /** Vem do painel "Desempenho por vendedor" (?vendedor=Nome). */
  vendedorInicial?: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState("");
  const [vendedor, setVendedor] = useState(vendedorInicial || "todos");
  const [ativo, setAtivo] = useState<string | null>(null);
  const [perdendo, setPerdendo] = useState<string | null>(null);
  // Etapa visível no celular: começa na primeira que tem negociação.
  const [etapaCelular, setEtapaCelular] = useState<Etapa>(
    () => ETAPAS.find((e) => inicial.some((n) => n.etapa === e.id))?.id ?? ETAPAS[0].id,
  );

  const { data: negociacoes = [] } = useQuery({
    queryKey: CHAVE,
    queryFn: () => listarFunil(),
    initialData: inicial,
  });

  const mover = useMutation({
    mutationFn: async (args: { id: string; etapa: Etapa; motivo?: string }) => {
      const r = await moverEtapa(args);
      if (!r.ok) throw new Error(r.erro);
      return r;
    },
    onMutate: async ({ id, etapa }) => {
      await queryClient.cancelQueries({ queryKey: CHAVE });
      const anterior = queryClient.getQueryData<CartaoFunil[]>(CHAVE);
      queryClient.setQueryData<CartaoFunil[]>(CHAVE, (lista = []) =>
        lista.map((n) => (n.id === id ? { ...n, etapa, atualizado_em: new Date().toISOString() } : n)),
      );
      return { anterior };
    },
    onError: (e, _vars, ctx) => {
      if (ctx?.anterior) queryClient.setQueryData(CHAVE, ctx.anterior);
      toast.error((e as Error).message);
    },
    onSuccess: (r) => {
      toast.success(`Movida para ${ETAPAS.find((e) => e.id === r.etapa)?.nome}`);
      setPerdendo(null);
      router.refresh();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  const vendedores = useMemo(
    () => [...new Set(negociacoes.map((n) => n.vendedor).filter(Boolean))] as string[],
    [negociacoes],
  );

  const filtradas = useMemo(() => {
    const termo = normalizar(busca);
    return negociacoes.filter(
      (n) =>
        (!termo || normalizar(`${n.cliente_nome} ${n.veiculo} ${n.numero}`).includes(termo)) &&
        (vendedor === "todos" || n.vendedor === vendedor),
    );
  }, [negociacoes, busca, vendedor]);

  function pedirMover(id: string, etapa: Etapa) {
    const atual = negociacoes.find((n) => n.id === id);
    if (!atual || atual.etapa === etapa) return;
    if (etapa === "perdida") setPerdendo(id);
    else mover.mutate({ id, etapa });
  }

  function aoSoltar(e: DragEndEvent) {
    setAtivo(null);
    if (!e.over) return;
    const destino = String(e.over.id).replace(/^aba:/, "") as Etapa;
    pedirMover(String(e.active.id), destino);
    // Soltou numa etapa da barra: mostra a etapa para onde o cartão foi.
    if (String(e.over.id).startsWith("aba:") && destino !== "perdida") setEtapaCelular(destino);
  }

  const arrastado = negociacoes.find((n) => n.id === ativo);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1 sm:max-w-sm">
          <MagnifyingGlassIcon className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar cliente, veículo ou número"
            className="h-10 pl-9"
            aria-label="Buscar no funil"
          />
        </div>
        {admin && vendedores.length > 0 && (
          <Select value={vendedor} onValueChange={setVendedor}>
            <SelectTrigger className="h-10 w-full sm:w-56" aria-label="Filtrar por vendedor">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os vendedores</SelectItem>
              {vendedores.map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {negociacoes.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-16 text-center">
          <p className="font-medium">Seu funil está vazio</p>
          <p className="text-sm text-muted-foreground">Cadastre o primeiro cliente para começar a cotar.</p>
          <Button asChild>
            <Link href="/negociacoes/nova">
              <PlusIcon /> Nova negociação
            </Link>
          </Button>
        </div>
      ) : (
        <DndContext
          id="funil"
          sensors={sensores}
          onDragStart={(e: DragStartEvent) => setAtivo(String(e.active.id))}
          onDragEnd={aoSoltar}
          onDragCancel={() => setAtivo(null)}
        >
          <div
            role="tablist"
            aria-label="Etapas do funil"
            className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:hidden"
          >
            {ETAPAS.map((etapa) => (
              <AbaEtapa
                key={etapa.id}
                etapa={etapa}
                quantidade={filtradas.filter((n) => n.etapa === etapa.id).length}
                ativa={etapaCelular === etapa.id}
                aoEscolher={() => setEtapaCelular(etapa.id)}
              />
            ))}
          </div>
          <p className="-mt-2 text-xs text-muted-foreground sm:hidden">
            Segure um cartão e solte numa etapa para movê-lo.
          </p>
          <div className="flex gap-3 pb-4 sm:-mx-6 sm:snap-x sm:snap-mandatory sm:overflow-x-auto sm:px-6 lg:snap-none 2xl:mx-0 2xl:overflow-visible 2xl:px-0">
            {ETAPAS.map((etapa) => (
              <Coluna
                key={etapa.id}
                etapa={etapa}
                itens={filtradas.filter((n) => n.etapa === etapa.id)}
                admin={admin}
                aoMover={pedirMover}
                noCelular={etapaCelular === etapa.id}
              />
            ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {arrastado ? <Cartao n={arrastado} admin={admin} arrastando /> : null}
          </DragOverlay>
        </DndContext>
      )}

      <DialogPerda
        aberto={Boolean(perdendo)}
        aoFechar={() => setPerdendo(null)}
        pendente={mover.isPending}
        aoConfirmar={(motivo) => perdendo && mover.mutate({ id: perdendo, etapa: "perdida", motivo })}
      />
    </div>
  );
}
