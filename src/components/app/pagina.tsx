import { cn } from "@/lib/utils";

/** Cabeçalho e área de conteúdo padrão de todas as telas internas. */
export function Pagina({
  titulo,
  descricao,
  acoes,
  voltar,
  children,
  className,
  largura = "max-w-6xl",
}: {
  titulo: React.ReactNode;
  descricao?: React.ReactNode;
  acoes?: React.ReactNode;
  voltar?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  largura?: string;
}) {
  return (
    <div className={cn("mx-auto w-full px-4 py-6 sm:px-6 lg:px-10 lg:py-10", largura, className)}>
      {voltar && <div className="no-print mb-3">{voltar}</div>}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
        <div className="min-w-0 space-y-1">
          <span aria-hidden="true" className="mb-3 block h-1 w-8 rounded-full bg-destaque" />
          <h1 className="text-2xl font-semibold sm:text-3xl">{titulo}</h1>
          {descricao && <p className="text-sm text-muted-foreground sm:text-base">{descricao}</p>}
        </div>
        {acoes && <div className="no-print flex flex-wrap gap-2">{acoes}</div>}
      </div>
      {children}
    </div>
  );
}

export function Vazio({
  titulo,
  descricao,
  acao,
  icone,
}: {
  titulo: string;
  descricao?: string;
  acao?: React.ReactNode;
  icone?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed bg-card/50 px-6 py-14 text-center">
      {icone && <div className="grid size-14 place-items-center rounded-full bg-secondary text-marca [&_svg]:size-6">{icone}</div>}
      <div className="space-y-1">
        <p className="font-medium">{titulo}</p>
        {descricao && <p className="max-w-sm text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}
