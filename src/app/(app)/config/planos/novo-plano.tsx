"use client";

import { PlusIcon } from "@radix-ui/react-icons";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { salvarPlano } from "@/app/actions/config";
import { Campo } from "@/components/app/campo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAcao } from "@/hooks/use-acao";
import { TIPOS_VEICULO } from "@/lib/dominio";

export function NovoPlano({ regionais, proximaOrdem }: { regionais: string[]; proximaOrdem: number }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState({ nome: "", descricao: "", tipo_veiculo: "carro" as "carro" | "moto" | "caminhao" });
  const salvar = useAcao(salvarPlano, {
    sucesso: "Plano criado. Agora monte a composição por regional.",
    atualizar: false,
    aoConcluir: (r) => router.push(`/config/planos/${r.id}`),
  });

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon /> Novo plano
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo plano</DialogTitle>
          <DialogDescription>
            Depois de criar, monte os serviços e adicionais por regional e coloque as mensalidades nas faixas das tabelas.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Campo label="Nome">
            <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          </Campo>
          <Campo label="Descrição curta">
            <Input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
          </Campo>
          <div className="space-y-1.5">
            <Label>Tipo de veículo</Label>
            <Select value={form.tipo_veiculo} onValueChange={(v) => setForm({ ...form, tipo_veiculo: v as typeof form.tipo_veiculo })}>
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
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setAberto(false)}>
            Cancelar
          </Button>
          <Button
            disabled={salvar.isPending}
            onClick={() => salvar.mutate({ ...form, ordem: proximaOrdem, regionais })}
          >
            {salvar.isPending ? "Criando…" : "Criar plano"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
