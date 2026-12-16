"use client";

import { CaretSortIcon, CheckIcon } from "@radix-ui/react-icons";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// Busca sem depender de acento: "sao paulo" acha "São Paulo".
const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "");

export type Opcao = { valor: string; rotulo: string };

/** Select pesquisável (Popover + Command), bom para listas grandes como marcas e modelos da FIPE. */
export function Combobox({
  opcoes,
  valor,
  aoMudar,
  placeholder = "Selecione",
  busca = "Pesquisar…",
  vazio = "Nada encontrado",
  carregando,
  desabilitado,
  id,
  className,
}: {
  opcoes: Opcao[];
  valor: string | null;
  aoMudar: (valor: string, opcao: Opcao) => void;
  placeholder?: string;
  busca?: string;
  vazio?: string;
  carregando?: boolean;
  desabilitado?: boolean;
  id?: string;
  className?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const selecionada = opcoes.find((o) => o.valor === valor);

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={aberto}
          disabled={desabilitado || carregando}
          className={cn("h-10 w-full justify-between font-normal", !selecionada && "text-muted-foreground", className)}
        >
          <span className="truncate">{carregando ? "Carregando…" : (selecionada?.rotulo ?? placeholder)}</span>
          <CaretSortIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder={busca} />
          <CommandList>
            <CommandEmpty>{vazio}</CommandEmpty>
            <CommandGroup>
              {opcoes.map((o) => (
                <CommandItem
                  key={o.valor}
                  value={`${o.rotulo} ${o.valor} ${semAcento(o.rotulo)}`}
                  onSelect={() => {
                    aoMudar(o.valor, o);
                    setAberto(false);
                  }}
                >
                  <CheckIcon className={cn("mr-1", o.valor === valor ? "opacity-100" : "opacity-0")} />
                  {o.rotulo}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
