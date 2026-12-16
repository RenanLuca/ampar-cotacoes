"use client";

import { TrashIcon } from "@radix-ui/react-icons";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** Botão de excluir com confirmação. */
export function BotaoExcluir({
  titulo,
  descricao,
  aoConfirmar,
  pendente,
  rotulo,
}: {
  titulo: string;
  descricao: string;
  aoConfirmar: () => Promise<unknown> | void;
  pendente?: boolean;
  rotulo?: string;
}) {
  const [aberto, setAberto] = useState(false);
  return (
    <AlertDialog open={aberto} onOpenChange={setAberto}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size={rotulo ? "sm" : "icon-sm"} aria-label={rotulo ?? "Excluir"} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
          <TrashIcon /> {rotulo}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descricao}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={pendente}
            onClick={async (e) => {
              e.preventDefault();
              await aoConfirmar();
              setAberto(false);
            }}
          >
            {pendente ? "Excluindo…" : "Excluir"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
