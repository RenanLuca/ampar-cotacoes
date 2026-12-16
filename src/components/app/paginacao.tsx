"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "@radix-ui/react-icons";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/** Paginação no cliente para as listas da Configuração (os dados já vêm inteiros do servidor). */
export function usePaginacao<T>(itens: T[], porPagina = 10) {
  const [pagina, setPagina] = useState(1);
  const paginas = Math.max(1, Math.ceil(itens.length / porPagina));
  // Se a lista encolher (busca, filtro, exclusão), não fica presa numa página que não existe mais.
  const atual = Math.min(pagina, paginas);
  const inicio = (atual - 1) * porPagina;
  return {
    pagina: atual,
    paginas,
    total: itens.length,
    visiveis: itens.slice(inicio, inicio + porPagina),
    setPagina,
    inicio,
    fim: Math.min(inicio + porPagina, itens.length),
  };
}

export function Paginacao({
  pagina,
  paginas,
  total,
  inicio,
  fim,
  rotulo,
  aoMudar,
}: {
  pagina: number;
  paginas: number;
  total: number;
  inicio: number;
  fim: number;
  /** Nome do item no plural, para o texto "1–10 de 34 serviços". */
  rotulo: string;
  aoMudar: (pagina: number) => void;
}) {
  if (total === 0) return null;
  return (
    <nav className="flex items-center justify-between gap-3 text-sm" aria-label="Paginação">
      <p className="text-muted-foreground">
        {paginas > 1 ? `${inicio + 1}–${fim} de ${total} ${rotulo}` : `${total} ${rotulo}`}
      </p>
      {paginas > 1 && (
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => aoMudar(pagina - 1)}
            disabled={pagina <= 1}
            aria-label="Página anterior"
          >
            <ChevronLeftIcon /> Anterior
          </Button>
          <span className="px-2 text-muted-foreground tabular">
            {pagina} / {paginas}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => aoMudar(pagina + 1)}
            disabled={pagina >= paginas}
            aria-label="Próxima página"
          >
            Próxima <ChevronRightIcon />
          </Button>
        </div>
      )}
    </nav>
  );
}
