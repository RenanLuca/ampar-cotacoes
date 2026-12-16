"use client";

import { PlayIcon } from "@radix-ui/react-icons";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export function TestarEntrada({ exemplo }: { exemplo: object }) {
  const [texto, setTexto] = useState(JSON.stringify(exemplo, null, 2));
  const [esperado, setEsperado] = useState(true);
  const rodar = useMutation({
    mutationFn: async () => {
      let corpo: unknown;
      try {
        corpo = JSON.parse(texto);
      } catch {
        throw new Error("JSON inválido");
      }
      const r = await fetch(`/api/cotar${esperado ? "?formato=esperado" : ""}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(corpo),
      });
      return r.json();
    },
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="entrada-json">Entrada (formato do playbook; aceita uma lista)</Label>
        <Textarea
          id="entrada-json"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="min-h-80 font-mono text-xs"
          spellCheck={false}
        />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={esperado} onCheckedChange={setEsperado} />
            Responder no formato do “esperado”
          </label>
          <Button onClick={() => rodar.mutate()} disabled={rodar.isPending}>
            <PlayIcon /> {rodar.isPending ? "Cotando…" : "Cotar"}
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Resultado</Label>
        <pre className="min-h-80 overflow-auto rounded-xl border bg-muted/50 p-3 font-mono text-xs">
          {rodar.error
            ? (rodar.error as Error).message
            : rodar.data
              ? JSON.stringify(rodar.data, null, 2)
              : "Clique em Cotar para ver a resposta do motor com as tabelas do banco."}
        </pre>
      </div>
    </div>
  );
}
