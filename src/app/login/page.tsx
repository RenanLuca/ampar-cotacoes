import type { Metadata } from "next";

import { Logo } from "@/components/marca/logo";

import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { voltar, motivo } = await searchParams;

  return (
    <main className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-marca-escura p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Logo claro />
        <div className="relative z-10 max-w-md space-y-5">
          <h1 className="text-4xl font-semibold leading-tight">
            Do primeiro contato à proposta, <span className="text-ambar">em minutos.</span>
          </h1>
          <p className="text-white/70">
            Cote com as tabelas oficiais de cada regional, mostre os planos lado a lado e envie
            uma proposta pronta pelo WhatsApp.
          </p>
        </div>
        <p className="relative z-10 text-sm text-white/50">Guarida Proteção Veicular · Área comercial</p>
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          className="absolute -right-24 -bottom-24 size-[520px] opacity-[0.12]"
        >
          <path d="M80 340V200a120 120 0 0 1 240 0v140" fill="none" stroke="var(--ambar)" strokeWidth="36" strokeLinecap="round" />
        </svg>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-8">
          <Logo className="lg:hidden" />
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold">Entrar</h2>
            <p className="text-sm text-muted-foreground">Use o acesso que o administrador criou para você.</p>
          </div>
          {motivo === "inativo" && (
            <p role="alert" className="rounded-xl border border-amber-300 bg-ambar-claro px-4 py-3 text-sm text-amber-950">
              Seu acesso não está ativo. Fale com o administrador.
            </p>
          )}
          <FormLogin voltar={typeof voltar === "string" ? voltar : undefined} />
        </div>
      </section>
    </main>
  );
}
