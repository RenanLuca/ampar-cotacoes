"use client";

import { Pencil1Icon, PlusIcon } from "@radix-ui/react-icons";
import { useState } from "react";

import { criarUsuario, editarUsuario } from "@/app/actions/usuarios";
import { Campo } from "@/components/app/campo";
import { Paginacao, usePaginacao } from "@/components/app/paginacao";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAcao } from "@/hooks/use-acao";
import { formatarCelular } from "@/lib/dominio";

type Usuario = {
  id: string;
  nome: string;
  email: string;
  whatsapp: string | null;
  papel: "admin" | "vendedor";
  base_id: string | null;
  ativo: boolean;
};

type Form = {
  nome: string;
  email: string;
  senha: string;
  papel: "admin" | "vendedor";
  base_id: string | null;
  whatsapp: string;
  ativo: boolean;
};

export function EditorUsuarios({
  usuarios,
  bases,
  euId,
}: {
  usuarios: Usuario[];
  bases: { id: string; nome: string }[];
  euId: string;
}) {
  const [editando, setEditando] = useState<Usuario | "novo" | null>(null);
  const paginacao = usePaginacao(usuarios);
  const [form, setForm] = useState<Form>({ nome: "", email: "", senha: "", papel: "vendedor", base_id: null, whatsapp: "", ativo: true });
  const criar = useAcao(criarUsuario, { sucesso: "Usuário criado", aoConcluir: () => setEditando(null) });
  const editar = useAcao(editarUsuario, { sucesso: "Usuário salvo", aoConcluir: () => setEditando(null) });
  const atual = editando && editando !== "novo" ? editando : null;
  const nomeBase = Object.fromEntries(bases.map((b) => [b.id, b.nome]));

  function abrir(u: Usuario | "novo") {
    setEditando(u);
    setForm(
      u === "novo"
        ? { nome: "", email: "", senha: "", papel: "vendedor", base_id: bases[0]?.id ?? null, whatsapp: "", ativo: true }
        : { nome: u.nome, email: u.email, senha: "", papel: u.papel, base_id: u.base_id, whatsapp: u.whatsapp ?? "", ativo: u.ativo },
    );
  }

  function salvar() {
    if (atual) editar.mutate({ id: atual.id, ...form, senha: form.senha || undefined });
    else criar.mutate(form);
  }

  const pendente = criar.isPending || editar.isPending;

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => abrir("novo")}>
          <PlusIcon /> Novo usuário
        </Button>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="pl-4">Usuário</TableHead>
              <TableHead>Perfil</TableHead>
              <TableHead>Base</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead className="pr-4 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginacao.visiveis.map((u) => (
              <TableRow key={u.id} className={u.ativo ? "" : "opacity-60"}>
                <TableCell className="pl-4">
                  <p className="font-medium">
                    {u.nome} {u.id === euId && <span className="text-xs text-muted-foreground">(você)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Badge variant={u.papel === "admin" ? "default" : "secondary"}>
                      {u.papel === "admin" ? "Administrador" : "Vendedor"}
                    </Badge>
                    {!u.ativo && <Badge variant="outline">Inativo</Badge>}
                  </div>
                </TableCell>
                <TableCell>{u.base_id ? (nomeBase[u.base_id] ?? u.base_id) : <span className="text-destructive">Sem base</span>}</TableCell>
                <TableCell className="tabular">{u.whatsapp ? formatarCelular(u.whatsapp) : "—"}</TableCell>
                <TableCell className="pr-4 text-right">
                  <Button variant="ghost" size="icon-sm" aria-label={`Editar ${u.nome}`} onClick={() => abrir(u)}>
                    <Pencil1Icon />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3">
        <Paginacao {...paginacao} rotulo="usuários" aoMudar={paginacao.setPagina} />
      </div>

      <Dialog open={editando !== null} onOpenChange={(v) => !v && setEditando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{atual ? `Editar ${atual.nome}` : "Novo usuário"}</DialogTitle>
            <DialogDescription>
              Vendedor cota e acompanha as próprias negociações. Administrador vê tudo e mexe na Configuração.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Nome" className="sm:col-span-2">
              <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </Campo>
            <Campo label="E-mail">
              <Input type="email" value={form.email} disabled={Boolean(atual)} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Campo>
            <Campo label={atual ? "Nova senha" : "Senha"} dica={atual ? "Deixe vazio para manter" : "Mínimo de 8 caracteres"}>
              <Input type="password" autoComplete="new-password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} />
            </Campo>
            <div className="space-y-1.5">
              <Label>Perfil</Label>
              <Select value={form.papel} onValueChange={(v) => setForm({ ...form, papel: v as Form["papel"] })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vendedor">Vendedor</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Base</Label>
              <Select value={form.base_id ?? ""} onValueChange={(v) => setForm({ ...form, base_id: v })}>
                <SelectTrigger className="w-full">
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
            </div>
            <Campo label="WhatsApp" dica="Aparece na proposta para o cliente falar com o vendedor">
              <Input
                inputMode="tel"
                value={formatarCelular(form.whatsapp)}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value.replace(/\D/g, "").slice(0, 11) })}
              />
            </Campo>
            {atual && (
              <label className="flex items-center gap-3 self-end pb-2 text-sm">
                <Switch checked={form.ativo} onCheckedChange={(v) => setForm({ ...form, ativo: v })} />
                Acesso ativo
              </label>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button disabled={pendente} onClick={salvar}>
              {pendente ? "Salvando…" : atual ? "Salvar" : "Criar usuário"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
