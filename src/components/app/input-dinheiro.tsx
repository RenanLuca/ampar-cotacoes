"use client";

import { forwardRef } from "react";

import { Input } from "@/components/ui/input";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import { cn } from "@/lib/utils";

type Props = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  valor: number | null;
  aoMudar: (centavos: number | null) => void;
};

/** Campo de valor em reais: o usuário digita só números e o valor vira centavos inteiros. */
export const InputDinheiro = forwardRef<HTMLInputElement, Props>(function InputDinheiro(
  { valor, aoMudar, className, ...props },
  ref,
) {
  return (
    <Input
      ref={ref}
      inputMode="numeric"
      autoComplete="off"
      className={cn("tabular", className)}
      value={valor == null ? "" : formatarCentavos(valor)}
      onChange={(e) => {
        const digitos = e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
        aoMudar(digitos ? Number(digitos) : null);
      }}
      {...props}
    />
  );
});
