"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";

import { entrar } from "@/app/actions/auth";
import { Campo } from "@/components/app/campo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const schema = z.object({
  email: z.email("Informe um e-mail válido"),
  senha: z.string().min(1, "Informe a senha"),
});

export function FormLogin({ voltar }: { voltar?: string }) {
  const [pendente, iniciar] = useTransition();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", senha: "" },
  });

  const enviar = form.handleSubmit((dados) =>
    iniciar(async () => {
      const r = await entrar({ ...dados, voltar });
      if (r?.erro) toast.error(r.erro);
    }),
  );

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <Campo label="E-mail" erro={form.formState.errors.email?.message}>
        <Input type="email" autoComplete="email" placeholder="voce@guarida.app" className="h-10" {...form.register("email")} />
      </Campo>
      <Campo label="Senha" erro={form.formState.errors.senha?.message}>
        <Input type="password" autoComplete="current-password" className="h-10" {...form.register("senha")} />
      </Campo>
      <Button type="submit" className="h-10 w-full" disabled={pendente}>
        {pendente ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
