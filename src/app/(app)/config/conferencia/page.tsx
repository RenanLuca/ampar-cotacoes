import { CheckCircledIcon, CrossCircledIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";

import { Pagina } from "@/components/app/pagina";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import casos from "@/lib/cotacao/casos-de-conferencia.json";
import { compararComEsperado, paraFormatoEsperado, type CasoDeConferencia } from "@/lib/cotacao/conferencia";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import { criarFonteSupabase } from "@/lib/cotacao/fonte-supabase";
import { cotar } from "@/lib/cotacao/motor";
import { formatarData } from "@/lib/datas";

import { TestarEntrada } from "./testar";

export const metadata: Metadata = { title: "Conferência" };

function resumo(r: Record<string, unknown>): string {
  if (r.status === "ok") {
    const planos = r.planos as { plano: string; mensalidade_final_centavos: number }[];
    const part = (r.participacao as { valor_centavos: number }).valor_centavos;
    return `${planos.map((p) => `${p.plano} ${formatarCentavos(p.mensalidade_final_centavos)}`).join(" · ")} · participação ${formatarCentavos(part)}`;
  }
  if (r.status === "fora_da_tabela") return `Fora da tabela: ${r.motivo}`;
  return `Erro: ${r.codigo}`;
}

export default async function ConferenciaPage() {
  const fonte = criarFonteSupabase();
  const lista = casos as unknown as CasoDeConferencia[];
  const resultados = await Promise.all(
    lista.map(async (caso) => {
      const obtido = paraFormatoEsperado(await cotar(caso.entrada, fonte));
      return { caso, obtido, divergencias: compararComEsperado(obtido, caso.esperado) };
    }),
  );
  const batem = resultados.filter((r) => r.divergencias.length === 0).length;

  return (
    <Pagina
      titulo="Conferência"
      descricao="Os 10 casos do dados.json rodando agora contra as tabelas do banco. Se alguém mudar uma tabela, aparece aqui."
      largura="max-w-7xl"
    >
      <div
        className={`mb-5 flex items-center gap-3 rounded-2xl border p-4 ${batem === resultados.length ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900"}`}
      >
        {batem === resultados.length ? <CheckCircledIcon className="size-5" /> : <CrossCircledIcon className="size-5" />}
        <p className="font-medium">
          {batem} de {resultados.length} casos batem ao centavo.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="pl-4">Caso</TableHead>
              <TableHead>Entrada</TableHead>
              <TableHead>Esperado</TableHead>
              <TableHead>Obtido agora</TableHead>
              <TableHead className="pr-4">Bate?</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {resultados.map(({ caso, obtido, divergencias }) => (
              <TableRow key={caso.id} className="align-top">
                <TableCell className="pl-4 font-medium">{caso.id}</TableCell>
                <TableCell className="max-w-72 whitespace-normal">
                  <p className="text-sm">{caso.titulo}</p>
                  <p className="text-xs text-muted-foreground">
                    {caso.entrada.marca} {caso.entrada.modelo} · {formatarCentavos(caso.entrada.valor_fipe_centavos)} ·{" "}
                    {caso.entrada.uf} · {formatarData(caso.entrada.data)}
                    {caso.entrada.cupom_pct ? ` · cupom ${caso.entrada.cupom_pct}%` : ""}
                  </p>
                </TableCell>
                <TableCell className="tabular max-w-64 whitespace-normal text-xs">{resumo(caso.esperado)}</TableCell>
                <TableCell className="tabular max-w-64 whitespace-normal text-xs">
                  {resumo(obtido)}
                  {divergencias.length > 0 && (
                    <ul className="mt-1 text-rose-700">
                      {divergencias.slice(0, 4).map((d) => (
                        <li key={d.campo}>
                          {d.campo}: esperado {JSON.stringify(d.esperado)}, veio {JSON.stringify(d.obtido)}
                        </li>
                      ))}
                    </ul>
                  )}
                </TableCell>
                <TableCell className="pr-4">
                  {divergencias.length === 0 ? (
                    <CheckCircledIcon className="size-5 text-emerald-600" aria-label="Bate" />
                  ) : (
                    <CrossCircledIcon className="size-5 text-rose-600" aria-label="Não bate" />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <section className="mt-8 space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Testar qualquer entrada</h2>
          <p className="text-sm text-muted-foreground">
            O mesmo motor das telas, exposto em <code className="rounded bg-muted px-1">POST /api/cotar</code>. Só
            simula, não grava.
          </p>
        </div>
        <TestarEntrada exemplo={lista[0].entrada} />
      </section>
    </Pagina>
  );
}
