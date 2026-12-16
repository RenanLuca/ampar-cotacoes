import { Shell } from "@/components/app/shell";
import { exigirUsuario } from "@/lib/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const usuario = await exigirUsuario();
  return (
    <Shell usuario={{ nome: usuario.nome, email: usuario.email, papel: usuario.papel }}>{children}</Shell>
  );
}
