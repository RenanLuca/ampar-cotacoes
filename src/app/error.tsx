"use client";

import { TelaErro } from "@/components/app/tela-erro";
import { Logo } from "@/components/marca/logo";

// Erros fora da área logada (login, por exemplo).
export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col justify-center gap-8 p-6">
      <Logo className="self-center" />
      <TelaErro error={error} retry={retry} />
    </main>
  );
}
