import { PlusIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";

import { Pagina } from "@/components/app/pagina";
import { QuadroFunil } from "@/components/funil/quadro";
import { Button } from "@/components/ui/button";
import { exigirUsuario } from "@/lib/auth";
import { lerFunil } from "@/lib/funil";

export const metadata: Metadata = { title: "Funil" };

export default async function FunilPage({ searchParams }: PageProps<"/negociacoes">) {
  const { vendedor } = await searchParams;
  const usuario = await exigirUsuario();
  const negociacoes = await lerFunil();

  return (
    <Pagina
      titulo="Funil de negociações"
      descricao="Arraste os cartões entre as etapas ou use o menu de cada um."
      largura="max-w-[1500px]"
      acoes={
        <Button asChild>
          <Link href="/negociacoes/nova">
            <PlusIcon /> Nova negociação
          </Link>
        </Button>
      }
    >
      <QuadroFunil
        inicial={negociacoes}
        admin={usuario.papel === "admin"}
        vendedorInicial={typeof vendedor === "string" ? vendedor : undefined}
      />
    </Pagina>
  );
}
