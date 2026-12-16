import { exigirAdmin } from "@/lib/auth";

// Toda a Configuração é só do administrador (o RLS também barra a escrita).
export default async function ConfigLayout({ children }: LayoutProps<"/config">) {
  await exigirAdmin();
  return children;
}
