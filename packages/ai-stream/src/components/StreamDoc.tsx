import { memo } from "react";

import type { AnnotatedDocument, Theme } from "../core";

import { StreamTop } from "./StreamTop";

export type StreamDocProps = {
  doc: AnnotatedDocument;
  onCodeBusyChange?: (key: string, busy: boolean) => void;
  theme: Theme;
};

const StreamDocView = ({ doc, onCodeBusyChange, theme }: StreamDocProps) =>
  doc.map((piece, index) => {
    const key = `top-${index}`;

    return <StreamTop index={index} key={key} onCodeBusyChange={onCodeBusyChange} piece={piece} theme={theme} />;
  });

export const StreamDoc = memo(StreamDocView);
