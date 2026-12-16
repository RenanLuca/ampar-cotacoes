"use client";

import {
  CheckCircledIcon,
  CopyIcon,
  CrossCircledIcon,
  DotsHorizontalIcon,
  ExternalLinkIcon,
  Pencil1Icon,
  TrashIcon,
} from "@radix-ui/react-icons";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";

import { excluirNegociacao, moverEtapa, registrarEnvioProposta } from "@/app/actions/negociacoes";
import { FormNegociacao } from "@/components/negociacao/form-negociacao";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAcao } from "@/hooks/use-acao";
import { copiarTexto } from "@/lib/copiar";
import { ETAPAS, MOTIVOS_PERDA, linkWhatsApp, type Etapa } from "@/lib/dominio";
import type { DadosNegociacao } from "@/lib/schemas";

import { IconeWhatsApp } from "./icone-whatsapp";

/** Diálogo para o motivo da perda; usado no detalhe e no funil. */
export function DialogPerda({
  aberto,
  aoFechar,
  aoConfirmar,
  pendente,
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoConfirmar: (motivo: string) => void;
  pendente?: boolean;
}) {
  const [motivo, setMotivo] = useState(MOTIVOS_PERDA[0]);
  const [detalhe, setDetalhe] = useState("");
  const texto = motivo === "Outro" ? detalhe.trim() : detalhe.trim() ? `${motivo}: ${detalhe.trim()}` : motivo;

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Marcar como perdida</DialogTitle>
          <DialogDescription>O motivo ajuda a entender onde as vendas estão escapando.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Motivo</Label>
            <Select value={motivo} onValueChange={setMotivo}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOTIVOS_PERDA.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="detalhe-perda">Detalhes {motivo === "Outro" ? "" : "(opcional)"}</Label>
            <Textarea id="detalhe-perda" value={detalhe} onChange={(e) => setDetalhe(e.target.value)} rows={3} />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button variant="destructive" disabled={!texto || pendente} onClick={() => aoConfirmar(texto)}>
            {pendente ? "Salvando…" : "Marcar como perdida"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AcoesNegociacao({
  id,
  etapa,
  admin,
  bases,
  baseDoUsuario,
  dados,
}: {
  id: string;
  etapa: Etapa;
  admin: boolean;
  bases: { id: string; nome: string }[];
  baseDoUsuario: string | null;
  dados: DadosNegociacao;
}) {
  const router = useRouter();
  const busca = useSearchParams();
  const [editando, setEditando] = useState(busca.get("editar") === "1");
  const [perdendo, setPerdendo] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  const mover = useAcao(moverEtapa, {
    sucesso: (r) => `Negociação movida para ${ETAPAS.find((e) => e.id === r.etapa)?.nome}`,
    aoConcluir: () => setPerdendo(false),
  });
  const excluir = useAcao(excluirNegociacao, {
    sucesso: "Negociação excluída",
    atualizar: false,
    aoConcluir: () => router.push("/negociacoes"),
  });

  const fecharEdicao = () => {
    setEditando(false);
    if (busca.get("editar")) router.replace(`/negociacoes/${id}`, { scroll: false });
  };

  return (
    <>
      {etapa !== "venda" && etapa !== "perdida" ? (
        <>
          <Button
            variant="outline"
            className="border-emerald-300 text-emerald-800 hover:bg-emerald-50"
            disabled={mover.isPending}
            onClick={() => mover.mutate({ id, etapa: "venda" })}
          >
            <CheckCircledIcon /> Venda fechada
          </Button>
          <Button variant="outline" className="text-rose-700 hover:bg-rose-50" onClick={() => setPerdendo(true)}>
            <CrossCircledIcon /> Perdida
          </Button>
        </>
      ) : (
        <Button variant="outline" disabled={mover.isPending} onClick={() => mover.mutate({ id, etapa: "em_negociacao" })}>
          Reabrir negociação
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Mais ações">
            <DotsHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={() => setEditando(true)}>
            <Pencil1Icon /> Editar cliente e veículo
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">Mover para</DropdownMenuLabel>
          {ETAPAS.filter((e) => e.id !== etapa).map((e) => (
            <DropdownMenuItem
              key={e.id}
              onSelect={() => (e.id === "perdida" ? setPerdendo(true) : mover.mutate({ id, etapa: e.id }))}
            >
              <span className={`size-2 rounded-full ${e.ponto}`} /> {e.nome}
            </DropdownMenuItem>
          ))}
          {admin && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setExcluindo(true)}>
                <TrashIcon /> Excluir negociação
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <DialogPerda
        aberto={perdendo}
        aoFechar={() => setPerdendo(false)}
        pendente={mover.isPending}
        aoConfirmar={(motivo) => mover.mutate({ id, etapa: "perdida", motivo })}
      />

      <Dialog open={editando} onOpenChange={(v) => (v ? setEditando(true) : fecharEdicao())}>
        <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Editar cliente e veículo</DialogTitle>
            <DialogDescription>
              Cotações já geradas não mudam. Depois de corrigir, gere uma nova cotação.
            </DialogDescription>
          </DialogHeader>
          <FormNegociacao
            bases={bases}
            admin={admin}
            baseDoUsuario={baseDoUsuario}
            inicial={dados}
            negociacaoId={id}
            aoSalvar={fecharEdicao}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={excluindo} onOpenChange={setExcluindo}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir esta negociação?</AlertDialogTitle>
            <AlertDialogDescription>
              A negociação, as cotações e as propostas dela serão apagadas e os links deixam de abrir. Não dá para
              desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                excluir.mutate(id);
              }}
            >
              {excluir.isPending ? "Excluindo…" : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Botões de envio da proposta: WhatsApp, copiar link e abrir. Registram o envio no funil. */
export function EnviarProposta({
  cotacaoId,
  token,
  numero,
  clienteNome,
  clienteCelular,
  validaAte,
  compacto,
}: {
  cotacaoId: string;
  token: string;
  numero: string;
  clienteNome: string;
  clienteCelular: string;
  validaAte: string;
  compacto?: boolean;
}) {
  const registrar = useAcao(registrarEnvioProposta);
  const url = () => `${window.location.origin}/p/${token}`;
  const primeiroNome = clienteNome.split(" ")[0];

  function whatsapp() {
    const mensagem = `Olá, ${primeiroNome}! Aqui está a sua proposta de proteção veicular da Guarida (nº ${numero}), válida até ${validaAte}: ${url()}`;
    const link = linkWhatsApp(clienteCelular, mensagem);
    if (link) window.open(link, "_blank", "noopener");
    registrar.mutate(cotacaoId);
  }

  async function copiar() {
    if (await copiarTexto(url())) {
      toast.success("Link da proposta copiado");
      registrar.mutate(cotacaoId);
    } else {
      toast.error("Não foi possível copiar. Abra a proposta e copie o endereço.");
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button size={compacto ? "sm" : "default"} className="bg-[#1f9d55] text-white hover:bg-[#1a8a4a]" onClick={whatsapp}>
        <IconeWhatsApp className="size-4" /> {compacto ? "WhatsApp" : "Enviar no WhatsApp"}
      </Button>
      <Button size={compacto ? "sm" : "default"} variant="outline" onClick={copiar}>
        <CopyIcon /> Copiar link
      </Button>
      <Button size={compacto ? "sm" : "default"} variant="ghost" asChild>
        <a href={`/p/${token}`} target="_blank" rel="noopener">
          <ExternalLinkIcon /> Ver proposta
        </a>
      </Button>
    </div>
  );
}
