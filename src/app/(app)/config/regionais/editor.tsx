"use client";

import { Pencil1Icon, PlusIcon } from "@radix-ui/react-icons";
import { useState } from "react";

import { excluirRegional, salvarRegional } from "@/app/actions/config";
import { Campo } from "@/components/app/campo";
import { Chips } from "@/components/config/chips";
import { BotaoExcluir } from "@/components/config/excluir";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAcao } from "@/hooks/use-acao";
import { NOME_UF, UFS } from "@/lib/dominio";

type Regional = { id: string; nome: string; ufs: string[]; tabelas: number; bases: number };

export function EditorRegionais({ regionais }: { regionais: Regional[] }) {
  const [editando, setEditando] = useState<Regional | "nova" | null>(null);
  const [nome, setNome] = useState("");
  const [ufs, setUfs] = useState<string[]>([]);

  const donoDaUf = Object.fromEntries(regionais.flatMap((r) => r.ufs.map((uf) => [uf, r])));
  const salvar = useAcao(salvarRegional, { sucesso: "Regional salva", aoConcluir: () => setEditando(null) });
  const excluir = useAcao(excluirRegional, { sucesso: "Regional excluída" });

  function abrir(r: Regional | "nova") {
    setEditando(r);
    setNome(r === "nova" ? "" : r.nome);
    setUfs(r === "nova" ? [] : r.ufs);
  }

  const atual = editando && editando !== "nova" ? editando : null;
  const movidas = ufs.filter((uf) => donoDaUf[uf] && donoDaUf[uf].id !== atual?.id);

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => abrir("nova")}>
          <PlusIcon /> Nova regional
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {regionais.map((r) => (
          <article key={r.id} className="rounded-2xl border bg-card p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{r.nome}</h2>
                <p className="text-xs text-muted-foreground">
                  {r.tabelas} tabela(s) · atendida por {r.bases} base(s)
                </p>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon-sm" aria-label={`Editar ${r.nome}`} onClick={() => abrir(r)}>
                  <Pencil1Icon />
                </Button>
                <BotaoExcluir
                  titulo={`Excluir a regional ${r.nome}?`}
                  descricao={
                    r.tabelas
                      ? "Ela tem tabelas de preço. Exclua as tabelas antes; o sistema vai recusar enquanto existirem."
                      : "Os estados dela ficam sem regional e deixam de ser cotados."
                  }
                  pendente={excluir.isPending}
                  aoConfirmar={() => excluir.mutateAsync(r.id).catch(() => undefined)}
                />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {r.ufs.length ? (
                r.ufs.map((uf) => (
                  <span key={uf} title={NOME_UF[uf]} className="rounded-md bg-secondary px-2 py-0.5 text-sm font-medium text-secondary-foreground">
                    {uf}
                  </span>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">Nenhum estado</span>
              )}
            </div>
          </article>
        ))}
      </div>

      <Dialog open={editando !== null} onOpenChange={(v) => !v && setEditando(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{atual ? `Editar ${atual.nome}` : "Nova regional"}</DialogTitle>
            <DialogDescription>Cada estado pertence a uma regional só. O estado de circulação define a regional da cotação.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Campo label="Nome">
              <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Sudeste" />
            </Campo>
            <div className="space-y-2">
              <Label>Estados</Label>
              <Chips
                rotulo="Estados da regional"
                opcoes={UFS.map(([uf, n]) => ({
                  valor: uf,
                  rotulo: uf,
                  detalhe: donoDaUf[uf] && donoDaUf[uf].id !== atual?.id ? donoDaUf[uf].nome : undefined,
                }))}
                selecionados={ufs}
                aoMudar={setUfs}
              />
              {movidas.length > 0 && (
                <p className="text-xs text-amber-700">
                  {movidas.join(", ")} sai(em) de {[...new Set(movidas.map((uf) => donoDaUf[uf].nome))].join(", ")} e
                  passa(m) para esta regional.
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button disabled={salvar.isPending} onClick={() => salvar.mutate({ id: atual?.id, nome, ufs })}>
              {salvar.isPending ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
