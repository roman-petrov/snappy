import { and, eq } from "drizzle-orm";

import type { DbCoreDb } from "./DbCoreClient";

import { DbCoreConvert } from "./DbCoreConvert";
import { paymentLog } from "./DbCoreSchema";

export type DbCorePaymentLogRow = {
  amount?: number | string;
  currency?: string;
  errorMessage?: string;
  idempotenceKey?: string;
  paymentId?: string;
  status: string;
  type: string;
  userId?: string;
};

export const DbCorePaymentLogValues = (entry: DbCorePaymentLogRow) => ({
  ...(entry.amount === undefined ? undefined : { amount: Number(entry.amount) }),
  ...(entry.currency === undefined ? undefined : { currency: entry.currency }),
  ...(entry.errorMessage === undefined ? undefined : { errorMessage: entry.errorMessage }),
  ...(entry.idempotenceKey === undefined ? undefined : { idempotenceKey: entry.idempotenceKey }),
  ...(entry.paymentId === undefined ? undefined : { paymentId: entry.paymentId }),
  status: entry.status,
  type: entry.type,
  ...(entry.userId === undefined ? undefined : { userId: entry.userId }),
});

export const DbCorePaymentLog = (db: DbCoreDb) => {
  const create = async (entry: DbCorePaymentLogRow) =>
    DbCoreConvert.first(await db.insert(paymentLog).values(DbCorePaymentLogValues(entry)).returning());

  const createOnce = async (entry: DbCorePaymentLogRow) =>
    (await db.insert(paymentLog).values(DbCorePaymentLogValues(entry)).onConflictDoNothing().returning())[0];

  const pendingAmount = async (paymentId: string) => {
    const [row] = await db
      .select({ amount: paymentLog.amount })
      .from(paymentLog)
      .where(and(eq(paymentLog.paymentId, paymentId), eq(paymentLog.status, `pending`)))
      .limit(1);

    return row === undefined ? undefined : DbCoreConvert.amount(row.amount);
  };

  const succeeded = async (paymentId: string) =>
    (
      await db
        .select({ id: paymentLog.id })
        .from(paymentLog)
        .where(and(eq(paymentLog.paymentId, paymentId), eq(paymentLog.status, `succeeded`)))
        .limit(1)
    )[0] !== undefined;

  const succeededAmount = async (paymentId: string, userId: string) => {
    const [row] = await db
      .select({ amount: paymentLog.amount })
      .from(paymentLog)
      .where(
        and(eq(paymentLog.paymentId, paymentId), eq(paymentLog.status, `succeeded`), eq(paymentLog.userId, userId)),
      )
      .limit(1);

    return row === undefined ? undefined : DbCoreConvert.amount(row.amount);
  };

  return { create, createOnce, pendingAmount, succeeded, succeededAmount };
};

export type DbCorePaymentLog = ReturnType<typeof DbCorePaymentLog>;
