"use client";

// Último recurso: quando o próprio layout raiz falha. Não tem os estilos globais, então é
// autossuficiente (estilos em linha) e não depende de nenhum componente do app.
export default function ErroGlobal({ error, retry }: { error: unknown; retry: () => void }) {
  const codigo = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          background: "#f7f5f0",
          color: "#14302b",
        }}
      >
        <title>Erro · Guarida</title>
        <main style={{ maxWidth: 420, padding: 24, textAlign: "center" }}>
          <p style={{ fontWeight: 700, letterSpacing: "0.02em", color: "#0f5c52" }}>Guarida Proteção Veicular</p>
          <h1 style={{ fontSize: 22, margin: "16px 0 8px" }}>Algo deu errado</h1>
          <p style={{ color: "#5b6b67", fontSize: 14, lineHeight: 1.5 }}>
            O sistema não conseguiu abrir agora. Tente de novo em instantes.
          </p>
          <button
            onClick={() => retry()}
            style={{
              marginTop: 20,
              padding: "10px 18px",
              borderRadius: 10,
              border: 0,
              background: "#0f5c52",
              color: "#fff",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Tentar de novo
          </button>
          {codigo && <p style={{ marginTop: 16, fontSize: 12, color: "#8a9692", fontFamily: "monospace" }}>Código: {codigo}</p>}
        </main>
      </body>
    </html>
  );
}
