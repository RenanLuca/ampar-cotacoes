"use client";

import { ExclamationTriangleIcon, HomeIcon, ReloadIcon } from "@radix-ui/react-icons";
import Link from "next/link";
import { useEffect, useTransition } from "react";

import { Button } from "@/components/ui/button";

/** Conteúdo das telas de erro: explica sem jargão, oferece tentar de novo e mostra o código para o suporte. */
export function TelaErro({
  error,
  retry,
  titulo = "Não foi possível carregar esta tela",
  descricao = "Pode ter sido uma instabilidade na conexão. Tente de novo; se continuar, avise o suporte com o código abaixo.",
  inicio = "/",
}: {
  error: unknown;
  retry: () => void;
  titulo?: string;
  descricao?: string;
  inicio?: string | null;
}) {
  const [tentando, iniciar] = useTransition();
  const codigo = error instanceof Error && "digest" in error ? String(error.digest) : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="flex flex-col items-center gap-5 rounded-2xl border bg-card px-6 py-14 text-center shadow-xs">
      <span className="grid size-12 place-items-center rounded-full bg-ambar-claro text-amber-700">
        <ExclamationTriangleIcon className="size-6" />
      </span>
      <div className="max-w-md space-y-1.5">
        <h1 className="text-xl font-semibold">{titulo}</h1>
        <p className="text-sm text-muted-foreground">{descricao}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => iniciar(() => retry())} disabled={tentando}>
          <ReloadIcon className={tentando ? "animate-spin" : undefined} /> {tentando ? "Tentando…" : "Tentar de novo"}
        </Button>
        {inicio && (
          <Button asChild variant="outline">
            <Link href={inicio}>
              <HomeIcon /> Ir para o início
            </Link>
          </Button>
        )}
      </div>
      {codigo && <p className="font-mono text-xs text-muted-foreground">Código: {codigo}</p>}
    </div>
  );
}
