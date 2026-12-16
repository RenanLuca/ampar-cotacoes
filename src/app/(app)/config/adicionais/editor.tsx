"use client";

import { Pencil1Icon, PlusIcon } from "@radix-ui/react-icons";
import { useState } from "react";

import { excluirAdicional, salvarAdicional } from "@/app/actions/config";
import { Campo } from "@/components/app/campo";
import { Paginacao, usePaginacao } from "@/components/app/paginacao";
import { InputDinheiro } from "@/components/app/input-dinheiro";
import { Chips } from "@/components/config/chips";
import { BotaoExcluir } from "@/components/config/excluir";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAcao } from "@/hooks/use-acao";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";

type Adicional = { id: string; nome: string; preco_centavos: number; conflita_com: string[]; planos: number };

export function EditorAdicionais({ adicionais }: { adicionais: Adicional[] }) {
  const [editando, setEditando] = useState<Adicional | "novo" | null>(null);
  const paginacao = usePaginacao(adicionais);
  const [form, setForm] = useState({ nome: "", preco_centavos: 0, conflita_com: [] as string[], aplicarNosPlanos: true });
  const salvar = useAcao(salvarAdicional, { sucesso: "Adicional salvo", aoConcluir: () => setEditando(null) });
  const excluir = useAcao(excluirAdicional, { sucesso: "Adicional excluído" });
  const atual = editando && editando !== "novo" ? editando : null;
  const nomes = Object.fromEntries(adicionais.map((a) => [a.id, a.nome]));

  function abrir(a: Adicional | "novo") {
    setEditando(a);
    setForm(
      a === "novo"
        ? { nome: "", preco_centavos: 0, conflita_com: [], aplicarNosPlanos: true }
        : { nome: a.nome, preco_centavos: a.preco_centavos, conflita_com: a.conflita_com, aplicarNosPlanos: true },
    );
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => abrir("novo")}>
          <PlusIcon /> Novo adicional
        </Button>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="pl-4">Adicional</TableHead>
              <TableHead className="text-right">Preço</TableHead>
              <TableHead>Não pode ir junto com</TableHead>
              <TableHead>Em composições</TableHead>
              <TableHead className="pr-4 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginacao.visiveis.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="pl-4 font-medium">{a.nome}</TableCell>
                <TableCell className="tabular text-right">{a.preco_centavos ? `+ ${formatarCentavos(a.preco_centavos)}` : "Grátis"}</TableCell>
                <TableCell className="whitespace-normal">
                  {a.conflita_com.length ? (
                    <div className="flex flex-wrap gap-1">
                      {a.conflita_com.map((c) => (
                        <Badge key={c} variant="secondary">
                          {nomes[c] ?? c}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{a.planos}</TableCell>
                <TableCell className="pr-4 text-right">
                  <Button variant="ghost" size="icon-sm" aria-label={`Editar ${a.nome}`} onClick={() => abrir(a)}>
                    <Pencil1Icon />
                  </Button>
                  <BotaoExcluir
                    titulo="Excluir este adicional?"
                    descricao="Ele deixa de ser oferecido em todos os planos. Cotações já geradas não mudam."
                    pendente={excluir.isPending}
                    aoConfirmar={() => excluir.mutateAsync(a.id).catch(() => undefined)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3">
        <Paginacao {...paginacao} rotulo="adicionais" aoMudar={paginacao.setPagina} />
      </div>

      <Dialog open={editando !== null} onOpenChange={(v) => !v && setEditando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{atual ? "Editar adicional" : "Novo adicional"}</DialogTitle>
            <DialogDescription>O adicional soma o preço na mensalidade final do plano em que for marcado.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Campo label="Nome">
              <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </Campo>
            <Campo label="Preço mensal">
              <InputDinheiro valor={form.preco_centavos} aoMudar={(v) => setForm({ ...form, preco_centavos: v ?? 0 })} />
            </Campo>
            {atual && (
              <label className="flex items-start gap-2 text-sm">
                <Checkbox
                  checked={form.aplicarNosPlanos}
                  onCheckedChange={(v) => setForm({ ...form, aplicarNosPlanos: v === true })}
                  className="mt-0.5"
                />
                <span>
                  Aplicar o preço em todos os planos que oferecem este adicional
                  <span className="block text-xs text-muted-foreground">Desmarque para mudar só o preço padrão (para novas composições).</span>
                </span>
              </label>
            )}
            <div className="space-y-2">
              <Label>Não pode ir junto com</Label>
              <Chips
                rotulo="Adicionais conflitantes"
                opcoes={adicionais.filter((a) => a.id !== atual?.id).map((a) => ({ valor: a.id, rotulo: a.nome }))}
                selecionados={form.conflita_com}
                aoMudar={(v) => setForm({ ...form, conflita_com: v })}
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
