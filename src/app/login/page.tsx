import { LightningBoltIcon, PaperPlaneIcon, PersonIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";

import { ARCO_G, Logo } from "@/components/marca/logo";

import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Entrar" };

const PASSOS = [
  { icone: PersonIcon, titulo: "Cliente e veículo", texto: "Marca, modelo e valor puxados da tabela FIPE." },
  { icone: LightningBoltIcon, titulo: "Planos na hora", texto: "Preço da regional certa, calculado ao centavo." },
  { icone: PaperPlaneIcon, titulo: "Proposta no WhatsApp", texto: "Um link com cara de documento, que avisa quando é aberto." },
];

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { voltar, motivo } = await searchParams;

  return (
    <main className="grid min-h-svh bg-background lg:grid-cols-[1.15fr_1fr]">
      {/* Lado da marca (só em telas largas) */}
      <section className="relative hidden overflow-hidden bg-marca-escura text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        {/* Textura: grade de pontos que some em direção ao rodapé */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
        />
        {/* O "G" da marca, grande, saindo pela borda */}
        <svg aria-hidden="true" viewBox="0 0 40 40" className="absolute -right-40 -bottom-44 size-[640px] opacity-[0.14]">
          <path d={ARCO_G} fill="none" stroke="var(--ambar)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div aria-hidden="true" className="absolute -top-32 -left-32 size-96 rounded-full bg-marca/40 blur-3xl" />

        <Logo claro className="relative" />

        <div className="relative max-w-lg space-y-10">
          <div className="space-y-4">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-ambar">Área comercial</p>
            <h1 className="text-[2.6rem] font-semibold leading-[1.08] tracking-tight xl:text-5xl">
              Do primeiro contato à proposta, <span className="text-ambar">em minutos.</span>
            </h1>
          </div>
          <ol className="space-y-5">
            {PASSOS.map(({ icone: Icone, titulo, texto }, i) => (
              <li key={titulo} className="flex gap-4">
                <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.08] ring-1 ring-white/10">
                  <Icone className="size-[18px] text-ambar" />
                  <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-ambar text-[10px] font-bold text-marca-escura">
                    {i + 1}
                  </span>
                </span>
                <div className="space-y-0.5 pt-0.5">
                  <p className="font-medium">{titulo}</p>
                  <p className="text-sm text-white/60">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <p className="relative text-sm text-white/45">Guarida Proteção Veicular · associação de proteção veicular</p>
      </section>

      {/* Formulário */}
      <section className="flex flex-col">
        {/* No celular, a marca vem numa faixa no topo */}
        <div className="relative overflow-hidden bg-marca-escura px-6 pt-8 pb-14 text-white lg:hidden">
          <svg aria-hidden="true" viewBox="0 0 40 40" className="absolute -right-16 -bottom-24 size-64 opacity-[0.16]">
            <path d={ARCO_G} fill="none" stroke="var(--ambar)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <Logo claro className="relative" />
          <p className="relative mt-6 max-w-xs text-2xl font-semibold leading-tight">
            Do primeiro contato à proposta, <span className="text-ambar">em minutos.</span>
          </p>
        </div>

        <div className="-mt-6 flex flex-1 items-start justify-center px-4 pb-10 lg:mt-0 lg:items-center lg:p-12">
          <div className="w-full max-w-sm space-y-7 rounded-3xl border bg-card p-6 shadow-sm sm:p-8 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-semibold tracking-tight">Entrar</h2>
              <p className="text-sm text-muted-foreground">Use o acesso que o administrador criou para você.</p>
            </div>
            {motivo === "inativo" && (
              <p role="alert" className="rounded-xl border border-amber-300 bg-ambar-claro px-4 py-3 text-sm text-amber-950">
                Seu acesso não está ativo. Fale com o administrador.
              </p>
            )}
            <FormLogin voltar={typeof voltar === "string" ? voltar : undefined} />
            <p className="border-t pt-5 text-xs text-muted-foreground">
              Não tem acesso? Peça ao administrador da sua base. A proposta do cliente abre pelo link, sem login.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
