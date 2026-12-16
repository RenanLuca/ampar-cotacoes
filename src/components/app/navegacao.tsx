"use client";

import {
  ArchiveIcon,
  BackpackIcon,
  CheckCircledIcon,
  ComponentInstanceIcon,
  DashboardIcon,
  DrawingPinIcon,
  FileTextIcon,
  GlobeIcon,
  HomeIcon,
  LayersIcon,
  PersonIcon,
  PlusCircledIcon,
  TableIcon,
} from "@radix-ui/react-icons";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type Item = { href: string; nome: string; icone: React.ComponentType<{ className?: string }>; exato?: boolean };
type Grupo = { titulo?: string; itens: Item[]; admin?: boolean };

const GRUPOS: Grupo[] = [
  { itens: [{ href: "/", nome: "Início", icone: HomeIcon, exato: true }] },
  {
    titulo: "Negociações",
    itens: [
      { href: "/negociacoes", nome: "Funil", icone: DashboardIcon, exato: true },
      { href: "/negociacoes/nova", nome: "Nova negociação", icone: PlusCircledIcon },
    ],
  },
  {
    titulo: "Cotações",
    itens: [{ href: "/cotacoes", nome: "Histórico e propostas", icone: FileTextIcon }],
  },
  {
    titulo: "Configuração",
    admin: true,
    itens: [
      { href: "/config/regionais", nome: "Regionais", icone: GlobeIcon },
      { href: "/config/bases", nome: "Bases", icone: DrawingPinIcon },
      { href: "/config/servicos", nome: "Serviços", icone: ComponentInstanceIcon },
      { href: "/config/adicionais", nome: "Adicionais", icone: BackpackIcon },
      { href: "/config/planos", nome: "Planos", icone: LayersIcon },
      { href: "/config/tabelas", nome: "Tabelas de preços", icone: TableIcon },
      { href: "/config/veiculos", nome: "Lista de veículos", icone: ArchiveIcon },
      { href: "/config/usuarios", nome: "Usuários", icone: PersonIcon },
      { href: "/config/conferencia", nome: "Conferência", icone: CheckCircledIcon },
    ],
  },
];

export function Navegacao({ admin, aoNavegar }: { admin: boolean; aoNavegar?: () => void }) {
  const caminho = usePathname();

  const ativo = (item: Item) =>
    item.exato ? caminho === item.href : caminho === item.href || caminho.startsWith(`${item.href}/`);

  return (
    <nav className="flex flex-col gap-5">
      {GRUPOS.filter((g) => !g.admin || admin).map((grupo, i) => (
        <div key={grupo.titulo ?? i} className="space-y-1">
          {grupo.titulo && (
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-sidebar-foreground/50">
              {grupo.titulo}
            </p>
          )}
          {grupo.itens.map((item) => {
            const Icone = item.icone;
            const estaAtivo = ativo(item) && !(item.href === "/negociacoes" && caminho === "/negociacoes/nova");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={aoNavegar}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  estaAtivo
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <Icone className={cn("size-4", estaAtivo && "text-sidebar-primary")} />
                {item.nome}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

