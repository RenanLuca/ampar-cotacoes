import type { NextConfig } from "next";

// Cache Components fica desligado: quase tudo aqui depende da sessão do
// usuário (cookies do Supabase), então as páginas são dinâmicas por natureza.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
