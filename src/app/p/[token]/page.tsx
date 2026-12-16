import { CheckIcon, ExclamationTriangleIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";

import { LogoMarca, ROSA } from "@/components/marca/logo";
import { IconeWhatsApp } from "@/components/negociacao/icone-whatsapp";
import { Button } from "@/components/ui/button";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import type { ResultadoOk } from "@/lib/cotacao/tipos";
import { formatarData, formatarDataHora, hojeSP } from "@/lib/datas";
import { ehRobo } from "@/lib/robos";
import { NOME_UF, formatarCelular, formatarNumero, formatarPlaca, linkWhatsApp } from "@/lib/dominio";
import { criarClienteServidor } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

import { BotaoImprimir } from "./botao-imprimir";

type Proposta = {
  numero: number;
  criado_em: string;
  valida_ate: string;
  snapshot: {
    resultado: ResultadoOk;
    data_cotacao: string;
    cliente: { nome: string; celular: string; email: string | null };
    veiculo: {
      tipo: string;
      placa: string | null;
      marca: string;
      modelo: string;
      ano: number | null;
      valor_fipe_centavos: number;
      uf: string | null;
    };
    vendedor: { nome: string; whatsapp: string | null; email?: string | null };
  };
};

// Robô de prévia (WhatsApp e afins) lê sem contar: só o cliente abrindo conta como visualização.
const carregar = cache(async (token: string): Promise<Proposta | null> => {
  if (!/^[a-f0-9]{20,64}$/.test(token)) return null;
  const contar = !ehRobo((await headers()).get("user-agent"));
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("proposta_publica", { p_token: token, p_contar: contar });
  if (error || !data) return null;
  return data as Proposta;
});

export async function generateMetadata({ params }: PageProps<"/p/[token]">): Promise<Metadata> {
  const { token } = await params;
  const p = await carregar(token);
  if (!p) return { title: "Proposta", robots: { index: false, follow: false } };

  // Título e texto do cartão que aparece quando o link é colado no WhatsApp.
  const s = p.snapshot;
  const titulo = `Proposta nº ${formatarNumero(p.numero)} · Ampar Proteção Veicular`;
  const escolhido = s.resultado.planos.find((x) => x.selecionado);
  const descricao = [
    `${s.cliente.nome.split(" ")[0]}, sua proposta de proteção para ${s.veiculo.marca} ${s.veiculo.modelo.replace(/\.+$/, "")}.`,
    escolhido && `Plano ${escolhido.nome}: ${formatarCentavos(escolhido.mensalidade_final_centavos)} por mês.`,
    `Válida até ${formatarData(p.valida_ate)}.`,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    title: `Proposta nº ${formatarNumero(p.numero)}`,
    description: descricao,
    robots: { index: false, follow: false },
    openGraph: { type: "website", siteName: "Ampar Proteção Veicular", locale: "pt_BR", title: titulo, description: descricao },
    twitter: { card: "summary_large_image", title: titulo, description: descricao },
  };
}

function Info({ rotulo, children, className }: { rotulo: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{rotulo}</p>
      <div className="font-medium">{children}</div>
    </div>
  );
}

export default async function PropostaPage({ params }: PageProps<"/p/[token]">) {
  const { token } = await params;
  const proposta = await carregar(token);
  if (!proposta) notFound();

  const { snapshot: s } = proposta;
  const r = s.resultado;
  const numero = formatarNumero(proposta.numero);
  const vencida = proposta.valida_ate < hojeSP();
  const planos = [...r.planos].sort((a, b) => Number(b.selecionado) - Number(a.selecionado));
  const escolhido = r.planos.find((p) => p.selecionado);
  const primeiroNome = s.cliente.nome.split(" ")[0];
  const primeiroNomeVendedor = s.vendedor.nome.split(" ")[0];
  const whatsapp = linkWhatsApp(
    s.vendedor.whatsapp,
    vencida
      ? `Olá, ${primeiroNomeVendedor}! A proposta nº ${numero} venceu. Pode me mandar os valores atualizados?`
      : `Olá, ${primeiroNomeVendedor}! Vi a proposta nº ${numero} e quero seguir.`,
  );
  // Um botão por plano: o cliente escolhe na própria proposta e o vendedor já recebe qual plano fechar.
  const whatsappDoPlano = (p: (typeof r.planos)[number]) =>
    vencida
      ? null
      : linkWhatsApp(
          s.vendedor.whatsapp,
          `Olá, ${primeiroNomeVendedor}! Vi a proposta nº ${numero} e quero seguir com o plano ${p.nome} (${formatarCentavos(p.mensalidade_final_centavos)}/mês).`,
        );
  const adesaoUnica = new Set(r.planos.map((p) => p.adesao_final_centavos)).size === 1;

  return (
    <main className="min-h-svh bg-[oklch(0.955_0.008_95)] px-3 py-5 sm:px-6 sm:py-10 print:bg-white print:p-0">
      <article className="mx-auto max-w-4xl overflow-hidden rounded-3xl bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_40px_-12px_rgba(27,42,74,0.25)] print:max-w-none print:rounded-none print:shadow-none">
        {/* Cabeçalho */}
        <header className="relative overflow-hidden bg-marca-escura px-6 py-7 text-white sm:px-10 sm:py-9 print:px-8 print:py-4">
          <svg aria-hidden="true" viewBox="0 0 40 40" className="absolute -top-16 -right-16 size-72 opacity-[0.12]">
            <path d={ROSA} fill="none" stroke="var(--destaque)" strokeWidth="0.8" strokeLinejoin="round" />
          </svg>
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-3">
              <LogoMarca className="size-11" contorno />
              <div className="leading-tight">
                <p className="font-heading text-2xl font-semibold">Ampar</p>
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/60">Proteção Veicular</p>
              </div>
            </div>
            <div className="text-sm sm:text-right">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-destaque">Proposta</p>
              <p className="font-heading text-lg font-medium">nº {numero}</p>
              <p className="text-white/70">
                Emitida em {formatarData(s.data_cotacao)} · válida até {formatarData(proposta.valida_ate)}
              </p>
            </div>
          </div>
          <p className="relative mt-7 max-w-xl text-lg text-white/90 sm:text-xl print:mt-3 print:text-base">
            <span className="font-medium text-destaque">{primeiroNome}</span>, preparamos esta proposta de proteção para{" "}
            {s.veiculo.tipo === "moto" ? "a sua moto" : "o seu veículo"}.
          </p>
          {/* Faixa coral fechando o cabeçalho */}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-destaque" />
        </header>

        {vencida && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-ambar-claro px-6 py-3 text-sm text-amber-900 sm:px-10">
            <ExclamationTriangleIcon className="shrink-0" />
            Esta proposta venceu em {formatarData(proposta.valida_ate)}. Fale com {s.vendedor.nome.split(" ")[0]} para
            receber valores atualizados.
          </div>
        )}

        {/* Dados */}
        <section className="grid grid-cols-2 gap-5 border-b px-6 py-6 sm:grid-cols-4 sm:px-10 print:grid-cols-4 print:gap-4 print:px-8 print:py-3 print:text-sm">
          <Info rotulo="Cliente">{s.cliente.nome}</Info>
          <Info rotulo="Veículo" className="col-span-2 sm:col-span-1">
            {s.veiculo.marca} {s.veiculo.modelo} {s.veiculo.ano ?? ""}
            {s.veiculo.placa && (
              <span className="block text-sm font-normal text-muted-foreground">Placa {formatarPlaca(s.veiculo.placa)}</span>
            )}
          </Info>
          <Info rotulo="Valor FIPE">
            <span className="tabular">{formatarCentavos(s.veiculo.valor_fipe_centavos)}</span>
          </Info>
          <Info rotulo="Circula em">{s.veiculo.uf ? NOME_UF[s.veiculo.uf] : r.regional_nome}</Info>
        </section>

        {/* Planos */}
        <section className="space-y-4 px-6 py-7 sm:px-10 print:space-y-2 print:px-8 print:py-3">
          <div>
            <span aria-hidden="true" className="mb-2.5 block h-1 w-8 rounded-full bg-destaque print:hidden" />
            <h2 className="text-xl font-semibold print:text-base">{planos.length > 1 ? "Planos disponíveis" : "Seu plano"}</h2>
          </div>
          <div className={cn("grid gap-4 print:gap-3", planos.length > 1 && "md:grid-cols-2 print:grid-cols-2")}>
            {planos.map((p) => {
              const marcados = p.adicionais_oferecidos.filter((a) => a.marcado);
              return (
                <div
                  key={p.plano}
                  className={cn(
                    "relative flex flex-col overflow-hidden rounded-2xl border p-5 break-inside-avoid print:rounded-xl print:p-4",
                    p.selecionado ? "border-2 border-destaque bg-destaque-claro/30" : "border-border",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-semibold">{p.nome}</h3>
                      <p className="text-sm text-muted-foreground">{p.descricao}</p>
                    </div>
                    {p.selecionado && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-destaque px-3 py-1 text-xs font-medium text-white">
                        <CheckIcon className="size-3.5" /> Escolhido
                      </span>
                    )}
                  </div>
                  <p className="tabular mt-4 font-heading text-4xl font-semibold tracking-tight print:mt-1.5 print:text-2xl">
                    {formatarCentavos(p.mensalidade_final_centavos)}
                    <span className="ml-1 text-base font-normal text-muted-foreground">/mês</span>
                  </p>
                  {(p.cupom_pct || marcados.length > 0) && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {marcados.length > 0 && `Inclui ${marcados.map((a) => a.nome).join(", ")}. `}
                      {p.cupom_pct ? `Com ${p.cupom_pct}% de desconto na mensalidade.` : ""}
                    </p>
                  )}
                  {!adesaoUnica && (
                    <p className="mt-1 text-sm">
                      Adesão <span className="tabular font-medium">{formatarCentavos(p.adesao_final_centavos)}</span>
                    </p>
                  )}
                  <ul className="mt-5 grid gap-1.5 text-sm print:mt-2.5 print:gap-0 print:text-[10.5px] print:leading-[1.45]">
                    {p.servicos.map((sv) => (
                      <li key={sv.id} className="flex gap-2">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-marca print:mt-px print:size-3" />
                        <span>{sv.texto}</span>
                      </li>
                    ))}
                    {marcados.map((a) => (
                      <li key={a.id} className="flex gap-2 font-medium">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-destaque-escuro print:mt-px print:size-3" />
                        <span>{a.nome} (adicional)</span>
                      </li>
                    ))}
                  </ul>
                  {whatsappDoPlano(p) && (
                    <div className="no-print mt-auto pt-6">
                      <Button
                        asChild
                        variant={p.selecionado ? "default" : "outline"}
                        className={cn(
                          "h-11 w-full",
                          p.selecionado
                            ? "bg-[#1f9d55] text-white hover:bg-[#1a8a4a]"
                            : "border-[#1f9d55]/40 text-[#16723e] hover:bg-[#1f9d55]/5",
                        )}
                      >
                        <a href={whatsappDoPlano(p)!} target="_blank" rel="noopener">
                          <IconeWhatsApp className="size-4" /> Quero o {p.nome}
                        </a>
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Valores únicos */}
        <section className="grid gap-5 bg-destaque-claro/50 px-6 py-6 break-inside-avoid sm:grid-cols-3 sm:px-10 print:grid-cols-3 print:px-8 print:py-3">
          <Info rotulo={adesaoUnica ? "Adesão (paga uma vez)" : "Adesão do plano escolhido"}>
            <span className="tabular text-lg">
              {formatarCentavos(escolhido ? escolhido.adesao_final_centavos : r.planos[0].adesao_final_centavos)}
            </span>
          </Info>
          <Info rotulo="Participação em evento">
            <span className="tabular text-lg">{formatarCentavos(r.participacao.valor_centavos)}</span>
            <span className="block text-xs font-normal text-muted-foreground">
              {r.participacao.tipo === "percentual"
                ? `${(r.participacao.bps ?? 0) / 100}% do valor FIPE, paga só se houver um evento`
                : "Valor fixo, pago só se houver um evento"}
            </span>
          </Info>
          <Info rotulo="Seu consultor">
            {s.vendedor.nome}
            {s.vendedor.whatsapp && (
              <span className="block text-sm font-normal text-muted-foreground">
                WhatsApp {formatarCelular(s.vendedor.whatsapp)}
              </span>
            )}
          </Info>
        </section>

        {r.cobra_rastreador && (
          <p className="border-t px-6 py-3 text-sm text-muted-foreground sm:px-10">
            Para essa faixa de valor é obrigatória a instalação de rastreador.
          </p>
        )}

        {/* Ações */}
        <section className="no-print flex flex-col gap-3 border-t px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <p className="text-sm text-muted-foreground">
            {vencida
              ? `Peça a ${primeiroNomeVendedor} os valores atualizados.`
              : `Ficou com dúvida? Fale com ${primeiroNomeVendedor} antes de fechar.`}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {whatsapp && (
              <Button
                asChild
                variant={vencida ? "default" : "outline"}
                className={cn("h-11", vencida && "bg-[#1f9d55] text-white hover:bg-[#1a8a4a]")}
              >
                <a href={whatsapp} target="_blank" rel="noopener">
                  <IconeWhatsApp className="size-4" /> {vencida ? "Pedir valores novos" : "Falar com o consultor"}
                </a>
              </Button>
            )}
            <BotaoImprimir />
          </div>
        </section>

        <footer className="border-t px-6 py-5 text-xs leading-relaxed text-muted-foreground break-inside-avoid sm:px-10 print:px-8 print:py-2.5 print:text-[9px]">
          Valores calculados pela {r.tabela_nome}, regional {r.regional_nome}, categoria {r.categoria_nome}, em{" "}
          {formatarData(s.data_cotacao)}. Proposta gerada em {formatarDataHora(proposta.criado_em)} e válida até{" "}
          {formatarData(proposta.valida_ate)}. A mensalidade não inclui a adesão nem a participação. Ampar Proteção
          Veicular é uma associação de proteção veicular; esta proposta não é apólice de seguro.
        </footer>
      </article>
    </main>
  );
}
