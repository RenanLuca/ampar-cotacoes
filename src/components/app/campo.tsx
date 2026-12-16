import { useId, cloneElement, isValidElement } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  erro?: string;
  dica?: React.ReactNode;
  className?: string;
  children: React.ReactElement<{ id?: string; "aria-invalid"?: boolean }>;
};

/** Rótulo + controle + mensagem de erro, com acessibilidade ligada. */
export function Campo({ label, erro, dica, className, children }: Props) {
  const id = useId();
  const filho = isValidElement(children)
    ? cloneElement(children, { id: children.props.id ?? id, "aria-invalid": erro ? true : undefined })
    : children;

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={children.props.id ?? id}>{label}</Label>
      {filho}
      {erro ? (
        <p className="text-xs text-destructive">{erro}</p>
      ) : dica ? (
        <p className="text-xs text-muted-foreground">{dica}</p>
      ) : null}
    </div>
  );
}
