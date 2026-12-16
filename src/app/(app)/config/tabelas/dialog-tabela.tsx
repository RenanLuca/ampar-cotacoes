"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { salvarTabela } from "@/app/actions/config";
import { Campo } from "@/components/app/campo";
import { InputDinheiro } from "@/components/app/input-dinheiro";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAcao } from "@/hooks/use-acao";

export type TabelaForm = {
  id?: string;
  regional_id: string;
  nome: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  lista_id: string;
  copiar_de?: string | null;
};

export function DialogTabela({
  aberto,
  aoFechar,
  inicial,
  regionais,
  listas,
  tabelas,
}: {
  aberto: boolean;
  aoFechar: () => void;
  inicial: TabelaForm;
  regionais: { id: string; nome: string }[];
  listas: string[];
  tabelas: { id: string; nome: string; regional_id: string; lista_id: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<TabelaForm>(inicial);
  const nova = !inicial.id;
  const salvar = useAcao(salvarTabela, {
    sucesso: nova ? "Tabela criada" : "Tabela salva",
    aoConcluir: (r) => {
      aoFechar();
      if (nova) router.push(`/config/tabelas/${r.id}`);
    },
  });

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{nova ? "Nova tabela de preços" : "Dados da tabela"}</DialogTitle>
          <DialogDescription>
            Vale a tabela da regional em que a data da cotação está entre o início e o fim da vigência (as duas pontas
            valem). Se duas servirem, vale a que começou mais recentemente.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Nome" className="sm:col-span-2">
            <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Tabela 2027 — Sudeste" />
          </Campo>
          <div className="space-y-1.5">
            <Label>Regional</Label>
            <Select value={form.regional_id} onValueChange={(v) => setForm({ ...form, regional_id: v })} disabled={!nova}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Escolha" />
              </SelectTrigger>
              <SelectContent>
                {regionais.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Campo label="Adesão padrão">
            <InputDinheiro
              valor={form.adesao_padrao_centavos}
              aoMudar={(v) => setForm({ ...form, adesao_padrao_centavos: v ?? 0 })}
            />
          </Campo>
          <Campo label="Vigente a partir de">
            <Input type="date" value={form.vigente_de} onChange={(e) => setForm({ ...form, vigente_de: e.target.value })} />
          </Campo>
          <Campo label="Vigente até" dica="Vazio = sem data para acabar">
            <Input
              type="date"
              value={form.vigente_ate ?? ""}
              onChange={(e) => setForm({ ...form, vigente_ate: e.target.value || null })}
            />
          </Campo>
          <div className="space-y-1.5">
            <Label>Lista de veículos</Label>
            <Select value={form.lista_id} onValueChange={(v) => setForm({ ...form, lista_id: v })}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Escolha" />
              </SelectTrigger>
              <SelectContent>
                {listas.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {nova && (
            <div className="space-y-1.5">
              <Label>Copiar faixas de</Label>
              <Select
                value={form.copiar_de ?? "nenhuma"}
                onValueChange={(v) => {
                  const origem = tabelas.find((t) => t.id === v);
                  setForm({
                    ...form,
                    copiar_de: v === "nenhuma" ? null : v,
                    lista_id: origem?.lista_id ?? form.lista_id,
                    regional_id: origem?.regional_id ?? form.regional_id,
                  });
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhuma">Começar vazia</SelectItem>
                  {tabelas.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button disabled={salvar.isPending} onClick={() => salvar.mutate(form)}>
            {salvar.isPending ? "Salvando…" : nova ? "Criar tabela" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
