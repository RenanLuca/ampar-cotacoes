"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRightIcon, EyeClosedIcon, EyeOpenIcon } from "@radix-ui/react-icons";
import { useState, useTransition } from "react";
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

/** Senha com botão de mostrar/esconder. Recebe o id e o aria-invalid do Campo e repassa ao input. */
function InputSenha(props: React.ComponentProps<typeof Input>) {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={ver ? "text" : "password"} autoComplete="current-password" className="h-11 pr-11" />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
        aria-label={ver ? "Esconder senha" : "Mostrar senha"}
        aria-pressed={ver}
        onClick={() => setVer((v) => !v)}
      >
        {ver ? <EyeClosedIcon /> : <EyeOpenIcon />}
      </Button>
    </div>
  );
}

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
        <Input
          type="email"
          autoComplete="email"
          inputMode="email"
          autoFocus
          placeholder="voce@guarida.app"
          className="h-11"
          {...form.register("email")}
        />
      </Campo>
      <Campo label="Senha" erro={form.formState.errors.senha?.message}>
        <InputSenha {...form.register("senha")} />
      </Campo>
      <Button type="submit" className="group h-11 w-full text-[15px]" disabled={pendente}>
        {pendente ? "Entrando…" : "Entrar"}
        {!pendente && <ArrowRightIcon className="transition-transform group-hover:translate-x-0.5" />}
      </Button>
    </form>
  );
}
