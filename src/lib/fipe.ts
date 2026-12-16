// Cliente da API FIPE (via /api/fipe, que faz cache e evita CORS).

export type ItemFipe = { code: string; name: string };
export type ValorFipe = {
  brand: string;
  model: string;
  modelYear: number;
  price: string;
  codeFipe: string;
  fuel: string;
  referenceMonth: string;
};

export async function consultarFipe<T>(caminho: string): Promise<T> {
  const resposta = await fetch(`/api/fipe/${caminho}`);
  const corpo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(corpo?.erro ?? "A FIPE não respondeu. Digite os dados à mão.");
  return corpo as T;
}
