/* eslint-disable functional/no-expression-statements */
import type { Db } from "@snappy/db";

import type { Balance } from "./Balance";

type TaskBillingConfig = { balance: Balance; db: Db };

export const TaskBilling = ({ balance, db }: TaskBillingConfig) => {
  const blocked = async (userId: string) => balance.isLlmBlocked(db.user(userId));

  const debit = async (userId: string, costRub: number) => {
    await balance.debitForLlm(db.user(userId), costRub, { call: `task`, model: `` });
  };

  return { blocked, debit };
};
