"use client";

import { MagnifyingGlassIcon, Pencil1Icon, PlusIcon } from "@radix-ui/react-icons";
import { useMemo, useState } from "react";

import { excluirServico, salvarServico } from "@/app/actions/config";
import { Campo } from "@/components/app/campo";
import { Paginacao, usePaginacao } from "@/components/app/paginacao";
import { BotaoExcluir } from "@/components/config/excluir";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAcao } from "@/hooks/use-acao";
import { normalizar } from "@/lib/cotacao/normalizar";
import { NOME_TIPO_SERVICO, TIPOS_SERVICO } from "@/lib/dominio";

type Servico = { id: string; nome: string; tipo: string; planos: number };

export function EditorServicos({ servicos }: { servicos: Servico[] }) {
  const [busca, setBusca] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("todos");
  const [editando, setEditando] = useState<Servico | "novo" | null>(null);
  const [form, setForm] = useState({ nome: "", tipo: "beneficio" });
  const salvar = useAcao(salvarServico, { sucesso: "Serviço salvo", aoConcluir: () => setEditando(null) });
  const excluir = useAcao(excluirServico, { sucesso: "Serviço excluído" });
  const atual = editando && editando !== "novo" ? editando : null;

  const filtrados = useMemo(() => {
    const t = normalizar(busca);
    return servicos.filter(
      (s) =>
        (tipoFiltro === "todos" || s.tipo === tipoFiltro) &&
        (!t || normalizar(`${s.nome} ${NOME_TIPO_SERVICO[s.tipo] ?? s.tipo}`).includes(t)),
    );
  }, [servicos, busca, tipoFiltro]);
  const paginacao = usePaginacao(filtrados);

  function abrir(s: Servico | "novo") {
    setEditando(s);
    setForm(s === "novo" ? { nome: "", tipo: "beneficio" } : { nome: s.nome, tipo: s.tipo });
  }

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative sm:w-80">
            <MagnifyingGlassIcon className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                paginacao.setPagina(1);
              }}
              placeholder="Buscar serviço"
              className="pl-9"
            />
          </div>
          <Select
            value={tipoFiltro}
            onValueChange={(v) => {
              setTipoFiltro(v);
              paginacao.setPagina(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-48" aria-label="Filtrar por tipo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os tipos</SelectItem>
              {TIPOS_SERVICO.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => abrir("novo")}>
          <PlusIcon /> Novo serviço
        </Button>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="pl-4">Serviço</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Em composições</TableHead>
              <TableHead className="pr-4 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginacao.visiveis.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                  Nenhum serviço com esses filtros.
                </TableCell>
              </TableRow>
            )}
            {paginacao.visiveis.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="max-w-lg whitespace-normal pl-4 font-medium">{s.nome}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      s.tipo === "assistencia"
                        ? "border-sky-200 bg-sky-50 text-sky-800"
                        : "border-destaque/30 bg-destaque-claro text-destaque-escuro"
                    }
                  >
                    {NOME_TIPO_SERVICO[s.tipo] ?? s.tipo}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{s.planos}</TableCell>
                <TableCell className="pr-4 text-right">
                  <Button variant="ghost" size="icon-sm" aria-label={`Editar ${s.nome}`} onClick={() => abrir(s)}>
                    <Pencil1Icon />
                  </Button>
                  <BotaoExcluir
                    titulo="Excluir este serviço?"
                    descricao={`Ele sai de ${s.planos} composição(ões) de plano. Cotações já geradas não mudam.`}
                    pendente={excluir.isPending}
                    aoConfirmar={() => excluir.mutateAsync(s.id).catch(() => undefined)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3">
        <Paginacao {...paginacao} rotulo="serviços" aoMudar={paginacao.setPagina} />
      </div>

      <Dialog open={editando !== null} onOpenChange={(v) => !v && setEditando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{atual ? "Editar serviço" : "Novo serviço"}</DialogTitle>
            <DialogDescription>O detalhe (ex.: 500km de ida e volta) é definido na composição de cada plano.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Campo label="Nome">
              <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </Campo>
            <Campo label="Tipo" dica="Assistência: guincho, chaveiro, pane e afins. Benefício: coberturas como colisão, roubo e terceiros.">
              <Select value={form.tipo} onValueChange={(tipo) => setForm({ ...form, tipo })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Escolha o tipo" />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_SERVICO.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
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
