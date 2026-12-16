"use client";

import { DownloadIcon } from "@radix-ui/react-icons";

import { Button } from "@/components/ui/button";

export function BotaoImprimir() {
  return (
    <Button variant="outline" className="h-11" onClick={() => window.print()}>
      <DownloadIcon /> Salvar em PDF
    </Button>
  );
}
