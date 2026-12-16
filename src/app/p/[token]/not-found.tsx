import { Logo } from "@/components/marca/logo";

export default function PropostaNaoEncontrada() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 text-center">
      <Logo />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Proposta não encontrada</h1>
        <p className="max-w-sm text-muted-foreground">
          O link pode estar incompleto ou a proposta foi cancelada. Fale com quem enviou para receber um novo link.
        </p>
      </div>
    </main>
  );
}
