import { ArrowLeftIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Pagina } from "@/components/app/pagina";
import { Button } from "@/components/ui/button";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import { formatarData } from "@/lib/datas";
import { criarClienteServidor } from "@/lib/supabase/server";

import { EditorFaixas, type FaixaEditavel } from "./faixas";

export const metadata: Metadata = { title: "Faixas da tabela" };

export default async function TabelaPage({ params }: PageProps<"/config/tabelas/[id]">) {
  const { id } = await params;
  const supabase = await criarClienteServidor();
  const [{ data: tabela }, { data: faixas }, { data: categorias }, { data: planos }] = await Promise.all([
    supabase.from("tabelas").select("*, regionais(nome)").eq("id", id).maybeSingle(),
    supabase
      .from("faixas")
      .select("*, faixa_mensalidades(plano_id, mensalidade_centavos)")
      .eq("tabela_id", id)
      .order("categoria_id")
      .order("fipe_de_centavos"),
    supabase.from("categorias").select("id, nome, tipo_veiculo").order("desempate"),
    supabase.from("planos").select("id, nome, tipo_veiculo").order("ordem"),
  ]);
  if (!tabela) notFound();

  const lista: FaixaEditavel[] = (faixas ?? []).map((f) => ({
    id: f.id,
    categoria_id: f.categoria_id,
    fipe_de_centavos: Number(f.fipe_de_centavos),
    fipe_ate_centavos: Number(f.fipe_ate_centavos),
    adesao_centavos: f.adesao_centavos,
    participacao_tipo: f.participacao_tipo,
    participacao_centavos: f.participacao_centavos,
    participacao_bps: f.participacao_bps,
    cobra_rastreador: f.cobra_rastreador,
    mensalidades: Object.fromEntries(
      (f.faixa_mensalidades as { plano_id: string; mensalidade_centavos: number }[]).map((m) => [
        m.plano_id,
        m.mensalidade_centavos,
      ]),
    ),
  }));

  // As categorias com mais faixas primeiro (carro costuma ser a mais usada); sem faixa por último.
  const faixasPorCategoria = (id: string) => lista.filter((f) => f.categoria_id === id).length;
  const ordenadas = [...(categorias ?? [])].sort((a, b) => faixasPorCategoria(b.id) - faixasPorCategoria(a.id));

  return (
    <Pagina
      titulo={tabela.nome}
      descricao={`Regional ${(tabela.regionais as { nome: string } | null)?.nome ?? tabela.regional_id} · vigente de ${formatarData(tabela.vigente_de)} ${tabela.vigente_ate ? `a ${formatarData(tabela.vigente_ate)}` : "sem data para acabar"} · adesão padrão ${formatarCentavos(tabela.adesao_padrao_centavos)}`}
      largura="max-w-[1400px]"
      voltar={
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/config/tabelas">
            <ArrowLeftIcon /> Tabelas
          </Link>
        </Button>
      }
    >
      <div className="mb-4 rounded-xl border bg-secondary/60 px-4 py-3 text-sm text-secondary-foreground">
        As alterações valem para as próximas cotações. Cotações já geradas são retratos e não mudam. Se a mudança de
        preço começa numa data, prefira criar uma nova tabela copiando esta.
      </div>
      <EditorFaixas
        tabelaId={tabela.id}
        categorias={ordenadas}
        planos={planos ?? []}
        faixas={lista}
        adesaoPadrao={tabela.adesao_padrao_centavos}
      />
    </Pagina>
  );
}
