/* eslint-disable functional/no-expression-statements */
import { S3Core } from "@snappy/s3-core";
import { count, desc, eq, getTableColumns } from "drizzle-orm";

import type { DbCoreDb } from "./DbCoreClient";

import { DbCoreConvert } from "./DbCoreConvert";
import { user, userBalance } from "./DbCoreSchema";

type ListInput = { page: number; pageSize: number };

export const DbCoreUsers = (db: DbCoreDb) => {
  const list = async ({ page, pageSize }: ListInput) => {
    const skip = (page - 1) * pageSize;

    const [rows, totals] = await Promise.all([
      db
        .select({ ...getTableColumns(user), balance: userBalance.amount })
        .from(user)
        .leftJoin(userBalance, eq(userBalance.userId, user.id))
        .orderBy(desc(user.createdAt))
        .offset(skip)
        .limit(pageSize),
      db.select({ total: count() }).from(user),
    ]);

    const items = rows.map(({ balance, createdAt, ...item }) => ({
      ...item,
      balance: DbCoreConvert.amount(balance),
      createdAt: DbCoreConvert.time(createdAt),
    }));

    return { items, page, total: totals[0]?.total ?? 0 };
  };

  const read = async (id: string) => {
    const [row] = await db
      .select({ ...getTableColumns(user), balance: userBalance.amount })
      .from(user)
      .leftJoin(userBalance, eq(userBalance.userId, user.id))
      .where(eq(user.id, id))
      .limit(1);

    if (row === undefined) {
      return undefined;
    }

    const { balance, ...item } = row;

    return { ...item, balance: DbCoreConvert.amount(balance) };
  };

  const remove = async (id: string) => {
    await S3Core.user(id).purge();
    await db.delete(user).where(eq(user.id, id));
  };

  return { list, read, remove };
};

export type DbCoreUsers = ReturnType<typeof DbCoreUsers>;
