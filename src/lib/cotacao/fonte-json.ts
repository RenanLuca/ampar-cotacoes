// Fonte de dados em memória, no formato do dados.json. Usada nos testes.

import { normalizar } from "./normalizar";
import type { Catalogo, FonteDados, MarcaNaLista } from "./tipos";

export type DadosJson = Catalogo & {
  listas_de_veiculos: Record<
    string,
    Record<string, { marca: string; ano_minimo: number | null; familias: string[]; versoes: string[] }[]>
  >;
};

export function criarFonteJson(dados: DadosJson): FonteDados {
  const catalogo: Catalogo = {
    regionais: dados.regionais,
    bases: dados.bases,
    categorias: dados.categorias,
    servicos: dados.servicos,
    adicionais: dados.adicionais,
    planos: dados.planos,
    tabelas: dados.tabelas,
  };

  return {
    async catalogo() {
      return catalogo;
    },
    async marcaNaLista(listaId, marcaNormalizada) {
      const lista = dados.listas_de_veiculos[listaId] ?? {};
      const encontradas: MarcaNaLista[] = [];
      for (const [categoria, marcas] of Object.entries(lista)) {
        for (const m of marcas) {
          if (normalizar(m.marca) === marcaNormalizada) {
            encontradas.push({ categoria, ...m });
          }
        }
      }
      return encontradas;
    },
  };
}
