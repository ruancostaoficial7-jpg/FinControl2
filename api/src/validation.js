import { z } from 'zod';

// Sem caracteres de controle (inclui o byte nulo, que o Postgres rejeita)
const text = (min, max) =>
  z.string().trim().min(min).max(max).regex(/^[^\p{Cc}]*$/u, 'Caracteres inválidos');

const email = z.string().trim().toLowerCase().max(254).pipe(z.email('E-mail inválido'));

// bcrypt só considera os primeiros 72 bytes
const newPassword = z.string()
  .min(10, 'A senha precisa de pelo menos 10 caracteres')
  .refine((p) => Buffer.byteLength(p) <= 72, 'Senha longa demais');
const anyPassword = z.string().min(1).max(200);

const cents = z.number().int().max(100_000_000_000);
const date = z.iso.date().regex(/^20\d{2}-/, 'Data fora do intervalo');

// strictObject recusa campos extras (ex.: alguém tentando enviar user_id)
export const schemas = {
  register: z.strictObject({ name: text(1, 80), email, password: newPassword }),
  login: z.strictObject({ email, password: anyPassword }),
  profile: z.strictObject({ name: text(1, 80), monthlyBudgetCents: cents.min(0) }),
  password: z.strictObject({ currentPassword: anyPassword, newPassword }),
  deleteAccount: z.strictObject({ password: anyPassword }),
  transaction: z.strictObject({
    type: z.enum(['income', 'expense']),
    amountCents: cents.min(1),
    category: text(1, 40),
    description: text(0, 140).default(''),
    date,
  }),
  month: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, 'Mês inválido (use AAAA-MM)'),
  id: z.uuid('Identificador inválido'),
};

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  return result.data;
}
