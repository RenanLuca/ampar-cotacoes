/** "Centro-Oeste" → "centro_oeste" */
export function slug(texto: string, separador = "_"): string {
  const s = texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, separador);
  return s.split(separador).filter(Boolean).join(separador).slice(0, 60);
}
