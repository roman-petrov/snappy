/* eslint-disable unicorn/no-unused-array-method-return */
/* eslint-disable functional/no-expression-statements */
import { eq, sql } from "drizzle-orm";

import { DbCoreConvert } from "./DbCoreConvert";
import { DbCoreLive } from "./DbCoreLive";
import { DbCorePaymentLogValues } from "./DbCorePaymentLog";
import { balanceHistory, paymentLog, userBalance } from "./DbCoreSchema";

export type DbCoreBalance = { balance: number; id: string };

export type DbCoreTopUpLog = { amount?: number | string; currency?: string; paymentId: string; type: string };

export const DbCoreUserBalance = DbCoreLive<DbCoreBalance>()(({ db, emit, userId }) => {
  const amount = async () => {
    const [row] = await db
      .select({ amount: userBalance.amount })
      .from(userBalance)
      .where(eq(userBalance.userId, userId))
      .limit(1);

    return DbCoreConvert.amount(row?.amount);
  };

  const read = async (): Promise<DbCoreBalance> => ({ balance: await amount(), id: userId });

  const applyDelta = async (delta: number, kind: string, historyAmount: number, meta?: Record<string, unknown>) => {
    const balance = await db.transaction(async tx => {
      const row = DbCoreConvert.first(
        await tx
          .insert(userBalance)
          .values({ amount: delta, userId })
          .onConflictDoUpdate({ set: { amount: sql`${userBalance.amount} + ${delta}` }, target: userBalance.userId })
          .returning({ amount: userBalance.amount }),
      );
      await tx
        .insert(balanceHistory)
        .values({
          amountRub: historyAmount,
          balanceAfter: row.amount,
          kind,
          ...(meta === undefined ? undefined : { meta }),
          userId,
        });

      return DbCoreConvert.amount(row.amount);
    });
    emit({ balance, id: userId });
  };

  const credit = async (value: number, meta?: Record<string, unknown>) => applyDelta(value, `credit`, value, meta);

  const creditTopUp = async (value: number, log: DbCoreTopUpLog) => {
    const credited = await db.transaction(async tx => {
      const entry = await tx
        .insert(paymentLog)
        .values(DbCorePaymentLogValues({ ...log, status: `succeeded`, userId }))
        .onConflictDoNothing()
        .returning({ id: paymentLog.id })
        .then(rows => rows[0]);
      if (entry === undefined) {
        return undefined;
      }

      const row = DbCoreConvert.first(
        await tx
          .insert(userBalance)
          .values({ amount: value, userId })
          .onConflictDoUpdate({ set: { amount: sql`${userBalance.amount} + ${value}` }, target: userBalance.userId })
          .returning({ amount: userBalance.amount }),
      );
      await tx
        .insert(balanceHistory)
        .values({
          amountRub: value,
          balanceAfter: row.amount,
          kind: `credit`,
          meta: { paymentId: log.paymentId },
          userId,
        });

      return DbCoreConvert.amount(row.amount);
    });
    if (credited !== undefined) {
      emit({ balance: credited, id: userId });
    }

    return credited !== undefined;
  };

  const debit = async (value: number, meta?: Record<string, unknown>) => applyDelta(-value, `debit`, value, meta);

  const set = async (value: number) => {
    await db.transaction(async tx => {
      const [previous] = await tx
        .select({ amount: userBalance.amount })
        .from(userBalance)
        .where(eq(userBalance.userId, userId))
        .limit(1);

      const previousAmount = DbCoreConvert.amount(previous?.amount);

      const row = DbCoreConvert.first(
        await tx
          .insert(userBalance)
          .values({ amount: value, userId })
          .onConflictDoUpdate({ set: { amount: value }, target: userBalance.userId })
          .returning({ amount: userBalance.amount }),
      );

      const delta = value - previousAmount;
      if (delta !== 0) {
        await tx
          .insert(balanceHistory)
          .values({ amountRub: Math.abs(delta), balanceAfter: row.amount, kind: `set`, userId });
      }
    });
    const snapshot = { balance: value, id: userId };
    emit(snapshot);

    return snapshot;
  };

  return { credit, creditTopUp, debit, read, set };
});

export type DbCoreUserBalance = ReturnType<typeof DbCoreUserBalance>;
