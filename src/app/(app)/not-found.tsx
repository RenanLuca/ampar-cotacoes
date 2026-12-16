import { FileTextIcon } from "@radix-ui/react-icons";
import Link from "next/link";

import { Pagina, Vazio } from "@/components/app/pagina";
import { Button } from "@/components/ui/button";

export default function NaoEncontrado() {
  return (
    <Pagina titulo="Não encontrado">
      <Vazio
        icone={<FileTextIcon />}
        titulo="Esta página não existe ou não é sua"
        descricao="A negociação pode ter sido excluída ou pertencer a outro vendedor."
        acao={
          <Button asChild>
            <Link href="/negociacoes">Voltar ao funil</Link>
          </Button>
        }
      />
    </Pagina>
  );
}
