import type { NextConfig } from "next";

// Cache Components fica desligado: quase tudo aqui depende da sessão do
// usuário (cookies do Supabase), então as páginas são dinâmicas por natureza.
const nextConfig: NextConfig = {
  // O app mudou de endereço (teste-liga → ampar-cotacoes). Links antigos, inclusive
  // propostas já enviadas por WhatsApp, continuam funcionando e caem no endereço novo.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "teste-liga-iota.vercel.app" }],
        destination: "https://ampar-cotacoes.vercel.app/:path*",
        permanent: true,
      },
    ];
  },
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
