import { z } from "zod";

import { UFS } from "./dominio";

const ufs = UFS.map(([uf]) => uf) as [string, ...string[]];

export const schemaNegociacao = z.object({
  cliente_nome: z.string().trim().min(2, "Informe o nome do cliente"),
  cliente_celular: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length === 10 || v.length === 11, "Celular com DDD (10 ou 11 dígitos)"),
  cliente_email: z
    .string()
    .trim()
    .transform((v) => v.toLowerCase())
    .refine((v) => v === "" || z.email().safeParse(v).success, "E-mail inválido"),
  veiculo_placa: z
    .string()
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ""))
    .refine((v) => v === "" || /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(v), "Placa inválida (ABC1D23 ou ABC1234)"),
  veiculo_tipo: z.enum(["carro", "moto", "caminhao"]),
  veiculo_marca: z.string().trim().min(1, "Informe a marca"),
  veiculo_modelo: z.string().trim().min(1, "Informe o modelo"),
  veiculo_ano: z.number().int().min(1950, "Ano inválido").max(2100, "Ano inválido").nullable(),
  valor_fipe_centavos: z.number().int().positive("Informe o valor FIPE"),
  fipe_codigo: z.string().trim().optional().default(""),
  uf: z.enum(ufs, { error: "Escolha o estado onde o veículo circula" }),
  base_id: z.string().optional(),
});

export type DadosNegociacao = z.input<typeof schemaNegociacao>;

export const schemaAjustes = z.object({
  plano: z.string().nullable().optional(),
  adicionais: z.record(z.string(), z.array(z.string())).optional(),
  adesoes: z.record(z.string(), z.number().int().min(0)).optional(),
  cupom_pct: z.union([z.literal(5), z.literal(10), z.literal(15)]).nullable().optional(),
  data: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export type Ajustes = z.infer<typeof schemaAjustes>;
