import { ArrowLeftIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";

import { Pagina } from "@/components/app/pagina";
import { Cotador, type AjustesIniciais } from "@/components/negociacao/cotador";
import { Button } from "@/components/ui/button";
import { exigirUsuario } from "@/lib/auth";
import { hojeSP } from "@/lib/datas";
import type { EntradaCotacao } from "@/lib/cotacao/tipos";
import { carregarNegociacao } from "@/lib/negociacao";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Cotar" };

export default async function CotarPage({ params, searchParams }: PageProps<"/negociacoes/[id]/cotar">) {
  const { id } = await params;
  const { de } = await searchParams;
  const [usuario, neg] = await Promise.all([exigirUsuario(), carregarNegociacao(id)]);

  // "Renovar": parte dos ajustes de uma cotação desta mesma negociação (a RLS garante o acesso).
  let inicial: AjustesIniciais | undefined;
  if (typeof de === "string" && /^[0-9a-f-]{36}$/i.test(de)) {
    const supabase = await criarClienteServidor();
    const { data } = await supabase
      .from("cotacoes")
      .select("numero, entrada")
      .eq("id", de)
      .eq("negociacao_id", neg.id)
      .maybeSingle();
    if (data) {
      const e = data.entrada as EntradaCotacao;
      inicial = {
        numero: Number(data.numero),
        plano: e.plano ?? null,
        adicionais: e.adicionais ?? {},
        adesoes: e.adesoes ?? {},
        cupom_pct: e.cupom_pct ?? null,
      };
    }
  }

  return (
    <Pagina
      titulo={`Cotar para ${neg.cliente_nome.split(" ")[0]}`}
      descricao="Escolha o plano, marque adicionais e aplique o cupom. Os valores se atualizam na hora."
      largura="max-w-7xl"
      voltar={
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href={`/negociacoes/${neg.id}`}>
            <ArrowLeftIcon /> Negociação nº {String(neg.numero).padStart(5, "0")}
          </Link>
        </Button>
      }
    >
      <Cotador
        negociacao={{
          id: neg.id,
          base_id: neg.base_id,
          base_nome: neg.bases?.nome ?? neg.base_id,
          uf: neg.uf,
          tipo: neg.veiculo_tipo,
          marca: neg.veiculo_marca,
          modelo: neg.veiculo_modelo,
          ano: neg.veiculo_ano,
          placa: neg.veiculo_placa,
          valor_fipe_centavos: neg.valor_fipe_centavos,
        }}
        admin={usuario.papel === "admin"}
        hoje={hojeSP()}
        inicial={inicial}
      />
    </Pagina>
  );
}
