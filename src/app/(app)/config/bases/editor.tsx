"use client";

import { Pencil1Icon, PlusIcon } from "@radix-ui/react-icons";
import { useState } from "react";

import { excluirBase, salvarBase } from "@/app/actions/config";
import { Campo } from "@/components/app/campo";
import { Paginacao, usePaginacao } from "@/components/app/paginacao";
import { Chips } from "@/components/config/chips";
import { BotaoExcluir } from "@/components/config/excluir";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAcao } from "@/hooks/use-acao";

type Base = { id: string; nome: string; publico: "interno" | "externo"; regionais: string[]; usuarios: number };

export function EditorBases({ bases, regionais }: { bases: Base[]; regionais: { id: string; nome: string }[] }) {
  const [editando, setEditando] = useState<Base | "nova" | null>(null);
  const paginacao = usePaginacao(bases);
  const [form, setForm] = useState({ nome: "", publico: "interno" as Base["publico"], regionais: [] as string[] });
  const salvar = useAcao(salvarBase, { sucesso: "Base salva", aoConcluir: () => setEditando(null) });
  const excluir = useAcao(excluirBase, { sucesso: "Base excluída" });
  const nomeRegional = Object.fromEntries(regionais.map((r) => [r.id, r.nome]));
  const atual = editando && editando !== "nova" ? editando : null;

  function abrir(b: Base | "nova") {
    setEditando(b);
    setForm(b === "nova" ? { nome: "", publico: "interno", regionais: regionais.map((r) => r.id) } : { ...b });
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => abrir("nova")}>
          <PlusIcon /> Nova base
        </Button>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="pl-4">Base</TableHead>
              <TableHead>Público</TableHead>
              <TableHead>Regionais atendidas</TableHead>
              <TableHead className="pr-4 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginacao.visiveis.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="pl-4">
                  <p className="font-medium">{b.nome}</p>
                  <p className="text-xs text-muted-foreground">{b.usuarios} usuário(s)</p>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{b.publico === "interno" ? "Interno" : "Externo"}</Badge>
                </TableCell>
                <TableCell className="max-w-md whitespace-normal">
                  <div className="flex flex-wrap gap-1">
                    {b.regionais.length === regionais.length ? (
                      <span className="text-sm">Todas</span>
                    ) : b.regionais.length ? (
                      b.regionais.map((r) => (
                        <Badge key={r} variant="secondary">
                          {nomeRegional[r] ?? r}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-destructive">Nenhuma: essa base não cota</span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="pr-4 text-right">
                  <Button variant="ghost" size="icon-sm" aria-label={`Editar ${b.nome}`} onClick={() => abrir(b)}>
                    <Pencil1Icon />
                  </Button>
                  <BotaoExcluir
                    titulo={`Excluir a base ${b.nome}?`}
                    descricao="Bases com negociações ou usuários não podem ser excluídas; nesse caso, tire as regionais dela."
                    pendente={excluir.isPending}
                    aoConfirmar={() => excluir.mutateAsync(b.id).catch(() => undefined)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3">
        <Paginacao {...paginacao} rotulo="bases" aoMudar={paginacao.setPagina} />
      </div>

      <Dialog open={editando !== null} onOpenChange={(v) => !v && setEditando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{atual ? `Editar ${atual.nome}` : "Nova base"}</DialogTitle>
            <DialogDescription>A base é a equipe de vendas. Ela só cota nas regionais habilitadas aqui.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Campo label="Nome">
              <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </Campo>
            <div className="space-y-1.5">
              <Label>Público</Label>
              <Select value={form.publico} onValueChange={(v) => setForm({ ...form, publico: v as Base["publico"] })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="interno">Interno</SelectItem>
                  <SelectItem value="externo">Externo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Regionais atendidas</Label>
              <Chips
                rotulo="Regionais atendidas"
                opcoes={regionais.map((r) => ({ valor: r.id, rotulo: r.nome }))}
                selecionados={form.regionais}
                aoMudar={(v) => setForm({ ...form, regionais: v })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button disabled={salvar.isPending} onClick={() => salvar.mutate({ id: atual?.id, ...form })}>
              {salvar.isPending ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
