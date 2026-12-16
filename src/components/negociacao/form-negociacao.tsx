"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MagnifyingGlassIcon, Pencil2Icon } from "@radix-ui/react-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";

import { criarNegociacao, editarNegociacao } from "@/app/actions/negociacoes";
import { Campo } from "@/components/app/campo";
import { Combobox } from "@/components/app/combobox";
import { InputDinheiro } from "@/components/app/input-dinheiro";
import { AvisoClienteRepetido } from "@/components/negociacao/aviso-cliente-repetido";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatarCentavos, lerValorEmCentavos } from "@/lib/cotacao/dinheiro";
import { formatarCelular, TIPOS_VEICULO, UFS } from "@/lib/dominio";
import { consultarFipe, type ItemFipe, type ValorFipe } from "@/lib/fipe";
import { schemaNegociacao, type DadosNegociacao } from "@/lib/schemas";
import { cn } from "@/lib/utils";

type Base = { id: string; nome: string };

const OPCOES_UF = UFS.map(([uf, nome]) => ({ valor: uf, rotulo: `${uf} · ${nome}` }));

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
      <div className="mb-5 space-y-0.5">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        {descricao && <p className="text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {children}
    </section>
  );
}

/** Busca marca → modelo → ano na FIPE e devolve os dados do veículo. */
function BuscaFipe({
  tipo,
  aoEscolher,
}: {
  tipo: "carro" | "moto" | "caminhao";
  aoEscolher: (v: ValorFipe) => void;
}) {
  const tipoFipe = TIPOS_VEICULO.find((t) => t.id === tipo)!.fipe;
  const [marca, setMarca] = useState<string | null>(null);
  const [modelo, setModelo] = useState<string | null>(null);
  const [ano, setAno] = useState<string | null>(null);
  const [buscandoValor, setBuscandoValor] = useState(false);

  const marcas = useQuery({
    queryKey: ["fipe", tipoFipe, "marcas"],
    queryFn: () => consultarFipe<ItemFipe[]>(`${tipoFipe}/brands`),
    staleTime: Infinity,
  });
  const modelos = useQuery({
    queryKey: ["fipe", tipoFipe, marca, "modelos"],
    queryFn: () => consultarFipe<ItemFipe[]>(`${tipoFipe}/brands/${marca}/models`),
    enabled: Boolean(marca),
    staleTime: Infinity,
  });
  const anos = useQuery({
    queryKey: ["fipe", tipoFipe, marca, modelo, "anos"],
    queryFn: () => consultarFipe<ItemFipe[]>(`${tipoFipe}/brands/${marca}/models/${modelo}/years`),
    enabled: Boolean(marca && modelo),
    staleTime: Infinity,
  });

  const erro = marcas.error ?? modelos.error ?? anos.error;

  async function escolherAno(codigo: string) {
    setAno(codigo);
    setBuscandoValor(true);
    try {
      const valor = await consultarFipe<ValorFipe>(`${tipoFipe}/brands/${marca}/models/${modelo}/years/${codigo}`);
      aoEscolher(valor);
      toast.success("Veículo preenchido com os dados da FIPE");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBuscandoValor(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl bg-muted/60 p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Campo label="Marca">
          <Combobox
            opcoes={(marcas.data ?? []).map((m) => ({ valor: m.code, rotulo: m.name }))}
            valor={marca}
            aoMudar={(v) => {
              setMarca(v);
              setModelo(null);
              setAno(null);
            }}
            carregando={marcas.isLoading}
            placeholder="Escolha a marca"
          />
        </Campo>
        <Campo label="Modelo">
          <Combobox
            opcoes={(modelos.data ?? []).map((m) => ({ valor: m.code, rotulo: m.name }))}
            valor={modelo}
            aoMudar={(v) => {
              setModelo(v);
              setAno(null);
            }}
            carregando={modelos.isLoading && Boolean(marca)}
            desabilitado={!marca}
            placeholder={marca ? "Escolha o modelo" : "Escolha a marca antes"}
          />
        </Campo>
        <Campo label="Ano">
          <Combobox
            opcoes={(anos.data ?? []).map((a) => ({
              valor: a.code,
              rotulo: a.name.startsWith("32000") ? a.name.replace("32000", "Zero km") : a.name,
            }))}
            valor={ano}
            aoMudar={escolherAno}
            carregando={(anos.isLoading && Boolean(modelo)) || buscandoValor}
            desabilitado={!modelo}
            placeholder={modelo ? "Escolha o ano" : "—"}
          />
        </Campo>
      </div>
      {erro && <p className="text-xs text-destructive">{(erro as Error).message}</p>}
    </div>
  );
}

export function FormNegociacao({
  bases,
  admin,
  baseDoUsuario,
  inicial,
  negociacaoId,
  aoSalvar,
}: {
  bases: Base[];
  admin: boolean;
  baseDoUsuario: string | null;
  inicial?: Partial<DadosNegociacao>;
  negociacaoId?: string;
  aoSalvar?: () => void;
}) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [modoFipe, setModoFipe] = useState(!negociacaoId);
  const [refFipe, setRefFipe] = useState<string | null>(null);
  const editando = Boolean(negociacaoId);

  const form = useForm<DadosNegociacao>({
    resolver: zodResolver(schemaNegociacao),
    defaultValues: {
      cliente_nome: "",
      cliente_celular: "",
      cliente_email: "",
      veiculo_placa: "",
      veiculo_tipo: "carro",
      veiculo_marca: "",
      veiculo_modelo: "",
      veiculo_ano: null,
      valor_fipe_centavos: undefined as unknown as number,
      fipe_codigo: "",
      uf: undefined as unknown as string,
      base_id: baseDoUsuario ?? bases[0]?.id ?? "",
      ...inicial,
    },
  });
  const erros = form.formState.errors;
  const tipo = useWatch({ control: form.control, name: "veiculo_tipo" });
  const [celularV, placaV] = useWatch({ control: form.control, name: ["cliente_celular", "veiculo_placa"] });
  const [marcaV, modeloV, anoV, valorV] = useWatch({
    control: form.control,
    name: ["veiculo_marca", "veiculo_modelo", "veiculo_ano", "valor_fipe_centavos"],
  });
  const erroVeiculo = erros.veiculo_marca?.message ?? erros.veiculo_modelo?.message ?? erros.valor_fipe_centavos?.message;

  function preencherComFipe(v: ValorFipe) {
    const ano = v.modelYear === 32000 ? new Date().getFullYear() : v.modelYear;
    form.setValue("veiculo_marca", v.brand, { shouldValidate: true });
    form.setValue("veiculo_modelo", v.model, { shouldValidate: true });
    form.setValue("veiculo_ano", ano, { shouldValidate: true });
    form.setValue("valor_fipe_centavos", lerValorEmCentavos(v.price) ?? 0, { shouldValidate: true });
    form.setValue("fipe_codigo", v.codeFipe);
    setRefFipe(`${v.codeFipe} · referência ${v.referenceMonth.trim()}`);
  }

  const salvar = (destino: "cotar" | "lead") =>
    form.handleSubmit((dados) =>
      iniciar(async () => {
        if (editando) {
          const r = await editarNegociacao({ id: negociacaoId!, dados });
          if (!r.ok) return void toast.error(r.erro);
          toast.success("Negociação atualizada");
          aoSalvar?.();
          router.refresh();
          return;
        }
        const r = await criarNegociacao(dados);
        if (!r.ok) return void toast.error(r.erro);
        toast.success(destino === "cotar" ? "Negociação criada. Vamos cotar!" : "Lead salvo no funil");
        router.push(destino === "cotar" ? `/negociacoes/${r.id}/cotar` : `/negociacoes/${r.id}`);
      }),
    );

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-5" noValidate>
      <Secao titulo="Cliente" descricao="Quem vai receber a proposta.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Campo label="Nome" erro={erros.cliente_nome?.message} className="sm:col-span-2 lg:col-span-1">
            <Input autoComplete="name" placeholder="Nome completo" className="h-10" {...form.register("cliente_nome")} />
          </Campo>
          <Campo label="Celular (WhatsApp)" erro={erros.cliente_celular?.message}>
            <Controller
              control={form.control}
              name="cliente_celular"
              render={({ field }) => (
                <Input
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="(11) 98765-4321"
                  className="h-10"
                  value={formatarCelular(field.value)}
                  onChange={(e) => field.onChange(e.target.value.replace(/\D/g, "").slice(0, 11))}
                  onBlur={field.onBlur}
                />
              )}
            />
          </Campo>
          <Campo label="E-mail" erro={erros.cliente_email?.message} dica="Opcional">
            <Input type="email" autoComplete="email" placeholder="cliente@email.com" className="h-10" {...form.register("cliente_email")} />
          </Campo>
        </div>
      </Secao>

      <Secao titulo="Veículo" descricao="Busque na FIPE ou digite à mão. O estado de circulação define a regional e a tabela.">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-muted p-1" role="radiogroup" aria-label="Tipo de veículo">
              {TIPOS_VEICULO.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={tipo === t.id}
                  onClick={() => form.setValue("veiculo_tipo", t.id, { shouldValidate: true })}
                  className={cn(
                    "rounded-lg px-4 py-1.5 text-sm transition-colors",
                    tipo === t.id ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.nome}
                </button>
              ))}
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => setModoFipe((m) => !m)}>
              {modoFipe ? <Pencil2Icon /> : <MagnifyingGlassIcon />}
              {modoFipe ? "Digitar à mão" : "Buscar na FIPE"}
            </Button>
          </div>

          {modoFipe && <BuscaFipe key={tipo} tipo={tipo} aoEscolher={preencherComFipe} />}

          {/* No modo FIPE, o que veio da tabela aparece como resumo (sem repetir os campos); para ajustar, "Digitar à mão". */}
          {modoFipe && refFipe && marcaV && (
            <div className="flex flex-col gap-1 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">
                  {marcaV} {modeloV} {anoV ?? ""}
                </p>
                <p className="text-xs text-muted-foreground">FIPE {refFipe}</p>
              </div>
              <p className="tabular text-lg font-semibold">{valorV ? formatarCentavos(valorV) : ""}</p>
            </div>
          )}
          {modoFipe && erroVeiculo && (
            <p className="text-xs text-destructive">Escolha marca, modelo e ano na FIPE ou use “Digitar à mão”.</p>
          )}

          {!modoFipe && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Campo label="Marca" erro={erros.veiculo_marca?.message}>
                <Input placeholder="Ex.: Hyundai" className="h-10" {...form.register("veiculo_marca")} />
              </Campo>
              <Campo label="Modelo" erro={erros.veiculo_modelo?.message} className="lg:col-span-2">
                <Input placeholder="Como está na FIPE" className="h-10" {...form.register("veiculo_modelo")} />
              </Campo>
              <Campo label="Ano do modelo" erro={erros.veiculo_ano?.message}>
                <Controller
                  control={form.control}
                  name="veiculo_ano"
                  render={({ field }) => (
                    <Input
                      inputMode="numeric"
                      placeholder="2020"
                      className="h-10"
                      value={field.value ?? ""}
                      onChange={(e) => {
                        const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                        field.onChange(d ? Number(d) : null);
                      }}
                      onBlur={field.onBlur}
                    />
                  )}
                />
              </Campo>
              <Campo
                label="Valor FIPE"
                erro={erros.valor_fipe_centavos?.message}
                dica={refFipe ? `FIPE ${refFipe}` : undefined}
              >
                <Controller
                  control={form.control}
                  name="valor_fipe_centavos"
                  render={({ field }) => (
                    <InputDinheiro
                      className="h-10"
                      placeholder={formatarCentavos(0)}
                      valor={field.value ?? null}
                      aoMudar={(v) => field.onChange(v ?? undefined)}
                      onBlur={field.onBlur}
                    />
                  )}
                />
              </Campo>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Campo label="Placa" erro={erros.veiculo_placa?.message} dica="Opcional">
              <Input
                placeholder="ABC1D23"
                className="h-10 uppercase"
                maxLength={8}
                {...form.register("veiculo_placa")}
              />
            </Campo>
            <Campo label="Estado onde circula" erro={erros.uf?.message}>
              <Controller
                control={form.control}
                name="uf"
                render={({ field }) => (
                  <Combobox
                    opcoes={OPCOES_UF}
                    valor={field.value || null}
                    aoMudar={(v) => field.onChange(v)}
                    placeholder="Escolha o estado"
                    busca="Sigla ou nome do estado"
                    className={erros.uf ? "border-destructive" : undefined}
                  />
                )}
              />
            </Campo>
            {admin && (
              <Campo label="Base (equipe de vendas)" dica="Só o administrador escolhe a base">
                <Controller
                  control={form.control}
                  name="base_id"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="h-10 w-full">
                        <SelectValue placeholder="Escolha a base" />
                      </SelectTrigger>
                      <SelectContent>
                        {bases.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Campo>
            )}
          </div>
        </div>
      </Secao>

      <AvisoClienteRepetido celular={celularV ?? ""} placa={placaV ?? ""} ignorar={negociacaoId} admin={admin} />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {editando ? (
          <Button type="button" className="h-10" disabled={pendente} onClick={salvar("lead")}>
            {pendente ? "Salvando…" : "Salvar alterações"}
          </Button>
        ) : (
          <>
            <Button type="button" variant="outline" className="h-10" disabled={pendente} onClick={salvar("lead")}>
              Salvar como lead
            </Button>
            <Button type="button" className="h-10 px-5" disabled={pendente} onClick={salvar("cotar")}>
              {pendente ? "Salvando…" : "Salvar e cotar"}
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
