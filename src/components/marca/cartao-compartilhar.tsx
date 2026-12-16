import { CARRO, COR_MARCA, ESCUDO, FAROIS, PARA_BRISA } from "./logo";

// Imagem do cartão de prévia (WhatsApp, redes), desenhada com o ImageResponse do next/og.
// Só estilos em linha e flexbox: é o que o gerador de imagem entende.

export const TAMANHO_CARTAO = { width: 1200, height: 630 };

/**
 * A fonte de títulos da marca (Bricolage Grotesque), em TTF, que é o formato que o gerador de imagem
 * lê. Sem User-Agent de navegador, o Google Fonts devolve TTF. Se falhar, a imagem sai com a fonte
 * padrão: o cartão nunca deixa de ser gerado por causa disso.
 */
export async function fontesDoCartao() {
  try {
    const css = await fetch(
      "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700&display=swap",
      { cache: "force-cache" },
    ).then((r) => r.text());
    const urls = [...css.matchAll(/font-weight: (\d+);[\s\S]*?src: url\((.+?)\) format\('(?:truetype|opentype)'\)/g)];
    const fontes = await Promise.all(
      urls.map(async ([, peso, url]) => ({
        name: "Bricolage",
        data: await fetch(url, { cache: "force-cache" }).then((r) => r.arrayBuffer()),
        weight: Number(peso) as 500 | 700,
        style: "normal" as const,
      })),
    );
    return fontes.length ? fontes : undefined;
  } catch {
    return undefined;
  }
}

const COR = {
  fundo: "#123b38",
  marca: "#1f5753",
  ambar: "#f0b14c",
  texto: "#ffffff",
  suave: "rgba(255,255,255,0.62)",
  linha: "rgba(255,255,255,0.14)",
};

function Escudo({ tamanho }: { tamanho: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 40 40">
      <path d={ESCUDO} fill={COR.marca} stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
      <path d={CARRO} fill={COR_MARCA.carro} />
      <path d={PARA_BRISA} fill={COR.marca} />
      <path d={FAROIS} fill={COR.ambar} />
    </svg>
  );
}

export type DadosCartao = {
  numero: string;
  cliente: string;
  veiculo: string;
  plano: string | null;
  mensalidade: string | null;
  validaAte: string;
};

export function CartaoCompartilhar({ dados }: { dados?: DadosCartao }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: COR.fundo,
        color: COR.texto,
        padding: "64px 72px",
        position: "relative",
        fontFamily: "Bricolage, sans-serif",
      }}
    >
      {/* O escudo grande, saindo pela borda */}
      <svg
        width={620}
        height={620}
        viewBox="0 0 40 40"
        style={{ position: "absolute", right: -250, bottom: -290, opacity: 0.16 }}
      >
        <path d={ESCUDO} fill="none" stroke={COR.ambar} strokeWidth="1.2" strokeLinejoin="round" />
      </svg>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Escudo tamanho={76} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 46, fontWeight: 700, letterSpacing: -1 }}>Guarida</span>
            <span style={{ fontSize: 17, letterSpacing: 5, color: COR.suave }}>PROTEÇÃO VEICULAR</span>
          </div>
        </div>
        {dados && (
          <span
            style={{
              fontSize: 26,
              fontWeight: 500,
              padding: "10px 22px",
              borderRadius: 999,
              border: `2px solid ${COR.linha}`,
            }}
          >
            Proposta nº {dados.numero}
          </span>
        )}
      </div>

      {dados ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 860 }}>
          <span style={{ fontSize: 32, color: COR.ambar, fontWeight: 500 }}>{dados.cliente}, sua proposta chegou</span>
          <span style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1 }}>{dados.veiculo}</span>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", fontSize: 72, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
          <span>Do primeiro contato</span>
          <span>à proposta, <span style={{ color: COR.ambar, marginLeft: 18 }}>em minutos.</span></span>
        </div>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          borderTop: `2px solid ${COR.linha}`,
          paddingTop: 28,
        }}
      >
        {!dados && (
          <span style={{ fontSize: 24, color: COR.suave }}>Cotação de proteção veicular · área comercial</span>
        )}
        {dados && dados.plano && dados.mensalidade && (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 24, color: COR.suave }}>Plano {dados.plano}</span>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <span style={{ fontSize: 64, fontWeight: 700, letterSpacing: -1, lineHeight: 1 }}>{dados.mensalidade}</span>
              <span style={{ fontSize: 28, color: COR.suave, marginLeft: 10, marginBottom: 6 }}>/mês</span>
            </div>
          </div>
        )}
        {dados && !(dados.plano && dados.mensalidade) && (
          <span style={{ fontSize: 36, fontWeight: 700 }}>Veja os planos disponíveis</span>
        )}
        {dados && <span style={{ fontSize: 24, color: COR.suave, marginBottom: 6 }}>Válida até {dados.validaAte}</span>}
      </div>
    </div>
  );
}
