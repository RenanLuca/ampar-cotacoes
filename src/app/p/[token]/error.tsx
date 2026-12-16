"use client";

import { TelaErro } from "@/components/app/tela-erro";
import { Logo } from "@/components/marca/logo";

export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col justify-center gap-8 p-6">
      <Logo className="self-center" />
      <TelaErro
        error={error}
        retry={retry}
        titulo="Não foi possível abrir a proposta"
        descricao="Pode ter sido uma instabilidade na conexão. Tente de novo em instantes; se continuar, fale com quem enviou o link."
        inicio={null}
      />
    </main>
  );
}
