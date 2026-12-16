"use client";

import { Pencil1Icon, PlusIcon, TableIcon } from "@radix-ui/react-icons";
import Link from "next/link";
import { useState } from "react";

import { excluirTabela } from "@/app/actions/config";
import { BotaoExcluir } from "@/components/config/excluir";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/hooks/use-acao";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import { formatarData } from "@/lib/datas";

import { DialogTabela, type TabelaForm } from "./dialog-tabela";

type Tabela = TabelaForm & { id: string; faixas: number; vigenteHoje: boolean };

export function ListaTabelas({
  tabelas,
  regionais,
  listas,
  hoje,
}: {
  tabelas: Tabela[];
  regionais: { id: string; nome: string }[];
  listas: string[];
  hoje: string;
}) {
  const [dialogo, setDialogo] = useState<TabelaForm | null>(null);
  const excluir = useAcao(excluirTabela, { sucesso: "Tabela excluída" });

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button
          onClick={() =>
            setDialogo({
              regional_id: regionais[0]?.id ?? "",
              nome: "",
              vigente_de: hoje,
              vigente_ate: null,
              adesao_padrao_centavos: 24999,
              lista_id: listas[0] ?? "",
              copiar_de: null,
            })
          }
        >
          <PlusIcon /> Nova tabela
        </Button>
      </div>
      <div className="space-y-6">
        {regionais.map((r) => {
          const daRegional = tabelas.filter((t) => t.regional_id === r.id);
          return (
            <section key={r.id} className="space-y-2">
              <h2 className="font-semibold">{r.nome}</h2>
              {daRegional.length === 0 && (
                <p className="rounded-xl border border-dashed p-4 text-sm text-destructive">
                  Sem tabela: essa regional não cota.
                </p>
              )}
              <div className="grid gap-2">
                {daRegional.map((t) => (
                  <article
                    key={t.id}
                    className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{t.nome}</p>
                        {t.vigenteHoje ? (
                          <Badge className="bg-emerald-600 text-white">Vigente hoje</Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            {t.vigente_ate && t.vigente_ate < hoje ? "Encerrada" : "Futura ou substituída"}
                          </Badge>
                        )}
                      </div>
                      <p className="tabular text-sm text-muted-foreground">
                        {formatarData(t.vigente_de)} a {t.vigente_ate ? formatarData(t.vigente_ate) : "sem fim"} ·{" "}
                        {t.faixas} faixas · adesão padrão {formatarCentavos(t.adesao_padrao_centavos)} · lista {t.lista_id}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button asChild size="sm">
                        <Link href={`/config/tabelas/${t.id}`}>
                          <TableIcon /> Faixas
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Editar dados da tabela" onClick={() => setDialogo(t)}>
                        <Pencil1Icon />
                      </Button>
                      <BotaoExcluir
                        titulo={`Excluir ${t.nome}?`}
                        descricao="As faixas dela são apagadas. Cotações já geradas com ela continuam como foram gravadas."
                        pendente={excluir.isPending}
                        aoConfirmar={() => excluir.mutateAsync(t.id).catch(() => undefined)}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {dialogo && (
        <DialogTabela
          key={dialogo.id ?? "nova"}
          aberto
          aoFechar={() => setDialogo(null)}
          inicial={dialogo}
          regionais={regionais}
          listas={listas}
          tabelas={tabelas}
        />
      )}
    </>
  );
}
