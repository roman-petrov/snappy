import { i } from "@snappy/intl";
import { Button, ErrorAlert, NumberInput, Spinner, StatusPage } from "@snappy/ui";
import { ArrowLeft, Check, Wallet } from "lucide-react";

import type { useBillingTopUpState } from "./BillingTopUp.state";

import { AppTags } from "../../../AppTags";
import { AppShell } from "../../../components";
import { t } from "../../../core";
import styles from "./BillingTopUp.module.scss";

export type BillingTopUpViewProps = ReturnType<typeof useBillingTopUpState>;

const smallPreset = 100;
const mediumPreset = 300;
const largePreset = 500;
const maxPreset = 1000;
const presets = [smallPreset, mediumPreset, largePreset, maxPreset];

export const BillingTopUpView = ({
  amount,
  back,
  balance,
  error,
  loading,
  max,
  min,
  mode,
  outsideLimits,
  pay,
  preset,
  redirecting,
  selected,
  selectPreset,
  setAmount,
  setMode,
}: BillingTopUpViewProps) =>
  redirecting ? (
    <StatusPage back center icon={<Spinner size="xxxl" />} title={t(`billing.topUp.submitting`)} />
  ) : (
    <AppShell
      active="settings"
      title={
        <button aria-label={t(`common.back`)} className={styles.back} onClick={back} type="button">
          <ArrowLeft size={17} />
        </button>
      }
    >
      <div className={styles.scroll}>
        <div className={styles.content}>
          <h1 className={styles.title}>{t(`billing.topUp.title`)}</h1>
          {balance === undefined ? undefined : (
            <p className={styles.balance}>
              <Wallet aria-hidden size={18} />
              {t(`billing.topUp.balance`)} <strong>{i.price(balance)}</strong>
            </p>
          )}
          <div className={styles.modes}>
            <button
              aria-pressed={mode === `presets`}
              className={styles.mode}
              disabled={loading}
              onClick={() => setMode(`presets`)}
              type="button"
            >
              {t(`billing.topUp.mode.presets`)}
            </button>
            <button
              aria-pressed={mode === `custom`}
              className={styles.mode}
              disabled={loading}
              onClick={() => setMode(`custom`)}
              type="button"
            >
              {t(`billing.topUp.mode.custom`)}
            </button>
          </div>
          {error === undefined ? undefined : (
            <div role="alert">
              <ErrorAlert text={t(`billing.topUp.errors.${error}`)} />
            </div>
          )}
          {mode === `presets` ? (
            <div className={styles.page}>
              {presets.map(value => (
                <button
                  aria-pressed={preset === value}
                  className={styles.preset}
                  disabled={loading || value < (min ?? 0) || value > (max ?? Infinity)}
                  key={value}
                  onClick={() => selectPreset(value)}
                  type="button"
                >
                  {i.price(value, `whole`)}
                  {preset === value ? <Check aria-hidden size={15} /> : undefined}
                </button>
              ))}
            </div>
          ) : (
            <div className={styles.custom}>
              <NumberInput
                disabled={loading}
                integer
                invalid={outsideLimits}
                label={t(`billing.topUp.limits`, {
                  max: max === undefined ? `…` : i.price(max, `whole`),
                  min: min === undefined ? `…` : i.price(min, `whole`),
                })}
                onChange={setAmount}
                value={amount}
              />
            </div>
          )}
          <p className={styles.lead}>{t(`billing.topUp.presetsLead`)}</p>
          <Button
            cn={styles.submit}
            disabled={loading || outsideLimits || selected === undefined || selected <= 0}
            large
            onClick={pay}
            tag={AppTags.billing.topUp.submit}
            text={
              selected === undefined || selected <= 0
                ? t(`billing.topUp.submit`)
                : `${t(`billing.topUp.submit`)} ${i.price(selected, `whole`)}`
            }
            type="primary"
          />
        </div>
      </div>
    </AppShell>
  );
