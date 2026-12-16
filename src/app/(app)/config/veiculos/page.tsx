import { CheckCircledIcon, CrossCircledIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";

import { Pagina, Vazio } from "@/components/app/pagina";
import { Badge } from "@/components/ui/badge";
import { lerCatalogo } from "@/lib/cotacao/fonte-supabase";
import { categoriaPelaLista } from "@/lib/cotacao/motor";
import { normalizar } from "@/lib/cotacao/normalizar";
import type { MarcaNaLista, TipoVeiculo } from "@/lib/cotacao/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

import { BuscaVeiculos } from "./busca";

export const metadata: Metadata = { title: "Lista de veículos" };

export default async function VeiculosPage({ searchParams }: PageProps<"/config/veiculos">) {
  const sp = await searchParams;
  const texto = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const supabase = await criarClienteServidor();
  const [{ data: listas }, catalogo] = await Promise.all([
    supabase.from("listas_veiculos").select("id").order("id"),
    lerCatalogo(),
  ]);
  const lista = texto("lista") || listas?.[0]?.id || "";
  const tipo = (texto("tipo") || "carro") as TipoVeiculo;
  const marca = texto("marca");
  const modelo = texto("modelo");
  const marcaNorm = normalizar(marca);
  const modeloNorm = normalizar(modelo);

  const nomeCategoria = Object.fromEntries(catalogo.categorias.map((c) => [c.id, c.nome]));
  const doTipo = catalogo.categorias.filter((c) => c.tipo_veiculo === tipo);

  let linhas: (MarcaNaLista & { marca_norm: string })[] = [];
  if (marcaNorm.length >= 2) {
    const { data } = await supabase
      .from("lista_marcas")
      .select("categoria_id, marca, marca_norm, ano_minimo, familias, versoes")
      .eq("lista_id", lista)
      .ilike("marca_norm", `%${marcaNorm}%`)
      .in("categoria_id", doTipo.map((c) => c.id))
      .order("marca_norm")
      .limit(60);
    linhas = (data ?? []).map((m) => ({
      categoria: m.categoria_id,
      marca: m.marca,
      marca_norm: m.marca_norm,
      ano_minimo: m.ano_minimo,
      familias: m.familias,
      versoes: m.versoes,
    }));
  }

  // O mesmo critério do motor (R5 a R8): só entradas da marca exata.
  const exatas = linhas.filter((l) => l.marca_norm === marcaNorm);
  const achado = modelo && exatas.length ? categoriaPelaLista(modelo, doTipo, exatas) : null;

  return (
    <Pagina
      titulo="Lista de veículos"
      descricao="Marcas, famílias e versões aceitas em cada categoria. A lista vem do dados.json e é só para consulta."
    >
      <BuscaVeiculos listas={(listas ?? []).map((l) => l.id)} inicial={{ lista, tipo, marca, modelo }} />

      {modelo && marcaNorm.length >= 2 && (
        <div
          className={`mt-4 flex items-start gap-3 rounded-2xl border p-4 ${achado ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}
        >
          {achado ? <CheckCircledIcon className="mt-0.5 size-5" /> : <CrossCircledIcon className="mt-0.5 size-5" />}
          <p className="text-sm">
            {achado ? (
              <>
                <strong>
                  {marca} {modelo}
                </strong>{" "}
                entra em <strong>{achado.categoria.nome}</strong>, por {achado.tipo === "versao" ? "versão exata" : "família"}
                {achado.marca.ano_minimo ? `, a partir do ano-modelo ${achado.marca.ano_minimo}` : ""}.
              </>
            ) : exatas.length ? (
              <>
                A marca existe na lista, mas <strong>{modelo}</strong> não bate com nenhuma família ou versão: fica fora
                da tabela (não coberto).
              </>
            ) : linhas.length ? (
              <>
                <strong>{marca}</strong> não é a grafia da lista. O motor compara a marca inteira (sem acento e
                pontuação), como vem da FIPE: use <strong>{linhas[0].marca}</strong>.
              </>
            ) : (
              <>
                A marca <strong>{marca}</strong> não está na lista para {tipo}: o veículo fica fora da tabela (não coberto).
              </>
            )}
          </p>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {marcaNorm.length < 2 ? (
          <Vazio titulo="Busque uma marca" descricao="Digite pelo menos duas letras da marca para ver as famílias e versões aceitas." />
        ) : linhas.length === 0 ? (
          <Vazio titulo="Nenhuma marca encontrada" descricao={`Nada parecido com “${marca}” na lista ${lista} para ${tipo}.`} />
        ) : (
          linhas.map((l, i) => (
            <details key={`${l.categoria}-${l.marca}-${i}`} className="group rounded-2xl border bg-card shadow-xs" open={linhas.length <= 3 || achado?.marca === l}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 p-4">
                <span className="font-semibold">{l.marca}</span>
                <Badge variant="secondary">{nomeCategoria[l.categoria] ?? l.categoria}</Badge>
                {l.ano_minimo && <Badge variant="outline">a partir de {l.ano_minimo}</Badge>}
                <span className="ml-auto text-sm text-muted-foreground">
                  {l.familias.length} famílias · {l.versoes.length} versões
                </span>
              </summary>
              <div className="space-y-5 border-t p-4 text-sm">
                {l.familias.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Famílias <span className="normal-case tracking-normal">(o modelo começa com)</span>
                    </p>
                    <ul className="flex flex-wrap gap-1.5">
                      {l.familias.map((fam) => (
                        <li
                          key={fam}
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-xs font-medium",
                            modeloNorm && modeloNorm.startsWith(normalizar(fam))
                              ? "border-destaque bg-destaque-claro text-destaque-escuro"
                              : "bg-secondary/60",
                          )}
                        >
                          {fam}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {l.versoes.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Versões <span className="normal-case tracking-normal">(nome exato, {l.versoes.length})</span>
                    </p>
                    <div className="max-h-80 overflow-auto rounded-xl border">
                      <ul className="grid sm:grid-cols-2 xl:grid-cols-3">
                        {[...l.versoes].sort((x, y) => x.localeCompare(y, "pt-BR")).map((v) => (
                          <li
                            key={v}
                            className={cn(
                              "border-b px-3 py-1.5 text-xs sm:border-r",
                              modeloNorm && normalizar(v) === modeloNorm && "bg-destaque-claro font-medium text-destaque-escuro",
                            )}
                          >
                            {v}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </details>
          ))
        )}
      </div>
    </Pagina>
  );
}
