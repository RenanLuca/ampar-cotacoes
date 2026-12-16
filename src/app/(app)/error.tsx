"use client";

import { TelaErro } from "@/components/app/tela-erro";

export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-16">
      <TelaErro error={error} retry={retry} />
    </div>
  );
}
