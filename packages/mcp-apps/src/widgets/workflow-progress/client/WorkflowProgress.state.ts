/* eslint-disable functional/no-expression-statements */
import { _, Timer } from "@snappy/core";
import { IdleSnapshot, type WorkflowSnapshot } from "@snappy/do/workflow";
import { useEffect, useMemo, useRef, useState } from "react";

import type { WorkflowCardTone } from "./WorkflowCard";

import { r } from "./Data";
import { useMcpHost } from "./hooks";
import { WorkflowCards } from "./WorkflowCards";

const clockMs = 250;

const clockOf = (startedAt: number, now: number) => {
  if (startedAt === 0) {
    return `0:00`;
  }

  const total = Math.max(0, Math.floor((now - startedAt) / _.second));
  const minutes = Math.floor(total / _.minute.seconds);
  const seconds = total % _.minute.seconds;

  return `${minutes}:${String(seconds).padStart(2, `0`)}`;
};

const statusOf = (status: WorkflowSnapshot[`status`]) => {
  if (status === `fail`) {
    return { label: `Failed`, tone: `fail` as const };
  }
  if (status === `ok`) {
    return { label: `Completed`, tone: `ok` as const };
  }
  if (status === `running`) {
    return { label: `Running`, tone: `run` as const };
  }

  return { label: `Ready`, tone: `idle` as const };
};

const startedAtOf = (result: unknown) => {
  if (result === null || !_.isObject(result)) {
    return undefined;
  }

  const payload =
    `structuredContent` in result && result.structuredContent !== null && _.isObject(result.structuredContent)
      ? result.structuredContent
      : result;

  return `startedAt` in payload && _.isNumber(payload.startedAt) && payload.startedAt > 0
    ? payload.startedAt
    : undefined;
};

export const useWorkflowProgressState = () => {
  const boardRef = useRef<HTMLElement>(null);
  const live = r.workflow() ?? IdleSnapshot();
  const [script, setScript] = useState(``);
  const [now, setNow] = useState(() => _.now());
  const [cancelled, setCancelled] = useState(``);
  const [startedAt, setStartedAt] = useState<number>();
  const [held, setHeld] = useState<WorkflowSnapshot>();

  const { boardStyle, watchSize } = useMcpHost({
    onToolCancelled: reason => {
      setCancelled(reason === `` ? `The run was cancelled.` : reason);
    },
    onToolInput: input => {
      const value = input?.[`script`];
      setCancelled(``);
      setScript(_.isString(value) ? value : ``);
    },
    onToolResult: result => {
      const next = startedAtOf(result);
      setCancelled(``);
      if (next !== undefined) {
        setStartedAt(next);
      }
    },
  });

  const mine =
    startedAt === undefined
      ? script !== `` && live.status === `running` && live.name === script
      : live.startedAt === startedAt;

  const snapshot = mine ? live : (held ?? (script === `` ? live : IdleSnapshot()));

  useEffect(() => {
    if (!mine) {
      return;
    }

    setHeld(live);
    if (startedAt === undefined) {
      setStartedAt(live.startedAt);
    }
  }, [live, mine, startedAt]);

  useEffect(() => {
    const cancel = Timer.interval(() => {
      setNow(_.now());
    }, clockMs);

    return cancel;
  }, []);

  useEffect(() => {
    const board = boardRef.current;
    if (board === null) {
      return _.noop;
    }

    return watchSize(board);
  }, [watchSize]);

  const cards = useMemo(() => WorkflowCards.build(snapshot.steps, now), [now, snapshot.steps]);
  const percent = Math.round(_.percent(snapshot.done, snapshot.total));
  const title = snapshot.label === `` ? (script === `` ? `Waiting for a command` : script) : snapshot.label;
  const status = statusOf(snapshot.status);

  const detail =
    cancelled === ``
      ? snapshot.description === ``
        ? script === ``
          ? `Progress appears here when a do command starts.`
          : `Running ${script}`
        : snapshot.description
      : cancelled;

  const chips = [
    ...(snapshot.running > 0 ? [{ text: `${snapshot.running} running`, tone: `run` as const }] : []),
    ...(snapshot.waiting > 0 ? [{ text: `${snapshot.waiting} waiting`, tone: `wait` as const }] : []),
    ...(snapshot.failed > 0 ? [{ text: `${snapshot.failed} failed`, tone: `fail` as const }] : []),
  ];

  const clock = clockOf(
    snapshot.startedAt,
    snapshot.status === `running` && live.startedAt === snapshot.startedAt
      ? now
      : snapshot.startedAt + snapshot.elapsedMs,
  );

  const message = snapshot.status === `fail` ? (snapshot.message ?? ``) : ``;
  const boardTone: WorkflowCardTone = status.tone;

  return {
    boardRef,
    boardStyle,
    boardTone,
    cards,
    chips,
    clock,
    counts: `${snapshot.done}/${snapshot.total}`,
    detail,
    fillStyle: { width: `${percent}%` },
    message,
    percent: `${percent}%`,
    statusLabel: status.label,
    title,
  };
};
