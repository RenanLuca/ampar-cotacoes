// Contrato das Server Actions: nunca lançam para o cliente, sempre devolvem ok/erro.
export type Resultado<T = object> = ({ ok: true } & T) | { ok: false; erro: string };

export function falha(erro: string): { ok: false; erro: string } {
  return { ok: false, erro };
}

/** Traduz erros comuns do Postgres para mensagens que o usuário entende. */
export function mensagemDoBanco(error: { code?: string; message: string } | null | undefined, padrao: string): string {
  if (!error) return padrao;
  if (error.code === "23505") return "Já existe um registro com esse identificador.";
  if (error.code === "23503") return "Não dá para apagar: há outros registros que dependem deste.";
  if (error.code === "23514") return "Algum valor está fora do permitido.";
  if (error.code === "42501") return "Você não tem permissão para isso.";
  return `${padrao} (${error.message})`;
}
