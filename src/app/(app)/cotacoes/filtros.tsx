"use client";

import { CalendarIcon, MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebounce } from "@/hooks/use-debounce";

export function FiltrosHistorico() {
  const router = useRouter();
  const caminho = usePathname();
  const params = useSearchParams();
  const [, iniciar] = useTransition();
  const [busca, setBusca] = useState(params.get("q") ?? "");
  const buscaAtrasada = useDebounce(busca, 350);

  function aplicar(chave: string, valor: string) {
    const novo = new URLSearchParams(params.toString());
    if (valor && valor !== "todas") novo.set(chave, valor);
    else novo.delete(chave);
    novo.delete("pagina");
    iniciar(() => router.replace(`${caminho}?${novo.toString()}`, { scroll: false }));
  }

  // "Limpar filtros" volta para /cotacoes sem parâmetros: a busca digitada também se apaga.
  const semFiltros = params.size === 0;
  const [semFiltrosAntes, setSemFiltrosAntes] = useState(semFiltros);
  if (semFiltros !== semFiltrosAntes) {
    setSemFiltrosAntes(semFiltros);
    if (semFiltros) setBusca("");
  }

  useEffect(() => {
    if ((params.get("q") ?? "") !== buscaAtrasada) aplicar("q", buscaAtrasada);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscaAtrasada]);

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <div className="relative flex-1 sm:max-w-sm">
        <MagnifyingGlassIcon className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Cliente ou número da cotação"
          className="h-10 pl-9"
          aria-label="Buscar cotações"
        />
      </div>
      <Select value={params.get("status") ?? "todas"} onValueChange={(v) => aplicar("status", v)}>
        <SelectTrigger className="h-10 w-full sm:w-52" aria-label="Filtrar por situação">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Todas</SelectItem>
          <SelectItem value="validas">Propostas válidas</SelectItem>
          <SelectItem value="vistas">Vistas pelo cliente</SelectItem>
          <SelectItem value="fora">Fora da tabela</SelectItem>
        </SelectContent>
      </Select>
      <Select value={params.get("validade") ?? "todas"} onValueChange={(v) => aplicar("validade", v)}>
        <SelectTrigger className="h-10 w-full sm:w-52" aria-label="Filtrar por validade">
          <CalendarIcon className="text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Qualquer validade</SelectItem>
          <SelectItem value="hoje">Vencem hoje</SelectItem>
          <SelectItem value="3dias">Vencem em até 3 dias</SelectItem>
          <SelectItem value="7dias">Vencem em até 7 dias</SelectItem>
          <SelectItem value="vencidas">Já vencidas</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
