// Variáveis públicas do Supabase (URL e anon key podem ir pro navegador).
// A URL às vezes é colada com /rest/v1/ no fim: fica só a origem do projeto.
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/^(https?:\/\/[^/]+).*$/, "$1");
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
