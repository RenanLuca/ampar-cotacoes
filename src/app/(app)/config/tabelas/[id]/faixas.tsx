"use client";

import { PlusIcon } from "@radix-ui/react-icons";
import { useState } from "react";

import { excluirFaixa, salvarFaixa } from "@/app/actions/config";
import { InputDinheiro } from "@/components/app/input-dinheiro";
import { BotaoExcluir } from "@/components/config/excluir";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAcao } from "@/hooks/use-acao";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import { cn } from "@/lib/utils";

export type FaixaEditavel = {
  id?: number;
  categoria_id: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao_tipo: "fixa" | "percentual";
  participacao_centavos: number | null;
  participacao_bps: number | null;
  cobra_rastreador: boolean;
  mensalidades: Record<string, number | null>;
};

type Categoria = { id: string; nome: string; tipo_veiculo: string };
type Plano = { id: string; nome: string; tipo_veiculo: string };

function LinhaFaixa({
  tabelaId,
  inicial,
  planos,
  adesaoPadrao,
  aoDescartar,
}: {
  tabelaId: string;
  inicial: FaixaEditavel;
  planos: Plano[];
  adesaoPadrao: number;
  aoDescartar?: () => void;
}) {
  const [f, setF] = useState(inicial);
  const alterada = JSON.stringify(f) !== JSON.stringify(inicial) || !inicial.id;
  const salvar = useAcao(salvarFaixa, { sucesso: "Faixa salva", aoConcluir: () => aoDescartar?.() });
  const excluir = useAcao(excluirFaixa, { sucesso: "Faixa excluída" });

  return (
    <tr className={cn("border-b align-top last:border-0", alterada && "bg-ambar-claro/50")}>
      <td className="p-1.5 pl-3">
        <InputDinheiro className="h-8 w-32" aria-label="FIPE de" valor={f.fipe_de_centavos} aoMudar={(v) => setF({ ...f, fipe_de_centavos: v ?? 0 })} />
      </td>
      <td className="p-1.5">
        <InputDinheiro className="h-8 w-32" aria-label="FIPE até" valor={f.fipe_ate_centavos} aoMudar={(v) => setF({ ...f, fipe_ate_centavos: v ?? 0 })} />
      </td>
      {planos.map((p) => (
        <td key={p.id} className="p-1.5">
          <InputDinheiro
            className="h-8 w-28"
            aria-label={`Mensalidade ${p.nome}`}
            placeholder="não vende"
            valor={f.mensalidades[p.id] ?? null}
            aoMudar={(v) => setF({ ...f, mensalidades: { ...f.mensalidades, [p.id]: v } })}
          />
        </td>
      ))}
      <td className="p-1.5">
        <InputDinheiro
          className="h-8 w-28"
          aria-label="Adesão da faixa"
          placeholder={`${formatarCentavos(adesaoPadrao)}`}
          valor={f.adesao_centavos}
          aoMudar={(v) => setF({ ...f, adesao_centavos: v })}
        />
      </td>
      <td className="p-1.5">
        <div className="flex gap-1">
          <Select
            value={f.participacao_tipo}
            onValueChange={(v) => setF({ ...f, participacao_tipo: v as FaixaEditavel["participacao_tipo"] })}
          >
            <SelectTrigger size="sm" className="w-24" aria-label="Tipo de participação">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fixa">Fixa</SelectItem>
              <SelectItem value="percentual">% FIPE</SelectItem>
            </SelectContent>
          </Select>
          {f.participacao_tipo === "fixa" ? (
            <InputDinheiro
              className="h-8 w-28"
              aria-label="Participação fixa"
              valor={f.participacao_centavos}
              aoMudar={(v) => setF({ ...f, participacao_centavos: v })}
            />
          ) : (
            <div className="relative">
              <Input
                className="tabular h-8 w-20 pr-6"
                aria-label="Participação em %"
                inputMode="decimal"
                value={f.participacao_bps != null ? String(f.participacao_bps / 100).replace(".", ",") : ""}
                onChange={(e) => {
                  const n = Number(e.target.value.replace(",", "."));
                  setF({ ...f, participacao_bps: Number.isFinite(n) ? Math.round(n * 100) : null });
                }}
              />
              <span className="absolute top-1/2 right-2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
            </div>
          )}
        </div>
      </td>
      <td className="p-1.5 text-center">
        <Checkbox
          className="mt-2"
          aria-label="Exige rastreador"
          checked={f.cobra_rastreador}
          onCheckedChange={(v) => setF({ ...f, cobra_rastreador: v === true })}
        />
      </td>
      <td className="p-1.5 pr-3">
        <div className="flex justify-end gap-1">
          {alterada && (
            <Button size="sm" disabled={salvar.isPending} onClick={() => salvar.mutate({ ...f, tabela_id: tabelaId })}>
              {salvar.isPending ? "…" : "Salvar"}
            </Button>
          )}
          {inicial.id ? (
            <BotaoExcluir
              titulo="Excluir esta faixa?"
              descricao={`Valores de ${formatarCentavos(f.fipe_de_centavos)} a ${formatarCentavos(f.fipe_ate_centavos)} deixam de ser cotados nesta tabela.`}
              pendente={excluir.isPending}
              aoConfirmar={() => excluir.mutateAsync({ id: inicial.id!, tabela_id: tabelaId }).catch(() => undefined)}
            />
          ) : (
            <Button variant="ghost" size="sm" onClick={aoDescartar}>
              Descartar
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}

export function EditorFaixas({
  tabelaId,
  categorias,
  planos,
  faixas,
  adesaoPadrao,
}: {
  tabelaId: string;
  categorias: Categoria[];
  planos: Plano[];
  faixas: FaixaEditavel[];
  adesaoPadrao: number;
}) {
  const [novas, setNovas] = useState<Record<string, FaixaEditavel[]>>({});

  function adicionar(cat: string) {
    const existentes = [...faixas.filter((f) => f.categoria_id === cat), ...(novas[cat] ?? [])];
    const inicio = existentes.length ? Math.max(...existentes.map((f) => f.fipe_ate_centavos)) + 1 : 0;
    setNovas((n) => ({
      ...n,
      [cat]: [
        ...(n[cat] ?? []),
        {
          categoria_id: cat,
          fipe_de_centavos: inicio,
          fipe_ate_centavos: inicio + 999_999,
          adesao_centavos: null,
          participacao_tipo: "percentual",
          participacao_centavos: null,
          participacao_bps: 700,
          cobra_rastreador: false,
          mensalidades: {},
        },
      ],
    }));
  }

  return (
    <Tabs defaultValue={categorias[0]?.id}>
      <TabsList className="h-auto flex-wrap">
        {categorias.map((c) => (
          <TabsTrigger key={c.id} value={c.id}>
            {c.nome} <span className="text-muted-foreground">({faixas.filter((f) => f.categoria_id === c.id).length})</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {categorias.map((c) => {
        const daCategoria = faixas.filter((f) => f.categoria_id === c.id);
        const planosDoTipo = planos.filter((p) => p.tipo_veiculo === c.tipo_veiculo);
        const teto = daCategoria.length ? Math.max(...daCategoria.map((f) => f.fipe_ate_centavos)) : null;
        return (
          <TabsContent key={c.id} value={c.id} className="space-y-3 pt-3">
            <p className="text-sm text-muted-foreground">
              {teto != null
                ? `Teto de ${c.nome}: ${formatarCentavos(teto)} (o maior valor final das faixas). Acima disso o veículo fica fora da tabela.`
                : `${c.nome} não tem faixas nesta tabela: veículos dessa categoria ficam fora da tabela (sem faixa).`}{" "}
              Mensalidade vazia = o plano não é vendido nessa faixa.
            </p>
            <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b bg-secondary/70 text-left text-xs text-muted-foreground">
                    <th className="p-2 pl-3 font-medium">FIPE de</th>
                    <th className="p-2 font-medium">FIPE até</th>
                    {planosDoTipo.map((p) => (
                      <th key={p.id} className="p-2 font-medium">
                        {p.nome}
                      </th>
                    ))}
                    <th className="p-2 font-medium">Adesão</th>
                    <th className="p-2 font-medium">Participação</th>
                    <th className="p-2 font-medium">Rastreador</th>
                    <th className="p-2 pr-3" />
                  </tr>
                </thead>
                <tbody>
                  {daCategoria.map((f) => (
                    <LinhaFaixa
                      key={`${f.id}-${JSON.stringify(f)}`}
                      tabelaId={tabelaId}
                      inicial={f}
                      planos={planosDoTipo}
                      adesaoPadrao={adesaoPadrao}
                    />
                  ))}
                  {(novas[c.id] ?? []).map((f, i) => (
                    <LinhaFaixa
                      key={`nova-${i}`}
                      tabelaId={tabelaId}
                      inicial={f}
                      planos={planosDoTipo}
                      adesaoPadrao={adesaoPadrao}
                      aoDescartar={() => setNovas((n) => ({ ...n, [c.id]: n[c.id].filter((_, j) => j !== i) }))}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <Button variant="outline" size="sm" onClick={() => adicionar(c.id)}>
              <PlusIcon /> Adicionar faixa em {c.nome}
            </Button>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
