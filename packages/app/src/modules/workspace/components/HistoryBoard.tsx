import { type HistoryBoardProps, useHistoryBoardState } from "./HistoryBoard.state";
import { HistoryBoardView } from "./HistoryBoard.view";

export type { HistoryBoardProps } from "./HistoryBoard.state";

export const HistoryBoard = (props: HistoryBoardProps) => <HistoryBoardView {...useHistoryBoardState(props)} />;
