"use client";

import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TIPOS_VEICULO } from "@/lib/dominio";

export function BuscaVeiculos({
  listas,
  inicial,
}: {
  listas: string[];
  inicial: { lista: string; tipo: string; marca: string; modelo: string };
}) {
  const router = useRouter();
  const caminho = usePathname();
  const [pendente, iniciar] = useTransition();
  const [form, setForm] = useState(inicial);

  return (
    <form
      className="grid gap-2 rounded-2xl border bg-card p-4 shadow-xs sm:grid-cols-2 xl:grid-cols-[10rem_9rem_1fr_1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        const p = new URLSearchParams(Object.entries(form).filter(([, v]) => v));
        iniciar(() => router.replace(`${caminho}?${p.toString()}`, { scroll: false }));
      }}
    >
      <Select value={form.lista} onValueChange={(v) => setForm({ ...form, lista: v })}>
        <SelectTrigger className="h-10 w-full" aria-label="Lista">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {listas.map((l) => (
            <SelectItem key={l} value={l}>
              {l}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v })}>
        <SelectTrigger className="h-10 w-full" aria-label="Tipo de veículo">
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
      <Input
        className="h-10"
        placeholder="Marca (ex.: Volkswagen)"
        aria-label="Marca"
        value={form.marca}
        onChange={(e) => setForm({ ...form, marca: e.target.value })}
      />
      <Input
        className="h-10"
        placeholder="Modelo, para saber a categoria (opcional)"
        aria-label="Modelo"
        value={form.modelo}
        onChange={(e) => setForm({ ...form, modelo: e.target.value })}
      />
      <Button type="submit" className="h-10" disabled={pendente || form.marca.trim().length < 2}>
        <MagnifyingGlassIcon /> {pendente ? "Buscando…" : "Buscar"}
      </Button>
    </form>
  );
}
