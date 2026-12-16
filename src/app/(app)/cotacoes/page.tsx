import { ExternalLinkIcon, EyeOpenIcon, FileTextIcon, PaperPlaneIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";

import { Pagina, Vazio } from "@/components/app/pagina";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { exigirUsuario } from "@/lib/auth";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import { somarDias } from "@/lib/cotacao/motor";
import { formatarData, formatarDataHora, hojeSP } from "@/lib/datas";
import { MOTIVOS_FORA, formatarNumero } from "@/lib/dominio";
import { criarClienteServidor } from "@/lib/supabase/server";

import { FiltrosHistorico } from "./filtros";

export const metadata: Metadata = { title: "Histórico e propostas" };

const POR_PAGINA = 25;

type Linha = {
  id: string;
  numero: number;
  token: string;
  criado_em: string;
  status: "ok" | "fora_da_tabela";
  motivo: string | null;
  plano_escolhido: string | null;
  mensalidade_escolhida_centavos: number | null;
  valor_fipe_centavos: number;
  valida_ate: string;
  enviada_em: string | null;
  vista_em: string | null;
  negociacoes: { id: string; cliente_nome: string; veiculo_marca: string; veiculo_modelo: string };
  autor: { nome: string } | null;
};

function Situacao({ c }: { c: Linha }) {
  if (c.status === "fora_da_tabela") {
    return (
      <div className="space-y-1">
        <Badge className="bg-ambar-claro text-amber-900">Fora da tabela</Badge>
        <p className="text-xs whitespace-normal text-muted-foreground">{MOTIVOS_FORA[c.motivo ?? ""] ?? c.motivo}</p>
      </div>
    );
  }
  if (c.valida_ate < hojeSP()) return <Badge variant="outline" className="text-muted-foreground">Vencida</Badge>;
  if (c.vista_em)
    return (
      <Badge variant="outline" className="border-marca/30 text-marca">
        <EyeOpenIcon /> Vista
      </Badge>
    );
  if (c.enviada_em)
    return (
      <Badge variant="outline">
        <PaperPlaneIcon /> Enviada
      </Badge>
    );
  return <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-800">Válida</Badge>;
}

function plano(c: Linha) {
  if (c.status !== "ok") return "—";
  if (!c.plano_escolhido) return "Todos os planos";
  return c.plano_escolhido.charAt(0).toUpperCase() + c.plano_escolhido.slice(1);
}

export default async function HistoricoPage({ searchParams }: PageProps<"/cotacoes">) {
  const usuario = await exigirUsuario();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = typeof sp.status === "string" ? sp.status : "todas";
  const validade = typeof sp.validade === "string" ? sp.validade : "todas";
  const pagina = Math.max(1, Number(sp.pagina) || 1);

  const supabase = await criarClienteServidor();
  let consulta = supabase
    .from("cotacoes")
    .select(
      "id, numero, token, criado_em, status, motivo, plano_escolhido, mensalidade_escolhida_centavos, valor_fipe_centavos, valida_ate, enviada_em, vista_em, negociacoes!inner(id, cliente_nome, veiculo_marca, veiculo_modelo), autor:profiles!cotacoes_criado_por_fkey(nome)",
      { count: "exact" },
    )
    .order("criado_em", { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);

  if (q) {
    const soNumero = q.replace(/[\s.#nº]/gi, "");
    if (/^\d+$/.test(soNumero)) consulta = consulta.eq("numero", Number(soNumero));
    else consulta = consulta.ilike("negociacoes.cliente_nome", `%${q.replace(/[%_]/g, "")}%`);
  }
  if (status === "fora") consulta = consulta.eq("status", "fora_da_tabela");
  if (status === "validas") consulta = consulta.eq("status", "ok").gte("valida_ate", hojeSP());
  if (status === "vistas") consulta = consulta.not("vista_em", "is", null);

  // Validade: só as cotações com proposta (as fora da tabela não têm o que vencer).
  const hoje = hojeSP();
  const venceAte: Record<string, number> = { hoje: 0, "3dias": 3, "7dias": 7 };
  if (validade in venceAte) {
    consulta = consulta.eq("status", "ok").gte("valida_ate", hoje).lte("valida_ate", somarDias(hoje, venceAte[validade]));
  }
  if (validade === "vencidas") consulta = consulta.eq("status", "ok").lt("valida_ate", hoje);

  const filtrando = Boolean(q) || status !== "todas" || validade !== "todas";
  const { data, count } = await consulta;
  const linhas = (data ?? []) as unknown as Linha[];
  const total = count ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const link = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (status !== "todas") u.set("status", status);
    if (validade !== "todas") u.set("validade", validade);
    if (p > 1) u.set("pagina", String(p));
    return `/cotacoes${u.size ? `?${u}` : ""}`;
  };

  return (
    <Pagina
      largura="max-w-7xl"
      titulo="Histórico e propostas"
      descricao={
        usuario.papel === "admin" ? "Todas as cotações geradas na operação." : "As cotações que você gerou e as propostas enviadas."
      }
    >
      <div className="space-y-4">
        <FiltrosHistorico />

        {linhas.length === 0 ? (
          filtrando ? (
            <Vazio
              icone={<FileTextIcon />}
              titulo="Nenhuma cotação com esses filtros"
              descricao="Mude a busca, a situação ou a validade para ver outras cotações."
              acao={
                <Button asChild variant="outline">
                  <Link href="/cotacoes">Limpar filtros</Link>
                </Button>
              }
            />
          ) : (
            <Vazio
              icone={<FileTextIcon />}
              titulo="Nenhuma cotação ainda"
              descricao="As cotações aparecem aqui assim que são geradas numa negociação."
              acao={
                <Button asChild>
                  <Link href="/negociacoes/nova">Nova negociação</Link>
                </Button>
              }
            />
          )
        ) : (
          <>
            {/* Celular, tablet e notebook com menu: cartões (a tabela só entra quando cabe inteira) */}
            <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:hidden">
              {linhas.map((c) => (
                <li key={c.id} className="min-w-0 rounded-xl border bg-card p-4 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/negociacoes/${c.negociacoes.id}`} className="font-medium">
                        {c.negociacoes.cliente_nome}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        nº {formatarNumero(c.numero)} · {c.negociacoes.veiculo_marca} {c.negociacoes.veiculo_modelo}
                      </p>
                    </div>
                    <div className="max-w-[45%] shrink-0 text-right">
                      <Situacao c={c} />
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="tabular">
                      {c.mensalidade_escolhida_centavos != null ? `${formatarCentavos(c.mensalidade_escolhida_centavos)}/mês` : plano(c)}
                    </span>
                    {c.status === "ok" && (
                      <Button asChild variant="ghost" size="sm">
                        <a href={`/p/${c.token}`} target="_blank" rel="noopener">
                          Proposta <ExternalLinkIcon />
                        </a>
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop: tabela */}
            <div className="hidden overflow-hidden rounded-2xl border bg-card shadow-xs xl:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="pl-4">Nº</TableHead>
                    <TableHead>Cliente e veículo</TableHead>
                    <TableHead>Plano</TableHead>
                    <TableHead className="text-right">Mensalidade</TableHead>
                    <TableHead>Validade</TableHead>
                    <TableHead>Situação</TableHead>
                    <TableHead className="pr-4 text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {linhas.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="tabular pl-4 font-medium">{formatarNumero(c.numero)}</TableCell>
                      <TableCell className="max-w-80">
                        <Link href={`/negociacoes/${c.negociacoes.id}`} className="font-medium hover:text-marca">
                          {c.negociacoes.cliente_nome}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {c.negociacoes.veiculo_marca} {c.negociacoes.veiculo_modelo} ·{" "}
                          {formatarDataHora(c.criado_em)}
                          {usuario.papel === "admin" && c.autor ? ` · ${c.autor.nome}` : ""}
                        </p>
                      </TableCell>
                      <TableCell>{plano(c)}</TableCell>
                      <TableCell className="tabular text-right">
                        {c.mensalidade_escolhida_centavos != null ? formatarCentavos(c.mensalidade_escolhida_centavos) : "—"}
                      </TableCell>
                      <TableCell className="tabular">{c.status === "ok" ? formatarData(c.valida_ate) : "—"}</TableCell>
                      <TableCell>
                        <Situacao c={c} />
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <div className="flex justify-end gap-1">
                          {c.status === "ok" && (
                            <Button asChild variant="ghost" size="sm">
                              <a href={`/p/${c.token}`} target="_blank" rel="noopener">
                                Proposta <ExternalLinkIcon />
                              </a>
                            </Button>
                          )}
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/negociacoes/${c.negociacoes.id}#cotacao-${c.id}`}>Abrir</Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {paginas > 1 && (
              <nav className="flex items-center justify-between text-sm" aria-label="Paginação">
                <span className="text-muted-foreground">
                  Página {pagina} de {paginas} · {total} cotações
                </span>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm" disabled={pagina <= 1}>
                    {pagina > 1 ? <Link href={link(pagina - 1)}>Anterior</Link> : <span>Anterior</span>}
                  </Button>
                  <Button asChild variant="outline" size="sm" disabled={pagina >= paginas}>
                    {pagina < paginas ? <Link href={link(pagina + 1)}>Próxima</Link> : <span>Próxima</span>}
                  </Button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>
    </Pagina>
  );
}
