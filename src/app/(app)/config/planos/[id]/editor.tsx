"use client";

import { ArrowDownIcon, ArrowUpIcon, CopyIcon } from "@radix-ui/react-icons";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { excluirPlano, salvarComposicao, salvarPlano } from "@/app/actions/config";
import { Campo } from "@/components/app/campo";
import { InputDinheiro } from "@/components/app/input-dinheiro";
import { Chips } from "@/components/config/chips";
import { BotaoExcluir } from "@/components/config/excluir";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAcao } from "@/hooks/use-acao";
import { TIPOS_VEICULO } from "@/lib/dominio";

type Composicao = {
  servicos: { servico: string; detalhe: string }[];
  adicionais: { adicional: string; preco_centavos: number }[];
};

type Props = {
  plano: { id: string; nome: string; descricao: string; tipo_veiculo: "carro" | "moto" | "caminhao"; ordem: number; regionais: string[] };
  regionais: { id: string; nome: string }[];
  servicos: { id: string; nome: string }[];
  adicionais: { id: string; nome: string; preco_centavos: number }[];
  composicoes: Record<string, Composicao>;
};

function EditorRegional({
  plano,
  regional,
  inicial,
  servicos,
  adicionais,
  outras,
  composicoes,
}: {
  plano: string;
  regional: { id: string; nome: string };
  inicial: Composicao;
  servicos: Props["servicos"];
  adicionais: Props["adicionais"];
  outras: { id: string; nome: string }[];
  composicoes: Record<string, Composicao>;
}) {
  const [comp, setComp] = useState<Composicao>(inicial);
  const salvar = useAcao(salvarComposicao, { sucesso: `Composição de ${regional.nome} salva` });
  const nomeServico = Object.fromEntries(servicos.map((s) => [s.id, s.nome]));
  const incluidos = new Set(comp.servicos.map((s) => s.servico));
  const fora = servicos.filter((s) => !incluidos.has(s.id));

  function mover(i: number, delta: number) {
    const lista = [...comp.servicos];
    const j = i + delta;
    if (j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    setComp({ ...comp, servicos: lista });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {comp.servicos.length} serviços e {comp.adicionais.length} adicionais em {regional.nome}.
        </p>
        <div className="flex gap-2">
          {outras.length > 0 && (
            <Select onValueChange={(origem) => setComp(structuredClone(composicoes[origem]))}>
              <SelectTrigger size="sm" className="w-48" aria-label="Copiar de outra regional">
                <CopyIcon />
                <SelectValue placeholder="Copiar de…" />
              </SelectTrigger>
              <SelectContent>
                {outras.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            size="sm"
            disabled={salvar.isPending}
            onClick={() => salvar.mutate({ plano, regional: regional.id, ...comp })}
          >
            {salvar.isPending ? "Salvando…" : `Salvar ${regional.nome}`}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 @4xl:grid-cols-[1.4fr_1fr]">
        <section className="space-y-3 rounded-2xl border bg-card p-4">
          <h3 className="font-semibold">Serviços incluídos (na ordem da proposta)</h3>
          <ul className="space-y-1.5">
            {comp.servicos.map((s, i) => (
              <li key={s.servico} className="flex items-center gap-2 rounded-lg bg-muted/50 p-2">
                <Checkbox
                  checked
                  aria-label={`Remover ${nomeServico[s.servico]}`}
                  onCheckedChange={() => setComp({ ...comp, servicos: comp.servicos.filter((x) => x.servico !== s.servico) })}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm">{nomeServico[s.servico] ?? s.servico}</p>
                  <Input
                    value={s.detalhe}
                    placeholder="Detalhe (opcional), ex.: 500km de ida e 500km de volta"
                    className="h-7 text-xs"
                    onChange={(e) =>
                      setComp({
                        ...comp,
                        servicos: comp.servicos.map((x) => (x.servico === s.servico ? { ...x, detalhe: e.target.value } : x)),
                      })
                    }
                  />
                </div>
                <div className="flex flex-col">
                  <Button variant="ghost" size="icon-xs" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, -1)}>
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Descer"
                    disabled={i === comp.servicos.length - 1}
                    onClick={() => mover(i, 1)}
                  >
                    <ArrowDownIcon />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {fora.length > 0 && (
            <div className="space-y-1.5 border-t pt-3">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Não incluídos</p>
              {fora.map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-muted/50">
                  <Checkbox
                    checked={false}
                    onCheckedChange={() => setComp({ ...comp, servicos: [...comp.servicos, { servico: s.id, detalhe: "" }] })}
                  />
                  <span className="text-muted-foreground">{s.nome}</span>
                </label>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3 self-start rounded-2xl border bg-card p-4">
          <h3 className="font-semibold">Adicionais oferecidos</h3>
          <p className="text-xs text-muted-foreground">O preço aqui é o que vale na cotação deste plano nesta regional.</p>
          {adicionais.map((a) => {
            const item = comp.adicionais.find((x) => x.adicional === a.id);
            return (
              <div key={a.id} className="flex items-center gap-2">
                <Checkbox
                  id={`${regional.id}-${a.id}`}
                  checked={Boolean(item)}
                  onCheckedChange={(v) =>
                    setComp({
                      ...comp,
                      adicionais: v
                        ? [...comp.adicionais, { adicional: a.id, preco_centavos: a.preco_centavos }]
                        : comp.adicionais.filter((x) => x.adicional !== a.id),
                    })
                  }
                />
                <Label htmlFor={`${regional.id}-${a.id}`} className="flex-1 font-normal">
                  {a.nome}
                </Label>
                <InputDinheiro
                  className="h-8 w-32 text-right"
                  aria-label={`Preço de ${a.nome}`}
                  disabled={!item}
                  valor={item?.preco_centavos ?? a.preco_centavos}
                  aoMudar={(v) =>
                    setComp({
                      ...comp,
                      adicionais: comp.adicionais.map((x) => (x.adicional === a.id ? { ...x, preco_centavos: v ?? 0 } : x)),
                    })
                  }
                />
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}

export function EditorPlano({ plano, regionais, servicos, adicionais, composicoes }: Props) {
  const router = useRouter();
  const [dados, setDados] = useState(plano);
  const salvar = useAcao(salvarPlano, { sucesso: "Plano salvo" });
  const excluir = useAcao(excluirPlano, {
    sucesso: "Plano excluído",
    atualizar: false,
    aoConcluir: () => router.push("/config/planos"),
  });

  return (
    <div className="@container space-y-6">
      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-xs">
        <div className="grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-4">
          <Campo label="Nome">
            <Input value={dados.nome} onChange={(e) => setDados({ ...dados, nome: e.target.value })} />
          </Campo>
          <Campo label="Descrição" className="@4xl:col-span-2">
            <Input value={dados.descricao} onChange={(e) => setDados({ ...dados, descricao: e.target.value })} />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Veículo</Label>
              <Select
                value={dados.tipo_veiculo}
                onValueChange={(v) => setDados({ ...dados, tipo_veiculo: v as typeof dados.tipo_veiculo })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_VEICULO.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Campo label="Ordem">
              <Input
                inputMode="numeric"
                value={dados.ordem}
                onChange={(e) => setDados({ ...dados, ordem: Number(e.target.value.replace(/\D/g, "")) || 0 })}
              />
            </Campo>
          </div>
        </div>
        <div className="space-y-2">
          <Label>Regionais em que o plano é vendido</Label>
          <Chips
            rotulo="Regionais do plano"
            opcoes={regionais.map((r) => ({ valor: r.id, rotulo: r.nome }))}
            selecionados={dados.regionais}
            aoMudar={(v) => setDados({ ...dados, regionais: v })}
          />
        </div>
        <div className="flex justify-between gap-2 border-t pt-4">
          <BotaoExcluir
            rotulo="Excluir plano"
            titulo={`Excluir o plano ${plano.nome}?`}
            descricao="Ele some das cotações novas e as mensalidades dele nas tabelas são apagadas. Cotações já geradas não mudam."
            pendente={excluir.isPending}
            aoConfirmar={() => excluir.mutateAsync(plano.id).catch(() => undefined)}
          />
          <Button disabled={salvar.isPending} onClick={() => salvar.mutate(dados)}>
            {salvar.isPending ? "Salvando…" : "Salvar dados do plano"}
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Composição por regional</h2>
        <Tabs defaultValue={regionais[0]?.id}>
          <TabsList className="h-auto flex-wrap">
            {regionais.map((r) => (
              <TabsTrigger key={r.id} value={r.id}>
                {r.nome}
              </TabsTrigger>
            ))}
          </TabsList>
          {regionais.map((r) => (
            <TabsContent key={r.id} value={r.id} className="pt-3">
              <EditorRegional
                plano={plano.id}
                regional={r}
                inicial={composicoes[r.id] ?? { servicos: [], adicionais: [] }}
                servicos={servicos}
                adicionais={adicionais}
                outras={regionais.filter((o) => o.id !== r.id)}
                composicoes={composicoes}
              />
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  );
}
