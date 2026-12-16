import { BarChartIcon } from "@radix-ui/react-icons";
import Link from "next/link";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { criarClienteServidor } from "@/lib/supabase/server";

type Linha = {
  id: string;
  nome: string;
  abertas: number;
  cotacoes: number;
  enviadas: number;
  vistas: number;
  vendas: number;
  perdidas: number;
};

const ABERTAS = ["novo_lead", "cotacao", "em_negociacao"];

/**
 * Painel do gestor (só administrador): o funil de cada vendedor no período, para ver quem precisa de
 * ajuda (cota pouco, envia pouco, o cliente não abre, perde muito). A RLS já limita os dados ao admin.
 */
export async function DesempenhoVendedores({ desde, dias }: { desde: string; dias: number }) {
  const supabase = await criarClienteServidor();
  const [perfis, negociacoes, cotacoes] = await Promise.all([
    supabase.from("profiles").select("id, nome, papel, ativo"),
    supabase.from("negociacoes").select("vendedor_id, etapa, atualizado_em"),
    supabase.from("cotacoes").select("criado_por, enviada_em, vista_em").gte("criado_em", desde),
  ]);

  const linhas = new Map<string, Linha>();
  for (const p of perfis.data ?? []) {
    if (!p.ativo && p.papel !== "vendedor") continue;
    linhas.set(p.id, { id: p.id, nome: p.nome, abertas: 0, cotacoes: 0, enviadas: 0, vistas: 0, vendas: 0, perdidas: 0 });
  }
  for (const n of negociacoes.data ?? []) {
    const l = linhas.get(n.vendedor_id);
    if (!l) continue;
    if (ABERTAS.includes(n.etapa)) l.abertas++;
    if (n.atualizado_em >= desde && n.etapa === "venda") l.vendas++;
    if (n.atualizado_em >= desde && n.etapa === "perdida") l.perdidas++;
  }
  for (const c of cotacoes.data ?? []) {
    const l = linhas.get(c.criado_por);
    if (!l) continue;
    l.cotacoes++;
    if (c.enviada_em) l.enviadas++;
    if (c.vista_em) l.vistas++;
  }

  const lista = [...linhas.values()]
    .filter((l) => l.abertas + l.cotacoes + l.vendas + l.perdidas > 0)
    .sort((a, b) => b.vendas - a.vendas || b.cotacoes - a.cotacoes || a.nome.localeCompare(b.nome, "pt-BR"));
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <header className="flex items-center gap-3 border-b px-5 py-4">
        <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-marca">
          <BarChartIcon />
        </span>
        <div>
          <h2 className="font-semibold">Desempenho por vendedor</h2>
          <p className="text-xs text-muted-foreground">
            Cotações, propostas e fechamentos dos últimos {dias} dias. Conversão = vendas ÷ (vendas + perdidas).
          </p>
        </div>
      </header>
      {lista.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">Nenhuma atividade de vendedor ainda.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Vendedor</TableHead>
              <TableHead className="text-right">Em aberto</TableHead>
              <TableHead className="text-right">Cotações</TableHead>
              <TableHead className="text-right">Enviadas</TableHead>
              <TableHead className="text-right">Abertas pelo cliente</TableHead>
              <TableHead className="text-right">Vendas</TableHead>
              <TableHead className="text-right">Perdidas</TableHead>
              <TableHead className="pr-5 text-right">Conversão</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="pl-5 font-medium">
                  <Link href={`/negociacoes?vendedor=${encodeURIComponent(l.nome)}`} className="hover:underline">
                    {l.nome}
                  </Link>
                </TableCell>
                <TableCell className="tabular text-right">{l.abertas}</TableCell>
                <TableCell className="tabular text-right">{l.cotacoes}</TableCell>
                <TableCell className="tabular text-right">
                  {l.enviadas}
                  <span className="ml-1 text-xs text-muted-foreground">{pct(l.enviadas, l.cotacoes)}</span>
                </TableCell>
                <TableCell className="tabular text-right">
                  {l.vistas}
                  <span className="ml-1 text-xs text-muted-foreground">{pct(l.vistas, l.enviadas)}</span>
                </TableCell>
                <TableCell className="tabular text-right font-medium text-emerald-700">{l.vendas}</TableCell>
                <TableCell className="tabular text-right">{l.perdidas}</TableCell>
                <TableCell className="tabular pr-5 text-right font-medium">{pct(l.vendas, l.vendas + l.perdidas)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
