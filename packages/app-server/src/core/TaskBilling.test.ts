import { Config } from "@snappy/config";
import { describe, expect, it, vi } from "vitest";

import { Balance } from "./Balance";
import { TaskBilling } from "./TaskBilling";
import { Mock } from "./test/Mock";

describe(`blocked`, () => {
  it(`uses the existing zero-balance policy`, async () => {
    const db = Mock.createDb();
    const user = Mock.createDbUser();
    vi.mocked(db.user).mockReturnValue(user);
    vi.mocked(user.balance.read).mockResolvedValue({ balance: 0, id: user.id });
    const billing = TaskBilling({ balance: Balance(db), db });

    await expect(billing.blocked(user.id)).resolves.toBe(true);
  });
});

describe(`debit`, () => {
  it(`charges the recorded ruble cost once through debitForLlm`, async () => {
    const db = Mock.createDb();
    const user = Mock.createDbUser();
    vi.mocked(db.user).mockReturnValue(user);
    const billing = TaskBilling({ balance: Balance(db), db });

    await billing.debit(user.id, 42);

    expect(user.balance.debit).toHaveBeenCalledTimes(1);
    expect(user.balance.debit).toHaveBeenCalledWith(52.5, { call: `task`, charged: 52.5, cost: 42, model: `` });
    expect(Config.balance.llmCommission).toBe(0.25);
  });
});
