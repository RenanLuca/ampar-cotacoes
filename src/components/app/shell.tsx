"use client";

import { ExitIcon, HamburgerMenuIcon } from "@radix-ui/react-icons";
import { useState, useTransition } from "react";

import { sair } from "@/app/actions/auth";
import { Logo } from "@/components/marca/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { Navegacao } from "./navegacao";

type UsuarioShell = { nome: string; email: string; papel: "admin" | "vendedor" };

function Rodape({ usuario }: { usuario: UsuarioShell }) {
  const [pendente, iniciar] = useTransition();
  const iniciais = usuario.nome
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex items-center gap-3 rounded-xl bg-sidebar-accent/50 p-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-xs font-semibold text-sidebar-primary-foreground">
        {iniciais}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{usuario.nome}</p>
        <p className="truncate text-xs text-sidebar-foreground/60">
          {usuario.papel === "admin" ? "Administrador" : "Vendedor"}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white"
        aria-label="Sair"
        title="Sair"
        disabled={pendente}
        onClick={() => iniciar(() => sair())}
      >
        <ExitIcon />
      </Button>
    </div>
  );
}

export function Shell({ usuario, children }: { usuario: UsuarioShell; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const admin = usuario.papel === "admin";

  return (
    <div className="flex min-h-svh">
      <aside className="no-print sticky top-0 hidden h-svh w-64 shrink-0 flex-col gap-6 overflow-y-auto bg-sidebar px-3 py-5 lg:flex">
        <Logo claro className="px-3" />
        <div className="flex-1">
          <Navegacao admin={admin} />
        </div>
        <Rodape usuario={usuario} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur lg:hidden">
          <Logo />
          <Sheet open={aberto} onOpenChange={setAberto}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Abrir menu">
                <HamburgerMenuIcon className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0 text-sidebar-foreground">
              <SheetHeader className="px-5 pt-5">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <Logo claro />
              </SheetHeader>
              <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5">
                <div className="flex-1">
                  <Navegacao admin={admin} aoNavegar={() => setAberto(false)} />
                </div>
                <Rodape usuario={usuario} />
              </div>
            </SheetContent>
          </Sheet>
        </header>
        <main className="relative flex-1">
          {/* Um véu bem leve de cor no topo de cada tela, para o fundo não ficar todo branco */}
          <div
            aria-hidden="true"
            className="no-print pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(55%_90%_at_100%_0%,var(--destaque-claro),transparent),linear-gradient(to_bottom,var(--secondary),transparent)]"
          />
          <div className="relative">{children}</div>
        </main>
      </div>
    </div>
  );
}
